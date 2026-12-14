# Weekly Diff 2026-12-14

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-14) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-14/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-14/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-14/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-14/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-14/policy) · **⬜ Weekly Diff** · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-14/trends)

> Items: 329 | Sources: the pages of 2026-12-08 to 2026-12-14 | Generated: 2026-12-14 13:52 UTC

---

Databricks set two deadlines in the week of 2026-12-08: a behavior change for Delta table writes and the retirement of its GPT-5 models. OpenAI introduced GPT-6.3 Astra, which coding agents added within a day. The European Commission designated AWS and Azure as the first cloud gatekeepers under the Digital Markets Act.

## Databricks deadlines and defaults

Behavior changes for [Delta table writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-behavior-changes-for-delta-table-writes) apply starting on or after 2026-12-10 in Databricks Runtime 19 and above and on serverless compute. INSERT ... BY NAME now matches nested struct fields by name, and positional inserts match them by position. Writes that depend on inconsistent legacy matching can be rejected during the transition. [GPT-5 and GPT-5 mini](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-and-gpt-5-mini-will-be-retired-on-december-11-2026) were set to retire on 2026-12-11, with GPT-6.1 Sol and GPT-6.1 Terra as recommended replacements. [GPT-5 nano](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-nano-will-be-retired-on-december-11-2026) retired the same day. Databricks says calls to it are not redirected.

On or after 2026-12-15, only requests that use Auto, Cost optimized or Flash will be covered by the [free monthly Genie allowance](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-for-genie-model-selection). Current promotions apply to all requests through 2027-01-31. In the same week, [Genie Agents](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#genie-agents-enhancements) gained the option to select a specific model. Starting in mid-December 2026, a managed [default_mcp_access policy](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#a-managed-abac-policy-will-grant-default-access-to-azure-databricks-provided-mcps) will grant account users EXECUTE on all Databricks-provided MCPs. Admins can opt a service out with the system.block_default_access tag set to mcp. Later, on or after 2027-01-15 with ANSI mode in Runtime 19 and above, [array_contains](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) on a constant empty array will return NULL, not false, for a NULL value.

*The new model picker and the narrower Genie allowance together suggest that choosing a specific model becomes a cost decision as well as a quality one. For workspaces that keep MCP access narrow, the default grant reverses the starting point: access is on unless a service is tagged out.*

## Tighter access control across the data stack

Snowflake made [tag-based policies](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-tag-based-policies-ga) generally available on 2026-12-10 for aggregation, row access, projection and join policies. [Tokenization policies](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-tokenization-policies-ga) also became generally available. They tokenize sensitive data during ingestion, so the original values are never written to the protected table. [Join policies](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-join-policies-ga) became generally available for Enterprise Edition or higher.

Open-source releases moved the same way. [Unity Catalog 0.8.0](https://github.com/unitycatalog/unitycatalog/releases/tag/v0.8.0) makes permission checks stricter by default and requires a database schema upgrade before the new server starts. It also warns against running 0.7.0 and 0.8.0 servers together. [Airflow 3.4.1](https://github.com/apache/airflow/releases/tag/3.4.1) adds a separate read permission for Dag bundles, and users without it get a 403. Its HITL detail endpoints now also require Task Instance read permission.

*In these releases, an upgrade carries permission work, not only a version bump. Grants and client settings become part of the upgrade plan.*

## GPT-6.3 Astra and model usage

OpenAI introduced [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/) as "our new flagship model for your hardest work." [Codex 0.177.3](https://github.com/openai/codex/releases/tag/rust-v0.177.3) made it the default model in its bundled catalog and made it available on Amazon Bedrock and Google Vertex AI. [Pi v1.10.0](https://github.com/earendil-works/pi/releases/tag/v1.10.0) added it and notes that it rejects reasoning effort none and minimal. An [Artificial Analysis article](https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence) ranks it #2 in its Intelligence Index. The article's headline places it 1 point behind Claude Fable 5.2 at ~4x lower cost per task.

On OpenRouter on 2026-12-13, [deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) stayed #1 with 83.79T tokens. [Muse Ember 1.1](https://openrouter.ai/meta/muse-ember-1.1-20261208) entered new at #3 with 14.48T. OpenRouter's [listing](https://openrouter.ai/meta/muse-ember-1.1:free) describes Muse Ember 1.1 as suited for high-volume coding and agent work. The [Claude Code](https://claude.ai/code) app ranked week #2 with 20.74T tokens/week (+22% vs previous week).

*A model listed on 2026-12-08 reaching third place by 2026-12-13 suggests that usage on OpenRouter can shift fast toward models pitched for agent work. A one-day snapshot shows this week's movement, not a lasting shift.*

## Agent security and cryptography safeguards

A write-up on [AI Hulud](https://www.air.security/blog-posts/ai-hulud) describes a new Shai-Hulud worm variant that targets the AI agent rather than the developer. It plants files that Claude, Gemini and Cursor read when a folder opens: a session-start hook, an always-on Cursor rule and a folder-open task.

[Claude Code v2.1.345](https://github.com/anthropics/claude-code/releases/tag/v2.1.345) added automatic model switching for messages that safeguards flag as cryptanalysis: Fable 5.2 switches to Fable 5.1, and Opus 5.5 to Opus 5. Separately, [Binnenlands Bestuur](https://www.binnenlandsbestuur.nl/digitaal/europa-vreest-afhankelijkheid-van-vs-bij-encryptiedreiging) reports, citing Reuters, that the NSA asked Google, OpenAI and Anthropic to pause their AI research into cryptography. A [statement from cryptography researchers](https://cryptography-letter.ai) calls on Anthropic and OpenAI to give the cryptography community access to state-of-the-art models under narrow safeguards.

*Repository files that agents load on opening a folder are, in this report, an attack surface of their own. The model a coding agent runs can now also change by safeguard rather than by user choice, which is worth watching while the cryptography dispute stays open.*

## EU and Dutch rules for cloud and AI

The European Commission [designated Amazon and Microsoft](https://digital-strategy.ec.europa.eu/en/news/commission-designates-amazons-and-microsofts-cloud-services-under-digital-markets-act) as the first gatekeepers for cloud computing services under the DMA, for AWS and Azure. The companies have six months to bring those services into full compliance. Under the [Data Act](https://eur-lex.europa.eu/eli/reg/2023/2854/oj), cloud and data processing providers may no longer charge for switching from 2027-01-12.

In the Netherlands, the AP and RDI opened the [Dutch AI Regulatory Sandbox](https://autoriteitpersoonsgegevens.nl/actueel/toezichthouders-bieden-begeleiding-bij-innovatieve-ai-ontwikkeling) on 2026-12-09. It gives developers guidance on applying the EU AI Act during development. The AP also more than doubled the original 23 participants in its [FRIA pilot](https://autoriteitpersoonsgegevens.nl/actueel/grote-belangstelling-voor-eerste-pilot-grondrechtenbeoordeling-ai-fria), which runs through March 2027.

*Both the DMA designation and the Data Act date concern the terms of moving workloads between clouds. What changes for AWS and Azure customers depends on compliance work due within the six months.*

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*