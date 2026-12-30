# Data Platforms 2026-12-30

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-30) · **🟨 Data Platforms** · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-30/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-30/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-30/policy)

> Vendor items: 1 | Projects: 11 | Active today: 2 | Stable releases: 2 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-30 05:59 UTC

---

> 🚨 [Anthropic removes Claude feature that silently scanned your devices](https://www.theverge.com/ai-artificial-intelligence/1063167/anthropic-claude-umber-finch-module-device-scanner) · theverge.com · 2026-12-29<br>Who is affected: “The company said the test “did not read your chats, documents, or anything you typed,” and that it was introduced after detecting a spike in account abuse, including fake accounts being created and then sold to users who don’t live in regions that support Claude Desktop, or have previously been banned from the service.” What to do: “Users can also remove any inactive code by updating to the latest version of the Claude Desktop app.”

## Highlights

- − Azure Databricks users of Lakewatch Explorations must migrate any queries they want to keep before the query page retires on January 1, 2027.
- Azure Databricks Lakeflow Designer users upgrading existing Sort operators can see row order change after upgrading.
- Databricks Terraform provider users destroying affected resources get a warning that configuration is unchanged and only Terraform state is removed.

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

## Databricks

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-29 | ⚠️ [Lakeflow Designer updates for December 29, 2026](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakeflow-designer-updates-for-december-29-2026) | Upgrade existing Sort operators in Lakeflow Designer, where row order can change after upgrading; the Parameters panel's Apply button is removed and changed values take effect immediately. Sort operator rows can also use SQL expressions such as `length(name)` or all N columns. |

### Databricks CLI

- **Release:** [v1.34.0](https://github.com/databricks/cli/releases/tag/v1.34.0) fixes device code logins that ended hours early when the plaintext token cache held the login under both the profile and the host key. It also repeats a write that is safe to repeat, such as a workspace mkdirs or delete, when it fails with a 500, 502 or 504 error or a cut-off response.

### Terraform provider for Databricks

- **Release:** [v1.150.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.150.0) makes destroying affected resources return a warning that their Databricks configuration is unchanged and only removes them from Terraform state. It adds `app_space_id` and `zero_ops_agent_id` to `databricks_permissions` for managing app space and ZeroOps agent permissions.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [dbt-databricks](https://github.com/databricks/dbt-databricks)

---

Nothing new from Snowflake ([Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)) or Azure / Fabric, AWS & GCP today.

---

## EU data law

- [Pensioenoverdracht politieke ambtsdragers roept vragen op bij privacywaakhond](https://www.binnenlandsbestuur.nl/carriere/vragen-ap-over-pensioenoverdracht-politieke-ambtsdragers) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*