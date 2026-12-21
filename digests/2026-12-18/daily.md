# Daily Diff 2026-12-18

## Needs attention

OpenAI [GPT-5 mini](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-mini-is-retired), [GPT-5 nano](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-nano-is-retired) and [GPT-5](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-is-retired) are retired in Databricks and no longer available, and API calls to them are not redirected. The recommended migrations are OpenAI GPT-6.1 Terra for GPT-5 mini, OpenAI GPT-6 Luna for GPT-5 nano and OpenAI GPT-6.1 Sol for GPT-5.

## Data

Data teams can define each pipeline stage, from raw to cleaned to served, in SQL with [Apache Iceberg materialized views](https://aws.amazon.com/about-aws/whats-new/2026/12/iceberg-materialized-views-for-data-pipelines/) in the AWS Glue Data Catalog, storing precomputed results as Iceberg tables. Incremental refresh now covers projections, filters and inner joins, and AWS testing found a representative analytics suite ran more than 9x faster than querying the underlying tables directly.

Teams can run Python inside a secure, isolated sandbox in [Genie One](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#code-execution-in-genie-one-ga), now generally available, for work beyond SQL such as advanced analyses. Code runs with existing permissions, so Unity Catalog governance and data access controls continue to apply.

Teams can use [Snowflake materialized virtual columns](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-materialized-virtual-columns), now generally available, which store values computed from an expression when rows are written. Queries can read stored values instead of recomputing the expression for every row.

Teams can analyze request-level spend through Unity Gateway using the [system.ai_gateway.cost table](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#request-level-cost-tracking-beta), in Beta, including Azure Databricks-hosted model charges and estimated external model spend. Costs can be joined with usage records and traces to investigate spend by model, user or coding agent session.

## AI

OpenRouter announced that [Mistral 5 Flash](https://openrouter.ai/mistralai/mistral-5-flash) and [Mistral 5 Nano](https://openrouter.ai/mistralai/mistral-5-nano) are available, multimodal models from Mistral AI that take text and image inputs for reasoning, coding and agentic workloads; Nano is for latency-sensitive scenarios.

## Policy

The [European Commission](https://ec.europa.eu/newsroom/dae/redirection/item/972532/en/2549) fined TikTok €1.91 billion for breaching the Digital Services Act over addictive design harming users, especially minors and vulnerable adults. [Politico Europe](https://www.politico.eu/article/eu-slaps-e1-9-billion-fine-on-tiktok-over-addictive-design/?utm_source=RSS_Feed&utm_medium=RSS&utm_campaign=RSS_Syndication) reported that the EU fined TikTok €1.9 billion over addictive design and ordered it to disable infinite scrolling and default video autoplay.
