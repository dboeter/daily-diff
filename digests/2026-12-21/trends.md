# Trends 2026-12-21

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-21) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-21/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-21/ai-models) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-21/weekly) · **🟫 Trends**

> Agents & tools: 46 | Data tools: 48 | Models: 29 | Papers: 10 | Most discussed: 5 | Sources: GitHub Trending + GitHub Search API + OpenRouter + npm + Hugging Face + arXiv + Hacker News + Lobste.rs + Dev.to | Generated: 2026-12-21 05:18 UTC

---

## Highlights

- [deepseek/deepseek-v4.1-flash-20261214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261214) is #1 in OpenRouter usage on 2026-12-20, a one-day snapshot, with 110.12T tokens, 2.2× #2's tokens. It was not ranked on last week's page. Its Hugging Face release, [deepseek-ai/DeepSeek-V4.1-Flash-1214](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214), is #1 in the Hub's trending order. It is a 763B image-text-to-text model under the MIT license.
- [unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog), an open catalog for multi-modal data and AI assets, gained 722 stars (+20%) in 7 days to reach 4,328. That is the largest absolute and largest relative gain across the 6 data tool category tables.
- [Rethinking Vector Search in Databases with Local Indexes](http://arxiv.org/abs/2612.21906v1) presents DuckIR, which integrates PDX vector indexing deeply into DuckDB with one local index per row group. The authors report efficient ingestion at any scale and resilience to distribution drift. They also report parallelism of all operations and efficient queries that mix database and vector predicates.

---

## Agents & coding tools

### 🚀 Agent & coding tool radar

<details><summary>How to read this</summary>

🆕 tools were created or listed in the last 14 days and appear first. OpenRouter tokens and npm downloads compare with the previous report when available. Ranks are among OpenRouter apps. GitHub growth is stars gained in seven days divided by the starting total.

</details>

| Tool | Last 7 days | Summary |
| :--- | ---: | :--- |
| [pi](https://pi.dev/) | **13.75T** tokens (+46% vs previous week) · week #4 / month #5 | Use a coding agent that is yours alone. |
| [Hermes Agent](https://hermes-agent.nousresearch.com/) | **14.71T** tokens (+17% vs previous week) · week #5 / month #4 | Run a persistent, self-improving agent with cross-session memory, reusable skills, scheduled automations and subagents. |
| [Strix](https://strix.ai/) | **5.13T** tokens (+65% vs previous week) · week #7 / month #9 | Find and validate vulnerabilities in code, APIs and infrastructure, then open fix PRs. |
| [@agimon-ai/po-agent](https://www.npmjs.com/package/@agimon-ai/po-agent) | **25,962** downloads | Build durable agents with sessions, a harness, a DB-agnostic `Storage` contract, in-memory storage and a conformance kit. |
| [Codex](https://openai.com/codex/) | **4.30T** tokens (-1.9% vs previous week) · week #9 / month #7 | Build and ship software with help from an AI coding agent. |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) | **3.46T** tokens · week #10 / month #10 | — |
| [omp](https://omp.sh/) | **3.01T** tokens (+6.9% vs previous week) · week #11 / month #11<br>**448,888** downloads (+9.2% vs previous week) | Run a coding agent CLI with read, bash, edit and write tools plus session management. |
| [goose](https://goose-docs.ai/) | **770.4B** tokens (+135% vs previous week) · week #21 / month #31 | Use an open-source agent on desktop or terminal, or build agents into apps via the Open Intelligence Kit. |
| [Claude Code](https://claude.ai/code) | **15.88T** tokens (-23% vs previous week) · week #3 / month #3 | Plan and execute multi-file codebase changes, run tests and iterate on failures from natural language prompts. |
| [Kilo Code](https://kilocode.ai/) | **7.90T** tokens (+33% vs previous week) · week #6 / month #6 | Ship code with an open-source agent that works across VS Code, JetBrains and CLI. |
| [OpenClaw](https://openclaw.ai/) | **1.79T** tokens (+0.1% vs previous week) · week #13 / month #13 | Connect an agent to messaging apps to run commands, browse, manage files and send emails for you. |
| [OpenHands](https://docs.all-hands.dev/) | **1.33T** tokens · week #15 / month #15 | Delegate coding to an agent that runs commands, browses the web and calls APIs. |

### 🧑💻 Coding agents

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored) | **+1,102** | +12% | 10,012 | Chat, generate images and video, and code with an agent in one local desktop app without Docker. |
| [useagenthq/useagent](https://github.com/useagenthq/useagent) | **+494** | +96% | 1,006 | Deploy self-hostable AI coworkers running Claude Code, Codex or OpenCode in cloud computers that ask before opening PRs. |
| [CodebuffAI/freebuff](https://github.com/CodebuffAI/freebuff) | **+293** | +2% | 14,985 | Code with a free AI agent across desktop, terminal and browser, deploy full-stack apps, and use the Buffy assistant. |
| [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) | **+247** | +3.9% | 6,574 | Make games with AI in one app with a game canvas and bring-your-own-key support. |
| [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host) | **+200** | +4.9% | 4,304 | Coordinate multi-agent coding in a GUI with cross-harness delegation, group chats and cross-machine collaboration. |
| [andrewngcanton-gif/MCP-SuperAssistant-G](https://github.com/andrewngcanton-gif/MCP-SuperAssistant-G) | **+162** | +19% | 1,008 | Turn Gemini Web and Google AI Studio into a local MCP coding agent that edits projects and runs commands. |
| [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante) | **+154** | +6.8% | 2,431 | Run a self-contained agent harness that works like Claude Code or Codex without their dependencies or model constraints. |
| [pulseaiclub/phi](https://github.com/pulseaiclub/phi) | **+54** | +5.3% | 1,074 | Code with a fast agent that supports an rpc plugin, sub-agents, sloppy edits and MCP. |

### 🧰 Agent harnesses & frameworks

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go) | **+14,410** | +27% | 67,627 | Run DeepSeek Harness locally on your phone and use it to remotely control your computer. |
| [microsoft/FreeHand](https://github.com/microsoft/FreeHand) | **+2,263** | +19% | 13,898 | Give frontier models a minimal harness with one bash tool, a ~200-word prompt, self-managed context and cost meters. |
| [langbot-app/LangBot](https://github.com/langbot-app/LangBot) | **+1,952** | +8% | 26,395 | Deploy AI agent bots with workflows, knowledge and plugins across Discord, Slack, Telegram, WeChat, Feishu and more. |
| [chen9965/shift](https://github.com/chen9965/shift) | **+1,391** | — | 1,392 | Run competing patches in parallel, design tests independently and compare diffs in Git worktrees. |
| [1jehuang/jcode](https://github.com/1jehuang/jcode) | **+570** | +2.5% | 23,164 | Run heavy multi-agent development workflows on a high-performance coding agent harness. |
| [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code) | **+380** | +11% | 3,953 | Use MiniMax's coding agent, designed to deliver intelligence under cost and attention constraints. |
| [converge-ai-labs/agent-foundation](https://github.com/converge-ai-labs/agent-foundation) | **+253** | +12% | 2,430 | Build, run and manage AI agents on your own infrastructure with durable execution and a management console. |
| [nanocodexyz/nanocode](https://github.com/nanocodexyz/nanocode) | **+228** | +22% | 1,272 | Run Codex, Claude, Antigravity and Pi from one `nc` binary, or embed the harness in Rust and WASM. |

### 🕸️ Multi-agent & orchestration

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [stablyai/orca](https://github.com/stablyai/orca) | **+19,558** | +11% | 199,764 | Run a fleet of bots like Claude Code, Grok and Codex on your own subscription across desktop, mobile and remote. |
| [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | **+6,707** | +6.7% | 106,824 | Control Claude Code, Codex and more from any computer or phone. |
| [paperclipai/paperclip](https://github.com/paperclipai/paperclip) | **+1,575** | +1.3% | 123,374 | Manage your agents at work with an open-source app. |
| [infinitary-labs/infinitary-apps](https://github.com/infinitary-labs/infinitary-apps) | **+499** | +40% | 1,734 | Work with a crew of AI agents in a desktop studio with iPhone and iPad companion apps. |
| [KettuAI/Kettu](https://github.com/KettuAI/Kettu) | **+468** | +42% | 1,575 | Run Claude Code, Codex, OpenCode, Pi and 40+ other coding agents side by side in one window. |
| [Tencent/LoopForge](https://github.com/Tencent/LoopForge) | **+258** | +3.8% | 6,980 | Orchestrate CodeBuddy, Codex and Claude Code through self-hosted scripted workflows with human approval gates. |
| [flyhero/antumi](https://github.com/flyhero/antumi) | **+90** | +7.1% | 1,350 | Run Claude Code, Codex and Cursor in parallel, track quotas, keep working when they run out, and delegate tasks. |
| [pibotspace/PiBot](https://github.com/pibotspace/PiBot) | **+55** | +5.7% | 1,026 | Run a local-first agent team on your computer that asks before risky actions, with Claude Code and Codex as bots. |

### 🔌 Agent tooling

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [mattpocock/skills](https://github.com/mattpocock/skills) | **+7,773** | +2.2% | 353,995 | Adopt agent skills for real engineers, taken straight from the author's `.agents` directory. |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | **+4,725** | +12% | 43,348 | Keep tool output out of your coding agent's context window using a sandbox and SQLite FTS5 search. |
| [openai/plugins](https://github.com/openai/plugins) | **+3,746** | +43% | 12,485 | Access OpenAI's plugins repository. |
| [google-gemini/gemini-skills](https://github.com/google-gemini/gemini-skills) | **+2,090** | +39% | 7,487 | Add agent skills for working with the Gemini API, SDK and model/agent interactions. |
| [Hithink-Tech-Org/Financial-API](https://github.com/Hithink-Tech-Org/Financial-API) | **+1,710** | +31% | 7,283 | Query official Tonghuashun A-share quotes, financial statements, indices and sectors via API, MCP, CLI or Python. |
| [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | **+1,558** | +9.4% | 18,188 | Edit video locally from coding agents using 41 FFmpeg tools and an MCP server, without cloud services. |
| [allswebtech/hoprig](https://github.com/allswebtech/hoprig) | **+499** | +73% | 1,186 | Set up and maintain Claude Code and OpenCode on any machine, sync projects via GitHub, and manage them from a dashboard. |
| [openartifactsai/open-artifacts](https://github.com/openartifactsai/open-artifacts) | **+210** | +13% | 1,767 | Create and edit slides, designs, whiteboards, sheets and docs as agent-agnostic artifacts saved locally as plain files. |

### 🤖 Other agents

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon) | **+9,491** | +81% | 21,230 | Run an autonomous hacking agent for red team operations. |
| [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) | **+3,706** | +1.4% | 274,949 | Run Nous Research's agent that grows with you. |

---

## Data tools

<details><summary>How to read this</summary>

Open-source projects with at least 1,000 stars. Growth compares stars gained in seven days with the starting total. 🆕 marks projects created in the last 14 days.

</details>

### 🔀 Pipelines & orchestration

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [apache/airflow](https://github.com/apache/airflow) | **+78** | +0.2% | 48,001 | Author, schedule and monitor workflows programmatically. |
| [qiantongtech/qData](https://github.com/qiantongtech/qData) | **+71** | +5.9% | 1,268 | Integrate, develop, model, govern and serve data via APIs on a self-hosted, AI-native data platform. |
| [dagucloud/dagu](https://github.com/dagucloud/dagu) | **+53** | +1.1% | 4,879 | Orchestrate scripts, SSH commands and containers with declarative YAML from a single binary, without a database. |
| [kestra-io/kestra](https://github.com/kestra-io/kestra) | **+48** | +0.2% | 30,557 | Orchestrate event-driven workflows across data, infrastructure, business processes and AI agents with Git-versioned declarative YAML. |
| [slothflowlabs/duckle](https://github.com/slothflowlabs/duckle) | **+37** | +2.3% | 1,625 | Build DuckDB-based ETL/ELT pipelines on a visual canvas, in Python or in SQL, and self-host them anywhere. |
| [PrefectHQ/prefect](https://github.com/PrefectHQ/prefect) | **+34** | +0.1% | 24,361 | Build resilient data pipelines in Python with a workflow orchestration framework. |
| [airbytehq/airbyte](https://github.com/airbytehq/airbyte) | **+28** | +0.1% | 22,557 | Move data from APIs, databases and files to warehouses, lakes and AI applications through ELT pipelines. |
| [datajuicer/data-juicer](https://github.com/datajuicer/data-juicer) | **+24** | +0.3% | 7,346 | Process data for and with foundation models. |

### 🗄️ Query engines & databases

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [duckdb/duckdb](https://github.com/duckdb/duckdb) | **+190** | +0.4% | 44,192 | Run high-performance analytical queries on an analytical database system. |
| [ModernRelay/omnigraph](https://github.com/ModernRelay/omnigraph) | **+93** | +2.7% | 3,584 | Store graphs natively on object storage with branching and a typed ontology. |
| [man-group/ArcticDB](https://github.com/man-group/ArcticDB) | **+82** | +2.7% | 3,085 | Store and query DataFrames in a serverless database built for the Python data science ecosystem. |
| [ClickHouse/ClickHouse](https://github.com/ClickHouse/ClickHouse) | **+66** | +0.1% | 51,640 | Run real-time analytics on a database management system. |
| [apache/spark](https://github.com/apache/spark) | **+35** | +0.1% | 44,820 | Process large-scale data with a unified analytics engine. |
| [apache/doris](https://github.com/apache/doris) | **+20** | +0.1% | 16,334 | Run real-time analytics and hybrid search for AI agents in one database. |
| [trinodb/trino](https://github.com/trinodb/trino) | **+20** | +0.1% | 13,620 | Query big data with a distributed SQL engine, formerly known as PrestoSQL. |
| [paradedb/paradedb](https://github.com/paradedb/paradedb) | **+19** | +0.2% | 9,626 | Combine application data, full-text search, vector retrieval and aggregations in Postgres via the `pg_search` extension. |

### 🧊 Lakehouse & table formats

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [apache/gravitino](https://github.com/apache/gravitino) | **+35** | +1% | 3,513 | Build a geo-distributed, federated metadata lake with an open data catalog. |
| [rootSunc/CNEquity](https://github.com/rootSunc/CNEquity) | **+28** | +2.4% | 1,213 | Self-host a China A-share data lake with daily-updated datasets, point-in-time data and MCP for quant research. |
| [lakekeeper/lakekeeper](https://github.com/lakekeeper/lakekeeper) | **+16** | +1% | 1,558 | Serve an Apache Iceberg REST Catalog with access control, credential vending and audit for every engine. |
| [lance-format/lance](https://github.com/lance-format/lance) | **+15** | +0.2% | 7,467 | Convert Parquet to a multimodal lakehouse format for fast random access, vector indexes and data versioning. |
| [apache/paimon](https://github.com/apache/paimon) | **+9** | +0.3% | 3,476 | Build a realtime lakehouse with Flink and Spark for both streaming and batch operations. |
| [databendlabs/databend](https://github.com/databendlabs/databend) | **+8** | +0.1% | 9,538 | Run analytics, search, AI and a Python sandbox in one warehouse on your own S3. |
| [apache/polaris](https://github.com/apache/polaris) | **+8** | +0.4% | 2,149 | Manage Apache Iceberg tables with an interoperable, open-source catalog. |
| [delta-io/delta](https://github.com/delta-io/delta) | **+8** | +0.1% | 9,112 | Build a lakehouse queryable from Spark, PrestoDB, Flink, Trino and Hive with an open storage framework. |

### 🌊 Streaming

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [fluent/fluent-bit](https://github.com/fluent/fluent-bit) | **+17** | +0.2% | 8,257 | Process logs, metrics and traces on Linux, BSD, OSX and Windows. |
| [risingwavelabs/risingwave](https://github.com/risingwavelabs/risingwave) | **+10** | +0.1% | 9,470 | Ingest, transform and serve event streams in real time for agentic AI. |
| [apache/flink](https://github.com/apache/flink) | **+9** | 0% | 26,534 | Explore the source repository for Apache Flink. |
| [questdb/questdb](https://github.com/questdb/questdb) | **+8** | 0% | 17,612 | Store and query time-series data in an open-source database. |
| [nisshi-io/solace-nisshi](https://github.com/nisshi-io/solace-nisshi) | **+6** | +0.3% | 1,949 | Run a Kafka-compatible broker backed by S3, PostgreSQL, SQLite, Apache Iceberg or Delta Lake. |
| [ag2ai/faststream](https://github.com/ag2ai/faststream) | **+5** | +0.1% | 5,412 | Build async event-driven Python services on Kafka, RabbitMQ, NATS, Redis or MQTT with AsyncAPI docs and in-memory tests. |
| [ArroyoSystems/arroyo](https://github.com/ArroyoSystems/arroyo) | **+5** | +0.1% | 5,108 | Process data streams with a distributed stream processing engine. |
| [numaproj/numaflow](https://github.com/numaproj/numaflow) | **+4** | +0.1% | 2,840 | Run massively parallel data and streaming jobs on Kubernetes. |

### 🧭 Quality, catalogs & lineage

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog) | **+722** | +20% | 4,328 | Catalog multi-modal data and AI assets in an open catalog. |
| [open-metadata/OpenMetadata](https://github.com/open-metadata/OpenMetadata) | **+103** | +0.6% | 16,133 | Build trusted data context and business semantics for humans, AI assistants and agents. |
| [voxel51/fiftyone](https://github.com/voxel51/fiftyone) | **+25** | +0.2% | 11,421 | Refine high-quality datasets and visual AI models. |
| [feast-dev/feast](https://github.com/feast-dev/feast) | **+11** | +0.1% | 7,405 | Run an open-source feature store for AI/ML. |
| [fivetran/great_expectations](https://github.com/fivetran/great_expectations) | **+9** | +0.1% | 11,997 | Validate data so you always know what to expect from it. |
| [NVIDIA-NeMo/Curator](https://github.com/NVIDIA-NeMo/Curator) | **+9** | +0.5% | 1,905 | Preprocess and curate data at scale for LLMs. |
| [datacontract/datacontract-cli](https://github.com/datacontract/datacontract-cli) | **+6** | +0.5% | 1,141 | Test data contracts on Snowflake, Databricks, BigQuery, Kafka and more using the Open Data Contract Standard. |
| [featureform/featureform](https://github.com/featureform/featureform) | **+2** | +0.1% | 1,990 | Turn your existing data infrastructure into a virtual feature store. |

### 📊 Other data tools

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| :--- | ---: | ---: | ---: | :--- |
| [apache/superset](https://github.com/apache/superset) | **+127** | +0.2% | 76,045 | Visualize and explore data on an open-source platform. |
| [Canner/WrenAI](https://github.com/Canner/WrenAI) | **+43** | +0.2% | 18,594 | Turn natural-language questions into governed SQL, charts and dashboards across 20+ data sources. |
| [opengeos/GeoLibre](https://github.com/opengeos/GeoLibre) | **+41** | +0.4% | 9,373 | Visualize and analyze geospatial data in the browser, on desktop, on mobile or in Jupyter notebooks. |
| [perspective-dev/perspective](https://github.com/perspective-dev/perspective) | **+26** | +0.2% | 12,110 | Visualize and analyze large or streaming datasets with a data visualization component. |
| [TableProApp/TablePro](https://github.com/TableProApp/TablePro) | **+22** | +0.3% | 6,658 | Manage databases with a native client for macOS, Linux, iPhone and iPad. |
| [evidence-dev/evidence](https://github.com/evidence-dev/evidence) | **+19** | +0.3% | 7,210 | Build interactive data visualizations with SQL and markdown as business intelligence as code. |
| [tobymao/sqlglot](https://github.com/tobymao/sqlglot) | **+17** | +0.2% | 9,886 | Parse and transpile SQL queries from Python. |
| [lightdash/lightdash](https://github.com/lightdash/lightdash) | **+15** | +0.2% | 6,303 | Explore analytics through agentic BI. |

---

## Candidates to track

These repos trended two weeks in a row and are not tracked, by the config.yml section they fit.

- `agents.repos`: [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored), [CodebuffAI/freebuff](https://github.com/CodebuffAI/freebuff), [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame), [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host), [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante)
- `infra.repos`: [mksglu/context-mode](https://github.com/mksglu/context-mode), [openartifactsai/open-artifacts](https://github.com/openartifactsai/open-artifacts)
- `data_stack.repos`: [qiantongtech/qData](https://github.com/qiantongtech/qData), [dagucloud/dagu](https://github.com/dagucloud/dagu), [kestra-io/kestra](https://github.com/kestra-io/kestra), [airbytehq/airbyte](https://github.com/airbytehq/airbyte), [ModernRelay/omnigraph](https://github.com/ModernRelay/omnigraph), [man-group/ArcticDB](https://github.com/man-group/ArcticDB), [ClickHouse/ClickHouse](https://github.com/ClickHouse/ClickHouse), [apache/gravitino](https://github.com/apache/gravitino), [rootSunc/CNEquity](https://github.com/rootSunc/CNEquity), [lakekeeper/lakekeeper](https://github.com/lakekeeper/lakekeeper), [lance-format/lance](https://github.com/lance-format/lance), [databendlabs/databend](https://github.com/databendlabs/databend), [fluent/fluent-bit](https://github.com/fluent/fluent-bit), [risingwavelabs/risingwave](https://github.com/risingwavelabs/risingwave), [apache/flink](https://github.com/apache/flink), [questdb/questdb](https://github.com/questdb/questdb), [ArroyoSystems/arroyo](https://github.com/ArroyoSystems/arroyo), [voxel51/fiftyone](https://github.com/voxel51/fiftyone), [feast-dev/feast](https://github.com/feast-dev/feast), [fivetran/great_expectations](https://github.com/fivetran/great_expectations), [NVIDIA-NeMo/Curator](https://github.com/NVIDIA-NeMo/Curator), [datacontract/datacontract-cli](https://github.com/datacontract/datacontract-cli), [apache/superset](https://github.com/apache/superset), [Canner/WrenAI](https://github.com/Canner/WrenAI), [opengeos/GeoLibre](https://github.com/opengeos/GeoLibre), [perspective-dev/perspective](https://github.com/perspective-dev/perspective), [TableProApp/TablePro](https://github.com/TableProApp/TablePro), [tobymao/sqlglot](https://github.com/tobymao/sqlglot)
- No matching section: [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go), [microsoft/FreeHand](https://github.com/microsoft/FreeHand), [langbot-app/LangBot](https://github.com/langbot-app/LangBot), [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code), [stablyai/orca](https://github.com/stablyai/orca), [pingdotgg/t3code](https://github.com/pingdotgg/t3code), [paperclipai/paperclip](https://github.com/paperclipai/paperclip), [infinitary-labs/infinitary-apps](https://github.com/infinitary-labs/infinitary-apps), [KettuAI/Kettu](https://github.com/KettuAI/Kettu), [Tencent/LoopForge](https://github.com/Tencent/LoopForge), [flyhero/antumi](https://github.com/flyhero/antumi), [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon)

<details><summary>config.yml lines to track one</summary>

`agents.repos`:

```yaml
    - id: locally-uncensored
      repo: PurpleDoubleD/locally-uncensored
      name: locally-uncensored
    - id: freebuff
      repo: CodebuffAI/freebuff
      name: freebuff
    - id: ohmygame
      repo: WhiteTowerAI/ohmygame
      name: ohmygame
    - id: codex-host
      repo: BytePioneer-AI/codex-host
      name: codex-host
    - id: ante
      repo: AntigmaLabs/ante
      name: ante
```

`infra.repos`:

```yaml
    - id: context-mode
      repo: mksglu/context-mode
      name: context-mode
    - id: open-artifacts
      repo: openartifactsai/open-artifacts
      name: open-artifacts
```

`data_stack.repos`:

```yaml
    - id: qdata
      repo: qiantongtech/qData
      name: qData
    - id: dagu
      repo: dagucloud/dagu
      name: dagu
    - id: kestra
      repo: kestra-io/kestra
      name: kestra
    - id: airbyte
      repo: airbytehq/airbyte
      name: airbyte
    - id: omnigraph
      repo: ModernRelay/omnigraph
      name: omnigraph
    - id: arcticdb
      repo: man-group/ArcticDB
      name: ArcticDB
    - id: clickhouse
      repo: ClickHouse/ClickHouse
      name: ClickHouse
    - id: gravitino
      repo: apache/gravitino
      name: gravitino
    - id: cnequity
      repo: rootSunc/CNEquity
      name: CNEquity
    - id: lakekeeper
      repo: lakekeeper/lakekeeper
      name: lakekeeper
    - id: lance
      repo: lance-format/lance
      name: lance
    - id: databend
      repo: databendlabs/databend
      name: databend
    - id: fluent-bit
      repo: fluent/fluent-bit
      name: fluent-bit
    - id: risingwave
      repo: risingwavelabs/risingwave
      name: risingwave
    - id: flink
      repo: apache/flink
      name: flink
    - id: questdb
      repo: questdb/questdb
      name: questdb
    - id: arroyo
      repo: ArroyoSystems/arroyo
      name: arroyo
    - id: fiftyone
      repo: voxel51/fiftyone
      name: fiftyone
    - id: feast
      repo: feast-dev/feast
      name: feast
    - id: great_expectations
      repo: fivetran/great_expectations
      name: great_expectations
    - id: curator
      repo: NVIDIA-NeMo/Curator
      name: Curator
    - id: datacontract-cli
      repo: datacontract/datacontract-cli
      name: datacontract-cli
    - id: superset
      repo: apache/superset
      name: superset
    - id: wrenai
      repo: Canner/WrenAI
      name: WrenAI
    - id: geolibre
      repo: opengeos/GeoLibre
      name: GeoLibre
    - id: perspective
      repo: perspective-dev/perspective
      name: perspective
    - id: tablepro
      repo: TableProApp/TablePro
      name: TablePro
    - id: sqlglot
      repo: tobymao/sqlglot
      name: sqlglot
```

</details>

---

## Models

### OpenRouter usage

Top models by tokens (prompt + completion) on OpenRouter on 2026-12-20, one day's snapshot. Last week: the model's rank on last week's page, new when it was not ranked there.

| # | Model | Tokens | Last week |
| ---: | :--- | ---: | :---: |
| 1 | [deepseek/deepseek-v4.1-flash-20261214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261214) | 110.12T | new |
| 2 | [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) | 50.66T | 1 |
| 3 | [deepseek/deepseek-v4.1-flash-20260910](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20260910) | 11.61T | 4 |
| 4 | [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) | 9.17T | 2 |
| 5 | [anthropic/claude-opus-5.5-20260921](https://openrouter.ai/anthropic/claude-opus-5.5-20260921) | 8.91T | 5 |
| 6 | [openai/gpt-6-luna-20260922](https://openrouter.ai/openai/gpt-6-luna-20260922) | 8.42T | 7 |
| 7 | [tencent/hy4-flash-20261116](https://openrouter.ai/tencent/hy4-flash-20261116) | 6.34T | 8 |
| 8 | [moonshotai/kimi-k3.1-pro-20261023](https://openrouter.ai/moonshotai/kimi-k3.1-pro-20261023) | 4.82T | 6 |
| 9 | [typesafe/jev-1.13-20260917](https://openrouter.ai/typesafe/jev-1.13-20260917) | 4.25T | 16 |
| 10 | [z-ai/glm-5.4-20261202](https://openrouter.ai/z-ai/glm-5.4-20261202) | 3.70T | 20 |
| 11 | [meta/muse-ember-1.1-20261208](https://openrouter.ai/meta/muse-ember-1.1-20261208) | 3.69T | 3 |
| 12 | [nvidia/nemotron-3.5-super-vl-20261015](https://openrouter.ai/nvidia/nemotron-3.5-super-vl-20261015) | 3.67T | new |
| 13 | [typesafe/jev-1.14-20261014](https://openrouter.ai/typesafe/jev-1.14-20261014) | 3.61T | 17 |
| 14 | [google/gemini-4-neon-20261118](https://openrouter.ai/google/gemini-4-neon-20261118) | 3.34T | 13 |
| 15 | [anthropic/claude-sonnet-5.5-20260928](https://openrouter.ai/anthropic/claude-sonnet-5.5-20260928) | 3.31T | 14 |
| 16 | [anthropic/claude-haiku-5.5-20261007](https://openrouter.ai/anthropic/claude-haiku-5.5-20261007) | 3.28T | 12 |
| 17 | [minimax/minimax-m3.1-flash-20261019](https://openrouter.ai/minimax/minimax-m3.1-flash-20261019) | 3.21T | 9 |
| 18 | [nvidia/nemotron-3-ultra-550b-a55b-20260604](https://openrouter.ai/nvidia/nemotron-3-ultra-550b-a55b-20260604) | 2.91T | 11 |
| 19 | [openai/gpt-6.2-sol-20261117](https://openrouter.ai/openai/gpt-6.2-sol-20261117) | 2.66T | 18 |

### Hugging Face trending

*Ranked by likes gained in the last 7 days; 🔥 also on last week's Trends page; quantised copies of a release share its row.*

| # | Model | Likes (total) | Downloads (30 days) | Summary |
| ---: | :--- | ---: | ---: | :--- |
| 1 | 🔥 [deepseek-ai/DeepSeek-V4.1-Flash-1214](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) (+ [unsloth/DeepSeek-V4.1-Flash-1214-GGUF](https://huggingface.co/unsloth/DeepSeek-V4.1-Flash-1214-GGUF)) | 4,360 | 121,760 | 763B image-text-to-text model from DeepSeek AI, MIT license. |
| 2 | [mistralai/NemoChonk-Nano-95B-A7B-Preview](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview) | 2,035 | 20,465 | Preview image-text-to-text model from Mistral AI with "95B-A7B" in its name, other license. |
| 3 | 🔥 [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) (+ [unsloth/Qwen4-35B-A3B-GGUF](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF), [ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF)) | 10,948 | 439,362 | 56B image-text-to-text model from Qwen, Apache-2.0 license. |
| 4 | [meta-models/Muse-Glimmer-1.5-30B](https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B) (+ [unsloth/Muse-Glimmer-1.5-30B-GGUF](https://huggingface.co/unsloth/Muse-Glimmer-1.5-30B-GGUF)) | 1,132 | 14,907 | 30B image-text-to-text model, Apache-2.0 license. |
| 5 | [mistralai/NemoChonk-Flash-422B-A24B-Preview](https://huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview) | 757 | 5,548 | Preview image-text-to-text model from Mistral AI with "422B-A24B" in its name, other license. |
| 6 | [apple/FLiTo](https://huggingface.co/apple/FLiTo) | 656 | 0 | Image-to-3D model from Apple, apple-amlr license. |
| 7 | [LoyalAI/loyal-6gb](https://huggingface.co/LoyalAI/loyal-6gb) | 649 | 265,439 | Text-generation model, Apache-2.0 license. |
| 8 | [nvidia/Nemotron-Labs-Cascade-3-30B-A3B](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B) | 497 | 4,868 | 30B text-generation model from NVIDIA, other license. |
| 9 | 🔥 [ACE-Music/ACE-Music-V1-Flash](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash) | 1,287 | 11,706 | Text-to-audio model for music, other license. |
| 10 | 🔥 [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) | 16,549 | 3,420,061 | Image-to-video model from Lightricks, other license. |

---

## Research

| Paper | Summary |
| :--- | :--- |
| [Helios: A Fast, Fresh, and Fault-Tolerant MySQL-Compatible HTAP System](http://arxiv.org/abs/2612.25710v1) | Helios is a MySQL-compatible HTAP system that runs unmodified MySQL query nodes over one shared storage server, which validates transactions at commit time with epoch-based optimistic concurrency control, aiming to scale transactions and analytics while keeping both strictly serializable and fresh (no numeric results stated in the abstract excerpt). |
| [Rethinking Vector Search in Databases with Local Indexes](http://arxiv.org/abs/2612.21906v1) | DuckIR integrates PDX vector indexing deeply into DuckDB with one local index per row group, and the authors report efficient ingestion at any scale, resilience to distribution drift, parallelism of all operations, and efficient queries that mix database and vector predicates. |
| [Penro Loop: The Endless Ascent Inside a Finite Context Window](http://arxiv.org/abs/2612.27532v1) | Penro Loop is a training-free context self-management method that lets the task-executing model manage its own context in agent loops, avoiding the cost of an ever-growing history and the detail loss of summary compression (no results stated in the abstract excerpt). |
| [Project Alicization Technical Report: Building ALICE, a Modular Full-Duplex AI Companion with Long-Term Memory and Expressive Speech](http://arxiv.org/abs/2612.28911v1) | ALICE (Project Alicization) is a modular full-duplex voice runtime that drafts speech speculatively, holds external writes until the user yields the floor, and delegates longer jobs to Claude Code or Codex over ACP, achieving the highest reported Full-Duplex-Bench scores on interruption response (90.5%), disfluent tool pass@1 (72.0%), and live dialogue (4.212/5), with 0.589 s p50 first audio. |
| [PinPatch: Self-Evolving Agent Procedures that Learn from Failure without Self-Diagnosis](http://arxiv.org/abs/2612.25716v1) | PinPatch lets executable procedures induced from demonstrations do most of the acting for small open LLM agents and learns from failure without verbalized self-diagnosis, using outcome-supervised probes on the frozen policy's hidden states to block episode-dooming actions, including ones that hand-written guards miss. |
| [More Agents, More Echo: Why LLM Multi-Agent Systems Overlook What Only One Agent Knows](http://arxiv.org/abs/2612.24280v1) | More Agents, More Echo shows that LLM multi-agent systems fall into the hidden-profile trap, following shared facts over facts only one agent knows and getting worse as agents are added, and traces this to "echo," a self-created dependence among the agents' messages. |
| [Retrieve, Read, or Reason? Dynamic Action Trajectory Optimization for Multimodal Document Understanding](http://arxiv.org/abs/2612.21852v1) | ATOM is a training-free inference-time framework that reformulates multimodal document understanding as action trajectory planning to address the "Paradox of Path Length" in long cross-modal reasoning chains over documents spanning hundreds of pages (no results stated in the abstract excerpt). |
| [CertMem: Towards Reliable Long-Term Memory for LLM Agents via Certain Answers](http://arxiv.org/abs/2612.24625v1) | CertMem targets long-term memory for LLM agents built on certain answers, showing that the usual single-winner conflict resolution breaks when evidence only partially orders fact versions or when a fact depends on another that has changed. |
| [REGENUI-BENCH: Evaluating Elicitation and Revision in Generative Interfaces](http://arxiv.org/abs/2612.18589v1) | ReGenUI-Bench is an interactive benchmark of 50 counterfactual stable/reversal task pairs that tests whether generative UI agents elicit hidden constraints and keep decisions correct when requirements are revised mid-task. |
| [Yimao: Goal-Centered Agents for Long-Horizon Tasks in Open Environments](http://arxiv.org/abs/2612.19732v1) | Yimao is a goal-centered agent framework for long-horizon tasks that separates persistent goal control from local execution, using an external dynamic goal tree and a two-way Goal-Action loop to counter goal drift and false completion (no results stated in the abstract excerpt). |

---

## Most discussed

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Radio ga ga replaces screens with analog dials and e-ink display for AI audio](https://www.designboom.com/technology/radio-ga-ga-smartphone-screens-analog-dials-e-ink-display-ai-audio/) | Hacker News | [74 points, 50 comments](https://news.ycombinator.com/item?id=50888828) | The Radio ga ga design uses analog dials and an e-ink display instead of screens for AI audio, framing agentic AI as a shared domestic appliance. |
| [I built an alternative DB ranking](https://brandur.org/fragments/db-rankings) | Lobste.rs | [12 points, 3 comments](https://lobste.rs/s/8g76cz/i_built_alternative_db_ranking) | The author built an alternative database ranking with more transparent scoring, saying they do not think the most widely known DB rankings site is trustworthy. |
| [Why my documenter agent starts from the diff, then checks its own draft](https://dev.to/shubham399/why-my-documenter-agent-starts-from-the-diff-then-checks-its-own-draft-3pbm) | Dev.to | [20 reactions, 78 comments](https://dev.to/shubham399/why-my-documenter-agent-starts-from-the-diff-then-checks-its-own-draft-3pbm) | The author describes a documenter agent that updates every document a change touches and checks its own draft against the code, writing docs only after QA passes. |
| [Debugging the On-Call Agent: How Sentry Agent Tracing Caught a 99% Token Explosion and Silent Retry Loop](https://dev.to/robinamirbahar/debugging-the-on-call-agent-how-sentry-agent-tracing-caught-a-99-token-explosion-and-silent-retry-1ig7) | Dev.to | [16 reactions, 58 comments](https://dev.to/robinamirbahar/debugging-the-on-call-agent-how-sentry-agent-tracing-caught-a-99-token-explosion-and-silent-retry-1ig7) | — |
| [Why my QA agent says INVALID when the tests pass, and what it caught](https://dev.to/shubham399/why-my-qa-agent-says-invalid-when-the-tests-pass-and-what-it-caught-2p3f) | Dev.to | [15 reactions, 39 comments](https://dev.to/shubham399/why-my-qa-agent-says-invalid-when-the-tests-pass-and-what-it-caught-2p3f) | The author explains how their QA agent checks both code and tests and returns one of three verdicts, including why it can say INVALID when tests pass. A one-line rule replaced its Sonnet reviewer. |

---

## Signals

Across the 5 agent category tables (34 rows), measured by stars gained in the last 7 days, the largest absolute gain is [stablyai/orca](https://github.com/stablyai/orca) (🕸️ Multi-agent & orchestration, row 1) at 199,764 (+19,558, +11%). The largest relative gain is [useagenthq/useagent](https://github.com/useagenthq/useagent) (🧑💻 Coding agents, row 2) at 1,006 (+494, +96%). The two leaders sit at different scales: orca's gain comes on a total of 199,764 stars, while useagent's comes on a total of 1,006.

In the Agent & coding tool radar's OpenRouter rows, the most tokens in the last 7 days went to [Claude Code](https://claude.ai/code) (row 9), with 15.88T tokens/week. That figure is 23% lower than the previous week. Claude Code ranks week #3 and month #3 among OpenRouter apps.

Across the 6 data tool category tables (48 rows), measured by stars gained in the last 7 days, the largest absolute and largest relative gain is [unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog) (🧭 Quality, catalogs & lineage, row 1) at 4,328 (+722, +20%). The project added 722 stars in the window on a total that now stands at 4,328.

OpenRouter usage on 2026-12-20 is a one-day snapshot. #1 is [deepseek/deepseek-v4.1-flash-20261214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261214) with 110.12T tokens, and #2 is [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) with 50.66T (#1 has 2.2× #2's tokens). The 20261214 version was not ranked on last week's page. The 20261017 version moved from #1 on last week's page to #2 in this snapshot.

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*