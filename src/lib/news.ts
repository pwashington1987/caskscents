/**
 * News: short, approved items about what is happening and what is about to
 * be released. This file decides which items a world's news page shows, in
 * what order, and checks each item's file. All dates are compared as whole
 * days, so the time of day a page is built never matters.
 */
import type { Issue, World } from './validate.ts';

/** An item leaves the page this many days after its date. */
export const NEWS_DAYS = 90;
/** An item should be about 60 words. Past this it is refused. */
export const MAX_WORDS = 75;

export type NewsData = {
  title: string;
  category: World;
  kind: 'release' | 'news';
  source: string;
  sourceUrl: string;
  /** The day the story ran. */
  date: Date;
  /** For a release with an announced date. */
  releaseDate?: Date;
  draft: boolean;
};

export type NewsItem = { id: string; data: NewsData; text: string };

export type NewsRow = {
  id: string;
  title: string;
  text: string;
  kind: 'release' | 'news';
  source: string;
  sourceUrl: string;
  /** The day the row is filed under: the release date when there is one, else the story date. */
  when: Date;
  whenLabel: string;
  storyDate: Date;
};

export type NewsView = {
  /** Releases dated today or later, soonest first. */
  comingUp: NewsRow[];
  /** Everything else that is still current, newest first. */
  latest: NewsRow[];
  /** Every current item, most recent story first. Used for short lists of headlines. */
  headlines: NewsRow[];
  empty: boolean;
};

const DAY = 24 * 60 * 60 * 1000;
const wholeDay = (date: Date) => Math.floor(date.valueOf() / DAY);

const label = (date: Date, today: Date) => {
  const text = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
  return date.getUTCFullYear() === today.getUTCFullYear() ? text : `${text}, ${date.getUTCFullYear()}`;
};

export function newsView(items: NewsItem[], world: World, today: Date): NewsView {
  const now = wholeDay(today);
  const rows: NewsRow[] = items
    .filter((item) => item.data.category === world)
    .map(({ id, data, text }) => {
      const when = data.releaseDate ?? data.date;
      return {
        id,
        title: data.title,
        text: text.replace(/\s+/g, ' ').trim(),
        kind: data.kind,
        source: data.source,
        sourceUrl: data.sourceUrl,
        when,
        whenLabel: label(when, today),
        storyDate: data.date,
      };
    });

  // Only something with a release date can be "coming up". A plain story dated today is simply the latest news.
  const dated = new Set(items.filter((item) => item.data.releaseDate).map((item) => item.id));
  const comingUp = rows.filter((row) => dated.has(row.id) && wholeDay(row.when) >= now);
  const upcoming = new Set(comingUp.map((row) => row.id));
  const latest = rows.filter((row) => !upcoming.has(row.id) && now - wholeDay(row.when) <= NEWS_DAYS);

  comingUp.sort((a, b) => a.when.valueOf() - b.when.valueOf());
  latest.sort((a, b) => b.when.valueOf() - a.when.valueOf());
  const headlines = [...comingUp, ...latest].sort(
    (a, b) => b.storyDate.valueOf() - a.storyDate.valueOf() || b.when.valueOf() - a.when.valueOf(),
  );

  return { comingUp, latest, headlines, empty: headlines.length === 0 };
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Checks one news file. Every problem is an error: nothing half-right should be posted. */
export function validateNews(item: NewsItem): Issue[] {
  const issues: Issue[] = [];
  const error = (message: string) => issues.push({ level: 'error', where: `news/${item.id}`, message });
  const { data } = item;

  const words = wordCount(item.text);
  if (words === 0) {
    error('has no text. Write one to three sentences under the settings block.');
  } else if (words > MAX_WORDS) {
    error(`is ${words} words. Keep a news item to one to three sentences, about 60 words, and let the source link carry the rest.`);
  }

  if (!/^https?:\/\//i.test(data.sourceUrl)) {
    error(`sourceUrl "${data.sourceUrl}" must start with https:// or http://. Paste the full address of the story.`);
  }

  if (data.releaseDate) {
    if (data.kind !== 'release') {
      error('has a releaseDate but is not marked as a release. Change it to "kind: release", or remove the releaseDate line.');
    } else if (wholeDay(data.date) - wholeDay(data.releaseDate) > 365) {
      error('has a releaseDate more than a year before the story date. Check the year.');
    }
  }
  return issues;
}
