# 06: Old Spotted rows read as today's news

Status: needs-triage
Findings: 3 [medium], see `../review.md`

## Problem

3 of the agents Spotted rows on 2026-11-07 and 5 of 8 on 11-08 were published before the 24h window; the table has no date. By design a story may be up to `SPOTTED_MAX_AGE_DAYS` (7) old, but a reader cannot tell a story from this morning from one of four days ago, and in-window stories were cut for them.

## Decide

- [x] Show the age: a Date column, or a mark on a row older than the window
- [x] Rank: whether a story inside the window beats an older one at similar points

## Comments

- 2026-11-10, from the reviews of 11-09 and 11-10: 5 of 6 agents Spotted rows and at least 3 of 7 models Spotted rows predate the window on 11-09; one models row on 11-10. The reviewers now flag the same on other tables: nine Databricks and Snowflake vendor rows dated Nov 3–8 (11-10), a Fabric post of Nov 3 as the only News & discussion row (11-09), a TikTok item of Nov 6 as the only EU policy row (11-10). Those are inside their 7-day limits by design. The decision above applies to every table that shows items older than the window.
- 2026-11-15: built for the Spotted table only. The table opens with a Date column (the story's publish date, UTC, ISO; `renderSpottedTable`), and within a source a story published in the 24 hours before the run ranks above an older one; older stories fill the remaining slots by points (`selectSpotted`, `DAY_MS`). A carried story (`carriedStories`) is marked `carried` and never counts as recent, because its date is a stand-in (the log's first-seen date at 00:00 UTC) that can fall inside the window on a run early in the CST day. Trends' Most discussed shares the renderer but has no publish date, so it has no Date column and its output is unchanged. Replay (`../replay/spotted-replay.ts`, no LLM call): 11-04 … 11-06 cannot be replayed, because they have no `candidates.json` and so no publish times. 11-07: an agents row (Tmux-restore, 84h old) leaves for one from 22h ago, and a models row (30h old) leaves for SketchAgentBench (9h old). 11-09: an agents Dev.to row (38h old) leaves for one from 22h ago. 11-08 and 11-10: no change. Still open, so `needs-triage`: (1) whether the other tables (vendor rows, News & discussion, policy) get the same treatment (the 11-10 comment); (2) a carried story shows its first-seen date as its Date, because the log does not save a publish date; (3) the same-day repeat check (`dropSameDayRepeats`) still ranks rows by points within a source, not by the new recent-first order.
- 2026-11-16: (2) fixed: the Spotted log saves each story's `published`, so a carried story shows its real date (entries logged before this keep the first-seen stand-in). (3) kept on purpose: when two copies of one event both show, the copy with more points stays, as it usually carries the richer discussion, and reordering the list would invalidate every saved same-day verdict for a night. Open: (1), the other tables.
- 2026-11-16: the recent window is now anchored to the run's CST date, not the run's start: it opens at 12:00 CST (04:00 UTC) the day before (`selectSpotted`, from `dateStr`), about 24 hours before the scheduled run, so a `workflow_dispatch` re-run hours later ranks the same rows. The replay script still runs, but its `baseline` variant now gets the window too (it passes `dateStr` for the age limit), so it no longer reproduces the published rows before 06.
