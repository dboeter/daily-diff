# Data Platforms 2026-12-14

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-14) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-14/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-14/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-14/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-14/policy) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-14/weekly) · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-14/trends)

> Vendor items: 2 | Projects: 11 | Active today: 1 | Stable releases: 2 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-14 13:52 UTC

---

## Highlights

- − Azure Databricks workspaces using Genie with specific model selection: from December 15, 2026, requests that specify a model stop being covered by the free monthly Genie allowance; only requests using `Auto`, `Cost optimized`, or `Flash` remain covered. Current promotions continue for all requests through January 31, 2027
- Databricks Serverless users running MLflow `spark_udf`: MLflow v3.8.3 and v3.12.2 fix prebuilt environment archives being rejected by avoiding `..` symlinks
- Snowflake accounts embedding Streamlit apps over private connectivity: embedding Streamlit in Snowflake apps is now generally available; embed URL mint requests must be sent to the private URL instead of the public URL

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-15 | [Upcoming change for Genie model selection](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-for-genie-model-selection) | Azure Databricks | From December 15, 2026, requests that use a specific model stop being covered by the free monthly Genie allowance; only requests using `Auto`, `Cost optimized`, or `Flash` remain covered. Current Genie promotions continue to apply to all requests through January 31, 2027. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
| 2027-01-31 | [Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will no longer support the following fields](https://docs.cloud.google.com/bigquery/docs/release-notes#November_06_2026) | BigQuery | Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will drop support for the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema. |
| 2027-02-04 | [Zhipu AI GLM 5.2 is scheduled for retirement](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#zhipu-ai-glm-52-is-scheduled-for-retirement) | Azure Databricks | Zhipu AI GLM 5.2 is deprecated and will be retired on February 4, 2027, requiring migration to GLM 5.3 per the Legacy, deprecated, and retired models guidance. |
| 2027-02-25 | [Latest automatic expiration date for legacy OpenSharing open recipient tokens moved to February 25, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#latest-automatic-expiration-date-for-legacy-opensharing-open-recipient-tokens-moved-to-february-25-2027) | Azure Databricks | Recommended: rotate these tokens before February 25, 2027: OpenSharing open recipient tokens issued before February 25, 2026, with expiration dates after February 25, 2027, or with no expiration now auto-expire on February 25, 2027 (previously December 8, 2026), and rotated tokens use the new recipient-specific URL format. |
| 2027-03-15 | [Delivered Spark event logs will soon record fewer job and stage properties](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#delivered-spark-event-logs-will-soon-record-fewer-job-and-stage-properties) | Azure Databricks | Recommended: add Spark configuration to test log-analysis tools: Starting March 15, 2027, Spark event logs from classic compute on Databricks Runtime 14.3 LTS+ will no longer record SQL configuration properties and custom local properties set via setLocalProperty in SparkListenerJobStart and SparkListenerStageSubmitted events. |
| 2027-08-19 | [All Unity Catalog managed tables will be upgraded to catalog commits](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#all-unity-catalog-managed-tables-will-be-upgraded-to-catalog-commits) | Azure Databricks | After Databricks Runtime 15.4 LTS end of support on August 19, 2027, all Unity Catalog managed tables will be automatically upgraded to `catalog commits`, making Unity Catalog the system of coordination and enabling multi-statement transactions, external engine writes, and consistent governance; clients must plan for this breaking change before the 2027 deadline. |
| 2027-08-31 | [The BigQuery Storage API v1beta1 is deprecated and will be shut down on August 31, 2027](https://docs.cloud.google.com/bigquery/docs/release-notes#November_25_2026) | BigQuery | Migrate workloads from `v1beta1` to `v1` by August 31, 2027: after that date calls to the `v1beta1` endpoint fail with a `NOT_FOUND` error, so update connectors and client libraries to versions that default to the `v1` API. |

---

## Databricks

### MLflow

- **Release:** [v3.8.3](https://github.com/mlflow/mlflow/releases/tag/v3.8.3) and [v3.12.2](https://github.com/mlflow/mlflow/releases/tag/v3.12.2) fix `spark_udf` environment archives being rejected on Databricks Serverless by avoiding `..` symlinks in prebuilt archives.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-14 | [Embedding Streamlit in Snowflake apps over private connectivity (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-14-sis-embedding-private-connectivity-ga) | Enables embedding Streamlit in Snowflake apps in external pages over private connectivity; accounts using private connectivity must send embed URL mint requests to the private URL instead of the public URL. |
| 2026-12-14 | [Significant improvements to the data quality dashboard public preview](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-14-data-quality-dashboard-rbac) | The data quality monitoring dashboard in Snowsight is now open to all users in Enterprise Edition or higher accounts as part of the public preview. |

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

Nothing new from Azure / Fabric, AWS & GCP today.

---

## EU data law

- [Opzet van de regulatory sandbox (testomgeving voor regelgeving) onder de Cyber Resilience Act (CRA)](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28446&did=2026D65963) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*