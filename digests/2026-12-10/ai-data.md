# Data Engineering 2026-12-10

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-10) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-10/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-10/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-10/ai-policy) · **🟨 Data Engineering** · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-10/ai-trends)

> Vendor items: 12 | Also new: 5 | Projects: 26 | Active today: 4 | Stable releases: 3 | Prereleases skipped: 1 | Spotted: 1 | Generated: 2026-12-10 08:12 UTC

---

## Highlights

- Azure Databricks workspaces on Runtime 19+ and serverless must rebuild source structs to match target schema field names, order, and values before December 10, 2026, when INSERT BY NAME matches nested struct fields by name and MERGE/UPDATE match struct fields by name inside maps and nested arrays.
- − Azure Databricks users of GPT-5 and GPT-5 mini should migrate to OpenAI GPT-6.1 Sol and GPT-6.1 Terra by December 11, 2026, when both models are retired.
- − Azure Databricks users of GPT-5 nano should migrate to GPT-6 Luna by December 11, 2026, when GPT-5 nano is retired and API calls are not redirected.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | [Upcoming behavior changes for Delta table writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-behavior-changes-for-delta-table-writes) | Azure Databricks | Rebuild source structs so their field names, order, and values match the intended target schema before December 10, 2026: on Databricks Runtime 19 and above and on serverless, `INSERT... BY NAME` matches nested struct fields by name while positional inserts match by position and `MERGE`/`UPDATE` match struct fields by name inside maps and nested arrays, so writes that rely on legacy matching can be rejected. |
| 2026-12-11 | [GPT-5 and GPT-5 mini will be retired on December 11, 2026](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-and-gpt-5-mini-will-be-retired-on-december-11-2026) | Azure Databricks | Recommended: migrate GPT-5 to OpenAI GPT-6.1 Sol and GPT-5 mini to OpenAI GPT-6.1 Terra by December 11, 2026, when both models are retired. |
| 2026-12-11 | [GPT-5 nano will be retired on December 11, 2026](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-nano-will-be-retired-on-december-11-2026) | Azure Databricks | Migrate to GPT-6 Luna (the recommended replacement) before December 11, 2026: GPT-5 nano is retired on that date and API calls to it are not redirected afterward. |
| 2026-12-15 | [Upcoming change for Genie model selection](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-for-genie-model-selection) | Azure Databricks | From December 15, 2026, requests that use a specific model stop being covered by the free monthly Genie allowance; only requests using `Auto`, `Cost optimized`, or `Flash` remain covered. Current Genie promotions continue to apply to all requests through January 31, 2027. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
| 2027-01-31 | [Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will no longer support the following fields](https://docs.cloud.google.com/bigquery/docs/release-notes#November_06_2026) | BigQuery | Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will drop support for the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema. |
| 2027-02-04 | [Zhipu AI GLM 5.2 is scheduled for retirement](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#zhipu-ai-glm-52-is-scheduled-for-retirement) | Azure Databricks | Zhipu AI GLM 5.2 is deprecated and will be retired on February 4, 2027, requiring migration to GLM 5.3 per the Legacy, deprecated, and retired models guidance. |
| 2027-02-25 | [Latest automatic expiration date for legacy OpenSharing open recipient tokens moved to February 25, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#latest-automatic-expiration-date-for-legacy-opensharing-open-recipient-tokens-moved-to-february-25-2027) | Azure Databricks | Recommended: rotate these tokens before February 25, 2027: OpenSharing open recipient tokens issued before February 25, 2026, with expiration dates after February 25, 2027, or with no expiration now auto-expire on February 25, 2027 (previously December 8, 2026), and rotated tokens use the new recipient-specific URL format. |
| 2027-08-19 | [All Unity Catalog managed tables will be upgraded to catalog commits](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#all-unity-catalog-managed-tables-will-be-upgraded-to-catalog-commits) | Azure Databricks | After Databricks Runtime 15.4 LTS end of support on August 19, 2027, all Unity Catalog managed tables will be automatically upgraded to `catalog commits`, making Unity Catalog the system of coordination and enabling multi-statement transactions, external engine writes, and consistent governance; clients must plan for this breaking change before the 2027 deadline. |
| 2027-08-31 | [The BigQuery Storage API v1beta1 is deprecated and will be shut down on August 31, 2027](https://docs.cloud.google.com/bigquery/docs/release-notes#November_25_2026) | BigQuery | Migrate workloads from `v1beta1` to `v1` by August 31, 2027: after that date calls to the `v1beta1` endpoint fail with a `NOT_FOUND` error, so update connectors and client libraries to versions that default to the `v1` API. |

---

## Databricks

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-09 | 🤖 [General availability and billing for CustomerLake Campaign Agents](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#general-availability-and-billing-for-customerlake-campaign-agents) | CustomerLake Campaign Agents becomes generally available on January 11, 2027, enabling audience building from Unity Catalog-governed data for marketing platforms, with billing starting February 1, 2027. |
| 2026-12-09 | [Account-level URLs for your Azure Databricks account (Public Preview)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#account-level-urls-for-your-azure-databricks-account-public-preview) | Azure Databricks now provisions system-generated account-level URLs in Public Preview; new custom URLs are no longer provisioned, though existing custom URLs continue to function. |
| 2026-12-07 | [Scoped OAuth secrets for service principals are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#scoped-oauth-secrets-for-service-principals-are-generally-available) | Scoped OAuth secrets for service principals are generally available, allowing restriction of secrets to specific API scopes (e.g., `sql`, `jobs`) so tokens cannot exceed those scopes. |

### MLflow

- **Release:** [v3.8.2](https://github.com/mlflow/mlflow/releases/tag/v3.8.2) fixes `mlflow.pyfunc.spark_udf` raising `InvalidVersion` on Databricks Serverless `{major}.x` runtime image strings and converts absolute symlinks to relative symlinks in `spark_udf` environment archives.
- **News:** [Write Human Feedback to an MLflow Trace from TypeScript and Read It Back](https://dev.to/gde/write-human-feedback-to-an-mlflow-trace-from-typescript-and-read-it-back-4696) demonstrates using the TypeScript SDK to add human feedback to MLflow traces and retrieve it.

### Terraform provider for Databricks

- **Release:** [v1.147.1](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.147.1) stops `databricks_model_serving` from showing drift in `min_replicas`, `max_replicas`, `min_provisioned_concurrency`, `max_provisioned_concurrency`, and `workload_size` for unset sizing units or entities without a `name`.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-09 | [Horizontal scaling for Snowflake App Runtime serverless apps (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-snowflake-app-runtime-serverless-horizontal-scaling-preview) | Snowflake App Runtime serverless apps gain horizontal scaling in Preview, automatically scaling out for traffic, scaling in when demand drops, and scaling to zero when requests stop. |
| 2026-12-09 | [INTEGRATIONS view in ORGANIZATION_USAGE (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-organization-usage-integrations-view-preview) | The `ORGANIZATION_USAGE` schema adds an `INTEGRATIONS` view in Preview, returning a row per integration across all organization accounts with metadata for API, catalog, external access, notification, security, and storage integrations. |
| 2026-12-09 | [Join policies (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-join-policies-ga) | Join policies are generally available for Enterprise Edition and higher accounts, providing a schema-level object that controls whether queries must join tables/views and restricts usable joining columns. |
| 2026-12-09 | [Snowflake App Runtime restrict users to apps only (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-snowflake-app-runtime-restrict-users-to-apps-preview) | Snowflake App Runtime in Preview allows administrators to restrict users to apps only by setting `ALLOWEDINTERFACES` to `APPS`, permitting access to app endpoints and Streamlit apps. |
| 2026-12-08 | 🤖 [Cortex Agents for Slack (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-cortex-agents-slack-preview) | Cortex Agents for Slack in Preview lets users install the Snowflake app in Slack and query data via Cortex Agents in direct messages and channels, with CoCo running multi-step analysis. |
| 2026-12-03 | 🤖 [Semantic View Autopilot import of Looker explores from Horizon Catalog connectors (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-03-semantic-view-autopilot-looker-import-preview) | Semantic View Autopilot in Preview can now create semantic views from Looker explores ingested via Horizon Catalog connectors, converting supported views, dimensions, joins, and measures. |

*Also new:* [Tools for Cortex AI Gateway (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-cortex-ai-gateway-tools-ga) · [Stable egress IP addresses for Horizon Catalog connectors (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-horizon-catalog-connectors-stable-egress-ips)

### Snowpark Python

- **Release:** [v1.60.0](https://github.com/snowflakedb/snowpark-python/releases/tag/v1.60.0) removes the experimental `Session.debug` API and fixes `DataFrameReader.documents()` failing to read files on external stages such as Amazon S3; it also adds `.heic` and `.heif` image support to `DataFrameReader.documents()` (Private Preview).

**Quiet today:** [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-09 | [Format-preserving encryption (FPE) functions are now available in BigQuery](https://docs.cloud.google.com/bigquery/docs/release-notes#December_09_2026) | BigQuery adds generally available format-preserving encryption (FPE) functions for encrypting and decrypting data while preserving original format, useful for structured data like credit card numbers and SSNs. |
| 2026-12-09 | [You can now use stream-to-table joins in continuous queries to analyze data from live event streams against slowly changing dimension tables without building lookup caches or restarting queries when d…](https://docs.cloud.google.com/bigquery/docs/release-notes#December_09_2026) | BigQuery continuous queries in Preview support stream-to-table joins against slowly changing dimension tables without lookup caches or query restarts, and `UNION ALL` to combine multiple `TUMBLE` aggregation outputs with different grouping keys or aggregates. |
| 2026-12-09 | [You can pass BYTES values to the BIT_AND, BIT_OR, and BIT_XOR bitwise aggregate functions (GA)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_09_2026) | BigQuery bitwise aggregate functions `BIT_AND`, `BIT_OR`, and `BIT_XOR` now accept `BYTES` values, generally available. |

*Also new:* [[In preview] Public Preview: PostgreSQL 19 support for the AI extension stack on Azure Database for PostgreSQL](https://azure.microsoft.com/updates?id=582477) · [Conditional reservation assignments and assignment precedence (Preview)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_09_2026) · [Query templates in Fabric data agents: Faster, more consistent answers for SQL and semantic models (Preview)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Query-templates-in-Fabric-data-agents-Faster-more-consistent/ba-p/5462763)

---

## Open-source stack

### dbt Core

- **News:** [dbt lint is here: up to 100x faster linting in dbt v2](https://docs.getdbt.com/blog/dbt-lint): dbt Core now includes a built-in SQL linter that reads existing .sqlfluff configurations and uses the same rule codes, so users don't have to reconfigure linting conventions; dbt claims up to 100x faster linting performance in dbt v2.

**Quiet today:** [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [DuckDB](https://github.com/duckdb/duckdb), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-09 | [One Semantic View, Three Front Doors: Trusted Conversational Analytics on Snowflake](https://medium.com/snowflake/one-semantic-view-three-front-doors-trusted-conversational-analytics-on-snowflake-3dea563c22d0) | Snowflake on Medium | The author tested an AI analyst against two semantic views and found the naive view returned revenue of 246,763.12 (including tax, cancelled and returned orders) versus the governed view's 164,753.30 matching finance, and active customers of 173 versus sales' 106, demonstrating that missing business logic in semantic definitions leads to confidently wrong answers. |

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-09 | [SQLite 3.55.0](https://www.sqlite.org/changes.html) | Hacker News | [78 points, 6 comments](https://news.ycombinator.com/item?id=50818487) | SQLite 3.55.0 adds SQLITE_LIMIT_CTES to harden against DoS, new CLI dot-commands for conditional scripting, a capable(X) function, and a .safe mode for recovery scripts. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*