# Data & AI: one digest, two equal halves

Status: direction decided on 2026-12-11 (brainstorm with the maintainer). Six milestones are filed in Roadbook, M-22 to M-27, one per milestone below. All six were built on 2026-12-12: 1 (M-22, the sources), 2 (M-23, the split), 3 (M-24, Data & AI Policy), 4 (M-25, Trends' data half), 5 (M-26, the front door) and 6 (M-27, the page-id migration, live from 2026-12-13).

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

| Half   | Page             | Id now      | Id after the migration | Cadence                        |
| ------ | ---------------- | ----------- | ---------------------- | ------------------------------ |
| Data   | Data Platforms   | `ai-data`   | `data-platforms`       | daily                          |
| Data   | Data Stack (new) | –           | `data-stack`           | daily; Mondays if thin         |
| AI     | AI Agents        | `ai-agents` | `ai-agents`            | daily                          |
| AI     | AI Models & Labs | `ai-models` | `ai-models`            | daily                          |
| Shared | Data & AI Policy | `ai-policy` | `policy`               | daily                          |
| Shared | Weekly Diff      | `ai-weekly` | `weekly`               | Mondays                        |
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

## Baseline and the re-measure (milestone 1)

Measured from the committed archive by `pnpm tsx scripts/data-baseline.ts FROM TO` (no network, no LLM call; the script's header defines each measure). Per week is per 7 digest days. A "quiet" project-day is a tracked project named in a "Quiet today" line or a "Nothing new from …" group on a published data page.

| Measure                                        | Baseline, 2026-11-10..2026-12-10 | After, 2026-12-13..2026-12-26 |
| ---------------------------------------------- | -------------------------------- | ----------------------------- |
| Digest days (with a data page)                 | 28 (27)                          | 14 (11)                       |
| Data Spotted rows per week                     | 9.0 (36 rows)                    | 5.0 (10 rows)                 |
| Data News & discussion rows per week           | 4.8 (19 rows)                    | 6.5 (13 rows)                 |
| Open-source stack project-days "Quiet today"   | 90% (365 of 405)                 | 89% (136 of 153)              |
| All tracked data project-days "Quiet today"    | 91% (637 of 702)                 | 89% (244 of 274)              |
| Data pages' share of `highlights.json` entries | 24% (44 of 187)                  | 28% (28 of 99)                |

The sources shipped with PR #386, merged on 2026-12-12; the re-measure covers the 14 digest days after it, measured on 2026-12-27. Two things changed besides the sources, so the two columns do not isolate them. The data page split into Data Platforms and Data Stack in that window (milestone 2), so from 2026-12-14 every measure sums both pages. And the window holds Christmas: on 2026-12-13, 12-21 and 12-26 no data page was published, as no vendor item, release or repo activity qualified, and Data Stack was skipped on 12-24 and 12-25. News & discussion never makes a page on its own, so the post it kept on 12-21 (Jack Vanlightly) and the one on 12-26 (Dagster) waited for the next Data Stack page, on 12-22 and 12-27. Every data feed answered on those three days except Andy Pavlo's on 12-21.

Against the baseline, News & discussion rose from 4.8 to 6.5 rows a week and the data pages' share of highlights from 24% to 28%; Spotted fell from 9.0 to 5.0 rows a week; the quiet shares moved by 1–2 points (90% to 89%, 91% to 89%). Of the new sources, in those 14 days: 2 AWS What's New table rows in the cloud section (12-18 and 12-19) and 5 links in its "Also new" lines (2 on 12-15, 3 on 12-18), for 6 different announcements, as one was a link on 12-18 and a row on 12-19 (AWS had edited its date; the feed now has `stable_id: true`); 5 News & discussion rows from the new feeds (Jack Vanlightly 3, Apache DataFusion 1, Apache Hudi 1; none from Postgres Weekly or Andy Pavlo); 1 Apache Arrow section; no Apache Spark section (no new stable tag).

The "4 data rows" under Why counted only rows that open with a date: Spotted tables got their Date column on 2026-12-08. Counting every row, the data page held 36.

## Data newsletters and blogs (milestone 1)

Checked live on 2026-12-12 with the digest's own fetcher and parser (`fetchOk`, `parseFeedItems`), locally. A candidate is added when its feed answers, at least half of its posts of the last 60 days are on data topics (judged by title), it is not vendor marketing, and it is not on Substack (Substack answers 403 to GitHub Actions: `../data-watch/spec.md`). A quiet feed that is wholly on topic is added: it costs nothing when quiet. Added: Postgres Weekly, the Apache DataFusion blog, the Apache Hudi blog, Jack Vanlightly and Andy Pavlo (`data.community` in `config.yml`, each with its measure).

| Candidate                           | Why it is out                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| Data Engineering Weekly             | Substack (custom domain); 13 posts in 60 days, all on topic                    |
| Seattle Data Guy                    | Substack; 4 posts in 60 days                                                   |
| Joe Reis                            | Substack; 11 posts in 60 days, about half on data, the rest events and careers |
| Materialized View (Chris Riccomini) | Substack; no post since 2025-09                                                |
| Data News (blef.fr)                 | No feed found: `/rss/`, `/feed`, `/rss.xml` answer 404                         |
| Start Data Engineering              | No feed found: `/index.xml`, `/rss.xml`, `/feed.xml` answer 404                |
| Data Engineering Podcast            | Its feed answers 410                                                           |
| Apache Iceberg, Spark and Kafka     | No blog feed (404); Spark is tracked as a repo instead (milestone 1)           |
| Apache Arrow blog                   | Release announcements only (10 of 10)                                          |
| Planet PostgreSQL                   | ~15 posts a day, many vendor posts; Postgres Weekly curates it                 |
| Phil Eaton                          | 3 of 8 posts in 60 days on databases                                           |
| Marc Brooker                        | 1 of 5 posts in 60 days on data systems; the rest systems correctness          |
| Murat Demirbas (Metadata)           | 3 of 10 posts in 60 days on databases; the rest TLA+ and LLMs                  |
| Robin Moffatt (rmoff.net)           | 2 of 5 posts in 60 days on data (the monthly "Interesting links")              |
| Netflix Tech Blog                   | 3 of 10 posts in 60 days on data; the rest media, ML and platform              |
| Airbnb Tech Blog                    | 3 posts in 60 days                                                             |
| Uber Engineering                    | Its feed answers 406                                                           |
| Data Elixir                         | 1 item in its feed, none in 60 days                                            |

## Data projects to track (milestone 1)

Shown to the maintainer on 2026-12-12 with their stable GitHub releases from 2026-09-12 to 2026-12-12. Approved: **Apache Spark** (required) and **Apache Arrow** (apache/arrow, 2). Not picked: the AI data tools LanceDB (5), Qdrant (5), Milvus (13) and Unstructured (19), since the maintainer does not know them; Apache Hudi (2), Apache Paimon (2) and Apache Superset (2). Left out before the list: ClickHouse (100 releases in 90 days, too noisy), Chroma (none since 2026-05), Airbyte (none since 2025-10).

Spark publishes no GitHub releases, only tags, and a final tag points at its last rc commit. The maintainer chose tag-based releases now over news only: a repo with `releases: tags` reads its stable tags and dates each the day a run first sees it (`src/core/tag-releases.ts`). DataFusion, Flink, pgvector and sqlglot are tags-only too, so they could be tracked the same way later.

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

Built on 2026-12-12, next to milestone 1, and merged after it: Data Stack starts on milestone 1's sources (the added feeds, Spark and Arrow, the Dev.to and Lobste.rs data tags).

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

## Milestone 3: the Jev lab, AI only against data & AI (2026-12-12)

Before the new keep question shipped, `scripts/jev-lab.ts` judged the policy items of seven publication days both ways. The old judgment is the AI-only question over the items the old sources fetch (`pool-before.json`, fetched by the code of `main` at `a2a8129`). The new judgment is the data & AI question over the items the widened sources fetch (`pool.json`, this branch). Both pools were fetched on 2026-12-12, as a first run sees them. The old answers came from the saved production verdicts where the item was at the same stage (140 items), and Jev answered the rest (17 old, 174 new). The new answers for the 35 US items were asked again once the new `reader_profile` was written, since Jev's US impact question reads it; the table holds those. The counts are Jev keeps; watchlisted items are kept whatever Jev says and are counted apart.

| Published  | Old: items | Old: kept | New: items | New: kept | Watchlisted | Kept only new | Kept only old |
| ---------- | ---------- | --------- | ---------- | --------- | ----------- | ------------- | ------------- |
| 2026-12-11 | 30         | 2         | 31         | 4         | 0           | 2             | 0             |
| 2026-12-10 | 35         | 3         | 37         | 7         | 1           | 4             | 0             |
| 2026-12-09 | 26         | 4         | 28         | 7         | 0           | 3             | 0             |
| 2026-12-08 | 24         | 3         | 27         | 8         | 0           | 5             | 0             |
| 2026-12-07 | 26         | 3         | 27         | 5         | 0           | 2             | 0             |
| 2026-12-06 | 3          | 0         | 3          | 0         | 0           | 0             | 0             |
| 2026-12-05 | 7          | 0         | 7          | 0         | 0           | 0             | 0             |
| **7 days** | **151**    | **15**    | **160**    | **31**    | **1**       | **16**        | **0**         |

Older stage items in the new pool, still open or recently moved, add 7 more keeps: five Have your say initiatives on the European Health Data Space and NIS2 (2026-11-19 … 12-02) and the internetconsultatie on "Wet verwerking persoonsgegevens COA" (2026-11-30). The old searches did not find them.

So the page keeps about twice as many items: 6 a weekday instead of 3, on these days. No item the old judgment kept is lost. Under the old reader profile one was: a Politico US piece on Nvidia and Microsoft lobbying against open-weight AI rules, which sat at the bar (0.53) both times and is kept under the final profile.

A sample of the items only the new judgment keeps:

| Published  | Item                                                                                                                           | Source                   | Relevance |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------ | --------- |
| 2026-12-11 | Frequently asked questions on the implementation of the conformity assessment regime under the Cyber Resilience Act            | European Commission      | 0.74      |
| 2026-12-10 | Burgers krijgen vaak geen antwoord op verzoek inzage, klaagt AP                                                                | Binnenlands Bestuur      | 0.62      |
| 2026-12-10 | Unanimous Supreme Court Adopts Broad Reading of VPPA "Consumer" in Salazar v. Paramount Global                                 | Covington Inside Privacy | 0.66      |
| 2026-12-10 | Motie van het lid Dassen over digitale soevereiniteit voor het ICC door volledig gebruik van Europese digitale dienstverleners | Tweede Kamer             | 0.56      |
| 2026-12-09 | Hawley introduces AI data center moratorium bill                                                                               | Politico US              | 0.59      |
| 2026-12-09 | European Health Data Space – common specifications for the harmonised software components of EHR systems                       | Have your say            | 0.74      |
| 2026-12-08 | Commission designates Amazon's and Microsoft's cloud services under the Digital Markets Act                                    | European Commission      | 0.87      |
| 2026-12-08 | Motie van het lid Martens-America over de persoonsgegevens van winkeldieven                                                    | Tweede Kamer             | 0.53      |
| 2026-12-07 | US encryption push unnerves Europe's cybersecurity apparatus                                                                   | Politico Europe          | 0.61      |
| 2026-11-24 | Common incident reporting templates under the NIS2 Directive                                                                   | Have your say            | 0.75      |

Limits of the comparison:

- Congress.gov, Regulations.gov and Open States were not fetched: the local run had no `USA_GOV_API_KEY` or `PLURAL_API_KEY`. The US counts are the Federal Register and the US news feeds only.
- After the lab, two source changes removed noise it showed: the Federal Register's routine Privacy Act and information-collection notices now need an AI term (three entered the new pool; Jev dropped each), and EUR-Lex no longer searches "cybersecurity" (it brought in ENISA's annual accounts, which Jev dropped). Neither changes a keep above.
- Jev answered once per item; the saved old answers are from the production runs of the days before, sometimes from an earlier Jev model.

### The first production run

Verdicts saved under the old question are kept by a rule in the code (`fromLegacyVerdicts`, `src/policy/relevance.ts`): an old on-topic answer still holds, since AI policy is inside the new scope, and an old off-topic answer is dropped so the item is asked again. On 2026-12-12, 848 of the 972 saved verdicts were off-topic; 117 of those items were still in the sources, so the first run asks about 117 items once on top of its new ones.

### T-158: AI Policy items near the keep bar

The four items of the 2026-11-10 review (`../digest-review-2026-11-10/issues/10-fetched-but-not-shown.md`) stay dropped under the new question, see that ticket. Decision (maintainer, 2026-12-12): no fill rule. A jurisdiction with no kept item stays empty. On the seven lab days, a fill rule would have added mostly US notices Jev judged of no effect outside the US, an off-topic EU proposal and a Dutch education paper.

## Milestone 4: Trends' data half (M-25, built 2026-12-12)

### The data radar: one measured week

Measured on 2026-12-12 by `data-radar-measure.ts` (live GitHub search, no LLM): 23 candidate data topics, the repos pushed in the last 7 days with 300+ stars and those created in the last 14 days with 25+, each with its stars gained in the last 7 days from the history API (as `fetchMissingGains` asks it). Every repo is in `data-radar-week.json`.

| Established repos (not created in 14 days) | Repos | Gain median | p75 | p90 | Gained 50+ | Gained 100+ |
| ------------------------------------------ | ----- | ----------- | --- | --- | ---------- | ----------- |
| 300+ stars                                 | 313   | 4           | 12  | 44  | 31         | 14          |
| 500+ stars                                 | 265   | 5           | 16  | 56  | 31         | 14          |
| 1,000+ stars                               | 214   | 7           | 20  | 70  | 30         | 13          |

New repos (created in the last 14 days): 4 with 25+ stars, 3 with 50+, 1 with 100+ (contrastdata/lakeserve, 159), none with 250+.

**Thresholds chosen.** `MIN_STARS` (1,000) is kept for the data tables: 500 would add 51 repos and one of them gained 50+. The data half has no list of new repos like the agents' Radar: at `NEW_REPO_MIN_STARS` (500) the week had none. So the data topics run the pushed query only, and a new data repo with 1,000+ stars shows in its category table (`isCategoryRepo`).

**Topics chosen** (`DATA_SEARCH_TOPICS`, each with its reason in the code): each adds at least three repos with 1,000+ stars that no topic before it found. Left out: `elt`, `data-orchestration`, `data-lake`, `data-warehouse`, `data-integration`, `data-governance`, `data-catalog` (1) and `data-lineage` (2). The broad topics (`data-engineering`, `big-data`) come last and bring courses and apps tagged with a data tool, which Jev puts out of scope.

**Categories.** The data tables are categories of the same Jev question as the agent tables, so each repo is asked once: `data_pipelines`, `data_engines`, `data_lakehouse`, `data_streaming`, `data_governance`, `other_data` (`DATA_CATEGORIES`). A data repo never goes on the Radar (`onRadar`). "A vector database" left the out-of-scope examples: a database is a data tool, also when it serves AI.

**Saved verdicts.** A verdict saved before the data choices keeps its answer when it named an agent category; an out-of-scope one is asked again once, since a data tool was out of scope then (`withDataChoices`, `src/trending/classify.ts`). On 2026-12-12 that was 191 of the 1,039 saved verdicts, asked only when the item comes back.

### The local run, 2026-12-12

`trends-data-run.ts` ran the weekly ranking (`fetchTrendingData("weekly")`) with live Jev and saved nothing under `digests/`. The data topics found 205 repos no agent topic had found; Jev answered 269 of 269 new items, the history API took 390 calls (no star-history point from a week back locally; in production, the agent repos have one), and every data table filled its 8 rows (`trends-data-run.md`). Most rows are the tools the data pages follow (Airflow, Kestra, Airbyte, DuckDB, ClickHouse, Polars, Spark, DataFusion, Delta, Hudi, Flink, RisingWave, OpenMetadata, DataHub, Great Expectations, Unity Catalog, Superset).

Doubtful rows on that run were a finance terminal, an IoT platform, a stock data lake and a few apps. The out-of-scope examples then got "an application for one field, such as a trading or IoT platform" and "a dataset or a data set collection". Asked again (`classify-check.ts`), Jev put FinceptTerminal, ThingsBoard, a stock panel, the Data Engineering Zoomcamp course and MediaPipe out of scope, and kept all 11 control tools. Still in: CNEquity (a stock data lake, as `data_lakehouse`), PostHog, FiftyOne and GeoLibre (`other_data`).

### Research: cs.DB on equal terms

**Volume, measured before it was added** (the arXiv API, 2026-12-12): from 2026-11-10 to 12-09, cs.DB had 222 papers, 7.4 a day (8.8 on weekdays, 14 at most). 5.0 a day are not cross-listed in cs.AI, cs.CL or cs.LG, so cs.DB adds about five papers a day to a pool of several hundred, all in its first page (noted at `CATEGORIES`, `src/sources/arxiv.ts`).

**The ranking question had an AI-only framing.** Topic fit was `about_llms` (half the weight), so a paper not about LLMs scored at most 0.5 and could never outrank one about LLMs. Now each AI-specific question has a data counterpart at the same weight: `about_data_systems` (score) for `about_llms`, `about_data_engineering` for `about_agents_or_code`, `widely_used_data_systems` for `widely_used_models`. The relevance is the higher of the two halves, plus the shared answers (training-free technique, code released), less the domain penalty (`relevanceOf`). `works_without_training` now reads "existing models or systems", with a query optimization as an example. `domain_application` already excluded data engineering.

**The check, 2026-12-12** (`arxiv-equal-terms.ts`, live Jev, nothing saved). arXiv answered 429 to this machine after the measurement, so the pool was put together from what was saved: the 15 AI papers the research state kept for 2026-12-11 (the daily ranking's top) and the 25 cs.DB papers submitted 2026-12-07 to 12-10. The cs.DB papers rank among the AI ones: 2 of the top 2, 4 of the top 10, 9 of the top 20. A storage paper with no LLM in it (HESTIA, `about_llms` 0) is 9th at 0.762, against 0.811 for the best AI paper. Off-topic cs.DB papers (protein clustering, a privacy theory) fall to the bottom, from 0.10 to 0.45. Some data papers that rank high are also about LLMs (SWAN-AISQL, LLM data agents): they score on the data half, not twice.

### Candidates and the prose: the second local run, 2026-12-12

`trends-data-run.ts` ranked once more (Jev answered every new item, 382 history-API calls, none failed), then composed a second week over the same fetch, with the first pass's rows as last week's page and their gains as star-history points (other rows gain 0, so no further calls). The page is `trends-data-run.md`, and the writer's answer and the facts it was given are in `trends-data-run.prose.md`.

- **Candidates to track** (T-218): 82 🔥 rows, 48 of them data. 39 of those are in no `config.yml` section and are listed under `data_stack.repos` (Kestra, Airbyte, ClickHouse, DataFusion, Flink, RisingWave, lakeFS, Great Expectations, Superset and others); tracked ones such as Airflow and DuckDB are left out. Nearly every row is 🔥 because the "last week" was the same fetch: a real second Monday lists far fewer.
- **Highlights and Signals** (T-220): one prose call by the writer (Claude Opus, as on Mondays) over the page and `trendsFacts`. One of the three Highlights is a data row (ArcticDB, the largest relative gain across the data tables), and the Signals give the agent tables' and the data tables' gain leaders apart (DuckDB +274, ArcticDB +9.7%). No fact or Signal compared an agent repo with a data repo.
- **Size**: the Data tools section is about 10 KB with descriptions as summaries. The Trends pages of 2026-11-16 to 12-10 were 31 to 34 KB, so a page with both halves is about 41 to 44 KB, under GitHub's 65,536-character issue limit (a longer body is cut with a notice, `src/core/github.ts`).

## Milestone 5: the front door (M-26, built 2026-12-12)

- **Reading order.** `REPORTS` (`src/core/strings.ts`) reads Data Platforms, Data Stack, AI Agents, AI Models & Labs, Data & AI Policy, Weekly Diff, Trends. The report bar, the web UI's page list, the Overview, Telegram and `llms.txt` follow it; the Teams card carries the two data pages, in that order.
- **Copy.** README, `docs/`, GLOSSARY, AGENTS.md and the site description present data and AI as equal halves for data & AI practitioners.
- **Images.** `site/banner.png` and `site/og-image.png` have SVG sources in `scripts/brand/`, rendered by `scripts/render-brand.sh`. The banner's hunk reads "+ Data platforms, data stack, + AI agents and models, + Data & AI policy: EU, NL, US, − the noise".
- **Prompts.** Spotted's `policy` topic is data and AI law (a privacy fine or ruling, a court case on AI or data), and `other`'s examples name data as well as AI ("a story only loosely about data or AI"). The community-story summaries and the Weekly Diff writer address data and AI practitioners, and the writer is told neither half is the default subject. The writer's change is not measured by the Weekly Diff lab (`.scratch/weekly-diff/`).

### The routing check, 2026-12-12

`.scratch/data-and-ai/spotted-routing-check.ts` routed every story of the saved Spotted verdicts (1,048, decided 2026-11-04 to 12-12) twice with live Jev and an empty cache: once with the topic question before the change and once after. 368 stories still had their description in the Spotted log; the rest went as titles only, the same in both runs.

| Topic          | Page   |      Before |       After |
| -------------- | ------ | ----------: | ----------: |
| agents         | agents | 220 (21.0%) | 217 (20.7%) |
| models         | models | 218 (20.8%) | 219 (20.9%) |
| research       | models |   82 (7.8%) |   79 (7.5%) |
| data_platforms | data   |    2 (0.2%) |    2 (0.2%) |
| data_stack     | stack  |   47 (4.5%) |   47 (4.5%) |
| policy         | none   |   64 (6.1%) |   69 (6.6%) |
| other          | none   | 415 (39.6%) | 415 (39.6%) |

20 stories (1.9%) changed topic. No story left or joined a data topic. Policy gained 5, among them "Character.ai Bankruptcy Auctions 21M Users' Private Conversations" and a court case. The other moves are between the AI topics and `other` both ways, on stories that sit between two topics ("Foundation Models framework", agents to models); Jev's own run-to-run variation on the same question was not measured.

A first draft added "a security incident or engineering post that names a tool in passing" to `other`'s examples, after the seven such stories of the M-23 check. It moved 42 stories, 19 of them off the AI pages, AI-tool security events among them ("Fireworks AI Hacked", "FBI says Artex AI open-source hacking tool used to breach networks"), which belong on their page with the 🔓 mark. It was dropped. Saved verdicts are not asked again: the question applies to new stories.

## Milestone 6: the page-id migration (M-27, built 2026-12-12)

- **The switch.** From 2026-12-13, the first run after the merge, the pages are written as `data-platforms.md`, `policy.md`, `trends.md` and `weekly.md`. `ai-agents`, `ai-models` and `data-stack` keep their ids. The issue labels and the page names do not change, so issue retention, Telegram and Teams see the same pages.
- **The archive.** The days before 2026-12-13 keep their files, `highlights.json` keys and `candidates.json` pages under the old ids; nothing is rewritten. `OLD_REPORT_IDS` (`src/core/strings.ts`) maps each old id to its new one. A reader of an earlier day looks for both file names (`reportFileIds`), and the shown-lines log gets the new ids when it is loaded, so the first save after the switch writes only new ids.
- **Old links.** manifest.json carries `aliases`. The web UI reads an old id in `#<date>/<id>` as the new one on any day, `feeds/<old id>.xml` and `latest/<old id>.md` are written beside the new names, and the MCP server takes either id as a report type.

### The switch-day replay, 2026-12-12

The day 2026-12-10 (a weekly run, so all four renamed pages) was replayed twice from its recording, with the daily workflow's LLM settings: once with the code before the rename (`164b4547`) and once after. Both runs started from the recorded run's state, whose shown-lines log, `candidates.json` and pages carry the old ids, so the run after the rename is a switch day.

| Compared                                                                   | Before the rename                                    | After the rename                                            |
| -------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------- |
| Page files                                                                 | `ai-data`, `ai-policy`, `ai-trends`, `ai-weekly` + 3 | `data-platforms`, `policy`, `trends`, `weekly` + the same 3 |
| Item links on AI Agents, AI Models, Data Platforms, Data Stack, Trends     | 203                                                  | the same 203                                                |
| Links on two daily pages (Data & AI Policy items linked on Data Platforms) | 4                                                    | the same 4                                                  |
| `coming-up.json`, `candidates.json`, `talked-about.json`                   | 6, 303, 6 entries                                    | equal, under the new ids                                    |
| Weekly Diff source (six earlier days under the old file names, and today)  | 363 items                                            | 363 items                                                   |

The rest of the difference is model output. Data & AI Policy shows the same items; its Highlights call had the same prompt (2,588 input tokens) in both runs, and in the run before the rename the model's prose was dropped, so that run has no Policy highlight and 2 fewer links (the links in the prose). The Weekly Diff article links 38 and 33 items of the same source. The Telegram message and the Teams card, built from each run's files, differ only in the ids of their links and the model-written Highlights. No item was lost or shown twice because of the rename.
