<img src="site/banner.png" width="100%" alt="daily diff: what changed overnight in data &amp; AI. A diff hunk: + Data platforms, data stack, + AI agents and models, + Data &amp; AI policy: EU, NL, US, − the noise">

# Daily Diff

[![Daily Diff](https://img.shields.io/github/actions/workflow/status/dboeter/daily-diff/daily-digest.yml?branch=main&style=flat-square&labelColor=151917&label=daily%20run)](https://github.com/dboeter/daily-diff/actions/workflows/daily-digest.yml)
[![Latest digest](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fdboeter.github.io%2Fdaily-diff%2Fmanifest.json&query=%24.dates%5B0%5D.date&label=latest%20digest&style=flat-square&labelColor=151917&color=3A423D)](https://dboeter.github.io/daily-diff/)
[![CI](https://img.shields.io/github/actions/workflow/status/dboeter/daily-diff/ci.yml?branch=main&style=flat-square&labelColor=151917&label=CI)](https://github.com/dboeter/daily-diff/actions/workflows/ci.yml)
[![Deploy](https://img.shields.io/github/actions/workflow/status/dboeter/daily-diff/deploy-site.yml?branch=main&style=flat-square&labelColor=151917&label=deploy)](https://github.com/dboeter/daily-diff/actions/workflows/deploy-site.yml)
[![Web UI](https://img.shields.io/badge/read-web%20UI-3A423D?style=flat-square&labelColor=151917)](https://dboeter.github.io/daily-diff/)
[![RSS](https://img.shields.io/badge/feed-RSS-3A423D?style=flat-square&labelColor=151917&logo=rss&logoColor=DCE3DE)](https://dboeter.github.io/daily-diff/feed.xml)
[![MCP server](https://img.shields.io/badge/MCP-server-3A423D?style=flat-square&labelColor=151917)](docs/reading.md#mcp-server)
[![License: MIT](https://img.shields.io/github/license/dboeter/daily-diff?style=flat-square&labelColor=151917&color=3A423D)](LICENSE)

**Stop checking 50 changelogs, release feeds, blogs, and government registers every morning.**

Daily Diff is an open-source, automated morning briefing for data engineers, analytics engineers, and AI practitioners. Every night it reads primary sources across two equal halves — **data platforms and the open-source data stack** (Databricks, Snowflake, Microsoft Fabric, AWS, BigQuery, dbt, DuckDB, Iceberg, Polars, Airflow, Spark) and **AI coding agents and models** (Claude Code, Codex, OpenCode, Anthropic, OpenAI, Google DeepMind, Meta AI, OpenRouter) — alongside **EU, Dutch, and US data & AI regulation** (AI Act, Data Act, GDPR, NIS2, CRA).

Each morning you get one short **morning edition** with breaking changes, deprecations, deadlines, and security alerts surfaced first, backed by focused topic pages and two Monday weekly reports. No newsletter bloat, no recycled hype, and no repeated news across sources.

**[Read today's digest →](https://dboeter.github.io/daily-diff)** · **[Subscribe via RSS](https://dboeter.github.io/daily-diff/feed.xml)** · **[Connect the MCP server](docs/reading.md#mcp-server)**

## Why it exists

I'm a Dutch data engineer. My daily work runs on cloud data platforms and open-source data tools, and more of it intersects with AI every month: coding agents, frontier and open-weight models, and the rules governing data and AI across the EU, the Netherlands, and the US.

Staying current usually means choosing between opening dozens of release-note tabs or skimming noisy newsletters that repeat the same headline three days in a row. A `diff` shows what changed and leaves the rest alone. Daily Diff works the same way: it checks primary sources overnight, filters out repeats, flags what requires action, and gives you a quiet page on a quiet day.

## What you get

Every morning opens on the **Overview**, which brings urgent alerts, the short morning edition, and upcoming 7-day and 30-day deadlines into one scannable view — with direct links straight to the matching entry on each full topic page.

| Page             | Cadence | What it covers                                                                                                               |
| ---------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Morning edition  | daily   | One short cross-topic briefing: **Needs attention**, **Data**, **AI**, **Policy**, and **Coming up**, linking to full pages  |
| Data Platforms   | daily   | Databricks, Snowflake, Azure / Fabric, AWS and GCP: vendor changes that need action, release notes and vendor open-source repos |
| Data Stack       | daily   | Releases, hot issues and news of the open-source data stack, plus curated posts from engineering blogs and newsletters       |
| AI Agents        | daily   | Stable releases, hot issues and community news for tracked AI coding agents and agent tooling                                |
| AI Models & Labs | daily   | New posts from Anthropic, OpenAI, Google DeepMind and Meta AI, newly listed models and stealth models on OpenRouter          |
| Data & AI Policy | daily   | New data and AI legislation, regulation and guidance in the EU, the Netherlands and the US, with stages and deadlines        |
| Weekly Diff      | Mondays | One synthesis article on what changed during the week and what it means, with interpretation clearly set in italics          |
| Trends           | Mondays | What is rising across data and AI: GitHub radars, OpenRouter token rankings, Hugging Face models, arXiv papers and Signals   |

The web UI also groups the day's pages by domain (`Data`, `AI`, `Policy`) with new-update counts, marks confirmed security alerts and imminent deadlines, links each Highlight directly to its entry (`#<date>/<page>/<entry>`), and lists the day's best off-page discussions under **Also talked about** and **Policy talk**. See [Reports and sources](docs/reports.md) for the full breakdown.

## What makes it different

**Editorial selection separated from writing.** For the morning edition, a dedicated editorial pass selects and groups stories across all topic pages, verifies action-alert quotes against the source report, and passes only the chosen sources to the writing pass. If the writer cannot produce a grounded edition, readers automatically fall back to page highlights. See the [editorial policy and offline evaluation](docs/editorial.md).

**Breaking changes, deadlines, and security alerts surface first.** Vendor deprecations and retirements with end dates land in **Action required** and **Needs attention**. Severe security and privacy events trigger a `🚨` **security banner** at the top of every page, while individual security stories carry `🔓` and explicitly flag claims not backed by a vendor, researcher, or the press.

**Tracked first, then Spotted.** Daily pages start with primary sources followed by name: stable releases (filtering out nightly/rc churn), hot issues with real human engagement, official vendor changelogs, lab posts, and legislative registers. Data Platforms, Data Stack, AI Agents, and AI Models & Labs then add **Spotted** — high-signal stories from Hacker News, Lobste.rs, and Dev.to routed by topic.

**Every event is news once.** A cross-source same-event check drops repeats across today's pages and the last two published days. Primary sources win over hot issues and community threads, kept items link back to dropped coverage (*"also on Hacker News"*), and a bill, vendor change, or story returns only when it reaches a new stage or adds a real development.

**Code owns the facts, models write the prose.** Code decides what is new and renders every table, date, star count, and legal stage straight from its source. Language models write the summaries, Highlights, and briefings. Interpretation stays isolated to two clearly marked places: italicized sentences in the Monday **Weekly Diff** article and the **Signals** section of **Trends**.

**Auditable, replayable, and safe to publish.** Every relevance verdict, editorial plan, and model call is saved beside the day's reports, and runs can be replayed offline for debugging or prompt evaluation. A health gate checks model output before publishing: on a bad night yesterday's digest stays live, and the day can be re-run cleanly.

**Plain Markdown, open archive, zero lock-in.** Every digest is committed as plain Markdown and JSON in this repository. Runs execute on GitHub Actions (using an open-weight model for daily prose and Claude Opus for the Monday analytical pages) and publish straight to GitHub Pages, GitHub Issues, RSS, `llms.txt`, an HTTP MCP server, Telegram, and Microsoft Teams.

## Quickstart

### Read it where you work

- **Web UI**: [dboeter.github.io/daily-diff](https://dboeter.github.io/daily-diff) (dark and light themes, full-text search, shareable entry permalinks)
- **RSS**: [feed.xml](https://dboeter.github.io/daily-diff/feed.xml) for morning editions and weekly reports, or one per-topic feed under `feeds/<id>.xml`
- **Plain Markdown & `llms.txt`**: fetch [latest/daily.md](https://dboeter.github.io/daily-diff/latest/daily.md) for the morning edition, `latest/<id>.md` for any topic page (e.g. [latest/data-platforms.md](https://dboeter.github.io/daily-diff/latest/data-platforms.md)), JSON feeds (`highlights.json`, `coming-up.json`, `daily.json`), or [llms.txt](https://dboeter.github.io/daily-diff/llms.txt) for AI clients
- **MCP server** (Claude Code, Claude Desktop, Cursor, or any HTTP MCP client — exposes `list_reports`, `get_latest`, `get_report`, and `search`):

  ```bash
  claude mcp add --transport http daily-diff https://daily-diff-mcp.dboeter.workers.dev
  ```

- **GitHub Issues, Telegram & Microsoft Teams**: published automatically on every run; see [Reading the digest](docs/reading.md) for feed URLs and notification setup.

### Run or fork your own

Daily Diff is designed to be forked and customized for your own stack, team, or domain. You need Node.js 22 and pnpm.

```bash
git clone https://github.com/dboeter/daily-diff.git
cd daily-diff
pnpm install
export GITHUB_TOKEN=ghp_xxxxx
export ANTHROPIC_API_KEY=sk-ant-xxxxx   # or OpenAI, OpenRouter, DeepSeek, Qwen, GitHub Copilot, OpenCode Go
pnpm start
```

The run writes today's reports under `digests/` and updates the state files there; [`CONTRIBUTING.md`](CONTRIBUTING.md#set-up) has the commands to reset a local run. Edit `config.yml` to change tracked repositories, vendor feeds, engineering blogs, policy watchlists, and compliance calendars, then run `pnpm readme` to sync the tables below. See [Configuration and running](docs/configuration.md) for all 7 LLM providers, optional API keys, and GitHub Actions scheduling.

## What it tracks

Daily Diff monitors **43 GitHub repositories**, **7 cloud & data platform changelog feeds**, **15 engineering blogs & newsletters**, **4 frontier AI labs**, **EU / Dutch / US legislative & regulatory registers**, **arXiv** (`cs.AI`, `cs.CL`, `cs.LG`, `cs.DB`), **OpenRouter**, **Hugging Face**, **npm**, and **3 developer communities** (Hacker News, Lobste.rs, Dev.to).

- **Cloud & data platforms**: Azure Databricks, Snowflake (release notes & behavior-change bundles), Microsoft Fabric, Azure data & analytics updates, AWS What's New (analytics, Redshift, Athena, Glue, EMR, MSK, Lake Formation), and Google BigQuery
- **Engineering blogs & newsletters**: DuckDB, Polars, Apache Airflow, dbt Developer & dbt Labs, dltHub, Dagster, Confluent, OpenMetadata, Apache DataFusion, Apache Hudi, Snowflake on Medium, Postgres Weekly, Jack Vanlightly, and Andy Pavlo
- **AI labs & model hubs**: Anthropic, OpenAI, Google DeepMind, and Meta AI announcements; OpenRouter new models, stealth models, and token usage rankings; Hugging Face trending models; arXiv AI and database research
- **Data & AI policy**: EU (European Commission, EDPB, EUR-Lex, European Parliament, Have your say), Netherlands (Tweede Kamer, KOOP, Internetconsultatie, Autoriteit Persoonsgegevens, Rijksoverheid, RDI, Digitale Overheid), US (Federal Register, Regulations.gov, Congress.gov, Open States), plus 6 policy news outlets

The named GitHub projects live in `config.yml`, and pull requests proposing new projects or sources are welcome.

<details>
<summary>Data Platforms (Databricks, Snowflake) and Data Stack (the open-source data stack) — 28 repos</summary>

<!-- tracked:databricks -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Databricks**: Databricks and the open-source projects Databricks maintains (Delta Lake, Unity Catalog, MLflow, its CLI, Terraform provider and dbt adapter).

| Project                           | Repository                                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Delta Lake                        | [delta-io/delta](https://github.com/delta-io/delta)                                                     |
| delta-rs                          | [delta-io/delta-rs](https://github.com/delta-io/delta-rs)                                               |
| Unity Catalog                     | [unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog)                               |
| MLflow                            | [mlflow/mlflow](https://github.com/mlflow/mlflow)                                                       |
| Databricks CLI                    | [databricks/cli](https://github.com/databricks/cli)                                                     |
| dbt-databricks                    | [databricks/dbt-databricks](https://github.com/databricks/dbt-databricks)                               |
| Terraform provider for Databricks | [databricks/terraform-provider-databricks](https://github.com/databricks/terraform-provider-databricks) |

<!-- /tracked:databricks -->

<!-- tracked:snowflake -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Snowflake**: Snowflake's open-source clients, its Terraform provider and the Apache Polaris catalog Snowflake maintains.

| Project                          | Repository                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Snowpark Python                  | [snowflakedb/snowpark-python](https://github.com/snowflakedb/snowpark-python)                           |
| Snowflake Connector for Python   | [snowflakedb/snowflake-connector-python](https://github.com/snowflakedb/snowflake-connector-python)     |
| Apache Polaris                   | [apache/polaris](https://github.com/apache/polaris)                                                     |
| Terraform provider for Snowflake | [snowflakedb/terraform-provider-snowflake](https://github.com/snowflakedb/terraform-provider-snowflake) |

<!-- /tracked:snowflake -->

<!-- tracked:data_stack -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Open-source data stack**: open-source data engineering tools — transformation, orchestration, ingestion, table formats, query engines, data quality, lineage and metadata catalogs.

| Project            | Repository                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------- |
| dbt Core           | [dbt-labs/dbt](https://github.com/dbt-labs/dbt)                                                   |
| SQLMesh            | [SQLMesh/sqlmesh](https://github.com/SQLMesh/sqlmesh)                                             |
| Apache Airflow     | [apache/airflow](https://github.com/apache/airflow)                                               |
| Dagster            | [dagster-io/dagster](https://github.com/dagster-io/dagster)                                       |
| Prefect            | [PrefectHQ/prefect](https://github.com/PrefectHQ/prefect)                                         |
| dlt                | [dlt-hub/dlt](https://github.com/dlt-hub/dlt)                                                     |
| Apache Iceberg     | [apache/iceberg](https://github.com/apache/iceberg)                                               |
| PyIceberg          | [apache/iceberg-python](https://github.com/apache/iceberg-python)                                 |
| DuckDB             | [duckdb/duckdb](https://github.com/duckdb/duckdb)                                                 |
| Polars             | [pola-rs/polars](https://github.com/pola-rs/polars)                                               |
| Trino              | [trinodb/trino](https://github.com/trinodb/trino)                                                 |
| Apache Spark       | [apache/spark](https://github.com/apache/spark)                                                   |
| Apache Arrow       | [apache/arrow](https://github.com/apache/arrow)                                                   |
| Great Expectations | [great-expectations/great_expectations](https://github.com/great-expectations/great_expectations) |
| Soda Core          | [sodadata/soda-core](https://github.com/sodadata/soda-core)                                       |
| OpenLineage        | [OpenLineage/OpenLineage](https://github.com/OpenLineage/OpenLineage)                             |
| OpenMetadata       | [open-metadata/OpenMetadata](https://github.com/open-metadata/OpenMetadata)                       |

<!-- /tracked:data_stack -->

</details>

<details>
<summary>AI agents and agent tooling — 15 repos</summary>

<!-- tracked:agents -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Coding agents & assistants**: AI coding agents and personal AI assistants.

| Project          | Repository                                                                      |
| ---------------- | ------------------------------------------------------------------------------- |
| Claude Code      | [anthropics/claude-code](https://github.com/anthropics/claude-code)             |
| OpenAI Codex     | [openai/codex](https://github.com/openai/codex)                                 |
| Gemini CLI       | [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli)         |
| Kilo Code        | [Kilo-Org/kilocode](https://github.com/Kilo-Org/kilocode)                       |
| OpenCode         | [anomalyco/opencode](https://github.com/anomalyco/opencode)                     |
| Pi               | [earendil-works/pi](https://github.com/earendil-works/pi)                       |
| Oh My Pi         | [can1357/oh-my-pi](https://github.com/can1357/oh-my-pi)                         |
| jcode            | [1jehuang/jcode](https://github.com/1jehuang/jcode)                             |
| Cline            | [cline/cline](https://github.com/cline/cline)                                   |
| Command Code     | [CommandCodeAI/command-code](https://github.com/CommandCodeAI/command-code)     |
| DeepSeek Harness | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) |
| Hermes Agent     | [nousresearch/hermes-agent](https://github.com/nousresearch/hermes-agent)       |

<!-- /tracked:agents -->

<!-- tracked:infra -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Agent tooling**: AI agent tooling — agent sandboxes, terminal session multiplexers and context-management tools.

| Project   | Repository                                                    |
| --------- | ------------------------------------------------------------- |
| OpenShell | [NVIDIA/OpenShell](https://github.com/NVIDIA/OpenShell)       |
| herdr     | [herdrdev/herdr](https://github.com/herdrdev/herdr)           |
| Conductor | [microsoft/conductor](https://github.com/microsoft/conductor) |

<!-- /tracked:infra -->

</details>

## Documentation

- [Reports and sources](docs/reports.md): every page, how a project is covered, the data sources, and the archive
- [Reading the digest](docs/reading.md): web UI, RSS, `llms.txt`, MCP server, Telegram, and Teams
- [Editing the morning edition](docs/editorial.md): editorial priorities, action-alert validation, and offline evaluation
- [Configuration and running](docs/configuration.md): `config.yml`, secrets, LLM providers, local runs, and the schedule
- [`AGENTS.md`](AGENTS.md): the pipeline, verdict caches, state files, and architectural decisions
- [`GLOSSARY.md`](GLOSSARY.md): the project's domain terminology
- [`CODING_STANDARDS.md`](CODING_STANDARDS.md): how the code is written

## Contributing

Contributions are welcome: a project worth tracking, a changelog or blog feed the digest should read, or a bug fix. Daily Diff has one maintainer, so a short pull request with a clear reason is the easiest to review. [`CONTRIBUTING.md`](CONTRIBUTING.md) has the setup and checks. Everyone who takes part follows the [code of conduct](CODE_OF_CONDUCT.md), and security issues go through the [security policy](SECURITY.md).

## License

[MIT](LICENSE)

---

<sub>**Keywords:** data engineering digest, modern data stack, data platforms, Databricks, Snowflake, Microsoft Fabric, AWS analytics, Google BigQuery, Apache Iceberg, Delta Lake, DuckDB, Polars, dbt, Apache Airflow, Apache Spark, AI coding agents, Claude Code, OpenAI Codex, Gemini CLI, LLM news, OpenRouter, Hugging Face, arXiv, EU AI Act, Data Act, GDPR, NIS2, Cyber Resilience Act, AI policy, data governance, changelog aggregator, RSS, llms.txt, MCP server, Model Context Protocol, GitHub Actions</sub>
