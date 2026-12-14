# CaskScents: News

Date: 2026-12-13
Status: approved by the owner on 2026-12-13, and built. Two additions made while building: the site rebuilds once a day so the date rules stay right, and the top bar folds into its menu below 960 px now that it has five links. The weekly task is scheduled for Sundays at 6:39 pm Central.
Size: a small feature on the site, plus one scheduled task that runs outside it.

## What it is for

Each world (whiskey, fragrance) gets a News section: what is happening and what is about to be released. It gives visitors a reason to come back between reviews. The owner does not want to write it from scratch, and nothing may be posted without the owner's approval.

## Approaches considered

1. **Claude gathers and drafts on a schedule, the owner approves in chat.** Real summaries and some judgment about what is worth posting. Depends on the owner's Claude account, and each run needs to reach the GitHub repository.
2. **An automatic feed reader.** The site checks chosen outlets' feeds and proposes headlines with links; the owner approves on GitHub. Runs without Claude, but gives headlines only, with no summaries and no filtering, and only for outlets with a feed.
3. **The owner writes every item by hand.** Full control, the most work.

**Chosen: 1**, by the owner on 2026-12-13 ("let's try option 1").

## How a week works

1. A scheduled Claude task runs once a week. It searches for whiskey and fragrance news from the past week and for announced upcoming releases, opens each source to check the details, and drafts short items.
2. It sends the owner a numbered list, with a notification. **Nothing is saved to the site at this point.**
3. The owner replies in that chat: "post 1, 3 and 4", "post all", "change 2 to say...", or "none".
4. The approved items are saved to the repository and the site rebuilds. Rejected items are dropped.
5. If the owner does not reply, nothing is posted. The next run starts fresh and skips anything already on the site.

The task reads a short guide kept in the repository (`docs/news-guide.md`): outlets to prefer, things to skip, how the items should sound. The owner can edit it, or tell a run "always skip store-exclusive bottles" and the run updates the guide. This is how one week's instructions carry over to the next.

## The rules for every item

- Written in fresh words. Never copied from the source, and never using the source's photos.
- Always names the source and links to it.
- Only facts the source states: what it is, when, where, the price if given. No guesses, no rumors unless the brand itself is the source.
- No scores and no opinions. News is not a review.
- Short: a headline and one to three sentences, about 60 words at most.

## What an item is

One small file per item in `src/content/news/`:

```yaml
title: "High West brings back Yippee Ki-Yay"
category: whiskey
kind: release            # release or news
source: "Shanken News Daily"
sourceUrl: "https://..."
date: 2026-12-04         # when the story ran
releaseDate: 2026-12-05  # optional: for a release with a known date
---
The one to three sentences shown on the site.
```

## What a visitor sees

A news page for each world, at `/whiskey/news/` and `/fragrance/news/`:

```
WHISKEY
News

COMING UP
Jan 12   A bottle with an announced date               Source: Brand name
         One to three sentences.

LATEST
Dec 10   Chattanooga Whiskey opens its 2026 Vault Series
         One to three sentences.                        Source: The Whiskey Wash
Dec 4    High West brings back Yippee Ki-Yay
         ...
```

- "Coming up" holds releases with a date still ahead, soonest first. Once the date passes, the item moves down into "Latest".
- "Latest" is newest first. An item leaves the page 90 days after its date; the file stays in the repository.
- The source name links to the original story and opens it in a new tab.
- There are no separate pages for single items. They are too short to stand alone.
- "News" joins each world's top bar once that world has at least one item.
- Each world's homepage gets a News section with the three newest headlines.
- The gateway's "latest from both worlds" shows the two newest headlines for each world. News carries no scores, so it fits the gateway rule.
- Items appear in each world's RSS feed.
- The foot of the news page says: "News is gathered from the sources linked and checked before posting."

## The calls I made (change any of them)

1. **Once a week, Sunday evening** Central time.
2. **Up to five items per world per week**, fewer when the week is quiet.
3. **Nothing touches the site until you reply.** Drafts live only in the chat.
4. **Items drop off after 90 days.**
5. **No page per item**, and no photos.
6. **The page does not say Claude drafts the news.** It says the news is gathered from the linked sources and checked before posting. Say so if you want it to mention AI help.

## Not yet proven

A scheduled run starts in a fresh session, and it has to reach the GitHub repository to save approved items. That works from this chat, but it has not been tried from a scheduled run. The first scheduled run is the test. If it cannot save, it will still gather and draft, and the approved items can be posted from an ordinary chat instead.

## Not part of this

- Posting anything automatically.
- Reader comments, or a separate news email (the existing feeds and signup cover it).
- Long articles. An item that deserves more than three sentences is a link to the source.

## Left to the builder

- Page layout details, reusing the existing type, spacing and list styles.
- The sorting, "coming up" and 90-day logic goes in a tested library file (`src/lib/news.ts`), tests written first.
- A few sample items, marked draft, so the pages can be seen before real news is approved.
- The wording of the scheduled task and the first version of `docs/news-guide.md`.
