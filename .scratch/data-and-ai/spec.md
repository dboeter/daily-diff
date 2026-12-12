# Data & AI: one digest, two equal halves

Status: direction decided on 2026-12-11 (brainstorm with the maintainer). Six milestones are filed in Roadbook, M-22 to M-27, one per milestone below. Milestone 2 (M-23, the split) was built on 2026-12-12, before milestone 1, at the maintainer's choice; the rest is not built.

## Why

Daily Diff reads as an AI digest with data engineering tacked on, though its maintainer is a data engineer. Measured on 2026-12-11:

- **The names.** Every page id starts with `ai-`; the data page is `ai-data.md`. Three of the four daily pages are named "AI …", data comes last in the reading order (`REPORTS`, `src/core/strings.ts`), and the site description, the banner and the Policy `reader_profile` ("An AI practitioner") lead with AI.
- **The community signal.** From 2026-11-10 to 2026-12-10 (27 days), Spotted held 4 data rows, against 18 on AI Agents and 21 on AI Models & Labs. Dev.to is fetched for five AI tags only (`TAGS`, `src/sources/devto.ts`). On 2026-12-10, 14 of the 15 open-source data projects were "Quiet today".
- **Trends is AI only.** Its radar searches agent topics (`SEARCH_TOPICS`, `src/trending/compose.ts`), its candidates come from that radar, and arXiv is read for cs.AI, cs.CL and cs.LG.
- **Data law is borrowed.** The Policy keep question is "about AI policy?" (`src/policy/relevance.ts`), so a Data Act item reaches the data page's EU data law links only through the watchlist (`policy.data_law`).
- **Where it already works.** The Weekly Diff had a data platform section in each of the last three weeks, and on 2026-12-10 it led with Databricks.

## Decided

1. **Equal halves.** Data and AI each get two daily pages, a half of Trends and their own sources. The places where data meets AI (the 🤖 rows) stay a thread through both halves, not a page.
2. **Audience: data & AI practitioners**, not one consultancy's clients. The Policy jurisdictions stay the EU, the Netherlands and the US.
3. **Data Stack starts daily.** It moves to Mondays if it proves too thin (the rule is under Defaults).
4. **The page ids migrate, last.** The id names its half: `data-platforms`, `data-stack`, `ai-agents`, `ai-models`; the shared pages drop the prefix: `policy`, `trends`, `weekly`. The new page takes its final id, `data-stack`, from day one, so the migration renames four ids.
5. **AWS joins the data platforms**: its analytics release notes, filtered by category like Azure updates. The data-watch spec of 2026-10 had left AWS out (`../data-watch/spec.md`).
6. **The Teams post carries both data pages.** Its readers, the colleagues who read only the data page today (`../security-section/spec.md`), keep everything they had.

## The pages

| Half   | Page             | Id now      | Id after the migration | Cadence                   |
| ------ | ---------------- | ----------- | ---------------------- | ------------------------- |
| Data   | Data Platforms   | `ai-data`   | `data-platforms`       | daily                     |
| Data   | Data Stack (new) | –           | `data-stack`           | daily; Mondays if thin    |
| AI     | AI Agents        | `ai-agents` | `ai-agents`            | daily                     |
| AI     | AI Models & Labs | `ai-models` | `ai-models`            | daily                     |
| Shared | Data & AI Policy | `ai-policy` | `policy`               | daily                     |
| Shared | Weekly Diff      | `ai-weekly` | `weekly`               | Mondays                   |
| Shared | Trends           | `ai-trends` | `trends`               | Mondays, a data and an AI half |

**Data Platforms**: Highlights, Action required, the Databricks, Snowflake and cloud (Azure / Fabric, AWS, GCP) vendor tables with the vendor-owned repos (`databricks`, `snowflake` in `config.yml`), their releases this week, platform stories in Spotted and the EU data law links.

**Data Stack**: Highlights, the open-source data repos (`data_stack`, plus the projects added in milestone 1), their releases this week, News & discussion and the other data stories in Spotted.

## Milestones, in order

1. **More data sources.** First, because a split onto today's sources would make Data Stack thin on day one and trigger the move to Mondays for the wrong reason. A baseline from the archive, data tags on Dev.to and Lobste.rs, data newsletters and blogs, Apache Spark and further projects the maintainer approves, AWS analytics release notes, and the same measure two weeks later.
2. **Split the data page** into Data Platforms and Data Stack. `buildDataReport` (`src/reports/pages.ts`) shares one skip rule, one summaries call, one Highlights call and one state file between the halves, so this is two builders, not regrouped sections. Spotted's `data` topic splits in two.
3. **Data & AI Policy.** The keep question, the keyword fallback, the watchlist, the calendar, the prompts and `reader_profile`. T-158 ("AI Policy items near the keep bar") touches the same bar, so it moved from M-17 into M-24 on 2026-12-11 and runs after the new keep question (T-214).
4. **Trends: a data half.** A data radar beside the agents radar, data candidates to track, arXiv cs.DB, and prompts that read both halves.
5. **The front door.** README, banner and social image, site description, data first in the reading order, and the prompts that frame the digest (Spotted's `other` examples, the Overview, the Weekly Diff).
6. **The page-id migration.** Four ids, with the old links kept working and the archive left as it is.

Milestones 3 and 4 do not depend on 1 and 2 and can run beside them. 5 comes after 2 to 4, and 6 comes last. Each milestone updates the docs of what it changes, in the same change.

## Defaults

The maintainer did not decide these. Each can be overruled at its milestone.

- **Data Stack's mark is 🟡.** All nine colored squares are taken or reserved: red and green mean the diff gutter, black is the Overview, and six are pages.
- **The thin rule.** Four weeks after Data Stack goes live: if it was skipped, or held fewer than 3 items besides "Quiet today", on more than half the days, it moves to Mondays. The maintainer decides on the numbers.
- **The Policy scope**: AI; data protection and privacy; data sharing and access (Data Act, Data Governance Act, EHDS); cloud and data sovereignty; the cybersecurity rules that bind data platforms (NIS2, the CRA).
- **The EU data law links stay on Data Platforms**, fed by the broader Policy page, so the Teams readers keep them.
- **News & discussion per feed.** Each `data.community` feed names its page; a platform feed (Snowflake on Medium) goes to Data Platforms.

## Not planned

Ideas from the brainstorm that the maintainer did not pick. Each needs its own decision. An ADR for the equal halves and the id scheme was offered and declined on 2026-12-11.

- An Action required block across all pages on the Overview (platform deprecations, model retirements, lab API sunsets, legal dates).
- A "where data meets AI" list on the Overview.
- PyPI download movers and trending Hugging Face datasets on Trends.

## Milestone 2: the split (M-23, built 2026-12-12)

Built before milestone 1, so Data Stack starts on today's sources. The thin rule below is measured on its first four weeks whatever milestone 1 adds in that time; the review weighs that.

### What each page owns

- **Data Platforms** (`ai-data`, `buildDataReport`): the `databricks` and `snowflake` repo sections, the vendor feeds, Action required, its Releases this week, the community feeds with `page: ai-data` (Snowflake on Medium), Spotted's `data_platforms` topic and EU data law. State `digests/data-state.json`, traces `data-trace.json` and `community-trace.json`.
- **Data Stack** (`data-stack`, `buildDataStackReport`): the `data_stack` repo section, its Releases this week, the community feeds with `page: data-stack` (every other feed), Spotted's `data_stack` topic. State `digests/data-stack-state.json`, trace `data-stack-community-trace.json`. Until its first save it starts from the shared state's `release:` and `post:` keys, so nothing the data page showed before the split shows again.
- News matching stays one data pool (`FIRST_NAMED`): a story is listed once, under the first project it names, on that project's page. A feed post a project took as news belongs to the project's page, also when the section leaves it out and it becomes a News & discussion candidate there.

### The Spotted split, checked on 2026-12-12

`.scratch/data-and-ai/spotted-split-check.ts` routed again, with live Jev and the two data topics, the 58 stories the saved verdicts (`digests/spotted-verdicts.json`, 2026-11-11 to 12-12) had put on the one data topic:

| Topic          | Stories | Share | Page           |
| -------------- | ------- | ----- | -------------- |
| data_stack     | 45      | 77.6% | Data Stack     |
| other          | 7       | 12.1% | none           |
| data_platforms | 3       | 5.2%  | Data Platforms |
| research       | 1       | 1.7%  | AI Models      |
| models         | 1       | 1.7%  | AI Models      |
| agents         | 1       | 1.7%  | AI Agents      |

Data Platforms took the platform and vendor stories: "ClickHouse Acquires Xata", an AlloyDB post on Google Cloud, and a vendor post on Postgres replication cost. Data Stack took the open-source databases and tools (Postgres 19, SQLite, DuckDB, Polars, Kafka). The seven that left for `other` are security incidents and general engineering posts that named a database in passing ("Nearly 2B credentials exposed in a publicly accessible database", "A fork(2) in the road"). The keyword split (`dataTopicOf`, used for the saved `data` verdicts and the fallback) agrees with Jev on 45 of the 48 stories Jev kept on a data topic.

### The thin rule and the review

- **Rule** (Defaults above): over Data Stack's first four weeks, if it was skipped, or held fewer than 3 items besides "Quiet today", on more than half the days, it moves to Mondays. Items count as the rows and bullets a reader sees: repo section releases, hot issues and news, Releases this week rows, News & discussion rows and Spotted rows.
- **Review date: 2027-01-11**, four weeks after 2026-12-14, the first daily run that can publish Data Stack. If the page first runs later, the review moves by the same days.
- **At the review**: count each of the 28 days against the rule, put the numbers and a recommendation to the maintainer, and record the maintainer's decision here. Data Stack moves to Mondays only on that decision.
