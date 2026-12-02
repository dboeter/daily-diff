# Data Engineering 2026-12-03

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-03) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-03/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-03/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-03/ai-policy) · **🟨 Data Engineering**

> Vendor items: 13 | Also new: 11 | Projects: 26 | Active today: 6 | Stable releases: 4 | Prereleases skipped: 1 | Spotted: 0 | Generated: 2026-12-02 21:34 UTC

---

## Highlights

- On Databricks Runtime 19 and above and on serverless, Delta writes relying on legacy struct matching can be rejected under the new `INSERT ... BY NAME` / `MERGE` / `UPDATE` field matching; rebuild source structs to match the intended target schema before December 10, 2026.
- − Terraform provider for Databricks v1.146.0 removes the connection `secrets` argument; put entries in the existing `options` map as inline Unity Catalog secret references, each secret name wrapped in `{{secrets/...}}`.
- Prefect 3.9.6 requires raising pinned dependency versions to upgrade, so users pinning `fastapi<0.165` or `redis<8.2` must bump those pins.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-10 | [Upcoming behavior changes for Delta table writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-behavior-changes-for-delta-table-writes) | Azure Databricks | Rebuild source structs so their field names, order, and values match the intended target schema before December 10, 2026: on Databricks Runtime 19 and above and on serverless, `INSERT... BY NAME` matches nested struct fields by name while positional inserts match by position and `MERGE`/`UPDATE` match struct fields by name inside maps and nested arrays, so writes that rely on legacy matching can be rejected. |
| 2026-12-11 | [GPT-5 and GPT-5 mini will be retired on December 11, 2026](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-and-gpt-5-mini-will-be-retired-on-december-11-2026) | Azure Databricks | Recommended: migrate GPT-5 to OpenAI GPT-6.1 Sol and GPT-5 mini to OpenAI GPT-6.1 Terra by December 11, 2026, when both models are retired. |
| 2026-12-11 | [GPT-5 nano will be retired on December 11, 2026](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-nano-will-be-retired-on-december-11-2026) | Azure Databricks | Migrate to GPT-6 Luna (the recommended replacement) before December 11, 2026: GPT-5 nano is retired on that date and API calls to it are not redirected afterward. |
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
| 2026-11-30 | ⚠️ [Upcoming behavior changes for Delta table writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-behavior-changes-for-delta-table-writes) | Rebuild source structs so their field names, order, and values match the intended target schema before December 10, 2026: on Databricks Runtime 19 and above and on serverless, `INSERT... BY NAME` matches nested struct fields by name while positional inserts match by position and `MERGE`/`UPDATE` match struct fields by name inside maps and nested arrays, so writes that rely on legacy matching can be rejected. |
| 2026-12-02 | 🤖 [RTX PRO 6000 GPUs are generally available on AI Runtime](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#rtx-pro-6000-gpus-are-generally-available-on-ai-runtime) | AI Runtime supports the `1xRTX6000` accelerator—a single NVIDIA RTX PRO 6000 GPU with 96 GB of GPU memory—selected from the Serverless GPU menu, set via `accelerator_type: GPU_1xRTX6000` in a workload YAML file, or set via `hardware_accelerator: GPU_1xRTX6000` for a bundle task, and notebooks on it require environment version 5 and above. |
| 2026-12-01 | [REPLACE USING flows are now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#replace-using-flows-are-now-generally-available) | `REPLACE USING` flows work in Lakeflow pipelines and in standalone streaming tables defined in SQL on Databricks Runtime 18.2 and above, replacing target rows whose key columns match a series of partial snapshots, with a `SEQUENCE BY` column making the highest sequence per key win even when updates arrive out of order. |
| 2026-12-01 | [Large task values will soon be available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#large-task-values-will-soon-be-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting in January 2027, workspaces with the compliance security profile enabled get large task values by default, letting tasks in Lakeflow Jobs set task values up to 8 MB (up from 48 KiB) on Databricks Runtime 19 and above on classic compute or environment version 6 and above on serverless compute. |
| 2026-12-01 | 🤖 [Lakewatch investigations (Experimental)](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-investigations-experimental) | Investigations in Lakewatch collect one or more alerts so Genie can triage them together—planning the work as tasks, querying security data, recording findings with supporting evidence, and proposing a verdict you can review, correct, and close. On alerts, `Create investigation` replaces `Triage`. |
| 2026-11-30 | 🤖 [New Azure Databricks-provided MCP connectors will use system.connectors](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#new-azure-databricks-provided-mcp-connectors-will-use-systemconnectors) | New Azure Databricks-provided MCP connectors will be created in the `system.connectors` schema while existing ones stay in `system.ai`, starting the week of December 7, 2026. A managed ABAC policy grants account users `EXECUTE` on Azure Databricks-provided MCPs in the `system` catalog (including the Genie One MCP), and applying the governed tag `block_default_mcp_access` excludes an MCP service from that default grant. |
| 2026-11-30 | [Publish metric views to Power BI (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#publish-metric-views-to-power-bi-beta) | Unity Catalog metric views can be published to Power BI as semantic models that reference the metric view so Power BI queries it directly, with eligible metric view measures becoming DAX measures; workspace admins enable `Publish Metric Views To Power BI` from the Previews page. |

*Also new:* [Power BI and Tableau Cloud connectors for BI imports (Public Preview)](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#power-bi-and-tableau-cloud-connectors-for-bi-imports-public-preview) · [Query templates in the Azure Databricks Excel Add-in](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#query-templates-in-the-azure-databricks-excel-add-in) · [Dashboard enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#dashboard-enhancements)

### Databricks CLI

- **Release:** [v1.29.0](https://github.com/databricks/cli/releases/tag/v1.29.0) fixes automatic installation of Databricks AI tools: a Databricks skill you placed in a coding agent's skills directory (for example `~/.cursor/skills/databricks-sql`) is no longer moved to a temporary directory before `databricks aitools install` has run, and a coding agent's CLI is no longer run after a command you ran for something else, which could make a Databricks plugin install run out of time.

### Terraform provider for Databricks

- **Release:** [v1.146.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.146.0) removes the connection `secrets` argument; entries now go in the existing `options` map as inline Unity Catalog secret references, with each secret name wrapped in `{{secrets/...}}`.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [dbt-databricks](https://github.com/databricks/dbt-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-01 | [Temporary role grants to users (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-temporary-role-grants-ga) | GRANT ROLE lets you set an account-role grant to a user to expire, so the user loses access through that grant without a separate revoke. |
| 2026-12-01 | [CREATE OR ALTER and DCM Projects DEFINE for API, external access, and storage integrations (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-dcm-define-integrations-preview) | DCM Projects definition files can use `DEFINE API INTEGRATION`, `DEFINE EXTERNAL ACCESS INTEGRATION`, and `DEFINE STORAGE INTEGRATION` to declaratively manage API integrations, external access integrations, and storage integrations. |
| 2026-11-30 | [Orphan file deletion for Snowflake-managed Apache Iceberg™ tables (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-11-30-iceberg-orphan-file-deletion-preview) | For Snowflake-managed Apache Iceberg tables that use an external volume on Amazon S3, orphan file deletion detects files in table storage that no table references, tags them, and, if you choose, deletes them after a configurable period. |

*Also new:* [Semantic View Autopilot import from Horizon Catalog connectors on Azure (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-semantic-view-autopilot-connected-bi-import-azure-preview) · [Map charts in Workspaces (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-11-26-workspaces-map-charts-preview) · [Z.ai GLM 5.4 model (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-glm-5-4-preview)

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-11-30 | [On-Demand Billing for OneLake: Pay Only for What You Use](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/On-Demand-Billing-for-OneLake-Pay-Only-for-What-You-Use/ba-p/5428932) | Microsoft Fabric | On-demand billing and Fabric Zero-Provisioned (F0) bill OneLake transactions separately from Fabric capacity based on consumption, so you can read and write OneLake—alongside Fabric, Databricks, or Snowflake—at the existing pay-as-you-go price without maintaining Fabric capacity or hitting capacity constraints. |
| 2026-11-30 | [[Launched] Generally Available: Major Version Upgrade Validation for 8.0 to 8.4 – Azure Database for MySQL](https://azure.microsoft.com/updates?id=582067) | Azure updates | Azure Database for MySQL major version upgrades from 8.0 to 8.4 validate beforehand, checking for things 8.4 no longer supports—such as removed or changed server parameters and the `mysql_native_password` plugin—so problems surface before the upgrade starts rather than during it. |
| 2026-11-30 | [[Launched] Generally Available: Support for Up to Four Geo-Replicas with Hyperscale](https://azure.microsoft.com/updates?id=582195) | Azure updates | Azure SQL Database Hyperscale supports up to four geo-replicas for disaster recovery, regional scale-out, and migration scenarios. |

*Also new:* [Publish and consume Business Events with Eventstream (Generally Available)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Publish-and-consume-Business-Events-with-Eventstream-Generally/ba-p/5410767) · [You can view the data products that a Delta Sharing connection catalog has published to SAP Business Data Cloud (BDC), and unpublish them, in the Google Cloud console or with the gcloud biglake data-p…](https://docs.cloud.google.com/bigquery/docs/release-notes#December_02_2026) · [You can now use Google Drive objects with ObjectRef values and the OBJ.LIST, OBJ.MAKE_REF, and OBJ.FETCH_METADATA functions to discover and analyze unstructured data that's stored in Google Drive (Pre…](https://docs.cloud.google.com/bigquery/docs/release-notes#December_01_2026) · [[In preview] Public Preview: PITR Immutability](https://azure.microsoft.com/updates?id=582185) · [[In preview] Public Preview: IPv6 support for Azure Storage](https://azure.microsoft.com/updates?id=582247)

---

## Open-source stack

### dbt Core

- **Release:** [v1.12.8](https://github.com/dbt-labs/dbt/releases/tag/v1.12.8) fixes JSON schema validation to recognize the Databricks `merge_actions_explicit` config, plus additional Databricks, BigQuery and Snowflake configs such as BigQuery `enable_change_history` and Snowflake snapshot `table_format`.

### DuckDB

- **News:** [DuckDB Scales and DuckDB in Amazon Athena](https://duckdb.org/2026/12/01/duckdb-scales.html): DuckDB is now available as a managed service in Amazon Athena, and DuckDB says DuckDB Scales lets it scale out horizontally for workloads beyond 100 TB.

### Polars

- **News:** [Announcing Polars Nanook 0.14](https://pola.rs/posts/polars-nanook-0-14/): Polars Nanook 0.14 brings connected Glue and S3 Tables catalogs, serverless compute that starts in about a second, and query profiling from your agent through the MCP server.
- **News:** [Introducing Polars CLI](https://pola.rs/posts/announcing-agentic-polars-cli/): Polars SQL is available as a CLI, optimized for agentic iteration.

### Soda Core

- **Release:** [v4.33.0](https://github.com/sodadata/soda-core/releases/tag/v4.33.0) fixes the `sqlserver` connector to read `INFORMATION_SCHEMA` in uppercase so case-sensitive collations resolve it, and fixes `soda-cloud` to send only log levels Soda Cloud knows and fail clearly when a request does not complete.

**Quiet today:** [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

## Releases this week

| Date | Project | Version | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-01 | [Polars](https://github.com/pola-rs/polars) | [polars-cli-0.10.0](https://github.com/pola-rs/polars/releases/tag/polars-cli-0.10.0) | — |
| 2026-12-01 | [Snowpark Python](https://github.com/snowflakedb/snowpark-python) | [v1.59.0](https://github.com/snowflakedb/snowpark-python/releases/tag/v1.59.0) | Adds change-tracking reads via the `CHANGES` clause—`Session.table`, `DataFrameReader.table`, and `Table` accept `changes` (`"default"` or `"append_only"`) alongside `end_statement`, `end_offset`, `end_timestamp`, and `end_timestamp_type`, plus the `METADATA_ACTION`, `METADATA_ISUPDATE`, and `METADATA_ROW_ID` columns (not supported in local testing)—and a `snowflake.snowpark.mcp` module (Private Preview) whose `mcp_tool`, `Tool.from_procedure`, and `Tool.from_function` turn Python functions, stored procedures, and UDFs into Snowflake-managed MCP server tools. |
| 2026-11-30 | [Prefect](https://github.com/PrefectHQ/prefect) | [3.9.6](https://github.com/PrefectHQ/prefect/releases/tag/3.9.6) | Requires raising pinned dependency versions to upgrade—users pinning `fastapi<0.165` or `redis<8.2` must bump those pins—alongside fixes including a `redis` 8.2.0 bump that fixes docket worker spin/OOM after silent Redis connection loss and correcting `.state` of futures returned by `wait(timeout=...)` and `as_completed()`. |

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-01 | [Your Map is Lying to You: 5 SQL Checks for Bad Coordinates in Snowflake](https://medium.com/snowflake/your-map-is-lying-to-you-5-sql-checks-for-bad-coordinates-in-snowflake-25165b0505c0) | Snowflake on Medium | The author shows that latitude/longitude columns can be populated yet wrong—placeholders, swapped pairs, or points that only know the ZIP—in ways a null count won't reveal, and offers five plain-SQL checks (illustrated on a `my_schema.customer_locations` table) to catch them in Snowflake. |
| 2026-12-01 | [How Atlan Moved Its Data Platform from Spark and StarRocks to DuckDB on S3](https://duckdb.org/2026/12/01/atlan-metadata-platform-duckdb.html) | DuckDB blog | Atlan moved its metadata platform off Spark to in-process DuckDB over Parquet files and Iceberg tables in S3, then replaced StarRocks with a DuckDB service on ephemeral compute, cutting costs by about 40%. |
| 2026-11-30 | [The Fast and the Spurious: Taming Semantic Drift](https://medium.com/snowflake/the-fast-and-the-spurious-taming-semantic-drift-a09a0a66735d) | Snowflake on Medium | Through an anecdote where a new `partially_refunded` order status made orders quietly vanish from a revenue metric's filter, the author explains what semantic drift is and aims to show how to spot its kinds, recognize warning signs, and build processes to prevent it. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*