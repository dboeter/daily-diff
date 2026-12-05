# 02: A Spotted row without text is shown and can back a Highlight

Status: resolved
Findings: 2 [medium], see `../review.md`

## Problem

On 2026-11-08 four of the eight models Spotted rows showed `—` (empty candidate text), including the two behind the Highlights. One Highlight, "Anthropic now requires a government ID to create an account", rested on a Tell HN title alone; a commenter in that thread says no ID was asked. Same day: AegisKernel (agents) and "PostgreSQL Internals [pdf] (2023)" (data) with `—`.

Lab posts without page text, `minor` vendor rows and unsummarized Trends rows are already named to the prose call as no Highlight and dropped in code (`dropNoHighlightRows`). Spotted rows are not.

## What to build

- [x] A Spotted row whose summary is `—` is no Highlight: named to the prose call and dropped by `dropNoHighlightRows`
- [x] Decide: within a source, a story with a description ranks above one without at similar points, or a description is required once a page has 3 rows
- [x] Tests replaying the 11-08 models page

## Comments

- 2026-11-10, from the reviews of 11-09 and 11-10: the same on both days. 11-09: two agents Spotted rows and three models Spotted rows with `—`, and the lead agents Highlight "Goldman Sachs is pulling Claude Code from its bankers and traders" rests on a title alone (empty candidate text). 11-10: two agents Spotted rows with `—`, one of them the top row, and two OpenAI lab rows with `—` and titles made from the URL slug (by design: OpenAI answers 403).
- 2026-11-11: built on the agents, models and data pages (`titleOnlyStories`, `src/reports/markdown.ts`): a Spotted row with no description or a `—` summary is named to the Highlights call and a Highlight about it is dropped. Tests replay the Goldman Sachs row (11-09), the government ID row (11-08) and PostgreSQL Internals (11-08). Open: the ranking decision above, hence `needs-triage`. Not covered: News & discussion rows and Trends' Most discussed rows.
- 2026-11-11, later: replayed the rule over the published agents, models and data pages of 11-04 to 11-10 (21 pages, no LLM call). Two changes came out of it.
  - The Goldman Sachs Highlight (11-09) came from a title-only **News** item under Claude Code, not from a Spotted row. The rule now covers a community story matched as project News without a description (`titleOnlyNews`).
  - A story's title could match a bullet about another row on the same event (a launch covered by a lab post). For a story the bullet must now say little more than the title: most of the title's words in the bullet and most of the bullet's words in the title.
  - Replay result: four Highlights drop, all resting on a title alone: Microsoft Research's AI Frontiers group and the government ID (models, 11-08), Goldman Sachs (agents, 11-09), Anthropic's gas-power deal (models, 11-09). No bullet backed by a row with text drops.
- 2026-11-15: the maintainer chose the second option: once a Spotted page has 3 rows, a further row needs a description, like the points floor (`SPOTTED_ROWS_BEFORE_DESCRIPTION_RULE`, `selectSpotted` in `src/spotted/pool.ts`). A story without one is dropped as `threshold`; a story flagged as a security event keeps its own slot and skips this floor too. Replay over 11-04 … 11-10 (`../replay/spotted-replay.ts`, no LLM call; the unchanged selection reproduces each day's published rows first): 7 models rows without a description leave and 7 described models rows enter, on 11-04, 11-06, 11-07 (2), 11-08 (2, the government ID row among them) and 11-09; 11-05 and 11-10 do not change; the agents and data pages do not change.
