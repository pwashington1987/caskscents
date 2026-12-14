import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WORDS, NEWS_DAYS, newsView, validateNews, wordCount } from './news.ts';
import type { NewsData, NewsItem } from './news.ts';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const today = day('2026-12-13');

const item = (id: string, over: Partial<NewsData> = {}, text = 'A short item.'): NewsItem => ({
  id,
  text,
  data: {
    title: `Title ${id}`,
    category: 'whiskey',
    kind: 'news',
    source: 'Example Outlet',
    sourceUrl: 'https://example.com/story',
    date: day('2026-12-10'),
    draft: false,
    ...over,
  },
});
const release = (id: string, releaseDate: string, date = '2026-12-01') =>
  item(id, { kind: 'release', releaseDate: day(releaseDate), date: day(date) });

test('the limits are the ones the design names', () => {
  assert.equal(NEWS_DAYS, 90);
  assert.equal(MAX_WORDS, 75);
});

test('a world only shows its own news', () => {
  const view = newsView([item('w'), item('f', { category: 'fragrance' })], 'fragrance', today);
  assert.deepEqual(view.latest.map((r) => r.id), ['f']);
});

test('a release dated today or later is coming up, soonest first', () => {
  const view = newsView(
    [release('feb', '2027-02-01'), release('today', '2026-12-13'), release('jan', '2027-01-12'), item('plain')],
    'whiskey',
    today,
  );
  assert.deepEqual(view.comingUp.map((r) => r.id), ['today', 'jan', 'feb']);
  assert.deepEqual(view.latest.map((r) => r.id), ['plain']);
  assert.equal(view.comingUp[0].whenLabel, 'Dec 13');
  assert.equal(view.comingUp[1].whenLabel, 'Jan 12, 2027'); // the year is added when it is not this year
  assert.equal(view.comingUp[1].when.valueOf(), day('2027-01-12').valueOf());
  assert.equal(view.comingUp[1].storyDate.valueOf(), day('2026-12-01').valueOf());
});

test('once its date has passed, a release moves to the latest list under its release date', () => {
  const view = newsView([release('out', '2026-12-12'), item('newer', { date: day('2026-12-13') }), item('older', { date: day('2026-12-05') })], 'whiskey', today);
  assert.deepEqual(view.comingUp, []);
  assert.deepEqual(view.latest.map((r) => r.id), ['newer', 'out', 'older']);
  assert.equal(view.latest[1].whenLabel, 'Dec 12');
});

test('an item leaves the page 90 days after its date', () => {
  const view = newsView(
    [item('kept', { date: day('2026-09-14') }), item('dropped', { date: day('2026-09-13') }), release('old-release', '2026-09-01', '2026-08-01')],
    'whiskey',
    today,
  );
  assert.deepEqual(view.latest.map((r) => r.id), ['kept']);
});

test('headlines are every current item, most recent story first', () => {
  const view = newsView(
    [release('announced-early', '2027-01-12', '2026-12-01'), item('mid', { date: day('2026-12-08') }), item('new', { date: day('2026-12-12') }), item('gone', { date: day('2026-01-01') })],
    'whiskey',
    today,
  );
  assert.deepEqual(view.headlines.map((r) => r.id), ['new', 'mid', 'announced-early']);
  // A short list of headlines can say which ones are still to come.
  assert.deepEqual(view.headlines.map((r) => r.upcoming), [false, false, true]);
  assert.equal(view.comingUp[0].upcoming, true);
  assert.equal(view.empty, false);
});

test('a world with nothing current is empty', () => {
  const view = newsView([item('gone', { date: day('2026-01-01') }), item('other', { category: 'fragrance' })], 'whiskey', today);
  assert.deepEqual([view.comingUp, view.latest, view.headlines], [[], [], []]);
  assert.equal(view.empty, true);
});

test('a row carries what the page prints', () => {
  const [row] = newsView([item('a', { kind: 'release' }, '  Two sentences.\nOn two lines.  ')], 'whiskey', today).latest;
  assert.deepEqual(
    { ...row, when: row.when.valueOf(), storyDate: row.storyDate.valueOf() },
    {
      id: 'a',
      title: 'Title a',
      text: 'Two sentences. On two lines.',
      kind: 'release',
      source: 'Example Outlet',
      sourceUrl: 'https://example.com/story',
      when: day('2026-12-10').valueOf(),
      whenLabel: 'Dec 10',
      storyDate: day('2026-12-10').valueOf(),
      upcoming: false,
    },
  );
});

test('words are counted across line breaks', () => {
  assert.equal(wordCount('One two\nthree   four.\n\nFive'), 5);
  assert.equal(wordCount('   '), 0);
});

const messages = (it: NewsItem) => validateNews(it).map((i) => i.message);

test('a correct item raises nothing', () => {
  assert.deepEqual(validateNews(item('ok')), []);
  assert.deepEqual(validateNews(release('ok-release', '2027-01-12')), []);
});

test('problems are errors reported against the news file', () => {
  const [issue] = validateNews(item('2026-12-13-some-story', {}, ''));
  assert.equal(issue.level, 'error');
  assert.equal(issue.where, 'news/2026-12-13-some-story');
});

test('an item needs text, and not too much of it', () => {
  assert.match(messages(item('a', {}, '  \n '))[0], /has no text/);
  const long = Array.from({ length: 76 }, () => 'word').join(' ');
  assert.match(messages(item('a', {}, long))[0], /is 76 words.*about 60/);
  assert.deepEqual(messages(item('a', {}, Array.from({ length: 75 }, () => 'word').join(' '))), []);
});

test('the source link must be a web address', () => {
  assert.match(messages(item('a', { sourceUrl: 'example.com/story' }))[0], /sourceUrl.*must start with https:\/\/ or http:\/\//);
  assert.match(messages(item('a', { sourceUrl: 'javascript:alert(1)' }))[0], /sourceUrl/);
  assert.deepEqual(messages(item('a', { sourceUrl: 'http://example.com' })), []);
});

test('only a release has a release date, and it is not long before the story', () => {
  assert.match(messages(item('a', { kind: 'news', releaseDate: day('2027-01-12') }))[0], /releaseDate.*kind: release/);
  assert.match(messages(release('a', '2025-01-01', '2026-12-01'))[0], /releaseDate.*more than a year before/);
});
