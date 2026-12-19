# Data Platforms 2026-12-19

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-19) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-19/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-19/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-19/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-19/policy)

> Vendor items: 12 | Also new: 4 | Projects: 11 | Active today: 3 | Stable releases: 2 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-19 04:56 UTC

---

## Highlights

- Azure Databricks users upgrading to Runtime 20+ must confirm servers support TLS 1.2+ and ECDHE before upgrading; TLS 1.0, 1.1 and TLS_RSA_* connections will fail.
- Azure Databricks Lakebase Insights users need to reattribute inference from Genie to Lakebase in cost reports and alerts; Genie budgets no longer stop inference, and blocked analyses may increase spend.
- Azure Databricks HIPAA-only compliance-security-profile workspaces using Genie Code or Genie One must turn web search on then off by January 15, 2027 to keep it off.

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
| 2026-12-18 | ⚠️ [Zero-downtime deployments are now the default for new Databricks apps](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#zero-downtime-deployments-are-now-the-default-for-new-databricks-apps) | Declare all dependencies for new Databricks apps: they use zero-downtime deployments by default and don't include pre-installed Python libraries. Existing apps can also turn on zero-downtime deployments. |
| 2026-12-17 | ⚠️ 🤖 [Separate billing attribution for Lakebase Insights inference](https://learn.microsoft.com/azure/databricks/release-notes/lakebase#separate-billing-attribution-for-lakebase-insights-inference) | Update cost reports and alerts that group Lakebase Insights inference usage under Genie: this usage is now attributed to Lakebase with unchanged model and token rates. Genie budgets, including Block usage actions, no longer stop Insights inference, and previously blocked analyses may continue and increase total spend. |
| 2026-12-14 | ⚠️ [TLS 1.0, TLS 1.1, and TLS_RSA_* cipher suites will be disabled in Databricks Runtime 20 and above](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#tls-10-tls-11-and-tls_rsa_-cipher-suites-will-be-disabled-in-databricks-runtime-20-and-above) | Upgrade to Databricks Runtime 20 only after confirming servers support TLS 1.2 or above and ECDHE cipher suites: JVM connections using TLS 1.0, TLS 1.1, or `TLS_RSA_*` will fail with `javax.net.ssl.SSLHandshakeException`. Adding TLS 1.0 or 1.1 to a client's protocol list does not re-enable them, and some JDBC drivers also fail if their cipher list includes a `TLS_RSA_*` suite. |
| 2026-12-19 | [Compromised credential protection for PATs and OAuth secrets](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#compromised-credential-protection-for-pats-and-oauth-secrets) | Azure Databricks detects compromised personal access tokens and OAuth secrets, notifies you, and can revoke them or remove high-risk scopes; this protection is on by default. |
| 2026-12-18 | 🤖 [Manage MCPs with account-level APIs](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#manage-mcps-with-account-level-apis) | Services that authenticate with an account-level identity can list, get, suspend, or resume MCPs in a Unity Catalog metastore through account-level REST APIs without a workspace. |
| 2026-12-18 | [Dashboard enhancements and bug fixes](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#dashboard-enhancements-and-bug-fixes) | Dashboards add date-axis drilldown, combo-chart legend cross-filtering, hidden-field table sorting, shareable pivot-table views, and readable sorted columns in dark mode. |
| 2026-12-18 | [Lakewatch auto-pauses scheduled detection rules that keep failing](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-auto-pauses-scheduled-detection-rules-that-keep-failing) | Lakewatch auto-pauses scheduled detection rules after many consecutive scheduled runs fail, stopping SQL warehouse compute and opening a system error for the rule. The rule shows Auto-paused and can be resumed from its details page or list, or by saving a change to how it runs. |
| 2026-12-17 | 🤖 [Near real-time Unity Gateway usage tracking](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#near-real-time-unity-gateway-usage-tracking) | The `system.ai_gateway.usage` system table records usage in near real time, typically within a few minutes of each request instead of within one hour. |
| 2026-12-12 | 🤖 [Usage tracking adds identity, budget, trace, and session fields (Public Preview)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#usage-tracking-adds-identity-budget-trace-and-session-fields-public-preview) | The `system.ai_gateway.usage` system table includes `run_by` and `run_as` request identities, budget decisions, trace and span IDs, MCP service policy results, and coding-agent interaction mode and default model. |

*Also new:* [MCP Apps in Genie One](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#mcp-apps-in-genie-one) · [Suspend and resume Unity Gateway services](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#suspend-and-resume-unity-gateway-services) · [Genie Agents enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#genie-agents-enhancements)

### Unity Catalog

- **News:** The [GitHub Trending: unitycatalog/unitycatalog](https://github.com/unitycatalog/unitycatalog) entry describes it as an “Open, Multi-modal Catalog for Data & AI” and shows +68 stars today.

### dbt-databricks

- **Release:** [v1.13.2](https://github.com/databricks/dbt-databricks/releases/tag/v1.13.2) makes a breaking change: `CREATE OR REPLACE` rebuilds and incremental runs now keep row filters and column masks that a model does not declare, instead of removing them. It also fixes post-build `OPTIMIZE` handling by skipping it on `liquid_clustered_by` tables maintained by Predictive Optimization, while `skip_optimize: false` now forces it, including for `auto_liquid_cluster` models.

### Terraform provider for Databricks

- **Release:** [v1.148.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.148.0) makes a breaking change where `principal_id` on `databricks_custom_app_integration` is now computed-only and can no longer be set in HCL, so configurations that explicitly assigned it must remove the assignment. It also fixes `databricks_cluster` uninstalling libraries that failed to install on a running cluster when the provider reads the cluster, with plans now showing the failed library as missing and `terraform apply` uninstalling and reinstalling it.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-18 | [Data lineage reporting in Knowledge Catalog for BigQuery pipelines, announced on November 12, 2026, is disabled by default](https://docs.cloud.google.com/bigquery/docs/release-notes#December_18_2026) | BigQuery | Data lineage reporting in Knowledge Catalog for BigQuery pipelines is disabled by default and requires setting `lineage.enabled` to `true` in `workflow_settings.yaml`. |
| 2026-12-18 | 🤖 [BigQuery generative AI functions now support the gemini-helium model](https://docs.cloud.google.com/bigquery/docs/release-notes#December_18_2026) | BigQuery | BigQuery generative AI functions support the `gemini-helium` model. |
| 2026-12-18 | [AWS Clean Rooms supports larger worker types up to 32 vCPU for PySpark](https://aws.amazon.com/about-aws/whats-new/2026/12/aws-clean-rooms-32-vcpu-worker-types-pyspark/) | AWS What's New | AWS Clean Rooms supports PySpark worker types up to 32 vCPUs and 244 GB of memory, up from 16 vCPUs and 120 GB, for more compute- and memory-intensive workloads. |

*Also new:* [On-premises data gateway December 2026 release](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/On-premises-data-gateway-December-2026-release/ba-p/5468677)

---

Nothing new from Snowflake ([Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)) today.

---

## EU data law

- [COMMUNICATION FROM THE COMMISSION TO THE EUROPEAN PARLIAMENT AND THE COUNCIL Second report on the application and functioning of the Data Protection Law Enforcement Directive (EU) 2016/680 (‘LED’)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52026DC0685) — Data & AI Policy, Commission communication

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*