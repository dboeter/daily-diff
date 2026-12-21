# Data Platforms 2026-12-17

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-17) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-17/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-17/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-17/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-17/policy)

> Vendor items: 14 | Also new: 1 | Projects: 11 | Active today: 1 | Stable releases: 1 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-17 05:39 UTC

---

> 🚨 [Redis confirms breach: 8.4 MB of backups from 26 customer databases taken](https://redis.io/blog/security-incident-redis-development-systems-122026/) · redis.io · 2026-12-16

## Highlights

- Azure Databricks Lakebase Insights users must update cost reports and alerts to Lakebase by December 17, 2026; Genie budgets will no longer stop inference, so spend may increase.
- Azure Databricks Runtime 19+ ANSI users of `array_contains` with a constant empty array and `NULL` value should add a size check before January 15, 2027 to keep prior results.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2026-12-17 | [Lakebase Insights inference attribution and budget changes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#lakebase-insights-inference-attribution-and-budget-changes) | Azure Databricks | Update cost reports and alerts by December 17, 2026 to track Lakebase Insights inference under Lakebase instead of Genie: existing Genie budgets, including Block usage actions, will no longer stop that inference and spend may increase. Set `Analysis frequency` to `No schedule` to stop scheduled analyses. |
| 2027-01-01 | [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) | Azure Databricks | Migrate any queries you want to keep before January 1, 2027: the query page is retired then and a new query experience saves SQL with results and a revision for each run so results can be refined, shared, and permalinked. |
| 2027-01-15 | [Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) | Azure Databricks | Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false when arr is a constant empty array and value is NULL. `map_contains_key(map, key)` with a constant empty map changes the same way, so `NOT array_contains(arr, value)` no longer matches rows where value is NULL. |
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
| 2026-12-17 | ⚠️ [Search optimization is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#search-optimization-is-now-generally-available) | `CREATE SEARCH INDEX` and the `search` and `isearch` functions are deprecated with no retirement date stated; search optimization speeds up `search_substring`, `search_word`, `contains`, `LIKE`, and `ILIKE` on Unity Catalog managed tables on Databricks Runtime 19 and above. |
| 2026-12-16 | ⚠️ 🤖 [Lakebase Insights inference attribution and budget changes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#lakebase-insights-inference-attribution-and-budget-changes) | Update cost reports and alerts by December 17, 2026 to track Lakebase Insights inference under Lakebase instead of Genie: existing Genie budgets, including Block usage actions, will no longer stop that inference and spend may increase. Set `Analysis frequency` to `No schedule` to stop scheduled analyses. |
| 2026-12-16 | ⚠️ 🤖 [Web search in Genie Code and Genie One will soon be on by default for HIPAA-only workspaces](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#web-search-in-genie-code-and-genie-one-will-soon-be-on-by-default-for-hipaa-only-workspaces) | Turn the `Web search in Genie Code and Genie One` setting on and then off before January 15, 2027 to keep web search off, because it will otherwise be on by default for HIPAA-only compliance-security-profile workspaces; other compliance standards still cannot use web search. |
| 2026-12-15 | ⚠️ [JAR cluster libraries will appear only in LIST JARS in Databricks Runtime 20](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#jar-cluster-libraries-will-appear-only-in-list-jars-in-databricks-runtime-20) | Update workloads that inspect attached JAR cluster libraries on classic compute with `LIST FILES` or `sc.listFiles()` to use `LIST JARS` before Databricks Runtime 20, where those libraries will appear only in `LIST JARS` and `sc.listJars()`. |
| 2026-12-16 | 🤖 [Ontology Manager is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#ontology-manager-is-generally-available) | Teams can explore their Unity Ontology by domain on the Discover page's Ontology tab, build domains and Pages directly or with Genie Code, track Genie conversation use, and review suggested improvements. |
| 2026-12-16 | [Immutable deployments for Declarative Automation Bundles are now in Public Preview](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#immutable-deployments-for-declarative-automation-bundles-are-now-in-public-preview) | Setting `workspace.sync_mode` to `immutable` deploys bundle files as a read-only snapshot, so a deployment cannot change files of an in-progress job run. |
| 2026-12-16 | 🤖 [Ingest Anthropic audit activities, chats, and messages into Lakewatch (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#ingest-anthropic-audit-activities-chats-and-messages-into-lakewatch-beta) | The Anthropic connector can ingest audit activities, chats, and messages from the Anthropic Compliance API into Lakewatch. |
| 2026-12-16 | 🤖 [Pages are now available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#pages-are-now-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Pages are enabled by default for compliance-security-profile workspaces with no compliance standard or with HIPAA, PCI-DSS, C5, TISAX, or HITRUST selected, while workspaces with any other standard cannot use Pages. Pages are governed definitions of business concepts organized by domain, and Genie One prioritizes Page definitions over inferred context and cites the Page in answers. |
| 2026-12-11 | 🤖 [ai_top_drivers will soon be available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#ai_top_drivers-will-soon-be-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Starting in mid-January 2027, `ai_top_drivers` will be available by default for compliance-security-profile workspaces. It is a table-valued function for contribution analysis that ranks dimension values or pairs contributing most to a change in a metric between control and test groups. |

### MLflow

- **Release:** [v3.13.1](https://github.com/mlflow/mlflow/releases/tag/v3.13.1) fixes `mlflow.pyfunc.spark_udf` raising `InvalidVersion` on Databricks Serverless `{major}.x` runtime image strings; a separate fix handles uncut `{major}.x` minor versions in `DatabricksRuntimeVersion.parse`.

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-14 | 🤖 [Adaptive RSS in Snowflake CoCo (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-14-coco-adaptive-preview) | Adaptive RSS is available for CoCo in Snowsight across all accounts, with support for CoCo mode, CoCo Desktop, and CoCo CLI coming soon. |
| 2026-12-11 | 🤖 [OpenAI GPT-6.3 Astra model (Preview)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-openai-gpt-63-astra-preview) | Snowflake offers the OpenAI GPT-6.3 Astra model under the identifier `openai-gpt-6.3-astra`. |

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-16 | 🤖 [You can now use the single query syntax when you call the VECTOR_SEARCH function to improve query performance when you search for a single vector (GA)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_16_2026) | BigQuery's `VECTOR_SEARCH` supports single query syntax to improve query performance when searching for a single vector. |
| 2026-12-16 | 🤖 [Conversational analytics now supports the ML.METRICS function to compute evaluation metrics for machine learning classification or regression tasks on any table or query that contains actual and predi…](https://docs.cloud.google.com/bigquery/docs/release-notes#December_16_2026) | Conversational analytics supports `ML.METRICS` to compute evaluation metrics for machine learning classification or regression tasks on any table or query containing actual and predicted values. |
| 2026-12-16 | 🤖 [You can use the recommendation hub in the conversational analytics agent editor to review and apply system-generated recommendations to improve your data agent's accuracy and coverage (GA)](https://docs.cloud.google.com/bigquery/docs/release-notes#December_16_2026) | The recommendation hub in the conversational analytics agent editor lets users review and apply system-generated recommendations to improve an agent's accuracy and coverage through its instructions, knowledge sources, verified queries, and glossary terms. |

*Also new:* [Use Google BigQuery data with Power BI through Microsoft Fabric Mirroring](https://community.fabric.microsoft.com/t5/Fabric-Updates-Blog/Use-Google-BigQuery-data-with-Power-BI-through-Microsoft-Fabric/ba-p/5449302)

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-16 | [Snowflake HTTP Rules: The Hidden Risk of CREATE OR REPLACE](https://medium.com/snowflake/snowflake-http-rules-the-hidden-risk-of-create-or-replace-c86e5b74f4b5) | Snowflake on Medium | The author tested 20 HTTP rule specifications against a live Snowflake account and found all 14 deliberately invalid specifications were rejected, while warning that `CREATE OR REPLACE HTTP RULE` can be a disruptive deployment trap. The post also flags network-rule precedence, disappearing `USAGE` grants, and missing lifecycle tooling as challenges for Cortex Code sandboxes. |
| 2026-12-14 | [Snowflake Cortex Code and MCP for Data Engineering](https://medium.com/snowflake/snowflake-cortex-code-and-mcp-for-data-engineering-0ab5e0e7351d) | Snowflake on Medium | The author connected Snowflake Cortex Code (CoCo) to a Jira ticket and surrounding engineering workflow via MCP, including the hosted Atlassian Rovo MCP server, to gather evidence before changing a table. The workflow ends with reviewed SQL and a technical summary while deployment decisions stay with the engineer. |

---

## EU data law

- [Motie van het lid Verkuijlen over het laagdrempelig delen van persoonsgegevens in het kader van bemoeizorg](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28788&did=2026D66881) — Data & AI Policy
- [VNG wil scherper digitaal toezicht op eigen ambtenaren](https://www.binnenlandsbestuur.nl/digitaal/vng-wil-scherper-digitaal-toezicht-op-eigen-ambtenaren) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*