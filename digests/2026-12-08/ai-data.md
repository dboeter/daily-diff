# Data Engineering 2026-12-08

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-08) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-08/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-08/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-08/ai-policy) · **🟨 Data Engineering**

> Vendor items: 12 | Also new: 10 | Projects: 26 | Active today: 1 | Stable releases: 0 | Prereleases skipped: 1 | Spotted: 3 | Generated: 2026-12-08 10:48 UTC

---

## Highlights

- Azure Databricks users on Databricks Runtime 19 and above and on serverless need to rebuild source structs so field names, order, and values match the target schema by December 10, 2026: `INSERT...BY NAME` matches nested struct fields by name while positional inserts match by position and `MERGE`/`UPDATE` match struct fields by name inside maps and nested arrays, so writes relying on legacy matching can be rejected.
- − Azure Databricks users of GPT-5, GPT-5 mini, and GPT-5 nano should migrate to OpenAI GPT-6.1 Sol, GPT-6.1 Terra, and GPT-6 Luna respectively by December 11, 2026, when all three models are retired and API calls to GPT-5 nano are not redirected.
- Azure Databricks Genie users see requests using a specific model excluded from the free monthly allowance starting December 15, 2026; only `Auto`, `Cost optimized`, or `Flash` model selections remain covered, with current promotions continuing through January 31, 2027.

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
| 2026-12-07 | [Azure Key Vault support in Unity Catalog will be enabled by default for workspaces with the compliance security profile](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#azure-key-vault-support-in-unity-catalog-will-be-enabled-by-default-for-workspaces-with-the-compliance-security-profile) | Azure Key Vault secret support in Unity Catalog becomes default for compliance-profile workspaces on Jan 7 2027, with early enablement via the Previews page. |
| 2026-12-07 | [Run per-micro-batch operations with streaming_batch_id() (GA)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#run-per-micro-batch-operations-with-streaming_batch_id-ga) | The `streaming_batch_id()` function is now generally available, allowing stateless per-micro-batch aggregation, deduplication, sorting, and window functions without `foreachBatch` or cross-batch state. |
| 2026-12-07 | [Azure Key Vault secrets in Unity Catalog are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#azure-key-vault-secrets-in-unity-catalog-are-generally-available) | Secrets from Azure Key Vault can now be referenced in connections, notebooks, and jobs under Unity Catalog governance, with only secret names and metadata stored and values read at runtime. |
| 2026-12-07 | [CAN VIEW permission for compute is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#can-view-permission-for-compute-is-generally-available) | The `CAN VIEW` permission grants read-only access to compute configurations, the Spark UI, and metrics without allowing code execution on the compute. |
| 2026-12-07 | [Replicate shared data across regions and clouds with OpenSharing Global Distribution (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#replicate-shared-data-across-regions-and-clouds-with-opensharing-global-distribution-beta) | OpenSharing Global Distribution (Beta) lets providers replicate shared data to each recipient's region, so recipients read locally and providers avoid cross-region and cross-cloud egress charges. |
| 2026-12-07 | [Databricks Runtime 19: December 7, 2026](https://learn.microsoft.com/azure/databricks/release-notes/runtime/19#databricks-runtime-19-december-7-2026) | Databricks Runtime 19 updates Java to Zulu21.54+201-CA and upgrades multiple Java libraries including the Databricks SDK, Caffeine, Netty, and Delta Sharing client. |

*Also new:* [Apply AI guardrails across Unity Catalog catalogs and schemas (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#apply-ai-guardrails-across-unity-catalog-catalogs-and-schemas-beta) · [File upload in Genie One and Genie Agents is now available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#file-upload-in-genie-one-and-genie-agents-is-now-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) · [Auto-scoping for personal access tokens is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#auto-scoping-for-personal-access-tokens-is-now-generally-available) · [Web search in Genie Code and Genie One is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#web-search-in-genie-code-and-genie-one-is-now-generally-available) · [Set a target freshness in Lakeflow pipelines (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#set-a-target-freshness-in-lakeflow-pipelines-beta) · [Lineage for user-defined functions is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lineage-for-user-defined-functions-is-now-generally-available) · [TeamDesk connector is available in Beta](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#teamdesk-connector-is-available-in-beta) · [Choose clustering keys on demand with OPTIMIZE EXTENDED (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#choose-clustering-keys-on-demand-with-optimize-extended-beta) · [Inspect service policy decisions in unified traces (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#inspect-service-policy-decisions-in-unified-traces-beta)

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-08 | [HTTP rules for external access integrations (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-08-http-rules-preview) | Snowflake now supports HTTP rules for external access integrations, letting you restrict outgoing requests by destination, method, and path, unlike network rules which allow all requests to named hosts. |
| 2026-12-07 | [Caller grants for shared database roles and SNOWFLAKE application roles](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-07-caller-grants-shared-database-roles) | Caller grants can now be given for shared database roles and SNOWFLAKE application roles, allowing restricted executables to assume those roles on the caller's behalf. |
| 2026-12-04 | [Feature policy creation and alteration rules (General availability)](https://docs.snowflake.com/en/release-notes/2026/10_43) | Feature policies now support both `blockedcreationrules` and `blockedcreationalterationrules`, with the latter evaluated on object alteration as well as creation. |

*Also new:* [AI mode for sensitive data classification (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-07-sensitive-data-classification-ai-mode-ga)

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | [Understand how much compute your SQL pools use with SQL Pool Insights (Generally Available)](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Understand-how-much-compute-your-SQL-pools-use-with-SQL-Pool/ba-p/5449414) | Microsoft Fabric | SQL Pool Insights adds vnode utilization metrics to `queryinsights.sql_pool_insights`, providing three new columns showing used vnodes, available vnodes, and warm cache vnodes, queryable via T-SQL. |
| 2026-12-07 | [[Launched] Generally Available: Terraform support for Azure HorizonDB](https://azure.microsoft.com/updates?id=578291) | Azure updates | Azure HorizonDB now has native Terraform support in the Azure Provider, allowing declarative provisioning and management of HorizonDB resources. |
| 2026-12-07 | [A Path Traversal vulnerability in Git branch handling was discovered and fixed in BigQuery Studio, Colab Enterprise, and Dataform](https://docs.cloud.google.com/bigquery/docs/release-notes#December_07_2026) | BigQuery | A path traversal vulnerability in Git branch handling has been fixed in BigQuery Studio, Colab Enterprise, and Dataform (see GCP-2026-092). |

---

## Open-source stack

### dbt Core

- **News:** [dbt Core on dltHub: run dlt and dbt together in one place](https://dlthub.com/blog/dbt-core-on-dlthub): dbt Core on dltHub enters private preview, letting users run existing dbt Core projects directly after dlt pipelines in a single environment without changing dbt models.

**Quiet today:** [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Dagster](https://github.com/dagster-io/dagster), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [DuckDB](https://github.com/duckdb/duckdb), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-07 | [Using Snowflake Semantic Views as a Semantic Layer for Power BI](https://medium.com/snowflake/using-snowflake-semantic-views-as-a-semantic-layer-for-power-bi-fb10802b43d7) | Snowflake on Medium | The author shows that Power BI issues 419 queries against a Snowflake semantic view, re-aggregating results itself without using window functions, QUALIFY, or PIVOT. |
| 2026-12-07 | [Schema Evolution in Snowflake: How to Know When Your RAW Tables Change](https://medium.com/snowflake/schema-evolution-in-snowflake-how-to-know-when-your-raw-tables-change-50abb93d72d9) | Snowflake on Medium | The author demonstrates using the `SchemaEvolutionRecord` to detect column additions, drops, renames, and type changes in RAW tables. |

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08 | [Show HN: Postbird – Lightweight Postgres GUI for Mac, Linux and Windows](https://postbirdapp.com/) | Hacker News | [66 points, 17 comments](https://news.ycombinator.com/item?id=50803342) | Postbird is a cross-platform PostgreSQL GUI client built with Electrobun and Bun, featuring lightweight instant startup and MIT open-source licensing. |
| 2026-12-03 | [Handling dates and times in SQL queries with PostgreSQL](https://www.mon-code.net/post/186/handling-dates-and-times-in-sql-queries-with-postgresql) | Hacker News | [46 points, 46 comments](https://news.ycombinator.com/item?id=50743840) | The article covers PostgreSQL date and time functions including now(), EXTRACT, date_trunc, to_char, interval, age(), and generate_series, with MySQL equivalents. |
| 2026-12-06 | [The Last Human Release of SQLite](https://hackernoon.com/the-last-human-release-of-sqlite) | Lobste.rs | [34 points, 28 comments](https://lobste.rs/s/cljmxt/last_human_release_sqlite) | SQLite creator Richard Hipp committed to supporting the database until 2050, but AI-generated bug reports have begun flooding the project. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*