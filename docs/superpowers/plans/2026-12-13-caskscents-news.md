# News Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A News page in each world fed by short, owner-approved items, plus the weekly scheduled task that gathers and drafts them.

**Architecture:** A new content collection (`news`, one Markdown file per item). Sorting, the "Coming up" and 90-day rules and the checks are pure TypeScript in `src/lib/news.ts`, tested with Node's test runner. One Astro-aware module (`src/lib/news-site.ts`) loads the collection and hands each world's view to pages. Because the page depends on today's date, the site also rebuilds once a day. The gathering runs outside the site, as a scheduled Claude task that reads `docs/news-guide.md`.

**Tech Stack:** Astro 5 content collections, zod, TypeScript, `node --test`, GitHub Actions schedule. No new packages.

**Spec:** `docs/superpowers/specs/2026-12-13-caskscents-news-design.md`

## Global Constraints

- Nothing is posted without the owner's reply. The scheduled task saves no file before approval.
- An item is a headline and one to three sentences, about 60 words at most, in fresh words, with the source named and linked. No photos, no scores, no opinions.
- "Coming up": a release whose `releaseDate` is today or later, soonest first. Once the date passes the item moves to "Latest".
- "Latest": newest first. An item leaves the page 90 days after its date.
- No page per item.
- Site copy: plain words, no em dashes. Imports use explicit `.ts` endings. Internal links go through `href()`.
- The workspace cannot run Astro. Logic is verified with `node --test`; pages are verified from the published preview build.

## Review Focus

1. The page must change with the calendar even when nothing is pushed: a release date passes, an item turns 90 days old. (Task 3: daily rebuild.)
2. A release dated today is still "Coming up", not already past. (Task 1 test.)
3. A world with no current news: no "News" link, no homepage or gateway block, and the news page shows a plain message. (Task 1 test for the empty view; Task 4 launch build.)
4. A source link that is not a web address, or an item that runs long, stops the build with the file named. (Task 1 tests.)
5. Text from an outside source is shown as plain text, never as markup. (Task 2: the body is printed as text, not rendered.)

---

### Task 1: Sorting, sections and checks

**Files:**
- Create: `src/lib/news.ts`
- Test: `src/lib/news.test.ts`

**Interfaces:**
- Consumes: `Issue`, `World` from `src/lib/validate.ts`.
- Produces:

```ts
export const NEWS_DAYS = 90;
export const MAX_WORDS = 75;     // "about 60" with some room; more is refused
export type NewsData = {
  title: string; category: World; kind: 'release' | 'news';
  source: string; sourceUrl: string; date: Date; releaseDate?: Date; draft: boolean;
};
export type NewsItem = { id: string; data: NewsData; text: string };
export type NewsRow = {
  id: string; title: string; text: string; kind: 'release' | 'news';
  source: string; sourceUrl: string;
  /** The day the row is filed under: the release date when there is one, else the story date. */
  when: Date; whenLabel: string; storyDate: Date;
};
export type NewsView = { comingUp: NewsRow[]; latest: NewsRow[]; headlines: NewsRow[]; empty: boolean };
export function newsView(items: NewsItem[], world: World, today: Date): NewsView;
export function wordCount(text: string): number;
export function validateNews(item: NewsItem): Issue[];   // `where` is `news/<id>`
```

- [ ] **Step 1: Write the failing tests** in `src/lib/news.test.ts`:
  - only the asked world's items appear.
  - a release dated after today, and one dated today, are in `comingUp`, soonest first; `whenLabel` is like `Jan 12` and adds the year when it is not today's year.
  - a release dated yesterday is in `latest`, filed under its release date.
  - `latest` is newest first; an item exactly 90 days old is kept and one 91 days old is dropped.
  - `headlines` is every current item (both sections), most recent story first.
  - no current items gives `empty: true`.
  - `wordCount` counts words across line breaks.
  - `validateNews`: empty text, more than 75 words, a `sourceUrl` that does not start with `http://` or `https://`, a `releaseDate` on an item of kind `news`, and a `releaseDate` earlier than `date` minus 365 days are errors; a correct item raises nothing.
- [ ] **Step 2: Run** `node --test src/lib/news.test.ts`. Expected: fails, module not found.
- [ ] **Step 3: Implement** the exports. All date comparisons use whole UTC days.
- [ ] **Step 4: Run** the test file. Expected: all pass.
- [ ] **Step 5: Commit** "Add news sorting, sections and checks".

### Task 2: Content format, scaffold, page and links

**Files:**
- Create: `src/lib/news-site.ts`, `src/components/NewsList.astro`, `src/pages/[world]/news/index.astro`
- Modify: `src/content.config.ts`, `scripts/new.mjs`, `scripts/new.test.mjs`, `src/lib/paths.ts`, `src/components/SiteNav.astro`, `src/pages/[world]/index.astro`, `src/components/LatestColumn.astro`, `src/pages/index.astro`, `src/pages/[world]/rss.xml.ts`, `src/lib/feed.ts`, `src/lib/feed.test.ts`

**Interfaces:**
- Produces:

```ts
// src/lib/paths.ts
export const newsPath = (world: World) => `/${world}/news/`;
// src/lib/news-site.ts
export function getNews(): Promise<{ forWorld: (world: World) => NewsView }>;  // cached; throws on errors
```

- [ ] **Step 1: Write the failing test** in `scripts/new.test.mjs`: `create({ kind: 'news', name: 'High West brings back Yippee Ki-Yay', today: '2026-12-13' })` writes `src/content/news/2026-12-13-high-west-brings-back-yippee-ki-yay.md`, starting `---\ndraft: true\ntitle: "High West brings back Yippee Ki-Yay"`, with `source:`, `sourceUrl:` and `date: 2026-12-13` lines. Run it; expected: fails.
- [ ] **Step 2:** Add the `news` collection (title up to 110 characters, category, kind, source, sourceUrl, date, optional releaseDate, draft) and the `news` scaffold. Run the tests; expected: pass.
- [ ] **Step 3:** `news-site.ts`: load, hide drafts unless `showDrafts`, run `validateNews` (throw in the block format `site.ts` uses), build each world's view with the build's date.
- [ ] **Step 4:** `NewsList.astro` takes `rows: NewsRow[]`. Each row: date, headline, the text printed as plain text, and "Source: name" linking out with `target="_blank" rel="noopener"`. Each row has `id` as its anchor.
- [ ] **Step 5:** `news/index.astro`: "Coming up" (when there is any), "Latest", the empty message "No news right now. Check back soon.", and the foot line "News is gathered from the sources linked and checked before posting."
- [ ] **Step 6:** Links: "News" in `SiteNav` when the world's view is not empty; a "News" section with the three newest headlines on the world homepage; the two newest headlines per world in the gateway's `LatestColumn`; feed items of kind `News` linking to the news page anchor (extend `FeedItem['kind']`, with a feed test).
- [ ] **Step 7: Run** all tests, then **commit** "Add the News page, its content format and links".

### Task 3: Daily rebuild

**Files:**
- Modify: `.github/workflows/deploy.yml`

- [ ] **Step 1:** Add a `schedule` trigger that runs the workflow once a day, with a comment saying why (the news page depends on the date).
- [ ] **Step 2: Commit** "Rebuild the site daily so date-based news stays current".

### Task 4: Samples, the guide, documentation and the preview check

**Files:**
- Create: sample items in `src/content/news/` (all `draft: true`, clearly fictional: two upcoming and two recent per world), `docs/news-guide.md`
- Modify: `README.md`, `docs/superpowers/plans/2026-11-20-caskscents-implementation.md` (build notes)

- [ ] **Step 1:** Add the samples and the guide (preferred sources, what to skip, how items should sound, the approval steps).
- [ ] **Step 2:** README: "News" section (how the weekly round works, how to add or remove an item by hand, the 90-day and "Coming up" rules, the daily rebuild).
- [ ] **Step 3:** Push; wait for the build to pass.
- [ ] **Step 4:** From the published preview: both news pages at 390 and 1440 px, the homepage section, the gateway block, the top bar at 860 to 1100 px now that it has five links, no sideways scroll, and the feed entries.
- [ ] **Step 5: Commit** any fixes and update the build notes and project docs.

### Task 5: The weekly scheduled task

- [ ] **Step 1:** Check the owner's existing scheduled tasks for a duplicate.
- [ ] **Step 2:** Create the weekly task (Sunday evening, Central time) with a standalone prompt: reach the repository, read `docs/news-guide.md`, gather and verify, send the numbered list, wait for the reply, then save approved items with `node scripts/new.mjs news`, run the tests, push, and confirm the build.
- [ ] **Step 3:** Report the task's approval setting and when it first runs.
