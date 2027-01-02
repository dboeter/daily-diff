# Editing the morning edition

The morning edition answers one question: what would a data engineer or AI practitioner in the Netherlands or EU regret missing this morning?

## How to decide

The [policy](../src/daily/policy.ts) gives the editor five guides: consequences for real work 30%, audience reach 20%, novelty 20%, urgency 15%, significance 15%. They guide comparisons; there is no score threshold or minimum story count. The first-ranked story is always the lead: it is printed first, under a headline of at most 12 words (the writer's, else the editor's subject), whatever its section. An important change can lead even when no action is required.

| Evidence                                                                                                     | Decision                                           | Why                                                              |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| A model launches and an agent adds support                                                                   | Write one story about where the model is available | Support changes how readers can use the launch                   |
| A provider announces unrelated network and database features                                                 | Evaluate independently                             | Shared vendor tells readers little                               |
| A vendor renames a service and moves docs                                                                    | Leave it on the topic page                         | Nothing changes in how it works                                  |
| A small tool removes an export that only other developers import                                             | No alert                                           | Few readers build on it                                          |
| An endpoint stops responding with a migration path                                                           | Tell users what to change and by when              | Source states consequence and action                             |
| A user reports a regression with no confirmed remedy                                                         | Attribute the report if it merits space            | One report is not general advice                                 |
| Several people complain about or accuse a company                                                            | Leave it on the topic pages                        | Three anecdotes are no trend, and nothing changed for the reader |
| The company confirms what they say, or a report anyone can repeat shows a risk to data, credentials or costs | Tell the confirmed fact or the risk, as a report   | Now there is a development                                       |
| A previously announced retirement takes effect today                                                         | State what changes today                           | The effective date matters even if known                         |
| A retirement of a week ago appears in the release notes                                                      | No alert                                           | Whoever it broke knows                                           |
| A setting for HIPAA or FedRAMP workspaces                                                                    | No alert, no calendar date                         | The reader is not under that country's rules                     |
| An action's date is 60, 30 or 3 days away                                                                    | Tell it again, or list it in the calendar          | It was first told months before                                  |
| A consultation closes for comments                                                                           | Leave it on the policy page                        | Nothing changes in the reader's work                             |

The editor reads the full daily reports, two earlier editions or their highlights, the reader profile (`policy.reader_profile`) and the 20 most voted stories of the past week, by title. Those titles make a story only together and with the change they respond to, in its maker's own words: the maker's page among them, or an official notice or company announcement of today (`isTalkAlone` refuses the group otherwise; a news report of today has to be a story of its own). Without an entry of today it takes at least three titles over two or more days. The writer gets at most three of them, the editor's first and always the source behind them, and code opens a story that is mostly theirs with "Past week:". At most two data stories, the lead included, are about one vendor's platform; alerts do not count, and a story on two platforms counts for both and is refused only when both are full. A project's news counts for that project; the site or feed a story or post comes from is no platform. On Monday the edition opens with the first story of the Weekly Diff, taken over by code, and the day's own stories follow in their sections. A report is credited to the site it links ("nvidia on huggingface.co" where a site hosts other people's pages), never to Hacker News, Lobste.rs or "a published report"; a page of the product's own maker counts as the company's announcement. The writer gets only assigned groups: start with the change, use plain language, preserve limits and exceptions, and give advice only when a source does. For example, “Codex now preserves each chat’s permissions when you switch conversations” beats “The new version includes session management improvements.”

## Actions keep their limits

An action's step and its limits (who is exempt, which versions or accounts it holds for) are fields that code takes from the Action required row (`actionTerms`, `src/daily/action.ts`). The calendar prints both in the source's words, or the link alone when they don't fit on a line, never the step without its limits. A story under Needs attention or on a dated action stays the writer's prose; code adds a limit that it left out behind the text (`limits` in `daily.json`).

## Inspecting a decision

A successful run saves three files in the day's digest folder:

- `editorial-plan.json`: lead, ordered stories and excluded entry IDs; each assignment names audience and selection reason. A group needs a factual connection; an alert needs separate action and consequence quotes from one eligible entry.
- `daily.json`: IDs to numbered sources and stories surviving final checks; compare with the plan to spot missed assignments.
- `daily.md`: the article (security banner added independently).

Checks can verify quotes against reports, but a person must judge whether a quote supports the advice. If either call fails or no usable story survives, readers get the existing highlights overview.

## Replaying a week

`pnpm editorial:eval` scores the published archive offline: every edition, and the dates before 16 December 2026 that have cases. Those have only highlights and skip article-only checks. `--from YYYY-MM-DD --to YYYY-MM-DD` narrows it, `--held-out` takes the held-out days alone.

- `pnpm editorial:eval --generate` makes up to two model calls per date with the configured provider (may incur charges), so it asks for `--to` or `--held-out`. It reads saved reports, calendar, prior coverage and the week's discussed stories, writes drafts/plans/traces/usage under `dist/editorial/YYYY-MM-DD/` (`--out <dir>` for another place), never fetches fresh news, changes the archive or sends notifications, and exits non-zero if any day fails while keeping others.
- `pnpm editorial:eval --candidate dist/editorial` compares drafts offline.

Every mistake has a kind, and the totals keep the kinds apart: an unsupported claim, a lost exception, a duplicate, a missed change, or a matter of selection. There are two sorts of check:

- **Findings** need no dated case. They compare the sources in `daily.json` with the article ([`src/daily/evidence.ts`](../src/daily/evidence.ts)): a story resting only on posts or a user's open issue, a limit of an action that is gone, a link told before, an action code marked that the edition leaves out. A finding asks for a look and can be right to ignore: the editor may leave a small package's breaking change to the full page. Limits are found by the same code that prints them (`actionTerms`), so a wording it does not know shows only in a case.
- **Cases** hold what a person expects of one date ([`src/daily/evaluation.ts`](../src/daily/evaluation.ts)). They match phrases in paragraphs, so they can miss paraphrases or accept unrelated mentions. Treat misses as review prompts: read articles side by side, check source links, attribution, missed actions, unsupported urgency and unrelated grouping.

The security banner is not part of a draft; its rule has its own tests (`src/__tests__/security/`).

**Held-out days** (`HELD_OUT`) are days no prompt or rule of the edition was written from, and have totals of their own. The other days show that a fix still works, the held-out ones whether it holds elsewhere. Add a dated case when a mistake recurs, and keep the expected decision out of prompts. Once a miss on a held-out day leads to a change, take that day off the list and add a new one.

### Cost against quality

Each line also shows the output tokens of the editor and writer calls and how many of them were reasoning, and the totals show the average per edition. To compare a reasoning effort, generate the same days twice and read the kinds of mistakes beside the tokens:

```bash
export LLM_PROVIDER=opencode-go # with its key
OPENCODE_REASONING_EFFORT=high pnpm editorial:eval --generate --held-out --out dist/editorial-high
OPENCODE_REASONING_EFFORT=low pnpm editorial:eval --generate --held-out --out dist/editorial-low
```

The effort is set for the whole run, so a lower one also changes the topic pages' calls. Lower it only when the held-out days keep their score; one draft per day varies enough that a single run settles nothing.
