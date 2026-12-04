# Data Engineering 2026-12-04

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-04) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-04/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-04/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-04/ai-policy) · **🟨 Data Engineering**

> Vendor items: 13 | Also new: 6 | Projects: 26 | Active today: 3 | Stable releases: 2 | Prereleases skipped: 2 | Spotted: 1 | Generated: 2026-12-04 00:55 UTC

---

## Highlights

- − Azure Databricks users: an upcoming release makes the refreshed UI the default for all users, after which the previous design remains switchable back only in settings and only for a limited time.
- dlt users: dlt 1.33.0 ships breaking changes—follow-up SQL jobs (merge, scd2, upsert, replace from staging) now run in a transaction on duckdb, motherduck, ducklake, snowflake, and bigquery (disable via use_transactions_for_sql_jobs=False), plus behavior-changing fixes for qdrant, decimal columns, and empty snowflake results.
- dbt Core users: v2.0.15 masks DBT_ENV_SECRET_* values as ***** in command output and telemetry and fixes CVEs in the zip crate.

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
| 2026-12-02 | ⚠️ [A refreshed look for the Azure Databricks UI is coming soon](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#a-refreshed-look-for-the-azure-databricks-ui-is-coming-soon) | After the refreshed UI becomes the default for all users in an upcoming release, the previous design remains switchable back only in settings and only for a limited time. |
| 2026-12-04 | 🤖 [Analyze files in volumes with Genie Agents is generally available](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#analyze-files-in-volumes-with-genie-agents-is-generally-available) | Genie Agent authors can attach Unity Catalog volumes containing PDFs, Word documents, slide decks, and images, so business users can query across those files and the agent's structured data in Agent mode, with files parsed and indexed automatically and kept in sync as they change. |
| 2026-12-03 | [External knowledge sources are now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#external-knowledge-sources-are-now-generally-available) | Power BI connections now support lineage, and ontology and lineage are configured per connection instead of from the Previews page. |
| 2026-12-02 | 🤖 [Partner-powered AI features can now use models hosted by Databricks, Inc.](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#partner-powered-ai-features-can-now-use-models-hosted-by-databricks-inc) | Features using the partner-powered AI features setting can now be powered by the Azure OpenAI service or by models hosted by Databricks, Inc. and its subprocessors, with usage subject to the Microsoft agreement or the Databricks MCSA, DPA, and, where applicable, BAA; no action is required, and an admin can disable the setting to stop using these models. |
| 2026-12-02 | [Data Storage in Governance Hub (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#data-storage-in-governance-hub-beta) | The Data page in Governance Hub adds a Data Storage view showing Unity Catalog table storage across the account, with drill-down from metastores to catalogs, schemas, and tables, 30-day growth, and flagging of large, low-usage tables as cleanup candidates. |
| 2026-12-02 | 🤖 [Genie Agents can now use other Genie Agents as subagents (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#genie-agents-can-now-use-other-genie-agents-as-subagents-beta) | A Genie Agent can attach other Genie Agents as subagents so the parent decides which to consult and folds their answers, tables, and charts into its response across several data domains in Agent mode; a workspace admin must turn on the `Subagents in Genie Agents` preview from the Previews page. |
| 2026-11-30 | [Genie Migrate can validate migrated data (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#genie-migrate-can-validate-migrated-data-beta) | Genie Migrate can validate data migrated from SQL Server or Azure Synapse against the migrated Unity Catalog tables, running a schema check then a row-count or count-plus-data diff; a workspace admin must turn on `Migration Projects Experimental Features` from the Previews page to use Data Validation. |

*Also new:* [Log in with the Databricks CLI from a machine without a browser (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#log-in-with-the-databricks-cli-from-a-machine-without-a-browser-beta) · [Unwrap Cribl records in Lakewatch cloud storage datasources](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#unwrap-cribl-records-in-lakewatch-cloud-storage-datasources) · [Configure native Claude Code and Codex settings (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#configure-native-claude-code-and-codex-settings-beta)

### Databricks CLI

- **Release:** [v1.30.0](https://github.com/databricks/cli/releases/tag/v1.30.0) fixes `databricks sync` and bundle file sync reporting a remote directory as deleted when it stays because it holds files that sync does not track, and prints a warning instead.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-04 | [Snowflake Postgres read replicas follow authentication changes on the leader](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-04-postgres-read-replica-authentication) | Changes to `AUTHENTICATIONAUTHORITY` or `AUTHENTICATIONPROPERTIES` on a Snowflake Postgres leader instance now propagate to each read replica, so you no longer reapply them on each replica. |
| 2026-12-04 | [Optima Clustering automatic clustering key selection (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-04-optima-clustering-key-selection-ga) | — |
| 2026-12-03 | 🤖 [CREATE OR ALTER and DCM Projects DEFINE for AI functions (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-03-dcm-define-ai-function-ga) | `DEFINE AI FUNCTION` in DCM Projects definition files lets you declaratively manage user-defined AI functions, which DCM Projects then manages across their deployment lifecycle. |

*Also new:* [Violation actions for data quality checks (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-data-quality-violation-actions) · [Migrate Tableau and Power BI dashboards from Horizon Catalog connectors on Azure (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-01-dashboards-connected-bi-migration-azure-preview) · [Snowflake Data Clean Rooms updates](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-03-dcr)

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-03 | [New metadata sync on SQL analytics endpoint (Generally Available)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/New-metadata-sync-on-SQL-analytics-endpoint-Generally-Available/ba-p/5446933) | Microsoft Fabric | New metadata sync makes data newly landed in a lakehouse table queryable via T-SQL within seconds and checks freshness when a query arrives, removing pipeline steps that only refresh metadata and avoiding reports that show stale numbers after a load finishes. |
| 2026-12-03 | [Upgrade existing SQL analytics endpoints with the new metadata sync upgrade APIs (Preview)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Upgrade-existing-SQL-analytics-endpoints-with-the-new-metadata/ba-p/5446936) | Microsoft Fabric | Existing SQL analytics endpoints can be upgraded to new metadata sync, with a read-only assessment of table readiness before anything changes, a result reported for every table, and user-controlled upgrade timing. |
| 2026-12-03 | [The BigQuery Migration Service interactive SQL translator provides query optimization suggestions in the Google Cloud console to help reduce slot consumption and bytes scanned (Preview)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_03_2026) | BigQuery | The BigQuery Migration Service interactive SQL translator offers query optimization suggestions in the Google Cloud console to help reduce slot consumption and bytes scanned. |

---

## Open-source stack

### dbt Core

- **Release:** [v2.0.15](https://github.com/dbt-labs/dbt/releases/tag/v2.0.15) fixes exposure of `DBT_ENV_SECRET_*` values in command output and telemetry by showing them as `*****`, and fixes CVEs in the `zip` crate.

### dlt

- **News:** [dltHub AI Harness for Cortex Code: new sources ready for Cortex Analyst](https://dlthub.com/blog/dlthub-ai-harness-for-cortex-code) says dltHub AI Harness now works with Snowflake Cortex Code and can load a new source into Snowflake with a semantic view for Cortex Analyst; dltHub says it is in private preview.

**Quiet today:** [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [DuckDB](https://github.com/duckdb/duckdb), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

## Releases this week

| Date | Project | Version | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-02 | [dlt](https://github.com/dlt-hub/dlt) | [1.33.0](https://github.com/dlt-hub/dlt/releases/tag/1.33.0) | Follow-up SQL jobs (merge, `scd2`, `upsert`, and replace from staging) now run in a transaction — atomically on `duckdb`, `motherduck`, `ducklake`, `snowflake`, and `bigquery`, with BigQuery concurrent loads retried after 5 s instead of queued and the behavior disabled via `use_transactions_for_sql_jobs=False` — a nested table whose write disposition does not match its root now raises `SchemaCorruptedException` (decouple it with a primary key), and `dlt init` no longer updates a verified source already in the project, failing and pointing to dlt init --update / `dlthub pipeline update`. Behavior-changing fixes include `qdrant` without a dataset name now truncating on `replace` and `refresh="drop_data"`, a `decimal` column with `precision` and no `scale` getting scale 0, and `snowflake` returning an empty arrow table for empty results, while the headline feature lets `dlthub pipeline update` / dlt init --update update only a source's files, merging local edits three-way and leaving config, secrets, and pipeline scripts untouched. |

---

## Spotted

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [We moved 1.7 TB off pgvector to our own Rust search engine](https://circleback.ai/blog/moving-meeting-search-off-postgres-and-pgvector) | Hacker News | [55 points, 25 comments](https://news.ycombinator.com/item?id=50731995) | The author moved 1.7 TB of vectors off pgvector into their own Rust search engine, Orion (backed by blob storage), which they say made search faster, more accurate, and a tenth the cost. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*