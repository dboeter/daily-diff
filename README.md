<img src="site/banner.png" width="100%" alt="daily diff: what changed overnight in data &amp; AI. A diff hunk: + Data platforms, data stack, + AI agents and models, + Data & AI policy: EU, NL, US, − the noise">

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

Daily Diff is an open-source morning briefing for data & AI practitioners. Every night it reads primary sources across two equal halves — **data platforms and the open-source data stack** (Databricks, Snowflake, Fabric, AWS, BigQuery, dbt, DuckDB, Iceberg, Polars, Airflow, Spark) and **AI coding agents and models** (Claude Code, Codex, OpenCode, Anthropic, OpenAI, Google DeepMind, Meta AI, OpenRouter) — plus **EU, Dutch, and US data & AI regulation** (AI Act, Data Act, GDPR, NIS2, CRA). Each morning gives you a short **morning edition**, focused topic pages, and two Monday weekly reports.

**[Read today's digest →](https://dboeter.github.io/daily-diff)** · **[Subscribe via RSS](https://dboeter.github.io/daily-diff/feed.xml)** · **[Connect the MCP server](docs/reading.md#mcp-server)**

## Why it exists

I'm a Dutch data engineer working on cloud data platforms and open-source data tools, increasingly alongside AI coding agents and models. Keeping up usually means dozens of release-note tabs or noisy newsletters repeating yesterday's headline. A `diff` shows what changed and leaves the rest alone: Daily Diff checks primary sources overnight, filters repeats, flags what needs action, and stays quiet on quiet days.

## What you get

The **Overview** opens each day with any active security banner and the morning edition when available: paragraphs link to matching entries on each topic page, **Coming up** sits beside it, and **Full coverage** lists the day's pages above **Also talked about**. Without an article, it groups each page's highlights by domain.

| Page             | Cadence | What it covers |
| ---------------- | ------- | -------------- |
| Morning edition  | daily   | Short cross-topic briefing: **Needs attention**, **Data**, **AI**, **Policy**, **Coming up**, linking to full pages |
| Data Platforms   | daily   | Databricks, Snowflake, Azure / Fabric, AWS & GCP: Action required, vendor release notes, vendor repo releases, platform news |
| Data Stack       | daily   | Releases, hot issues and news of the open-source data stack, Releases this week, engineering blog and newsletter posts |
| AI Agents        | daily   | Releases, hot issues and community news for tracked coding agents and agent tooling |
| AI Models & Labs | daily   | Anthropic, OpenAI, Google DeepMind and Meta AI posts, New on OpenRouter, stealth models |
| Data & AI Policy | daily   | Data and AI legislation, regulation and guidance in the EU, NL and US, with stages and deadlines |
| Weekly Diff      | Mondays | One synthesis article on the week, interpretation in italics |
| Trends           | Mondays | Rising data and agent tools, OpenRouter token rankings, Hugging Face models, arXiv papers, Signals |

The web UI groups pages by `Data`, `AI` and `Policy` with update counts, marks confirmed security alerts and imminent deadlines, deep-links each Highlight to its entry (`#<date>/<page>/<entry>`), and lists **Also talked about** and **Policy talk**. See [Reports and sources](docs/reports.md).

## What makes it different

- **Editorial pass, then writing.** A separate pass selects and groups stories, verifies Needs attention quotes, and passes only chosen sources to the writer. A failed edition falls back to page highlights.
- **Urgent first.** Deprecations with end dates go to **Action required** and **Needs attention**. Severe security events raise a `🚨` banner on every page; individual stories carry `🔓` and flag unconfirmed claims.
- **Tracked first, then Spotted.** Primary sources (stable releases, hot issues, vendor changelogs, lab posts, registers) lead; Spotted adds routed Hacker News, Lobste.rs and Dev.to stories.
- **Every event once.** A same-event check drops repeats against today's lines and the last two published days; kept lines link dropped coverage as *"also on Hacker News"*.
- **Code owns facts, models write prose.** Tables, dates, stars and legal stages are code-rendered; models write summaries, Highlights and briefings. Interpretation is limited to Weekly Diff italics; Trends Signals conclude only what their figures prove.
- **Auditable and safe.** Verdicts, plans and LLM calls are saved; runs replay offline. A health gate blocks publishing on provider failure.
- **Plain Markdown, open archive.** Everything is committed under `digests/` and published to GitHub Pages, Issues, RSS, `llms.txt`, an MCP server, Telegram and Teams. Runs use DeepSeek V4.1 Flash on OpenCode Go for daily prose and Claude Opus for Monday analysis.

## Quickstart

### Read it where you work

- **Web UI**: [dboeter.github.io/daily-diff](https://dboeter.github.io/daily-diff) (dark/light themes, full-text search, entry links)
- **RSS**: [feed.xml](https://dboeter.github.io/daily-diff/feed.xml) or per-report feeds under `feeds/<id>.xml`
- **Markdown**: [latest/daily.md](https://dboeter.github.io/daily-diff/latest/daily.md), `latest/<id>.md`, or [llms.txt](https://dboeter.github.io/daily-diff/llms.txt)
- **MCP server** (`list_reports`, `get_latest`, `get_report`, `search`):

  ```bash
  claude mcp add --transport http daily-diff https://daily-diff-mcp.dboeter.workers.dev
  ```

- **GitHub Issues, Telegram & Teams**: published automatically; see [Reading the digest](docs/reading.md).

### Run or fork your own

Needs Node.js 22 and pnpm.

```bash
git clone https://github.com/dboeter/daily-diff.git
cd daily-diff
pnpm install
export GITHUB_TOKEN=ghp_xxxxx
export ANTHROPIC_API_KEY=sk-ant-xxxxx   # or another provider's key
pnpm start
```

A local run writes today's reports and updates state under `digests/`; [CONTRIBUTING.md](CONTRIBUTING.md#set-up) shows how to undo it. Edit `config.yml` to change tracked repos, feeds, watchlists and calendars, then run `pnpm readme`. See [Configuration and running](docs/configuration.md) for providers, keys and scheduling.

## What it tracks

Daily Diff monitors **45 GitHub repositories**, **8 cloud & data platform changelog feeds**, **15 engineering blogs & newsletters**, **4 frontier AI labs**, **EU / Dutch / US registers**, **arXiv** (`cs.AI`, `cs.CL`, `cs.LG`, `cs.DB`), **OpenRouter**, **Hugging Face**, **npm**, and **3 developer communities**.

- **Cloud & data platforms**: Azure Databricks, Snowflake release notes and behavior changes, Microsoft Fabric, Power BI, Azure updates, AWS What's New (analytics), Google BigQuery; GitHub's security advisories for the data tools' packages.
- **Engineering blogs & newsletters**: DuckDB, Polars, Airflow, dbt, dltHub, Dagster, Confluent, OpenMetadata, DataFusion, Hudi, Snowflake on Medium, Postgres Weekly, Jack Vanlightly, Andy Pavlo.
- **AI labs & model hubs**: Anthropic, OpenAI, Google DeepMind, Meta AI; OpenRouter new/stealth models and token rankings; Hugging Face trending; arXiv AI and database research.
- **Data & AI policy**: EU (Commission, EDPB, EUR-Lex, Parliament, Have your say, Court of Justice), Netherlands (Tweede Kamer, KOOP, Internetconsultatie, AP, Rijksoverheid, RDI, Digitale Overheid), US (Federal Register, Regulations.gov, Congress.gov, Open States), plus 8 policy news outlets.

Named GitHub projects live in `config.yml`; pull requests proposing new projects or sources are welcome.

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
<summary>AI agents and agent tooling — 17 repos</summary>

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
| FreeHand         | [microsoft/FreeHand](https://github.com/microsoft/FreeHand)                     |

<!-- /tracked:agents -->

<!-- tracked:agent_tooling -->
<!-- generated from config.yml: edit config.yml, then run pnpm readme -->

**Agent tooling**: AI agent tooling — agent sandboxes, terminal session multiplexers, context-management tools and coding-agent control planes.

| Project   | Repository                                                    |
| --------- | ------------------------------------------------------------- |
| OpenShell | [NVIDIA/OpenShell](https://github.com/NVIDIA/OpenShell)       |
| herdr     | [herdrdev/herdr](https://github.com/herdrdev/herdr)           |
| Conductor | [microsoft/conductor](https://github.com/microsoft/conductor) |
| T3 Code   | [pingdotgg/t3code](https://github.com/pingdotgg/t3code)       |

<!-- /tracked:agent_tooling -->

</details>
## Documentation

- [Reports and sources](docs/reports.md) · [Reading the digest](docs/reading.md) · [Morning edition](docs/editorial.md) · [Configuration and running](docs/configuration.md)
- [AGENTS.md](AGENTS.md) and [docs/agents/](docs/agents/): pipeline, sources, state and conventions
- [GLOSSARY.md](GLOSSARY.md) · [CODING_STANDARDS.md](CODING_STANDARDS.md)

## Contributing

Contributions are welcome: a project worth tracking, a feed to add, or a bug fix. Daily Diff has one maintainer, so a short pull request with a clear reason is easiest to review. [CONTRIBUTING.md](CONTRIBUTING.md) covers setup and checks; everyone follows the [code of conduct](CODE_OF_CONDUCT.md), and security issues go through the [security policy](SECURITY.md).

## License

[MIT](LICENSE)

---

<sub>**Keywords:** data engineering digest, modern data stack, data platforms, Databricks, Snowflake, Microsoft Fabric, AWS analytics, Google BigQuery, Apache Iceberg, Delta Lake, DuckDB, Polars, dbt, Apache Airflow, Apache Spark, AI coding agents, Claude Code, OpenAI Codex, Gemini CLI, LLM news, OpenRouter, Hugging Face, arXiv, EU AI Act, Data Act, GDPR, NIS2, Cyber Resilience Act, AI policy, data governance, changelog aggregator, RSS, llms.txt, MCP server, Model Context Protocol, GitHub Actions</sub>
