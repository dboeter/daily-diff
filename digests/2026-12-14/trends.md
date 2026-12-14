# Trends 2026-12-14

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-14) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-14/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-14/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-14/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-14/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-14/policy) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-14/weekly) · **🟫 Trends**

> Agents & tools: 47 | Data tools: 48 | Models: 32 | Papers: 10 | Most discussed: 5 | Sources: GitHub Trending + GitHub Search API + OpenRouter + npm + Hugging Face + arXiv + Hacker News + Lobste.rs + Dev.to | Generated: 2026-12-14 13:52 UTC

---

## Highlights

- [microsoft/FreeHand](https://github.com/microsoft/FreeHand) had the largest relative star gain across the 5 agent category tables in the last 7 days: 11,635 stars (+7,594, +188%). It is a minimal agent harness that keeps only one bash tool, a ~200-word prompt, a context the model manages itself, and a meter for context, cost and time.
- [man-group/ArcticDB](https://github.com/man-group/ArcticDB) had the largest absolute and largest relative star gain across the 6 data tool category tables in the last 7 days: 3,003 stars (+308, +11%). It is a serverless, high-performance DataFrame database built for the Python data science ecosystem.
- In OpenRouter usage on 2026-12-13 (one day's snapshot), [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) was #1 with 83.79T tokens. [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) was #2 with 14.72T, so #1 had 5.7× #2's tokens.

---

## Agents & coding tools

### 🚀 Agent & coding tool radar

*New tools (🆕: created or listed in the last 14 days) first, then each source's top movers; 🔥 also on last week's Trends page. OpenRouter: the app's rank this week / this month among OpenRouter apps, its tokens in the last 7 days. npm: downloads in the last 7 days. OpenRouter and npm "vs previous week": against the row's figure on last week's page, none when it was not there. GitHub: total stars (stars gained in the last 7 days, % on a week ago).*

| Tool | Source | Signal | Summary |
| :--- | :--- | :--- | :--- |
| 🔥 [Claude Code](https://claude.ai/code) | OpenRouter | week #2 / month #3, 20.74T tokens/week (+22% vs previous week) | Claude Code is Anthropic's agentic coding tool that plans and executes changes across files from natural language prompts. It reads your entire codebase, runs tests, and iterates on failures. |
| 🔥 [@bastani/atomic](https://www.npmjs.com/package/@bastani/atomic) | npm | 347,596 downloads/week (+27% vs previous week) | @bastani/atomic is a coding agent CLI with session management. It provides `read`, `bash`, `edit` and `write` tools. |
| 🔥 [pi](https://pi.dev/) | OpenRouter | week #5 / month #6, 9.43T tokens/week (+12% vs previous week) | pi is a coding agent that its tagline presents as one that is yours, unlike the many others available. |
| 🔥 [@maiaos/agent](https://www.npmjs.com/package/@maiaos/agent) | npm | 37,254 downloads/week (+3.9% vs previous week) | @maiaos/agent is Maia's AI coding agent (`maia agent`) plus a managed worker. It is built on the official Pi coding-agent SDK. |
| [Codex](https://openai.com/codex/) | OpenRouter | week #7 / month #7, 4.38T tokens/week | Codex is a coding agent that helps you build and ship with AI. |
| 🔥 [omp](https://omp.sh/) | OpenRouter; npm | week #10 / month #11, 2.82T tokens/week (+9.2% vs previous week); 411,134 downloads/week (-7.7% vs previous week) | omp is a coding agent CLI with `read`, `bash`, `edit` and `write` tools and session management. |
| [goose](https://goose-docs.ai/) | OpenRouter | week #31 / month #42, 327.5B tokens/week | goose is an open source AI agent that runs on desktop or in the terminal. You can also build agents into your own applications with the Open Intelligence Kit (`oi-kit`). |
| 🔥 [Hermes Agent](https://hermes-agent.nousresearch.com/) | OpenRouter | week #4 / month #4, 12.57T tokens/week (+8.7% vs previous week) | Hermes Agent is an open-source, self-improving AI agent by Nous Research that runs persistently with memory across sessions. It builds reusable skills from experience and ships 40+ built-in tools, including web search, browser automation and vision. |
| [@genie-react/cli](https://www.npmjs.com/package/@genie-react/cli) | npm | 15,491 downloads/week | @genie-react/cli is the command a coding agent runs to verify and optimize React and React Native apps. Once `genie-react` is added to your app, it shows what rendered and why and proves each fix worked. |
| 🔥 [Kilo Code](https://kilocode.ai/) | OpenRouter | week #6 / month #5, 5.93T tokens/week (-17% vs previous week) | Kilo Code is an open-source AI coding agent built around agentic workflows. It works across VS Code, JetBrains and the CLI. |
| 🔥 [Strix](https://strix.ai/) | OpenRouter | week #8 / month #9, 3.12T tokens/week (+9.3% vs previous week) | Strix is a set of open-source AI hackers that find and validate vulnerabilities in code, APIs and infrastructure. It also opens fix PRs. |
| [OpenClaw](https://openclaw.ai/) | OpenRouter | week #13 / month #12, 1.79T tokens/week | OpenClaw is an open-source AI agent that connects to your messaging apps. It takes real actions on your behalf, such as running commands, browsing the web, managing files and sending emails. |

### 🧑💻 Coding agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| 🔥 [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored) | TypeScript | 8,910 (+3,362, +61%) | PurpleDoubleD/locally-uncensored is a free, open source local AI desktop studio that combines chat, image and video generation and a coding agent. It runs on Windows and Linux with no Docker, terminal or cloud required. |
| 🔥 [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) | TypeScript | 6,327 (+655, +12%) | WhiteTowerAI/ohmygame is an open-source studio app for making games with AI. It includes a game canvas and lets you bring your own key. |
| 🔥 [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host) | TypeScript | 4,104 (+325, +8.6%) | BytePioneer-AI/codex-host is a Codex-style GUI for multi-agent coding. It supports cross-harness delegation, multi-agent group chats and cross-machine agent collaboration. |
| 🔥 [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | TypeScript | 31,374 (+227, +0.7%) | QwenLM/qwen-code is an open-source AI coding agent that lives in your terminal. |
| 🔥 [Gentleman-Programming/gentle-shell](https://github.com/Gentleman-Programming/gentle-shell) | TypeScript | 3,426 (+206, +6.4%) | Gentleman-Programming/gentle-shell is a Pi-native terminal workspace for AI-assisted development. It brings parallel coding agents, live tasks, Git diffs, persistent memory and permission controls into one interface. |
| [CodebuffAI/freebuff](https://github.com/CodebuffAI/freebuff) | TypeScript | 14,692 (+187, +1.3%) | CodebuffAI/freebuff is a free, unlimited AI coding agent for desktop, terminal, browser and full-stack app deployment. It also includes Buffy, a personal AI assistant. |
| 🔥 [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante) | Rust | 2,277 (+173, +8.2%) | AntigmaLabs/ante is a self-contained agent harness written in Rust with a highly optimized core. It works like Claude Code or Codex, but without their dependencies or model constraints. |
| [openBitFun/OpenBitFun](https://github.com/openBitFun/OpenBitFun) | Rust | 4,802 (+97, +2.1%) | openBitFun/OpenBitFun pairs a high-performance Rust agent runtime with a desktop application. It combines the depth of a code agent with general-purpose capabilities for work beyond software development. |

### 🧰 Agent harnesses & frameworks

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| 🔥 [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go) | Dart | 53,217 (+14,029, +36%) | ccch1mneyyy/dsh-Go is a pocket version of DeepSeek Harness written in Dart. It runs natively on a phone and can also remotely control your computer. |
| 🔥 [microsoft/FreeHand](https://github.com/microsoft/FreeHand) | Python | 11,635 (+7,594, +188%) | microsoft/FreeHand is a minimal agent harness built on the premise that preset workflows hold frontier models back. It keeps only one bash tool, a ~200-word prompt, a context the model manages itself, and a meter for context, cost and time. |
| [langbot-app/LangBot](https://github.com/langbot-app/LangBot) | Python | 24,663 (+4,981, +25%) | langbot-app/LangBot is a platform for AI agents that work inside chats, with workflows, agents, knowledge and plugins. It provides bots for Discord, Slack, LINE, Telegram, WeChat, Feishu, DingTalk, QQ, WhatsApp and Matrix. |
| 🔥 [dataelement/dsh-desktop](https://github.com/dataelement/dsh-desktop) | JavaScript | 20,771 (+1,745, +9.2%) | dataelement/dsh-desktop is DSHDesktop, the desktop edition of DeepSeek Harness. |
| 🔥 [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | TypeScript | 84,300 (+1,344, +1.6%) | ruvnet/ruflo is an agent harness for deploying multi-player swarms and coordinating autonomous workflows. It features adaptive memory, federation and vector RAG integration, with native Claude Code, Codex and Hermes integrations. |
| 🔥 [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code) | TypeScript | 3,573 (+1,177, +49%) | MiniMax-AI/minimax-code is MiniMax Code, framed around delivering intelligence under cost and attention constraints. |
| 🔥 [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | Go | 59,411 (+960, +1.6%) | alibaba/open-code-review is a code review tool that pairs deterministic pipelines with an LLM agent to produce precise line-level comments. It includes a built-in multi-language ruleset covering NPE, thread-safety, XSS and SQL injection. |
| [Prism-Shadow/penguin-harness](https://github.com/Prism-Shadow/penguin-harness) | TypeScript | 3,892 (+488, +14%) | Prism-Shadow/penguin-harness is a self-evolving harness OS for RSI. |

### 🕸️ Multi-agent & orchestration

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| 🔥 [stablyai/orca](https://github.com/stablyai/orca) | TypeScript | 182,048 (+19,830, +12%) | stablyai/orca runs a fleet of bots on your own subscription, such as Claude Code, Grok, Agy or Codex. It is available on desktop, mobile and a remote runtime. |
| 🔥 [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | TypeScript | 100,117 (+8,786, +9.6%) | pingdotgg/t3code is a tool for controlling Claude Code, Codex and other agents. It works from any computer or phone. |
| 🔥 [paperclipai/paperclip](https://github.com/paperclipai/paperclip) | TypeScript | 121,799 (+1,842, +1.5%) | paperclipai/paperclip is an open-source app for managing agents at work. |
| [KettuAI/Kettu](https://github.com/KettuAI/Kettu) | TypeScript | 1,107 (+626, +130%) | KettuAI/Kettu is an app that runs Claude Code, Codex, OpenCode, Pi and 40+ more coding agents side by side in one window. Its tagline is "Beauty is productivity." |
| [infinitary-labs/infinitary-apps](https://github.com/infinitary-labs/infinitary-apps) | TypeScript | 1,235 (+432, +54%) | infinitary-labs/infinitary-apps is an open-source desktop AI studio with a crew of AI agents. It has an iPhone and iPad companion. |
| 🔥 [Tencent/LoopForge](https://github.com/Tencent/LoopForge) | Go | 6,722 (+329, +5.1%) | Tencent/LoopForge is a self-hosted workflow tool for coding-agent delivery that orchestrates CodeBuddy, Codex and Claude Code. It uses scripts and human approval gates. |
| 🔥 [flyhero/antumi](https://github.com/flyhero/antumi) | TypeScript | 1,260 (+253, +25%) | flyhero/antumi is a multi-agent workbench for Claude Code, Codex, Cursor and more, with parallel tasks and agent delegation. It shows your quota and keeps working when it runs out. |
| [alookai/alook](https://github.com/alookai/alook) | TypeScript | 1,661 (+106, +6.8%) | alookai/alook is a multi-agent collaboration tool for teams and friends. |

### 🔌 Agent tooling

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [hindsightai/hindsight](https://github.com/hindsightai/hindsight) | Python | 72,951 (+7,709, +12%) | hindsightai/hindsight is an agent memory system that learns. |
| 🔥 [tt-a1i/archify](https://github.com/tt-a1i/archify) | JavaScript | 110,044 (+5,253, +5%) | tt-a1i/archify is an agent skill for Claude Code, Codex, Cursor and more that turns ideas, plans or codebases into interactive diagrams or one-page answers. It offers 10 diagram types plus Architecture Diagnosis, story videos and PR walkthroughs. |
| [RinDig/icm-architect](https://github.com/RinDig/icm-architect) | Python | 12,193 (+5,251, +76%) | RinDig/icm-architect is an agent skill that designs a process, idea or problem into an ICM workspace, or restructures an existing folder into one. It treats folder structure as agent architecture. |
| [mksglu/context-mode](https://github.com/mksglu/context-mode) | JavaScript | 39,952 (+3,596, +9.9%) | mksglu/context-mode is a free, local plugin with zero telemetry that keeps tool output out of a coding agent's context window. It uses a sandbox and SQLite FTS5 search and works with Claude Code, Codex, Pi, OMP, OpenCode, Gemini CLI and Copilot CLI, among others. |
| [koala73/worldmonitor](https://github.com/koala73/worldmonitor) | TypeScript | 94,651 (+2,340, +2.5%) | koala73/worldmonitor is an open-source real-time global intelligence dashboard, REST API and MCP server. It covers live geopolitics, conflicts, shipping chokepoints, markets and country risk. |
| 🔥 [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast) | TypeScript | 5,624 (+1,174, +26%) | INK-Q/agy-fast is a non-invasive MCP accelerator plugin for Google Antigravity across CLI, Desktop and IDE. It cuts LLM turns and upload traffic without affecting the native UI or diffs. |
| [openartifactsai/open-artifacts](https://github.com/openartifactsai/open-artifacts) | TypeScript | 1,557 (+485, +45%) | openartifactsai/open-artifacts is an agent- and model-agnostic artifacts tool that saves everything locally as plain files. You can edit, comment on and export slides, UI designs, design systems, whiteboards, sheets, dashboards, docs and motion. |
| [forcedotcom/sf-skills](https://github.com/forcedotcom/sf-skills) | Python | 1,618 (+404, +33%) | forcedotcom/sf-skills is Salesforce's curated collection of agent skills for building applications. It is optimized for Agentforce Vibes but compatible with all AI tools. |

### 🤖 Other agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon) | Python | 13,107 (+3,924, +43%) | BitterSecurity/Decepticon is an autonomous hacking agent for red teams. |
| [ethanplusai/sellbird](https://github.com/ethanplusai/sellbird) | Python | 11,110 (+2,271, +26%) | ethanplusai/sellbird, formerly Harvey, is an open-source outreach platform that runs on your Claude or ChatGPT plan. It finds companies and decision makers, verifies emails, writes and sends personal cold email, and handles the replies. |
| 🔥 [secfoo-com/secfoo](https://github.com/secfoo-com/secfoo) | Python | 1,114 (+34, +3.1%) | secfoo-com/secfoo is a security review tool orchestrated by your coding agent, covering SAST, secret scanning, SCA, threat modeling and architecture review. It reads design docs, Confluence and Jira through MCP and outputs SARIF for CI. |

---

## Data tools

*Open-source data projects with 1,000+ stars, by stars gained in the last 7 days and by that gain as a % of a week ago; 🔥 also on last week's Trends page.*

### 🔀 Pipelines & orchestration

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [apache/airflow](https://github.com/apache/airflow) | Python | 47,923 (+99, +0.2%) | apache/airflow is a platform to programmatically author, schedule and monitor workflows. |
| [vectordotdev/vector](https://github.com/vectordotdev/vector) | Rust | 23,166 (+83, +0.4%) | vectordotdev/vector is a high-performance observability data pipeline. |
| [qiantongtech/qData](https://github.com/qiantongtech/qData) | Java | 1,197 (+81, +7.3%) | qiantongtech/qData is a lightweight, AI-native open-source data platform covering data integration, development, modeling, governance, assets and API services. It supports self-hosted deployment, flexible scaling and commercial use. |
| [kestra-io/kestra](https://github.com/kestra-io/kestra) | Java | 30,509 (+78, +0.3%) | kestra-io/kestra is an open-source control plane for workflows across data, infrastructure, business processes and AI agents. Workflows are declarative YAML, event-driven, Git-versioned and can use any language. |
| [dagucloud/dagu](https://github.com/dagucloud/dagu) | Go | 4,826 (+58, +1.2%) | dagucloud/dagu is a self-hostable workflow orchestrator that applies declarative YAML over your scripts, SSH commands and containers. It ships as one binary with no database and runs on limited hardware. |
| [airbytehq/airbyte](https://github.com/airbytehq/airbyte) | Python | 22,529 (+47, +0.2%) | airbytehq/airbyte is an open-source data movement platform for ELT pipelines and AI agents, moving data from APIs, databases and files to warehouses, lakes and AI applications. It is available both self-hosted and in the Cloud. |
| [cocoindex-io/cocoindex](https://github.com/cocoindex-io/cocoindex) | Rust | 12,042 (+46, +0.4%) | cocoindex-io/cocoindex is an incremental engine for long-horizon agents. |
| [PrefectHQ/prefect](https://github.com/PrefectHQ/prefect) | Python | 24,327 (+46, +0.2%) | PrefectHQ/prefect is a Python workflow orchestration framework for building resilient data pipelines. |

### 🗄️ Query engines & databases

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [man-group/ArcticDB](https://github.com/man-group/ArcticDB) | C++ | 3,003 (+308, +11%) | man-group/ArcticDB is a high-performance DataFrame database built for the Python data science ecosystem. It is serverless. |
| [duckdb/duckdb](https://github.com/duckdb/duckdb) | C++ | 44,002 (+294, +0.7%) | duckdb/duckdb is a high-performance analytical database system. |
| [ClickHouse/ClickHouse](https://github.com/ClickHouse/ClickHouse) | C++ | 51,574 (+189, +0.4%) | ClickHouse/ClickHouse is a real-time analytics database management system. |
| [pola-rs/polars](https://github.com/pola-rs/polars) | Rust | 40,846 (+92, +0.2%) | pola-rs/polars is an extremely fast query engine for DataFrames. |
| [apache/spark](https://github.com/apache/spark) | Scala | 44,785 (+70, +0.2%) | apache/spark is a unified analytics engine for large-scale data processing. |
| [apache/datafusion](https://github.com/apache/datafusion) | Rust | 9,878 (+69, +0.7%) | apache/datafusion is the Apache DataFusion SQL query engine. |
| [ModernRelay/omnigraph](https://github.com/ModernRelay/omnigraph) | Rust | 3,491 (+50, +1.5%) | ModernRelay/omnigraph is an object-storage native graph database. It supports branching and a typed ontology. |
| [dathere/qsv](https://github.com/dathere/qsv) | Rust | 4,009 (+50, +1.3%) | dathere/qsv is a fast data-wrangling toolkit written in Rust. It describes itself as neuro-symbolic. |

### 🧊 Lakehouse & table formats

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [rootSunc/CNEquity](https://github.com/rootSunc/CNEquity) | Python | 1,185 (+35, +3%) | rootSunc/CNEquity is an open-source, self-hosted local data lake of China A-share market data for quant research, backtesting and AI agents. It is MCP-native, includes built-in price adjustment, historical constituents, row-level provenance and point-in-time data, and requires no registration. |
| [apache/gravitino](https://github.com/apache/gravitino) | Java | 3,478 (+25, +0.7%) | apache/gravitino is an open data catalog for building a high-performance, geo-distributed and federated metadata lake. |
| [lance-format/lance](https://github.com/lance-format/lance) | Rust | 7,452 (+25, +0.3%) | lance-format/lance is an open lakehouse format for multimodal AI with vector indexing and data versioning. It converts from Parquet in 2 lines of code and works with Pandas, DuckDB, Polars, Pyarrow and PyTorch. |
| [treeverse/lakeFS](https://github.com/treeverse/lakeFS) | Go | 5,618 (+16, +0.3%) | treeverse/lakeFS is a data version control system for data lakes, described as Git for data. |
| [apache/hudi](https://github.com/apache/hudi) | Java | 6,412 (+12, +0.2%) | apache/hudi is a framework for upserts, deletes and incremental processing on big data. |
| [databendlabs/databend](https://github.com/databendlabs/databend) | Rust | 9,530 (+12, +0.1%) | databendlabs/databend is a data warehouse rebuilt from scratch on a unified architecture over S3. It combines analytics, search, AI and a Python sandbox and is pitched as Data Agent Ready. |
| [delta-io/delta](https://github.com/delta-io/delta) | Scala | 9,104 (+10, +0.1%) | delta-io/delta is an open-source storage framework for building a lakehouse architecture. It works with compute engines including Spark, PrestoDB, Flink, Trino and Hive. |
| [lakekeeper/lakekeeper](https://github.com/lakekeeper/lakekeeper) | Rust | 1,542 (+9, +0.6%) | lakekeeper/lakekeeper is an Apache 2.0 Apache Iceberg REST Catalog written in Rust. It provides access control, credential vending and audit for every engine and AI agent. |

### 🌊 Streaming

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [questdb/questdb](https://github.com/questdb/questdb) | Java | 17,604 (+32, +0.2%) | questdb/questdb is a high-performance, open-source time-series database. |
| [apache/fluss](https://github.com/apache/fluss) | Java | 2,285 (+25, +1.1%) | apache/fluss is a streaming storage system built for real-time analytics. |
| [risingwavelabs/risingwave](https://github.com/risingwavelabs/risingwave) | Rust | 9,460 (+21, +0.2%) | risingwavelabs/risingwave is an event streaming platform for agentic AI. It continuously ingests, transforms and serves event streams in real time at scale. |
| [apache/flink](https://github.com/apache/flink) | Java | 26,525 (+20, +0.1%) | apache/flink is the Apache Flink project. |
| [fluent/fluent-bit](https://github.com/fluent/fluent-bit) | C | 8,240 (+16, +0.2%) | fluent/fluent-bit is a fast, lightweight processor for logs, metrics and traces. It runs on Linux, BSD, OSX and Windows. |
| [apache/beam](https://github.com/apache/beam) | Java | 8,742 (+12, +0.1%) | apache/beam is a unified programming model for batch and streaming data processing. |
| [ArroyoSystems/arroyo](https://github.com/ArroyoSystems/arroyo) | Rust | 5,103 (+10, +0.2%) | ArroyoSystems/arroyo is a distributed stream processing engine. |
| [redpanda-data/connect](https://github.com/redpanda-data/connect) | Go | 8,828 (+9, +0.1%) | redpanda-data/connect is a stream processing tool written in Go that aims to make stream processing operationally mundane. |

### 🧭 Quality, catalogs & lineage

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [open-metadata/OpenMetadata](https://github.com/open-metadata/OpenMetadata) | Java | 16,030 (+73, +0.5%) | open-metadata/OpenMetadata is an open context layer for data and AI. It builds trusted data context and business semantics for humans, AI assistants and agents. |
| [voxel51/fiftyone](https://github.com/voxel51/fiftyone) | TypeScript | 11,396 (+23, +0.2%) | voxel51/fiftyone is a tool for refining high-quality datasets and visual AI models. |
| [fivetran/great_expectations](https://github.com/fivetran/great_expectations) | Python | 11,988 (+19, +0.2%) | fivetran/great_expectations is a Python data tool built around always knowing what to expect from your data. |
| [feast-dev/feast](https://github.com/feast-dev/feast) | Python | 7,394 (+16, +0.2%) | feast-dev/feast is an open-source feature store for AI/ML. |
| [NVIDIA-NeMo/Curator](https://github.com/NVIDIA-NeMo/Curator) | Python | 1,896 (+10, +0.5%) | NVIDIA-NeMo/Curator is a scalable data preprocessing and curation toolkit for LLMs. |
| [datacontract/datacontract-cli](https://github.com/datacontract/datacontract-cli) | JavaScript | 1,135 (+7, +0.6%) | datacontract/datacontract-cli is an MIT-licensed open-source tool for data contract testing across Snowflake, Databricks, BigQuery, Kafka and 15 more platforms. It is built on the Open Data Contract Standard (ODCS). |
| [unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog) | Java | 3,606 (+7, +0.2%) | unitycatalog/unitycatalog is an open, multi-modal catalog for data and AI. |
| [bitol-io/open-data-contract-standard](https://github.com/bitol-io/open-data-contract-standard) | Shell | 1,275 (+6, +0.5%) | bitol-io/open-data-contract-standard is the home of the Open Data Contract Standard (ODCS). |

### 📊 Other data tools

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [apache/superset](https://github.com/apache/superset) | Python | 75,918 (+138, +0.2%) | apache/superset is a data visualization and data exploration platform. |
| [semantica-agi/semantica](https://github.com/semantica-agi/semantica) | Python | 15,055 (+86, +0.6%) | semantica-agi/semantica is a graph-native semantic layer for trustworthy enterprise AI. |
| [opengeos/GeoLibre](https://github.com/opengeos/GeoLibre) | TypeScript | 9,332 (+81, +0.9%) | opengeos/GeoLibre is a lightweight, cloud-native GIS platform for visualizing, exploring and analyzing geospatial data. It runs in the web browser, on desktop, on mobile and inside Jupyter notebooks. |
| [Canner/WrenAI](https://github.com/Canner/WrenAI) | Python | 18,551 (+70, +0.4%) | Canner/WrenAI is an open-source GenBI tool for AI agents that provides governed text-to-SQL through an open context layer. It turns natural-language questions into dashboards, charts and SQL across 20+ data sources such as BigQuery, Snowflake and PostgreSQL. |
| [TableProApp/TablePro](https://github.com/TableProApp/TablePro) | Swift | 6,636 (+42, +0.6%) | TableProApp/TablePro is a free, open-source native database client. It runs on macOS, Linux, iPhone and iPad. |
| [perspective-dev/perspective](https://github.com/perspective-dev/perspective) | Rust | 12,084 (+38, +0.3%) | perspective-dev/perspective is a data visualization and analytics component. It is especially well suited to large or streaming datasets. |
| [growthbook/growthbook](https://github.com/growthbook/growthbook) | TypeScript | 8,718 (+29, +0.3%) | growthbook/growthbook is an open-source platform for feature flags, experimentation and product analytics. |
| [tobymao/sqlglot](https://github.com/tobymao/sqlglot) | Python | 9,869 (+24, +0.2%) | tobymao/sqlglot is a Python SQL parser and transpiler. |

---

## Candidates to track

These repos trended two weeks in a row (🔥) and are not tracked, by the config.yml section they fit.

- `agents.repos`: [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored), [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame), [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host), [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code), [Gentleman-Programming/gentle-shell](https://github.com/Gentleman-Programming/gentle-shell), [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante)
- `infra.repos`: [tt-a1i/archify](https://github.com/tt-a1i/archify), [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast)
- No matching section: [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go), [microsoft/FreeHand](https://github.com/microsoft/FreeHand), [dataelement/dsh-desktop](https://github.com/dataelement/dsh-desktop), [ruvnet/ruflo](https://github.com/ruvnet/ruflo), [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code), [alibaba/open-code-review](https://github.com/alibaba/open-code-review), [stablyai/orca](https://github.com/stablyai/orca), [pingdotgg/t3code](https://github.com/pingdotgg/t3code), [paperclipai/paperclip](https://github.com/paperclipai/paperclip), [Tencent/LoopForge](https://github.com/Tencent/LoopForge), [flyhero/antumi](https://github.com/flyhero/antumi), [secfoo-com/secfoo](https://github.com/secfoo-com/secfoo)

<details><summary>config.yml lines to track one</summary>

`agents.repos`:

```yaml
    - id: locally-uncensored
      repo: PurpleDoubleD/locally-uncensored
      name: locally-uncensored
    - id: ohmygame
      repo: WhiteTowerAI/ohmygame
      name: ohmygame
    - id: codex-host
      repo: BytePioneer-AI/codex-host
      name: codex-host
    - id: qwen-code
      repo: QwenLM/qwen-code
      name: qwen-code
    - id: gentle-shell
      repo: Gentleman-Programming/gentle-shell
      name: gentle-shell
    - id: ante
      repo: AntigmaLabs/ante
      name: ante
```

`infra.repos`:

```yaml
    - id: archify
      repo: tt-a1i/archify
      name: archify
    - id: agy-fast
      repo: INK-Q/agy-fast
      name: agy-fast
```

</details>

---

## Models

### OpenRouter usage

Top models by tokens (prompt + completion) on OpenRouter on 2026-12-13, one day's snapshot. Last week: the model's rank on last week's page, new when it was not ranked there.

| # | Model | Tokens | Last week |
| ---: | :--- | ---: | :---: |
| 1 | [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) | 83.79T | 1 |
| 2 | [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) | 14.72T | 2 |
| 3 | [meta/muse-ember-1.1-20261208](https://openrouter.ai/meta/muse-ember-1.1-20261208) | 14.48T | new |
| 4 | [deepseek/deepseek-v4.1-flash-20260910](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20260910) | 12.50T | 3 |
| 5 | [anthropic/claude-opus-5.5-20260921](https://openrouter.ai/anthropic/claude-opus-5.5-20260921) | 11.56T | 4 |
| 6 | [moonshotai/kimi-k3.1-pro-20261023](https://openrouter.ai/moonshotai/kimi-k3.1-pro-20261023) | 8.42T | 7 |
| 7 | [openai/gpt-6-luna-20260922](https://openrouter.ai/openai/gpt-6-luna-20260922) | 8.40T | 5 |
| 8 | [tencent/hy4-flash-20261116](https://openrouter.ai/tencent/hy4-flash-20261116) | 7.20T | 6 |
| 9 | [minimax/minimax-m3.1-flash-20261019](https://openrouter.ai/minimax/minimax-m3.1-flash-20261019) | 4.23T | 9 |
| 10 | [amazon/ergo-1.0-20261201](https://openrouter.ai/amazon/ergo-1.0-20261201) | 3.85T | 11 |
| 11 | [nvidia/nemotron-3-ultra-550b-a55b-20260604](https://openrouter.ai/nvidia/nemotron-3-ultra-550b-a55b-20260604) | 3.70T | 8 |
| 12 | [anthropic/claude-haiku-5.5-20261007](https://openrouter.ai/anthropic/claude-haiku-5.5-20261007) | 3.50T | 10 |
| 13 | [google/gemini-4-neon-20261118](https://openrouter.ai/google/gemini-4-neon-20261118) | 3.35T | 14 |
| 14 | [anthropic/claude-sonnet-5.5-20260928](https://openrouter.ai/anthropic/claude-sonnet-5.5-20260928) | 3.27T | 15 |
| 15 | [meta/muse-spark-1.3-contributor-20260902](https://openrouter.ai/meta/muse-spark-1.3-contributor-20260902) | 3.19T | 12 |
| 16 | [typesafe/jev-1.13-20260917](https://openrouter.ai/typesafe/jev-1.13-20260917) | 3.00T | 16 |
| 17 | [typesafe/jev-1.14-20261014](https://openrouter.ai/typesafe/jev-1.14-20261014) | 3.00T | 18 |
| 18 | [openai/gpt-6.2-sol-20261117](https://openrouter.ai/openai/gpt-6.2-sol-20261117) | 2.66T | 19 |
| 19 | [z-ai/glm-5.3-20260816](https://openrouter.ai/z-ai/glm-5.3-20260816) | 2.64T | 13 |
| 20 | [z-ai/glm-5.4-20261202](https://openrouter.ai/z-ai/glm-5.4-20261202) | 2.39T | 20 |

### Hugging Face trending

*Ranked by likes gained in the last 7 days; 🔥 also on last week's Trends page; quantised copies of a release share its row.*

| # | Model | Likes (total) | Downloads (30 days) | Summary |
| ---: | :--- | ---: | ---: | :--- |
| 1 | 🔥 [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) (+ [unsloth/Qwen4-35B-A3B-GGUF](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF), [ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF)) | 9,415 | 290,818 | 56B image-text-to-text model, Apache-2.0 license. |
| 2 | 🔥 [ideogram-ai/Ideogram-4.6-dev](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev) | 1,050 | 6,432 | 9.2B image-to-image model, license listed as "other". |
| 3 | [deepseek-ai/DeepSeek-V4.1-Flash-1214](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) | 814 | 0 | 763B image-text-to-text model, MIT license. |
| 4 | 🔥 [CohereLabs/cohere-transcribe-2.0](https://huggingface.co/CohereLabs/cohere-transcribe-2.0) | 990 | 26,424 | 2.1B automatic-speech-recognition model, Apache-2.0 license. |
| 5 | 🔥 [Nanbeige/Nanbeige4.3-3B](https://huggingface.co/Nanbeige/Nanbeige4.3-3B) | 1,478 | 10,420 | 4.1B text-generation model, Apache-2.0 license. |
| 6 | [ACE-Music/ACE-Music-V1-Flash](https://huggingface.co/ACE-Music/ACE-Music-V1-Flash) | 665 | 3,428 | Text-to-audio model of unlisted size, license listed as "other". |
| 7 | [ideogram-ai/Ideogram-4.6-dev-Comfy](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev-Comfy) | 850 | 267,159 | Image-to-image model of unlisted size, license listed as "other". |
| 8 | [ukisai/Swift-Qwen4-35B-A3B](https://huggingface.co/ukisai/Swift-Qwen4-35B-A3B) | 456 | 2,184 | 56B image-text-to-text model whose name references Qwen4-35B-A3B, Apache-2.0 license. |
| 9 | [GensPI/Vidu-S3](https://huggingface.co/GensPI/Vidu-S3) | 675 | 0 | Image-to-video model of unlisted size, license listed as "other". |
| 10 | 🔥 [baidu/Unlimited-SVG](https://huggingface.co/baidu/Unlimited-SVG) | 3,253 | 40,463 | 3.3B image-text-to-text model, MIT license. |
| 11 | [google/magenta-realtime-3](https://huggingface.co/google/magenta-realtime-3) | 479 | 14,969 | Audio-to-audio model of unlisted size, CC-BY-4.0 license. |
| 12 | 🔥 [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) | 15,535 | 3,249,537 | Image-to-video model of unlisted size, license listed as "other". |

---

## Research

| Paper | Summary |
| :--- | :--- |
| [Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs](http://arxiv.org/abs/2612.11046v1) | Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs proposes principled designs for scaling frontier LLMs' long-horizon, black-box penetration and exploitation abilities, arguing that existing single-vulnerability benchmarks miss these demands and saturate via public proof-of-concept exploits (the excerpt gives no result). |
| [Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents](http://arxiv.org/abs/2612.07455v1) | Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents presents the self-evolution layer of the open-source S-Code harness, which turns verified repairs into approved reusable "Experiences" without changing weights and shares "Skills" with other agents once two non-publisher evaluators report qualifying results (the excerpt gives no result). |
| [Forensic Localization in LLM Multi-Agent Systems](http://arxiv.org/abs/2612.09438v1) | Forensic Localization in LLM Multi-Agent Systems frames tracing an incorrect, attacker-induced tool invocation back to its root-cause compromised module as a three-level forensic task, complementing defenses that adaptive attacks can circumvent (the excerpt gives no result). |
| [AWE-bench: Evaluating How Reliably LLM Agents Edit Language Model Weights](http://arxiv.org/abs/2612.06726v1) | AWE-bench measures how reliably editor LLMs repair Qwen3.5-0.8B by editing its weights without gradients, and across 69 runs by twelve editors on three tasks, success was rare. |
| [Specialize by Subtraction: Deployment-Specific Configuration of Coding Agents](http://arxiv.org/abs/2612.08852v1) | Specialize by Subtraction trims coding agents' tool sets to fit each deployment's workload, cutting recorded Claude Code charges by 24.2% on 50 Terminal-Bench tasks while each configuration kept a 78.0% completion rate. |
| [UnderPar: A Budget-Capped LLM Agent Harness for Lean Proof Optimization](http://arxiv.org/abs/2612.07926v1) | UnderPar is a Lean Refactor Arena entry that uses three Claude Opus 5.5 agents under a USD 3 per-problem budget to shorten Lean 4 proofs and reduce their elaboration cost, relying on ideas such as cached "delta conversations" (the excerpt gives no result). |
| [The Agent Runs in Ring 3: An Operating System Kernel for LLM Agents (AaOS)](http://arxiv.org/abs/2612.14107v1) | AaOS is, by the authors' account, the first operating-system kernel that runs an LLM agent as untrusted, moving defenses against planted instructions outside the agent in the manner of an OS reference monitor (the excerpt gives no result). |
| [Equip, Don't Replace: Query-Time Memory Organisation with Retrieval as a Tool](http://arxiv.org/abs/2612.09750v1) | Equip, Don't Replace introduces a hybrid, query-adaptive retriever that sets a new state of the art on both ATM-Bench splits, where prior memory systems score below 20 QS on multi-evidence questions, and shows that even oracle retrieval leaves most such questions unanswered. |
| [Rethinking Search Agents Beyond Weights: Harness Evolution via Recursive Self-Improvement](http://arxiv.org/abs/2612.15230v1) | SearchEvo enables test-time recursive self-improvement of a search agent's harness, rather than its weights, using a seven-layer decomposition to tackle verification, attribution and editing challenges in open-web search (the excerpt gives no result). |
| [Short Branching: Revealing Early Resolvability in Software Engineering Agents](http://arxiv.org/abs/2612.08921v1) | Short Branching samples short, edit-only continuations from intermediate states of software engineering agents, and across 444 rollouts on 111 SWE-rebench issues it revealed shorter resolving paths in 54.6% of the 251 resolved rollouts. |

---

## Most discussed

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Anthropic announces Explore, a Claude artifacts app store](https://claude.com/resources/articles/explore-artifacts) | Hacker News | [160 points, 121 comments](https://news.ycombinator.com/item?id=50829443) | Anthropic launched Explore in beta on web and desktop, a marketplace for teams to discover and remix shared Claude artifacts. |
| [OpenAI claims a proof of Schanuel's conjecture [pdf]](https://github.com/openai/math/blob/main/preprints/Schanuels-conjecture-December-11-2026/paper.pdf) | Hacker News | [120 points, 78 comments](https://news.ycombinator.com/item?id=50869920) | — |
| [Why my developer agent never runs tests, and the rules that keep it on task](https://dev.to/shubham399/why-my-developer-agent-never-runs-tests-and-the-rules-that-keep-it-on-task-4odg) | Dev.to | [19 reactions, 96 comments](https://dev.to/shubham399/why-my-developer-agent-never-runs-tests-and-the-rules-that-keep-it-on-task-4odg) | The author describes a developer agent that never runs tests, instead completing tickets, scanning diffs for stubs, and handing off to QA with a BLOCKED status. |
| [Your agent passed every check — because your checks never ran](https://dev.to/tokenlat/your-agent-passed-every-check-because-your-checks-never-ran-3pi9) | Dev.to | [17 reactions, 52 comments](https://dev.to/tokenlat/your-agent-passed-every-check-because-your-checks-never-ran-3pi9) | The author illustrates an order agent that appeared to pass checks because a critical rule — refunds over 500 require manual review — was never actually executed. |
| [Your browser agent needs the password. Your LLM doesn’t.](https://dev.to/copyleftdev/your-browser-agent-needs-the-password-your-llm-doesnt-1be3) | Dev.to | [21 reactions, 31 comments](https://dev.to/copyleftdev/your-browser-agent-needs-the-password-your-llm-doesnt-1be3) | The author demonstrates a Rust worker that fetches passwords from a vault, validates live forms before release, and tests exactly what the browser agent observed. |

---

## Signals

Across the 5 agent category tables (35 rows), by stars gained in the last 7 days, the largest absolute gain was [stablyai/orca](https://github.com/stablyai/orca) (🕸️ Multi-agent & orchestration, row 1) with 182,048 (+19,830, +12%). The largest relative gain was [microsoft/FreeHand](https://github.com/microsoft/FreeHand) (🧰 Agent harnesses & frameworks, row 2) with 11,635 (+7,594, +188%). Both rows carry 🔥, so both were also on last week's page.

In the Agent & coding tool radar's OpenRouter rows, [Claude Code](https://claude.ai/code) (row 1) had the most tokens in the last 7 days, 20.74T tokens/week. It ranked week #2 / month #3 among OpenRouter apps, up 22% against its figure on last week's page.

Across the 6 data tool category tables (48 rows), by stars gained in the last 7 days, [man-group/ArcticDB](https://github.com/man-group/ArcticDB) (🗄️ Query engines & databases, row 1) had both the largest absolute and the largest relative gain: 3,003 (+308, +11%). The row has no 🔥, so it was not on last week's page.

In OpenRouter usage (one day's snapshot, on 2026-12-13), #1 was [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) with 83.79T tokens and #2 was [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) with 14.72T, so #1 had 5.7× #2's tokens. Both models held the same ranks, 1 and 2, as on last week's page.

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*