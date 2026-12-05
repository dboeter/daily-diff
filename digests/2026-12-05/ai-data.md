# Data Engineering 2026-12-05

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-05) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-05/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-05/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-05/ai-policy) · **🟨 Data Engineering**

> Vendor items: 12 | Also new: 5 | Projects: 26 | Active today: 2 | Stable releases: 1 | Prereleases skipped: 1 | Spotted: 1 | Generated: 2026-12-05 07:27 UTC

---

## Highlights

- Users of dagster-ssh's `SSHResource`/`ssh_resource` now have host keys verified by default, so connections fail unless the host is in a known-hosts file, and dagster-ssh now requires paramiko 2.12 or later.
- For Azure Databricks workspaces with the compliance security profile enabled, from January 5, 2027 dropping a column with governed tags via `CREATE OR REPLACE VIEW` fails with `CANNOT_DROP_TAGGED_COLUMN` unless the governed tags are removed first.
- From December 15, 2026, Genie requests that select a specific model are no longer covered by the free monthly Genie allowance; only `Auto`, `Cost optimized`, or `Flash` remain covered, with current promotions applying to all requests through January 31, 2027.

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
| 2026-12-03 | ⚠️ 🤖 [Upcoming change for Genie model selection](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-for-genie-model-selection) | From December 15, 2026, requests that use a specific model stop being covered by the free monthly Genie allowance; only requests using `Auto`, `Cost optimized`, or `Flash` remain covered. Current Genie promotions continue to apply to all requests through January 31, 2027. |
| 2026-12-03 | ⚠️ [CREATE OR REPLACE VIEW will soon preserve grants, comments, and tags by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#create-or-replace-view-will-soon-preserve-grants-comments-and-tags-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Remove governed tags on a view column before dropping it with `CREATE OR REPLACE VIEW`; starting January 5, 2027, workspaces with the compliance security profile enabled update views in-place and preserve grants, tags, and comments, otherwise the statement fails with `CANNOT_DROP_TAGGED_COLUMN`. To drop grants, tags, and comments explicitly, use `CREATE OR REPLACE VIEW <catalog>.<schema>.<view> NOCOPY * …`, with governed tags still retained. |
| 2026-12-02 | ⚠️ [Databricks Runtime 19: December 2, 2026](https://learn.microsoft.com/azure/databricks/release-notes/runtime/19#databricks-runtime-19-december-2-2026) | Remove governed tags on a view column before dropping it with `CREATE OR REPLACE VIEW`; otherwise the statement fails with `CANNOT_DROP_TAGGED_COLUMN`. `CREATE OR REPLACE VIEW` preserves grants, tags, and comments by updating views in-place, and `NOCOPY *` explicitly drops grants, tags, and comments while retaining governed tags. |
| 2026-12-04 | 🤖 [Choose models and reasoning effort across Genie](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#choose-models-and-reasoning-effort-across-genie) | A specific model and reasoning effort level can be selected in `Genie Code`, `Genie One`, and `Genie Agents`; `Auto` remains the recommended setting for best quality and value. An upcoming change affects how requests using a specific model count toward the free monthly Genie allowance. |
| 2026-12-03 | [UNDROP CATALOG and UNDROP SCHEMA are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#undrop-catalog-and-undrop-schema-are-generally-available) | `UNDROP CATALOG` and `UNDROP SCHEMA` recover dropped Unity Catalog catalogs or schemas in Databricks SQL and Databricks Runtime 19 and above; use `SHOW CATALOGS DROPPED` or `SHOW SCHEMAS DROPPED` to find dropped objects. |
| 2026-12-03 | [Custom tooltips for dashboard charts](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#custom-tooltips-for-dashboard-charts) | Area, bar, line, and scatter charts in AI/BI dashboards can use a custom tooltip that replaces default hover content with formatted text including values from your data and filters. |
| 2026-12-03 | 🤖 [Store your own Unity Gateway Skills in My Skills (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#store-your-own-unity-gateway-skills-in-my-skills-beta) | Private Unity Gateway Skills can be created in `My Skills`, under My Data in Catalog Explorer, without setting up a catalog, schema, or permissions first. A workspace admin must turn on the `Enable Per-user Home Volume` preview, and an account admin must turn on the `Enhanced Unity AI Gateway` preview. |
| 2026-12-02 | [CREATE OR REPLACE VIEW now preserves grants, comments, and tags by default](https://learn.microsoft.com/azure/databricks/release-notes/serverless#create-or-replace-view-now-preserves-grants-comments-and-tags-by-default) | `CREATE OR REPLACE VIEW` preserves grants, tags, and comments by updating views in-place; dropping a view column with governed tags fails with `CANNOT_DROP_TAGGED_COLUMN` unless governed tags are removed first. `NOCOPY *` explicitly drops grants, tags, and comments while retaining governed tags. |
| 2026-12-02 | [OAuth device code authorization will soon be generally available](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#oauth-device-code-authorization-will-soon-be-generally-available) | OAuth device code authorization supports workspace-level and account-level authorization to get an OAuth access token on a machine that can't open a browser by completing sign-in on another device. It is off by default and must be enabled by a workspace or account admin; it supports only a limited set of Azure Databricks OAuth applications, such as the Databricks CLI. |

*Also new:* [Genie One enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#genie-one-enhancements) · [Slack and Microsoft Teams Genie app notification destinations are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#slack-and-microsoft-teams-genie-app-notification-destinations-are-generally-available) · [Dashboard enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#dashboard-enhancements) · [Use GitHub Copilot subscriptions and the Copilot app with Unity Gateway](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#use-github-copilot-subscriptions-and-the-copilot-app-with-unity-gateway)

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-04 | [Snowflake App Runtime in Snowflake Native Apps (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-04-snowflake-app-runtime-in-native-apps-preview) | Snowflake App Runtime in Snowflake Native Apps lets a provider package a serverless Snowflake App Runtime app with a Native App and use it as the Native App's default UI. |
| 2026-12-04 | [Faster SCD Type 2 pipelines with Dynamic Tables](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-04-dynamic-tables-scd-type-2-lead-lag) | Dynamic Tables incremental refresh reuses stored values to reduce refresh work for supported definitions using top-level `LEAD` or `LAG` window functions. |
| 2026-12-03 | [Data Movement Policy Events scanner in the Trust Center (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-03-trust-center-data-movement-policy-events-scanner-ga) | The Data Movement Policy Events scanner in the Trust Center Data Security scanner package detects users who ran data movement operations that violated data movement policies. |

*Also new:* [Moonshot AI Kimi K3.1 Pro model (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-03-kimi-k31-pro-preview)

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Open-source stack

### dbt Core

- **News:** [How to cost-effectively use warehouse AI functions in your dbt project](https://docs.getdbt.com/blog/ai-function-guardrails): the dbt Developer blog lays out four strategies for keeping warehouse AI function spending under control in a dbt project, since AI functions in SQL are easy to write and equally easy to overspend on.

### Dagster

- **Release:** [1.13.32](https://github.com/dagster-io/dagster/releases/tag/1.13.32): `SSHResource` and `ssh_resource` now verify host keys by default (`no_host_key_check` defaults to `False`), so connections fail unless the host is in a known-hosts file, and `dagster-ssh` now requires paramiko 2.12 or later. The DuckDB, Snowflake and BigQuery I/O managers now validate the schema, table, database and column names they write, raising `DagsterInvariantViolationError` before any statement runs when a name is not a valid identifier.

**Quiet today:** [SQLMesh](https://github.com/SQLMesh/sqlmesh), [Apache Airflow](https://github.com/apache/airflow), [Prefect](https://github.com/PrefectHQ/prefect), [dlt](https://github.com/dlt-hub/dlt), [Apache Iceberg](https://github.com/apache/iceberg), [PyIceberg](https://github.com/apache/iceberg-python), [DuckDB](https://github.com/duckdb/duckdb), [Polars](https://github.com/pola-rs/polars), [Trino](https://github.com/trinodb/trino), [Great Expectations](https://github.com/great-expectations/great_expectations), [Soda Core](https://github.com/sodadata/soda-core), [OpenLineage](https://github.com/OpenLineage/OpenLineage), [OpenMetadata](https://github.com/open-metadata/OpenMetadata)

---

Nothing new from Azure / Fabric & GCP today.

---

## Spotted

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Interview with Dov Alperin from Materialize on (streaming) databases](https://theconsensus.dev/p/2026/12/02/interview-with-dov-alperin-of-materialize.html?focus=1) | Lobste.rs | [15 points, 1 comment](https://lobste.rs/s/0niwef/interview_with_dov_alperin_from) | — |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*