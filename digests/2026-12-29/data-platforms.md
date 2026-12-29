# Data Platforms 2026-12-29

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-29) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-29/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-29/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-29/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-29/policy)

> Vendor items: 3 | Projects: 11 | Active today: 0 | Stable releases: 0 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-29 06:56 UTC

---

> 🚨 [Mistral AI discloses breach, asks users to rotate credentials](https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/) · bleepingcomputer.com · 2026-12-28<br>Who is affected: “Paris-based artificial intelligence (AI) company Mistral AI notified customers of a security breach after attackers accessed their Vibe sandboxes in early November.” What to do: “Mistral began emailing affected customers on December 24, urging them to revoke or rotate any secrets or credentials that may have been stored in their temporary Vibe environments.”

## Highlights

- − Azure Databricks Lakewatch Explorations users must migrate queries they want to keep before January 1, 2027, when the query page retires.
- Snowflake connector-python and JDBC driver users on affected versions: update to 4.7.3 and 4.3.4, respectively, to fix a high-severity workload-identity host-validation flaw.
- MLflow users on versions from 3.7.0 before 3.18.0: update to 3.18.0 to fix a high-severity authorization bypass via the `mlflow.artifactLocation` trace tag.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) | Azure Databricks | Migrate any queries you want to keep before January 1, 2027: the query page is retired then and a new query experience saves SQL with results and a revision for each run so results can be refined, shared, and permalinked. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
| 2027-01-15 | [Upcoming change to the personal access token auto-scoping observation period](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-to-the-personal-access-token-auto-scoping-observation-period) | Azure Databricks | Starting January 15, 2027, personal access token auto-scoping will observe API usage for 14 days instead of 30 before applying inferred scopes, and the reminder email will arrive 3 days before enforcement instead of 7. The rollout is gradual by user cohort, so tokens might keep the 30-day observation period after that date. |
| 2027-01-15 | [Web search in Genie Code and Genie One will soon be on by default for HIPAA-only workspaces](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#web-search-in-genie-code-and-genie-one-will-soon-be-on-by-default-for-hipaa-only-workspaces) | Azure Databricks | Turn the `Web search in Genie Code and Genie One` setting on and then off before January 15, 2027 to keep web search off, because it will otherwise be on by default for HIPAA-only compliance-security-profile workspaces; other compliance standards still cannot use web search. |
| 2027-01-31 | [Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will no longer support the following fields](https://docs.cloud.google.com/bigquery/docs/release-notes#November_06_2026) | BigQuery | Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will drop support for the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema. |
| 2027-01-31 | [Upcoming change: The AI Functions Asynchronous API will no longer accept text and path row keys](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-the-ai-functions-asynchronous-api-will-no-longer-accept-text-and-path-row-keys) | Azure Databricks | Rename the `text` or `path` row key in each JSONL input line to `content` before January 31, 2027. The AI Functions Asynchronous API will no longer accept `text` for `ai_classify` and `ai_extract` or `path` for `ai_parse_document`, though `ai_parse_document` batches reading a volume directory need no changes. |
| 2027-02-01 | [Notification recipient controls apply to every account starting February 1, 2027](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#notification-recipient-controls-apply-to-every-account-starting-february-1-2027) | Azure Databricks | Turning off the `Notification Recipient Admin Controls` preview stops changing who receives Azure Databricks email notifications on February 1, 2027, when recipient controls apply to every account. |
| 2027-02-04 | [Zhipu AI GLM 5.2 is scheduled for retirement](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#zhipu-ai-glm-52-is-scheduled-for-retirement) | Azure Databricks | Zhipu AI GLM 5.2 is deprecated and will be retired on February 4, 2027, requiring migration to GLM 5.3 per the Legacy, deprecated, and retired models guidance. |
| 2027-02-19 | [DeepSeek V4.1 Flash (1017) will be retired on February 19, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#deepseek-v41-flash-1017-will-be-retired-on-february-19-2027) | Azure Databricks | DeepSeek V4.1 Flash (1017) will stop working on February 19, 2027; DeepSeek V4.1 Flash (1214) is the recommended replacement. |
| 2027-02-25 | [Latest automatic expiration date for legacy OpenSharing open recipient tokens moved to February 25, 2027](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#latest-automatic-expiration-date-for-legacy-opensharing-open-recipient-tokens-moved-to-february-25-2027) | Azure Databricks | Recommended: rotate these tokens before February 25, 2027: OpenSharing open recipient tokens issued before February 25, 2026, with expiration dates after February 25, 2027, or with no expiration now auto-expire on February 25, 2027 (previously December 8, 2026), and rotated tokens use the new recipient-specific URL format. |
| 2027-03-15 | [Delivered Spark event logs will soon record fewer job and stage properties](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#delivered-spark-event-logs-will-soon-record-fewer-job-and-stage-properties) | Azure Databricks | Recommended: add Spark configuration to test log-analysis tools: Starting March 15, 2027, Spark event logs from classic compute on Databricks Runtime 14.3 LTS+ will no longer record SQL configuration properties and custom local properties set via setLocalProperty in SparkListenerJobStart and SparkListenerStageSubmitted events. |
| 2027-03-15 | [Upcoming change: 14-day default lifetime for personal access tokens and OAuth secrets](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-14-day-default-lifetime-for-personal-access-tokens-and-oauth-secrets) | Azure Databricks | Check scripts, CI/CD pipelines, and Terraform for the new token lifetimes: new personal access tokens (PATs) and service principal OAuth secrets created without a lifetime expire after 14 days, with that default applying immediately to accounts created on or after December 17, 2026 and to existing accounts from March 15, 2027; from March 15, 2027 new PATs and OAuth secrets are capped at one year, and OAuth-secret requests longer than one year fail. |
| 2027-03-15 | [Upcoming requirement: network access controls for API access](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-requirement-network-access-controls-for-api-access) | Azure Databricks | API requests not governed by context-based ingress, IP access lists, or frontend private connectivity with public access disabled will be denied; accounts created on or after December 17, 2026 have default policies that deny API access until an admin adds allow rules, and existing accounts face enforcement starting March 15, 2027 (Premium tier in public regions only). |
| 2027-08-19 | [All Unity Catalog managed tables will be upgraded to catalog commits](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#all-unity-catalog-managed-tables-will-be-upgraded-to-catalog-commits) | Azure Databricks | After Databricks Runtime 15.4 LTS end of support on August 19, 2027, all Unity Catalog managed tables will be automatically upgraded to `catalog commits`, making Unity Catalog the system of coordination and enabling multi-statement transactions, external engine writes, and consistent governance; clients must plan for this breaking change before the 2027 deadline. |
| 2027-08-31 | [The BigQuery Storage API v1beta1 is deprecated and will be shut down on August 31, 2027](https://docs.cloud.google.com/bigquery/docs/release-notes#November_25_2026) | BigQuery | Migrate workloads from `v1beta1` to `v1` by August 31, 2027: after that date calls to the `v1beta1` endpoint fail with a `NOT_FOUND` error, so update connectors and client libraries to versions that default to the `v1` API. |

---

## Security advisories

| Date | Item | Severity | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-22 | 🔓 [Snowflake drivers: Workload identity attestation generated before login host validation](https://github.com/advisories/GHSA-q57w-g8rw-8595) (CVE-2026-86600) | High | Update snowflake-connector-python to 4.7.3 (affected: `>= 3.14.1, < 4.7.3`) and snowflake-jdbc to 4.3.4 (affected: `>= 3.24.0, < 4.3.4`). In affected Snowflake drivers, WORKLOAD_IDENTITY authentication requests a cloud workload-identity token and attaches it to the login request without verifying that the configured host is a Snowflake endpoint. An attacker who can modify the connection configuration can cause the driver to mint a fresh attestation and send it to a host they control. |
| 2026-12-22 | 🔓 [MLflow has authorization bypass through writable mlflow.artifactLocation trace tag](https://github.com/advisories/GHSA-28fh-3wp4-rx6v) (CVE-2026-150441) | High | Update mlflow to 3.18.0 (affected: `>= 3.7.0, < 3.18.0`). MLflow from 3.7.0 before 3.18.0 contains an authorization bypass vulnerability that allows authenticated users to read trace data from unauthorized experiments by overwriting the mlflow.artifactLocation trace tag. Attackers can use set-trace-tag endpoints to point their own trace's tag at another trace's artifact location, causing get-trace-artifact to return that trace's data and attachments. |

---

## Databricks

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-28 | [Cross-workspace access is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#cross-workspace-access-is-now-generally-available) | Account admins can configure allow and deny rules between workspaces on the `Cross-workspace` tab of a network policy for serverless workloads. Accounts using Beta cross-workspace settings keep them until an upcoming upgrade. |
| 2026-12-23 | [Upcoming upgrade from Beta cross-workspace settings](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-upgrade-from-beta-cross-workspace-settings) | Accounts using Beta cross-workspace settings will move to the newer version in an upcoming release, and existing Beta rules carry over automatically. The newer version is configured on the `Cross-workspace` tab of a network policy. |

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-28 | [[In preview] Public Preview: One click upgrade to Hyperscale](https://azure.microsoft.com/updates?id=583246) | SQL Server Management Studio (SSMS) provides an integrated, end-to-end path to modernize SQL Server databases to Azure, including assessment for Azure SQL Database Hyperscale readiness. |

---

Nothing new from Snowflake ([Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)) today.

---

## EU data law

- [Dutch court bans Meta smart glasses over privacy concerns](https://www.rapporteur.com/news/dutch-court-bans-meta-smart-glasses-over-privacy-concerns/) — Data & AI Policy
- [EXCLUSIVE: Cloud sovereignty triggers divisions inside Europe’s right](https://www.rapporteur.com/news/exclusive-cloud-sovereignty-triggers-divisions-inside-europes-right/) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*