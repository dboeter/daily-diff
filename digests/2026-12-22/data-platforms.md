# Data Platforms 2026-12-22

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-22) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-22/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-22/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-22/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-22/policy)

> Vendor items: 8 | Projects: 11 | Active today: 0 | Stable releases: 0 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-22 06:33 UTC

---

> 🚨 [4k malicious agent skills on skills.sh deliver a Windows infostealer](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) · research.jfrog.com · 2026-12-21
>
> 🚨 [Cursor, Antigravity and Positron vulnerable to zero-click RCE on folder open](https://pluto.security/blog/ai-ides-zero-click-rce/) · pluto.security · 2026-12-21

## Highlights

- Databricks Lakehouse//RT Public Preview users face changed regex patterns and results as it gradually adopts Java semantics; lookarounds and backreferences now work.
- MLflow users face breaking authorization, credential, execution and API behavior changes in v3.19.0, which requires Python 3.11 or newer.
- Python applications using mssql-python 1.20.0 gain generally available native SQL Server float32/float16 vector support, bulk copy and Arrow, without JSON strings.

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
| 2026-12-21 | ⚠️ [Lakehouse//RT uses Java regular expression semantics (Public Preview)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakehousert-uses-java-regular-expression-semantics-public-preview) | Some regular-expression patterns and results change as Lakehouse//RT switches from `RE2` to Java semantics in a gradual rollout, while lookarounds and backreferences now work. |
| 2026-12-21 | [View the stats of a single Lakewatch datasource run](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#view-the-stats-of-a-single-lakewatch-datasource-run) | The Stats column in the Run history tab opens a Run Stats panel for a single Lakewatch cloud storage or existing-table datasource run, showing row and byte totals, a write trend, and parsed rows per parser. |
| 2026-12-18 | 🤖 [Deployment jobs are now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#deployment-jobs-are-now-generally-available) | Deployment jobs run evaluation, approval, and deployment tasks whenever a new model version is created in Unity Catalog. |
| 2026-12-18 | [Lakewatch keeps records it can't parse in an Event Recovery Queue](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-keeps-records-it-cant-parse-in-an-event-recovery-queue) | Lakewatch now keeps records the source reader can't parse and envelopes that can't be unwrapped in a per-datasource Event Recovery Queue instead of dropping them. The queue is on by default for new cloud storage and existing-table datasources and can be reviewed in its tab or queried in SQL. |
| 2026-12-18 | [Lakewatch detects datasources that stop receiving data](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-detects-datasources-that-stop-receiving-data) | Lakewatch datasources now run an hourly no-data check that opens a Critical system error when no new data arrives beyond the threshold and a Medium system error if the check can't run. The check is on by default for new API connector, cloud storage, and existing-table datasources with a 24-hour threshold adjustable from 1 to 720 hours. |
| 2026-12-18 | [Register and unregister Iceberg tables in Unity Catalog (Beta)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#register-and-unregister-iceberg-tables-in-unity-catalog-beta) | You can now register an existing Apache Iceberg table as a Unity Catalog managed Iceberg table without copying data and unregister one so another catalog can take it over. Workspace admins must enable the `Register Iceberg Tables as Unity Catalog Managed Iceberg Tables` and `Unregister Managed Iceberg Tables from Unity Catalog` previews. |

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta), [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-21 | 🤖 [[Launched] Generally Available: Vector data type support in mssql-python](https://azure.microsoft.com/updates?id=583697) | The `mssql-python` 1.20.0 driver adds native SQL Server vector support for float32 and float16 vectors, bulk copy, and Arrow so Python applications can read and write embeddings without JSON strings. |
| 2026-12-21 | 🤖 [[Launched] Generally Available: Vector data type support in tedious for Node.js](https://azure.microsoft.com/updates?id=583702) | The `tedious` driver for Node.js supports the SQL Server vector data type, so applications can send vector parameters and read vector columns natively. |

---

## Releases this week

| Date | Project | Version | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-21 | [MLflow](https://github.com/mlflow/mlflow) | [v3.19.0](https://github.com/mlflow/mlflow/releases/tag/v3.19.0) | MLflow v3.19.0 requires Python 3.11 or newer and includes breaking changes across authorization, credentials, execution, and API behavior, including workspace visibility, version-tier `DENY` grants, AI Gateway secrets, ADLS URIs, model-code execution, scoring errors, JSON payloads, and OTLP batch limits. |

---

Nothing new from Snowflake ([Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Snowflake Connector for Python](https://github.com/snowflakedb/snowflake-connector-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)) today.

---

## News & discussion

| Date | Post | Source | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-21 | [Snowflake Decision + Claude Haiku: near-Sonnet accuracy for entity resolution at about 5% of the…](https://medium.com/snowflake/snowflake-decision-claude-haiku-near-sonnet-accuracy-for-entity-resolution-at-about-5-of-the-fab2a69019fe) | Snowflake on Medium | The author benchmarked Snowflake Decision as a router plus Claude Haiku 5.5 as the judge on synthetic identity-match pairs, reporting F1 0.931 on 10K pairs and $0.08–$0.09 per 1,000 pairs. The author notes pricing and behavior may change. |

---

## EU data law

- [Verzamelwet Wpg en Wjsg](https://www.internetconsultatie.nl/verzamelwetwpgenwjsg/b1) — Data & AI Policy, Open for consultation
- [‘Voor digitale autonomie zijn gemeenten en regio's hard nodig’](https://www.binnenlandsbestuur.nl/digitaal/adviesrapport-cloud-and-ai-development-act) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*