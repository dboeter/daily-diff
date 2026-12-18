# Data Platforms 2026-12-18

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-18) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-18/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-18/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-18/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-18/policy)

> Vendor items: 16 | Also new: 9 | Projects: 11 | Active today: 2 | Stable releases: 2 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-18 05:03 UTC

---

## Highlights

- − Azure Databricks users of OpenAI GPT-5: it is retired with no API redirect; migration to OpenAI GPT-6.1 Sol is recommended.
- Azure Databricks users with ANSI mode on Databricks Runtime 19+ need an array-size guard before `array_contains` to retain its previous false result for a constant empty array and NULL value by January 15, 2027.
- HIPAA-only Azure Databricks compliance-security-profile workspaces need to turn Web search in Genie Code and Genie One on then off before January 15, 2027 to keep it off when it defaults on.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) | Azure Databricks | Migrate any queries you want to keep before January 1, 2027: the query page is retired then and a new query experience saves SQL with results and a revision for each run so results can be refined, shared, and permalinked. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
| 2027-01-15 | [Upcoming change to the personal access token auto-scoping observation period](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-to-the-personal-access-token-auto-scoping-observation-period) | Azure Databricks | Starting January 15, 2027, personal access token auto-scoping will observe API usage for 14 days instead of 30 before applying inferred scopes, and the reminder email will arrive 3 days before enforcement instead of 7. The rollout is gradual by user cohort, so tokens might keep the 30-day observation period after that date. |
| 2027-01-15 | [Web search in Genie Code and Genie One will soon be on by default for HIPAA-only workspaces](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#web-search-in-genie-code-and-genie-one-will-soon-be-on-by-default-for-hipaa-only-workspaces) | Azure Databricks | Turn the `Web search in Genie Code and Genie One` setting on and then off before January 15, 2027 to keep web search off, because it will otherwise be on by default for HIPAA-only compliance-security-profile workspaces; other compliance standards still cannot use web search. |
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
| 2026-12-18 | ⚠️ 🤖 [Personalized starter questions in Genie One will soon be enabled by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#personalized-starter-questions-in-genie-one-will-soon-be-enabled-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting on or after January 18, 2027, Genie One will turn on starter-question suggestions by default for eligible workspaces with the compliance security profile enabled. Suggestions rely on recent activity or workspace popularity and reference only assets the user can access. |
| 2026-12-17 | ⚠️ [The deprecated all-apis scope is no longer offered in the UI](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#the-deprecated-all-apis-scope-is-no-longer-offered-in-the-ui) | Select specific scopes or auto-scope tokens: the UI no longer offers the `all-apis` scope for personal access tokens, OAuth secrets, or app connections. Existing `all-apis` credentials keep working, and the APIs still accept it. |
| 2026-12-17 | ⚠️ [Upcoming change to the personal access token auto-scoping observation period](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-to-the-personal-access-token-auto-scoping-observation-period) | Starting January 15, 2027, personal access token auto-scoping will observe API usage for 14 days instead of 30 before applying inferred scopes, and the reminder email will arrive 3 days before enforcement instead of 7. The rollout is gradual by user cohort, so tokens might keep the 30-day observation period after that date. |
| 2026-12-11 | ⚠️ 🤖 [GPT-5 mini is retired](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-mini-is-retired) | Recommended: migrate to OpenAI GPT-6.1 Terra; OpenAI GPT-5 mini is retired and no longer available, and API calls to GPT-5 mini are not redirected. |
| 2026-12-11 | ⚠️ 🤖 [GPT-5 nano is retired](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-nano-is-retired) | Recommended: migrate to OpenAI GPT-6 Luna; OpenAI GPT-5 nano is retired and no longer available, and API calls to GPT-5 nano are not redirected. |
| 2026-12-11 | ⚠️ 🤖 [GPT-5 is retired](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#gpt-5-is-retired) | Recommended: migrate to OpenAI GPT-6.1 Sol; OpenAI GPT-5 is retired and no longer available, and API calls to GPT-5 are not redirected. |
| 2026-12-17 | 🤖 [Code execution in Genie One (GA)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#code-execution-in-genie-one-ga) | Genie One can run Python in a secure, isolated sandbox for work beyond SQL, such as advanced analyses. Code runs on the user's behalf with existing permissions, so Unity Catalog governance and data access controls continue to apply. |
| 2026-12-17 | [Ingest SentinelOne activity logs with Lakewatch (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#ingest-sentinelone-activity-logs-with-lakewatch-beta) | Lakewatch can ingest SentinelOne management console activities through an API connector. |
| 2026-12-17 | 🤖 [Request-level cost tracking (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#request-level-cost-tracking-beta) | The `system.ai_gateway.cost` table enables request-level spend analysis through Unity Gateway, including Azure Databricks-hosted model charges and estimated external model spend. Costs can be joined with usage records and traces to investigate spend by model, user, or coding agent session. |
| 2026-12-16 | [Lakewatch scheduled detection rule time limits follow the schedule](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-scheduled-detection-rule-time-limits-follow-the-schedule) | The time limit for each SQL statement in a Lakewatch scheduled detection rule now follows the rule's schedule interval, with a minimum of 10 minutes. For example, an hourly rule can run its query for up to one hour, instead of the previous 10-minute limit for every rule. |
| 2026-12-16 | [ServiceNow notification destinations are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#servicenow-notification-destinations-are-generally-available) | ServiceNow notification destinations let you send notifications such as job run failures and SQL alerts to a ServiceNow table. Azure Databricks authenticates with OAuth 2.0 client credentials. |
| 2026-12-16 | [Asana notification destinations are generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#asana-notification-destinations-are-generally-available) | Asana notification destinations let you send notifications such as job run failures and SQL alerts to Asana. Each notification creates a task in an Asana project or triggers an Asana rule. |

*Also new:* [Improved Lakeflow Performance Observability is now on by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#improved-lakeflow-performance-observability-is-now-on-by-default-for-workspaces-with-the-compliance-security-profile-enabled) · [Power BI task for jobs is generally available with incremental refresh](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#power-bi-task-for-jobs-is-generally-available-with-incremental-refresh) · [External access to views through the Iceberg REST catalog is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#external-access-to-views-through-the-iceberg-rest-catalog-is-generally-available) · [Managed warehouse for MLflow is now in Public Preview](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#managed-warehouse-for-mlflow-is-now-in-public-preview) · [Genie Ontology is now Unity Ontology](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#genie-ontology-is-now-unity-ontology) · [Manage MCP connector access through Okta](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#manage-mcp-connector-access-through-okta)

### MLflow

- **Release:** [v3.18.2](https://github.com/mlflow/mlflow/releases/tag/v3.18.2) fixes `gateway:/` judges with an explicit `base_url` when the tracking URI is a non-HTTP backend. The patch fixes `spark_udf` environment archive extraction when symlink targets contain `..`.

### Databricks CLI

- **Release:** [v1.32.0](https://github.com/databricks/cli/releases/tag/v1.32.0) rejects resource keys containing `*`, with `bundle destroy`, `bundle deployment unbind` and `bundle summary` only warning; such resources can't be referenced or have permissions. Renaming a deployed resource recreates it; to keep it, unbind it, rename the key and bind it again.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-11 | [Materialized virtual columns (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-materialized-virtual-columns) | Snowflake materialized virtual columns store values computed from an expression when rows are written, so queries can read the stored values instead of recomputing the expression for every row. |

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-17 | 🤖 [Conversational analytics now supports the AI.TRANSLATE function to translate text strings between languages](https://docs.cloud.google.com/bigquery/docs/release-notes#December_17_2026) | BigQuery | Conversational analytics supports the `AI.TRANSLATE` function to translate text strings between languages. |
| 2026-12-17 | [[In preview] Public Preview: Change Data Capture (CDC) for Azure Database for PostgreSQL elastic clusters](https://azure.microsoft.com/updates?id=571509) | Azure updates | Change data capture for Azure Database for PostgreSQL elastic clusters captures and streams inserts, updates, and deletes from distributed PostgreSQL tables. Downstream systems can process incremental changes. |
| 2026-12-17 | [Apache Iceberg materialized views now build entire data lake pipelines in SQL and run queries up to 9x faster](https://aws.amazon.com/about-aws/whats-new/2026/12/iceberg-materialized-views-for-data-pipelines/) | AWS What's New | Apache Iceberg materialized views let data teams define each pipeline stage, from raw to cleaned to served, in SQL and store precomputed results as Iceberg tables in the AWS Glue Data Catalog. Incremental refresh now covers projections, filters, and inner joins, and AWS testing found a representative analytics suite ran more than 9x faster than querying the underlying tables directly. |

*Also new:* [AWS Clean Rooms supports larger worker types up to 32 vCPU for PySpark](https://aws.amazon.com/about-aws/whats-new/2026/12/aws-clean-rooms-32-vcpu-worker-types-pyspark) · [Amazon MWAA Provisioned environments now available in AWS GovCloud (US)](https://aws.amazon.com/about-aws/whats-new/2026/12/amazon-mwaa-provisioned-aws-govcloud/) · [Amazon EMR on EC2 is now available in Middle East (Saudi Arabia) and South America (Chile)](https://aws.amazon.com/about-aws/whats-new/2026/12/emr-ec2-saudi-arabia-chile/)

---

## EU data law

- [The EU Digital Omnibus: Key Issues to Watch in 2027](https://www.insideprivacy.com/artificial-intelligence/the-eu-digital-omnibus-key-issues-to-watch-in-2027/) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*