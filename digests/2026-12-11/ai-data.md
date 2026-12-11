# Data Engineering 2026-12-11

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-11) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-11/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-11/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-11/ai-policy) · **🟨 Data Engineering**

> Vendor items: 12 | Also new: 8 | Projects: 26 | Active today: 6 | Stable releases: 6 | Prereleases skipped: 0 | Spotted: 2 | Generated: 2026-12-11 14:53 UTC

---

## Highlights

- Azure Databricks users running GPT-5, GPT-5 mini, or GPT-5 nano: all three models are retired today, December 11, 2026; migrate GPT-5 to OpenAI GPT-6.1 Sol, GPT-5 mini to OpenAI GPT-6.1 Terra, and GPT-5 nano to GPT-6 Luna before API calls stop working.
- Unity Catalog administrators upgrading to v0.8.0: the release introduces breaking changes requiring a database schema upgrade before starting the new server, stricter permission checks by default, and repair of existing H2 databases with nullable `name` columns.
- Terraform provider for Snowflake users upgrading to v2.25.0: the `primary_key` argument in `snowflake_table` is replaced by `primary_key_constraint` (case-sensitive name) as a breaking change; Prefect 3.9.7–3.9.8 removes `orjson` from `prefect` and `prefect-client`, requiring the standard `json` serializer for new writes.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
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
| 2026-12-10 | [Lakewatch alert exports use serverless outbound IP addresses](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-alert-exports-use-serverless-outbound-ip-addresses) | If a firewall or IP allowlist protects a Lakewatch alert export destination, allow the Azure Databricks serverless outbound IP addresses for the workspace's region so exports keep reaching it. |
| 2026-12-10 | 🤖 [Genie for Industries is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#genie-for-industries-is-now-generally-available) | Genie for Industries reaches general availability, adding context engines with industry-specific definitions, metrics, partner connectors, and data so data teams build agents in Genie Code and business users query them in Genie One. |
| 2026-12-09 | [Base environments on classic compute are now in Public Preview](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#base-environments-on-classic-compute-are-now-in-public-preview) | Base environments on classic compute enter Public Preview, letting you manage Python dependencies in notebooks and jobs with standard access mode on Databricks Runtime 19 or above. |
| 2026-12-09 | [Run Lakewatch cloud storage ingestion when files arrive](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#run-lakewatch-cloud-storage-ingestion-when-files-arrive) | Lakewatch cloud storage datasources can now trigger ingestion when new files arrive at Unity Catalog volume or external location sources with file events enabled, which becomes the default for new datasources on those sources. |
| 2026-12-07 | [Repair finished tasks in running job runs](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#repair-finished-tasks-in-running-job-runs) | You can now repair finished tasks in a Lakeflow Jobs run while other tasks continue running, without waiting for the entire run to finish. |
| 2026-12-07 | [Zerobus Ingest MQTT endpoint is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#zerobus-ingest-mqtt-endpoint-is-now-generally-available) | The MQTT endpoint for Zerobus Ingest is now generally available. |

### Unity Catalog

- **Release:** [v0.8.0](https://github.com/unitycatalog/unitycatalog/releases/tag/v0.8.0) introduces breaking changes requiring a database schema upgrade before starting the new server, stricter permission checks by default, and repair requirements for existing H2 databases with nullable `name` columns. It also hardens authentication (cookie-authenticated writes require `X-Requested-With: XMLHttpRequest`, signing keys must use allowed JWKS URIs), encrypts secrets in S3/GCS credentials, and adds opt-in audit records for storage credentials and permission changes.

### MLflow

- **Release:** [v3.12.1](https://github.com/mlflow/mlflow/releases/tag/v3.12.1) fixes `mlflow.pyfunc.spark_udf` raising `InvalidVersion` on Databricks Serverless `{major}.x` runtime image strings, handles uncut `{major}.x` minor versions in `DatabricksRuntimeVersion.parse`, and converts absolute symlinks to relative symlinks in `spark_udf` environment archives.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-10 | [Tag-based data protection policies (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-tag-based-policies-ga) | Tag-based data protection policies become generally available for aggregation, row access, projection, and join policies, letting you assign policies to tags to automatically protect any tagged objects. |
| 2026-12-10 | [Tokenization policies (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-tokenization-policies-ga) | Tokenization policies reach general availability, letting you tokenize sensitive data during ingestion so original values are never written to the protected table. |
| 2026-12-10 | [Inverse functions for UDFs and external functions (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-alter-function-inverse-function-ga) | Inverse functions for UDFs and external functions are generally available; use `ALTER FUNCTION` to associate an inverse function such as detokenization or decryption with a function. |

*Also new:* [Snowflake Data Clean Rooms updates](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-dcr) · [OpenAI GPT-6.2 Sol and Astra models (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-openai-gpt-62-sol-astra-ga) · [Caller's-rights semantic views (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-semantic-views-callers-rights-preview) · [AI_EXTRACT updates (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-ai-extract-accuracy-ga) · [Composable semantic views (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-semantic-views-composability-preview) · [Cortex Sense (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-09-cortex-sense-preview) · [Claude Haiku 5.5, Grok 4.7, Gemini 4 Carbon and Hydrogen, and GPT-6.1 models (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-cortex-models-ga) · [Google Gemini 4 Neon model (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-10-gemini-4-neon-ga)

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | [Apache Iceberg V3 tables managed by the Lakehouse runtime catalog support the built-in GEOGRAPHY data type ( Preview )](https://docs.cloud.google.com/bigquery/docs/release-notes#December_10_2026) | BigQuery | Apache Iceberg V3 tables managed by the Lakehouse runtime catalog support the built-in `GEOGRAPHY` data type in preview, with full read and write interoperability across BigQuery and open source engines like Apache Spark. |
| 2026-12-10 | [BigQuery supports reading and writing GEOGRAPHY data in Apache Iceberg V3 tables managed by the Lakehouse runtime catalog ( Preview )](https://docs.cloud.google.com/bigquery/docs/release-notes#December_10_2026) | BigQuery | BigQuery supports reading and writing `GEOGRAPHY` data in Apache Iceberg V3 tables managed by the Lakehouse runtime catalog in preview, letting you use GoogleSQL geography functions such as `ST_GEOGFROMTEXT`, `ST_DISTANCE`, and `ST_DWITHIN` directly on `GEOGRAPHY` columns. |
| 2026-12-10 | [Share ontologies across organizations with IQ Sharing (Preview)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Share-ontologies-across-organizations-with-IQ-Sharing-Preview/ba-p/5464304) | Microsoft Fabric | IQ Sharing in Microsoft Fabric enters preview, enabling producers to share ontologies across organizations via a Share and invitation link so recipients get a Share Subscription in their own workspace with the shared data and context. |

---

## Open-source stack

### Dagster

- **Release:** [1.13.33](https://github.com/dagster-io/dagster/releases/tag/1.13.33) — improves performance of asset backfill ticks and run submission with fewer database queries per run; stops reloading runs from the database after most status changes; expands `dg list components` to include `dagster-census`, `dagster-databricks`, `dagster-omni`, `dagster-polytomic`, `dagster-sigma`, and `dagster-tableau`.

### Prefect

- **Release:** [3.9.7](https://github.com/PrefectHQ/prefect/releases/tag/3.9.7)–[3.9.8](https://github.com/PrefectHQ/prefect/releases/tag/3.9.8) — removes `orjson` from `prefect` and `prefect-client` (breaking change), requiring standard `json` serializer for new writes; 3.9.7 adds JSON parsing in `prefect deploy --job-variable`, masks Docket Redis URL in settings, preserves deployment concurrency slots during pause, and fixes redeploy unpausing paused deployments.

### DuckDB

- **News:** [Building Dynamic Analytical Queries in Java with jOOQ and DuckDB](https://duckdb.org/2026/12/09/jooq-duckdb-dynamic-analytical-queries.html) — describes using jOOQ for type-safe SQL construction in Java applications embedding DuckDB, avoiding brittle string concatenation for dynamic queries with varying filters, groupings, or columns.

### OpenMetadata

- **Release:** [2.0.11-release](https://github.com/open-metadata/OpenMetadata/releases/tag/2.0.11-release) — maintenance release improving Power BI lineage for Snowflake native queries and Dataflow Gen2 items; fixes Looker view lineage loss after failed clones; restores Unity Catalog view lineage ingestion; enhances GCS storage ingestion with Default Manifest and glob expansion matching S3 behavior; adds `partitionFolderPattern` regex to group date folders into partitioned containers for S3 and GCS.

**Quiet today:** [dbt Core](https://github.com/dbt-labs/dbt), [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage)

---

## Releases this week

| Date | Project | Version | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake) | [v2.25.0](https://github.com/snowflakedb/terraform-provider-snowflake/releases/tag/v2.25.0) | Replace `primary_key` with `primary_key_constraint` in `snowflake_table` (the `name` is case-sensitive) as a breaking change in Terraform provider for Snowflake v2.25.0, which also adds `primary_key_constraint`, `unique_constraint`, and `foreign_key_constraint` blocks, expands `IMPORT_PERMISSIVE_MODE` and `HIERARCHY_RENAMES` support, and adds preview resources for notification integrations, email, webhook, SNS, Pub/Sub, Event Grid, Storage Queue, plus `dbt_project`, `dcm_project`, `privacy_policy`, `maintenance_policy`, and `data_movement_rule` resources and data sources. |
| 2026-12-10 | [Databricks CLI](https://github.com/databricks/cli) | [v1.31.0](https://github.com/databricks/cli/releases/tag/v1.31.0) | Databricks CLI v1.31.0 fixes `auth token --host`, `auth logout`, and `auth describe --host` to match profiles differing only by default port, fixes `fs cp` to DBFS corrupting files on block upload retry, fixes delete commands failing with "Not Found" when a retried request finds the resource already deleted, retries fetching host metadata once after a dropped connection, and adds `aitools` commands that find skill links in `~/.codex/skills` and `~/.copilot/skills` when `CODEX_HOME` or `COPILOT_HOME` is set. |

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-10 | [Why Postgres synchronous replication doesn't have to cost 3x](https://clickhouse.com/blog/why-postgres-synchronous-replication-doesnt-have-to-cost-3x) | Hacker News | [112 points, 25 comments](https://news.ycombinator.com/item?id=50835970) | ClickHouse says its Managed Postgres achieves synchronous high availability with zero data loss using a lightweight WalListener and one standby, reducing compute costs compared to traditional 3x replication. |
| 2026-12-07 | C# NATS: C# AI and distributed computing ([nats-io/nats.net](https://github.com/nats-io/nats.net)) | Hacker News | [64 points, 21 comments](https://news.ycombinator.com/item?id=50797314) | The C# NATS project provides an async .NET client for NATS supporting pub/sub, request/reply, JetStream, key-value, object store, and services for AI and distributed computing. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*