# Data Engineering 2026-12-09

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-09) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-09/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-09/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-09/ai-policy) · **🟨 Data Engineering**

> Vendor items: 12 | Also new: 5 | Projects: 26 | Active today: 5 | Stable releases: 4 | Prereleases skipped: 1 | Spotted: 0 | Generated: 2026-12-09 11:03 UTC

---

## Highlights

- Azure Databricks users on Databricks Runtime 19+ and serverless: rebuild source structs so field names, order, and values match the intended target schema before December 10, 2026, when `INSERT...BY NAME` matches nested struct fields by name, positional inserts match by position, and `MERGE`/`UPDATE` match struct fields by name inside maps and nested arrays, rejecting writes that rely on legacy matching.
- − Azure Databricks users of GPT-5, GPT-5 mini, and GPT-5 nano: migrate to GPT-6.1 Sol, GPT-6.1 Terra, and GPT-6 Luna respectively by December 11, 2026, when all three models are retired.
- Azure Databricks Genie users: from December 15, 2026, requests using a specific model stop being covered by the free monthly Genie allowance; only `Auto`, `Cost optimized`, or `Flash` remain covered.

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
| 2026-12-08 | ⚠️ [ABAC on views will soon be enabled by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#abac-on-views-will-soon-be-enabled-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting January 8, 2027, ABAC row filters and column masks on views become enabled by default for workspaces with the compliance security profile, requiring Databricks Runtime 19+; admins can enable the ABAC on Views preview now, and enabling the CREATE OR REPLACE VIEW preserves grants preview is recommended. |
| 2026-12-08 | [ABAC on views is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#abac-on-views-is-generally-available) | ABAC row filters and column masks on views are generally available, on by default for most workspaces, requiring Databricks Runtime 19+; if not enabled, admins can turn on the ABAC on Views preview and the CREATE OR REPLACE VIEW preserves grants preview. |
| 2026-12-08 | [Publishing metric views to Power BI is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#publishing-metric-views-to-power-bi-is-generally-available) | Unity Catalog metric views can be published to Power BI as semantic models that query the metric view directly, with eligible measures converted to DAX. |
| 2026-12-08 | [Attributed cost system table is in Beta](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#attributed-cost-system-table-is-in-beta) | The attributed cost system table `system.billing.attributed_cost` in Beta estimates each workload's share of shared SQL warehouse usage in DBUs and dollars at list price, including the query runner and source such as dashboard, job, notebook, alert, or Genie space. |
| 2026-12-07 | [Unity Catalog secrets in Unity Catalog connections are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#unity-catalog-secrets-in-unity-catalog-connections-are-generally-available) | Unity Catalog secrets can be used in Unity Catalog connections for Lakehouse Federation, Lakeflow Connect, and more, with secrets managed by Azure Databricks or backed by a cloud secret manager. |
| 2026-12-04 | [OneLake catalog federation will soon be available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#onelake-catalog-federation-will-soon-be-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting on or after January 15, 2027, OneLake catalog federation becomes available by default for workspaces with the compliance security profile, allowing Unity Catalog queries to run directly against OneLake storage; admins can enable it earlier from Previews. |
| 2026-12-03 | [Kafka-compatible APIs for Zerobus Ingest are now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#kafka-compatible-apis-for-zerobus-ingest-are-now-generally-available) | Kafka-compatible producer APIs for Zerobus Ingest in Lakeflow Connect are generally available, letting any Apache Kafka producer client ingest records into Unity Catalog Delta tables. |

*Also new:* [OAuth M2M authentication for JDBC Unity Catalog connections is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#oauth-m2m-authentication-for-jdbc-unity-catalog-connections-is-now-generally-available) · [Data Classification processes Japan workspace data within Japan](https://learn.microsoft.com/azure/databricks/release-notes/data-classification#data-classification-processes-japan-workspace-data-within-japan) · [Query the cost of your usage with the cost system table (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#query-the-cost-of-your-usage-with-the-cost-system-table-beta) · [Create and edit Lakeflow Designer files with consumer access (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#create-and-edit-lakeflow-designer-files-with-consumer-access-beta) · [Lakewatch enrichments](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-enrichments)

### MLflow

- **Release:** [v3.18.1](https://github.com/mlflow/mlflow/releases/tag/v3.18.1) fixes two CVEs in UI dependencies (probe-image-size, papaparse) and adds an experimental `inference.batchable` flag to `log_model`.

### Terraform provider for Databricks

- **Release:** [v1.147.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.147.0)–[v1.147.1](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.147.1) adds secret storage configuration on `databricks_schema`, GCP support for `databricks_mws_ncc_private_endpoint_rule`, token scope management, `databricks_account_iam_identity_visibility_filter_v2` resources, and serverless compute permissions; v1.147.1 fixes drift detection in `databricks_model_serving`.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-08 | 🤖 [Long-running agent tool calls in the Snowflake-managed MCP server are automatically backgrounded](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-mcp-agent-tool-wait) | In the Snowflake-managed MCP server, `CORTEXAGENTRUN` or `CODINGAGENT` tool calls without background are automatically backgrounded after around 45 seconds, returning a handle while the run continues. |
| 2026-12-08 | 🤖 [New Snowpark Container Services GPU_R4K instance family (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-spcs-gpu-r4k-instance-family-ga) | The `GPU_R4K` instance family is generally available for Snowpark Container Services on AWS, using NVIDIA RTX PRO 4500 GPUs (Blackwell) with 32 GB VRAM each, scaling to 8 GPUs (256 GB total) for model serving and batch inference. |
| 2026-12-08 | [ALTER APPLICATION PACKAGE ... DROP PATCH for Snowflake Native Apps (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-native-apps-drop-patch-preview) | `ALTER APPLICATION PACKAGE ... DROP PATCH` is in public preview for Snowflake Native Apps, letting providers drop an old or unused patch from an application package version. |

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-08 | [Azure Event Hubs shortcuts to Fabric eventstreams (Preview)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Azure-Event-Hubs-shortcuts-to-Fabric-eventstreams-Preview/ba-p/5436803) | Azure Event Hubs shortcuts to Fabric eventstreams in preview connect an existing customer-owned event hub as the eventstream's default stream, enabling Fabric Real-Time Intelligence to process, route, and analyze events without copying them into a separate default stream. |
| 2026-12-08 | [Strengthening security in Microsoft Fabric: Outbound Access Protection expands to more workloads](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Strengthening-security-in-Microsoft-Fabric-Outbound-Access/ba-p/5454801) | Workspace Outbound Access Protection expands across Microsoft Fabric workloads including Real-Time Intelligence (GA), Fabric Maps, Graph, Mirrored Catalogs, and Snowflake databases (preview), extending outbound data security controls. |

---

## Open-source stack

### DuckDB

- **News:** DuckDB says version 2.0 lets third parties publish custom extension repositories, allowing users to register them via `CREATE EXTENSION REPOSITORY` and install signed extensions from HTTPS, HTTP, S3, or local sources. [Third-Party Extension Repositories for DuckDB](https://duckdb.org/2026/12/08/create-extension-repository.html)

### Polars

- **News:** Polars reports that I/O stack improvements make cloud object store reads up to 4× faster on network-optimized instances and 2× faster on regular instances. [Filling the pipe: up to 4× faster cloud reads in Polars](https://pola.rs/posts/fast-object-store-reads/)

### Soda Core

- **Release:** [v4.34.0](https://github.com/sodadata/soda-core/releases/tag/v4.34.0) fixes SQL Server connection string credential escaping and adds the ability to cancel running queries with a server-side timeout.

**Quiet today:** [dbt Core](https://github.com/dbt-labs/dbt), [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-08 | [Three SELECTs and a Clone: Letting an Agent Repair a Snowflake Table Without Touching It](https://medium.com/snowflake/three-selects-and-a-clone-letting-an-agent-repair-a-snowflake-table-without-touching-it-4217b32773c5) | Snowflake on Medium | The author ran an open-source data agent on a real Snowflake account, showing what it read, what it fixed, and what it refused to guess. |
| 2026-12-07 | [Airflow 3 has assets now. What’s still different about Dagster?](https://dagster.io/blog/airflow-3-assets-vs-dagster) | Dagster blog | The author runs the same orders pipeline in Airflow 3 and Dagster, showing where a late batch and a failed dbt test appear and how to safely repair one day of data. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*