# Editing the morning edition

The morning edition answers one question. What would a data engineer or AI practitioner in the Netherlands or EU regret missing this morning?

The [policy](../src/daily/policy.ts) gives the editor five priorities. Consequences for real work carry 30%, audience reach 20%, novelty 20%, urgency 15% and significance 15%. These weights guide comparisons. There is no score threshold or minimum number of stories. An important change can lead even if it requires no action.

## How to decide

| Evidence | Decision | Why |
| --- | --- | --- |
| A model launches and an agent adds support | Write one story about where the model is available | The second event changes how readers can use the first |
| A provider announces unrelated network and database features | Evaluate them independently | A shared vendor tells readers little |
| A vendor renames a service and moves its documentation | Leave it on the topic page | There is no change to how the service works |
| An endpoint will stop responding and the notice gives a migration path | Tell affected users what to change and by when | The source states a consequence and an action |
| A user reports a regression with no confirmed remedy | Attribute the report if it merits space | One report cannot establish general advice |
| A previously announced retirement takes effect today | State what changes today | The effective date matters even if the announcement is familiar |

The editor reads the full daily reports and two earlier editions or their highlights. The writer gets only the assigned groups. It should open with the change, use plain language, preserve limits and exceptions, and give advice only when a source does. For example, “Codex now preserves each chat’s permissions when you switch conversations” tells the reader more than “The new version includes session management improvements.”

## Inspecting a decision

A successful run saves three files in the day's digest folder.

- `editorial-plan.json` gives the lead, ordered stories and excluded entry IDs. Each assignment names the audience and selection reason. A group needs a factual connection. An alert needs separate action and consequence quotes from one eligible entry.
- `daily.json` maps IDs to the numbered sources and shows which stories survived the final checks. Compare it with the plan to find assignments the writer missed.
- `daily.md` is the article. The security banner is added independently.

The plan checks can verify a quote against a report. A person still needs to judge whether that quote supports the advice. If either call fails or no usable story survives, readers get the existing highlights overview.

## Replaying a week

`pnpm editorial:eval` scores the published archive offline. The default sample is December 10–16, 2026. Six dates have only highlights. Checks for a lead and an alert section are inapplicable on those days. December 16 has a published article.

`pnpm editorial:eval --generate` makes up to two model calls per date with the configured provider and can incur charges. It reads the saved reports, calendar and previous published coverage. It writes drafts, plans, source traces and model usage under `dist/editorial/YYYY-MM-DD/`. It never fetches fresh news, changes the archive or sends notifications. Each day uses the saved historical context, independent of other drafts. Missing candidates are reported and skipped. The command exits with a failure status after checking the remaining days.

`pnpm editorial:eval --candidate dist/editorial` compares those drafts offline. Use `--from YYYY-MM-DD --to YYYY-MM-DD` to narrow either run. Dates without [review cases](../src/daily/evaluation.ts) have no score.

The 31 checks look for phrases in individual paragraphs. They can miss paraphrases or accept unrelated mentions. Treat misses as review prompts. Read the articles side by side, check source links and attribution, and look for missed actions, unsupported urgency and unrelated items grouped together. Compare only checks that apply to both formats. Add a dated case when a mistake recurs, keeping the expected decision out of the prompts.
