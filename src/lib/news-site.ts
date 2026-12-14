/**
 * Loads the news items, checks them and works out what each world's news
 * shows on the day the site is built. An item that fails a check stops the
 * build. The site is rebuilt every day, so "Coming up" and the 90-day rule
 * keep up with the calendar.
 */
import { getCollection } from 'astro:content';
import { showDrafts } from './site.ts';
import { newsView, validateNews } from './news.ts';
import type { NewsItem, NewsView } from './news.ts';
import { formatIssues, type World } from './validate.ts';

export type NewsSite = { forWorld: (world: World) => NewsView };

let cached: Promise<NewsSite> | undefined;

export function getNews(): Promise<NewsSite> {
  cached ??= load();
  return cached;
}

async function load(): Promise<NewsSite> {
  const all = await getCollection('news');
  const items: NewsItem[] = (showDrafts ? all : all.filter((entry) => !entry.data.draft)).map((entry) => ({
    id: entry.id,
    data: entry.data,
    text: entry.body ?? '',
  }));

  const errors = items.flatMap(validateNews);
  if (errors.length) {
    throw new Error(`\nCaskScents content problems, fix these to build:\n${formatIssues(errors)}\n`);
  }

  const today = new Date();
  const views: Record<World, NewsView> = {
    whiskey: newsView(items, 'whiskey', today),
    fragrance: newsView(items, 'fragrance', today),
  };
  return { forWorld: (world) => views[world] };
}
