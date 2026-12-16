# Data Platforms 2026-12-16

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-16) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-16/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-16/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-16/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-16/policy)

> Vendor items: 11 | Also new: 1 | Projects: 11 | Active today: 0 | Stable releases: 0 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-16 10:48 UTC

---

## Highlights

- − Azure Databricks users of Lakewatch Explorations: migrate any queries you want to keep before January 1, 2027, when the query page is retired.
- Azure Databricks workspaces using ANSI mode in Databricks Runtime 19 and above are affected by a breaking change in `array_contains` and `map_contains_key` with constant empty collections and NULL values starting on or after January 15, 2027; use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results.
- Azure Databricks users of Genie One and Genie Code now have their context layer named Unity Ontology (formerly Genie Ontology), with no stated stop-working date or migration action.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) | Azure Databricks | Migrate any queries you want to keep before January 1, 2027: the query page is retired then and a new query experience saves SQL with results and a revision for each run so results can be refined, shared, and permalinked. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
| 2027-01-31 | [Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will no longer support the following fields](https://docs.cloud.google.com/bigquery/docs/release-notes#November_06_2026) | BigQuery | Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will drop support for the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema. |
| 2027-02-04 | [Zhipu AI GLM 5.2 is scheduled for retirement](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#zhipu-ai-glm-52-is-scheduled-for-retirement) | Azure Databricks | Zhipu AI GLM 5.2 is deprecated and will be retired on February 4, 2027, requiring migration to GLM 5.3 per the Legacy, deprecated, and retired models guidance. |
| 2027-02-25 | [Latest automatic expiration date for legacy OpenSharing open recipient tokens moved to February 25, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#latest-automatic-expiration-date-for-legacy-opensharing-open-recipient-tokens-moved-to-february-25-2027) | Azure Databricks | Recommended: rotate these tokens before February 25, 2027: OpenSharing open recipient tokens issued before February 25, 2026, with expiration dates after February 25, 2027, or with no expiration now auto-expire on February 25, 2027 (previously December 8, 2026), and rotated tokens use the new recipient-specific URL format. |
| 2027-03-15 | [Delivered Spark event logs will soon record fewer job and stage properties](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#delivered-spark-event-logs-will-soon-record-fewer-job-and-stage-properties) | Azure Databricks | Recommended: add Spark configuration to test log-analysis tools: Starting March 15, 2027, Spark event logs from classic compute on Databricks Runtime 14.3 LTS+ will no longer record SQL configuration properties and custom local properties set via setLocalProperty in SparkListenerJobStart and SparkListenerStageSubmitted events. |
| 2027-03-15 | [Upcoming change: 14-day default lifetime for personal access tokens and OAuth secrets](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-14-day-default-lifetime-for-personal-access-tokens-and-oauth-secrets) | Azure Databricks | Check scripts, CI/CD pipelines, and Terraform for the new token lifetimes: new personal access tokens (PATs) and service principal OAuth secrets created without a lifetime expire after 14 days, with that default applying immediately to accounts created on or after December 17, 2026 and to existing accounts from March 15, 2027; from March 15, 2027 new PATs and OAuth secrets are capped at one year, and OAuth-secret requests longer than one year fail. |
| 2027-03-15 | [Upcoming requirement: network access controls for API access](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-requirement-network-access-controls-for-api-access) | Azure Databricks | API requests not governed by context-based ingress, IP access lists, or frontend private connectivity with public access disabled will be denied; accounts created on or after December 17, 2026 have default policies that deny API access until an admin adds allow rules, and existing accounts face enforcement starting March 15, 2027 (Premium tier in public regions only). |
| 2027-08-19 | [All Unity Catalog managed tables will be upgraded to catalog commits](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#all-unity-catalog-managed-tables-will-be-upgraded-to-catalog-commits) | Azure Databricks | After Databricks Runtime 15.4 LTS end of support on August 19, 2027, all Unity Catalog managed tables will be automatically upgraded to `catalog commits`, making Unity Catalog the system of coordination and enabling multi-statement transactions, external engine writes, and consistent governance; clients must plan for this breaking change before the 2027 deadline. |
| 2027-08-31 | [The BigQuery Storage API v1beta1 is deprecated and will be shut down on August 31, 2027](https://docs.cloud.google.com/bigquery/docs/release-notes#November_25_2026) | BigQuery | Migrate workloads from `v1beta1` to `v1` by August 31, 2027: after that date calls to the `v1beta1` endpoint fail with a `NOT_FOUND` error, so update connectors and client libraries to versions that default to the `v1` API. |

---

## Databricks

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-15 | ⚠️ 🤖 [Genie Ontology is now Unity Ontology](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#genie-ontology-is-now-unity-ontology) | The context layer for AI agents, including Genie One and Genie Code, is now `Unity Ontology`, with its docs in their own section, and `Genie Search` is now `Unity Search`; no stop-working date or migration action is stated. |
| 2026-12-18 | 🤖 [Dashboards in Genie One (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#dashboards-in-genie-one-beta) | Genie One can build dashboards as artifacts with KPIs, charts, filters, and pages, filter live data, refresh it, and use Ask Genie to explore the numbers. |
| 2026-12-18 | 🤖 [Live data in Genie One artifacts (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#live-data-in-genie-one-artifacts-beta) | Genie One artifacts can show live data, with an artifact's local metric views running each time someone opens it under that viewer's access, and Genie choosing live or snapshot data based on the prompt. |
| 2026-12-17 | [Lakehouse//RT captures table lineage (Public Preview)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakehousert-captures-table-lineage-public-preview) | `Unity Catalog` captures table-level lineage for read queries on `Lakehouse//RT` warehouses, including reads through views and CTEs, and surfaces them in Catalog Explorer and the lineage system tables. |
| 2026-12-16 | [Lakehouse Real-Time (Public Preview)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakehouse-real-time-public-preview) | `Lakehouse//RT` is a serverless SQL warehouse type for low-latency, high-concurrency workloads, delivering sub-second SQL read queries against Unity Catalog tables for applications, operational analytics, and dashboards with hundreds to thousands of concurrent users. Workspace admins can control access with the `Lakehouse RT` toggle on the `Previews` page. |
| 2026-12-15 | [Private network gateway is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#private-network-gateway-is-generally-available) | Serverless compute can connect to resources in a virtual network and on-premises networks through a managed gateway in supported regions. |
| 2026-12-15 | 🤖 [Azure Databricks Genie plugin for Microsoft 365 Copilot is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#azure-databricks-genie-plugin-for-microsoft-365-copilot-is-generally-available) · also on [Azure Databricks](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#azure-databricks-genie-plugin-for-microsoft-copilot-cowork-is-generally-available) | The Azure Databricks Genie plugin for Microsoft 365 Copilot lets users ask Genie One questions about Azure Databricks data in Copilot Chat without an @-mention. |
| 2026-12-15 | [Parse plain-text logs with regular expressions in Lakewatch](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#parse-plain-text-logs-with-regular-expressions-in-lakewatch) | Lakewatch cloud storage datasources can read plain-text logs with the `Text` file format, using a custom parser with regular expression patterns and named capture groups to extract fields and event time from each line. |
| 2026-12-15 | [Git CLI support for Git folders will soon be available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#git-cli-support-for-git-folders-will-soon-be-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting on or after February 5, 2027, workspaces with the compliance security profile enabled will have standard Git commands available by default in newly created eligible Git folders from a notebook, web terminal, or Genie Code. Workspace admins can manage access from the `Previews` page before default enablement. |
| 2026-12-14 | [Lakeflow Designer updates](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakeflow-designer-updates) | Lakeflow Designer adds `Prepare` actions for `Parse XML`, `Build JSON`, `Base64 encode`, `Convert binary`, and `Split text`, plus `Fill nulls` with average, median, or most common value and `Rename columns` prefix or suffix removal. It also lets a `Source` operator read workspace folders, marks an operator's row count stale after changes, and supports styling pivot tables from the preview. |

*Also new:* [GPT, Gemini, GLM, Kimi, and DeepSeek models support the Anthropic Messages API](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-gemini-glm-kimi-and-deepseek-models-support-the-anthropic-messages-api)

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-15 | [You can upgrade the edition of your BigQuery commitments and reservations in place without having to delete and recreate them (Preview)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_15_2026) | — |

---

Nothing new from Snowflake ([Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)) today.

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-15 | [❄️Diving deep into the Snowflake Semantic view’s verified queries❄️](https://medium.com/snowflake/%EF%B8%8Fdiving-deep-into-the-snowflake-semantic-views-verified-queries-%EF%B8%8F-3376d9ec0c84) | Snowflake on Medium | The author evaluated seven verified queries in a production Snowflake semantic view behind a Cortex Agent and found that Cortex Analyst treats them as trusted examples it reuses or adapts, while warning they are easy to get subtly wrong. One lesson is never to reference physical tables. |
| 2026-12-15 | [Do You Still Need dbt Snapshots for SCD Type 2? An Honest Answer for Snowflake Teams](https://medium.com/snowflake/do-you-still-need-dbt-snapshots-for-scd-type-2-an-honest-answer-for-snowflake-teams-7e5bdb41a317) | Snowflake on Medium | The author says the Dec 4 Snowflake change makes Dynamic Tables better at SCD2 but does not make dbt snapshots obsolete, because Dynamic Tables shape history while snapshots capture it. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*