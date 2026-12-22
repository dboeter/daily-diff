# Trends prose: changes and readings, not a tour of the tables

Status: ready-for-agent

## Problem

Trends' Highlights and Signals restated the tables: the prompt asked for Signals that quote one
code-computed fact "as given", and the facts were the tables' leaders. Two of three Highlights came
back in Signals on 2026-12-21, all three on 2026-12-14.

## Request (maintainer, 2026-12-22)

"build all 6 and regenerate both weeks' prose to compare", the six being: facts about change instead
of leaders; one marked reading per Signal; no repeat between Highlights and Signals; say when a
section is quiet; no table narration; context from the week's other pages, as timing and never cause.

## Decisions

- Code still computes every comparison (`src/trending/facts.ts`); the model computes none.
- Saved for next week: every ranked repo's 7-day star gain and OpenRouter's model tokens with the
  snapshot date. The two backfilled dates hold only the rows their pages showed.
- An item without an earlier figure gets no comparison, never one against zero.
- The previous page is the one 7 days earlier, else the newest earlier one, as for the tables
  (`previousRunDate`). So every fact names both dates; under 7 days it says the windows overlap.
- A provider's share is of the tokens of the models listed, not of all OpenRouter usage.
- The paragraph on a quiet part (one to three sentences per `QUIET` fact) opens with fixed words. It
  needs no bold opening, may say what the quiet means, and code keeps it without a link.
- 2026-12-14 is regenerated against 2026-12-10, 4 days older and without Data tools, so that half
  has no earlier star gains there.
- No italics, and more room for interpretation (maintainer, after reading the first version): a
  Signal argues from the figures in plain text, and may offer a cause as a possibility. Weekly Diff
  keeps its italics.
- Context is rendered in code under a Signal (title, link, dates). The model never sees it, so it
  cannot turn it into a cause. Matching is exact: the same GitHub repository, nothing by name alike.
- The old Trends pages in `digests/` are not rewritten. The regenerated prose goes in this folder.
