# Data Platforms 2026-12-12

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-12) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-12/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-12/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-12/ai-policy) · **🟨 Data Platforms** · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-12/data-stack)

> Vendor items: 12 | Also new: 2 | Projects: 11 | Active today: 2 | Stable releases: 1 | Prereleases skipped: 0 | Spotted: 0 | Generated: 2026-12-12 14:40 UTC

---

## Highlights

- − Azure Databricks workspaces using Genie with a specific model: from 15 December 2026, those requests stop being covered by the free monthly Genie allowance; only requests using Auto, Cost optimized, or Flash remain covered. Current promotions continue through 31 January 2027.
- − Delta Lake users on Apache Spark 4.0: version 4.5.0 removes support for Spark 4.0; the release adds support for Spark 4.3.0.
- − Azure Databricks classic compute users on Databricks Runtime 14.3 LTS or later: starting 15 March 2027, Spark event logs will no longer record SQL configuration properties and custom local properties set via setLocalProperty; the note recommends adding Spark configuration to test log-analysis tools.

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

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-11 | ⚠️ [Set parameters for Lakewatch Content library rules](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#set-parameters-for-lakewatch-content-library-rules) | Clone rule as custom rule to edit SQL: Content library rule SQL is now read-only; parameters such as table or threshold can be set when installing a rule. |
| 2026-12-09 | ⚠️ [Delivered Spark event logs will soon record fewer job and stage properties](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#delivered-spark-event-logs-will-soon-record-fewer-job-and-stage-properties) | Recommended: add Spark configuration to test log-analysis tools: Starting March 15, 2027, Spark event logs from classic compute on Databricks Runtime 14.3 LTS+ will no longer record SQL configuration properties and custom local properties set via setLocalProperty in SparkListenerJobStart and SparkListenerStageSubmitted events. |
| 2026-12-11 | 🤖 [Flash in Genie Agents is generally available](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#flash-in-genie-agents-is-generally-available) | Flash provides a faster Agent mode option in Genie Agents. |
| 2026-12-11 | [Serverless Private Git is now generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#serverless-private-git-is-now-generally-available) | Serverless Private Git connects Git folders to a private Git server using serverless compute and private connectivity, eliminating the need for a Git proxy cluster; a workspace admin must enable it as it is off by default. |
| 2026-12-11 | 🤖 [Genie One enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#genie-one-enhancements) | Genie One adds beta features: consumers can upload files when admin enables Expanded Consumer Entitlement Policy For Workspace preview; users can start new threads from artifacts; and artifact refreshes and email notifications can be scheduled. |
| 2026-12-11 | [Send Lakewatch alerts to Slack](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#send-lakewatch-alerts-to-slack) | Lakewatch can post alerts and system errors to Slack via a workspace notification destination by setting Alert destination to Databricks notification destination and selecting a Slack or Genie app for Slack. |
| 2026-12-11 | 🤖 [Genie Agents enhancements](https://learn.microsoft.com/azure/databricks/ai-bi/release-notes/2026#genie-agents-enhancements) | Genie Agents now allow selecting a specific model per conversation and use an LLM judge to rate benchmark responses holistically. |
| 2026-12-09 | [Shared Serverless will soon be available by default for workspaces with the compliance security profile enabled](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#shared-serverless-will-soon-be-available-by-default-for-workspaces-with-the-compliance-security-profile-enabled) | Shared Serverless will become default for workspaces with compliance security profile, allowing notebooks and files in the same Git folder or bundle to share serverless compute and a Python environment defined by an optional pyproject.toml. |

*Also new:* [A managed ABAC policy will grant default access to Azure Databricks-provided MCPs](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#a-managed-abac-policy-will-grant-default-access-to-azure-databricks-provided-mcps) · [Limit Genie Search to specific users and groups](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#limit-genie-search-to-specific-users-and-groups)

### Delta Lake

- **Release:** [v4.5.0](https://github.com/delta-io/delta/releases/tag/v4.5.0) removes support for Apache Spark 4.0 and adds support for Apache Spark 4.3.0 alongside native Amazon S3 conditional writes for multi-driver concurrent commits.

**Quiet today:** [delta-rs](https://github.com/delta-io/delta-rs), [Unity Catalog](https://github.com/unitycatalog/unitycatalog), [MLflow](https://github.com/mlflow/mlflow), [Databricks CLI](https://github.com/databricks/cli), [dbt-databricks](https://github.com/databricks/dbt-databricks), [Terraform provider for Databricks](https://github.com/databricks/terraform-provider-databricks)

---

## Snowflake

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-11 | [Hybrid tables in China (General availability)](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-11-hybrid-tables-china-ga) | Hybrid tables are now generally available in the China region, in addition to AWS, Azure, and GCP commercial regions. |

### Snowflake Connector for Python

- **News:** [Faster Fetches and Cold Starts: Universal Core Driver Benchmarks](https://medium.com/snowflake/faster-fetches-and-cold-starts-universal-core-driver-benchmarks-ed7618004424) — Snowflake says moving the Python, JDBC, and ODBC drivers onto a shared Rust core cuts 1M-row fetch time by 62% for Python and cold-start time by 21%, with gains in the other drivers as well. The post notes the improvements arrive in snowflake-connector-python>=5.0.0.

**Quiet today:** [Snowpark Python](https://github.com/snowflakedb/snowpark-python), [Apache Polaris](https://github.com/apache/polaris), [Terraform provider for Snowflake](https://github.com/snowflakedb/terraform-provider-snowflake)

---

## Azure / Fabric, AWS & GCP

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-10 | 🤖 [Amazon OpenSearch Service supports intelligent ingestion of structured data from Amazon S3](https://aws.amazon.com/about-aws/whats-new/2026/12/amazon-opensearch-intelligent-ingestion-domain-structured-data-s3) | Amazon OpenSearch Service adds intelligent ingestion for structured data from S3, reading JSON, NDJSON, and JSON array objects, applying transformations, generating sparse vector embeddings for semantic search, and supporting ingestion jobs for backfill or streams for continuous sync from same or cross-account buckets. |
| 2026-12-09 | [Amazon Redshift simplifies federated permissions setup across multiple warehouses](https://aws.amazon.com/about-aws/whats-new/2026/12/redshift-federated-permissions-multi-warehouse) | Amazon Redshift simplifies federated permissions with trusted identity propagation across warehouses: register a warehouse, define permissions once, and they are enforced across all warehouses; also supports Redshift Serverless express configuration for quick SQL access. |
| 2026-12-07 | [Amazon MSK Express brokers now support Apache Kafka DeleteRecords API](https://aws.amazon.com/about-aws/whats-new/2026/12/msk-express-deleterecords-api/) | Amazon MSK Express brokers now support DeleteRecords API, allowing applications to delete records before a specified offset in a topic partition to reduce storage costs, available in all AWS Regions where Express brokers run. |

---

## EU data law

- [Frequently asked questions on the implementation of the conformity assessment regime under the Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/library/frequently-asked-questions-implementation-conformity-assessment-regime-under-cyber-resilience-act) — Data & AI Policy
- [Commission designates Amazon's and Microsoft's cloud services under the Digital Markets Act](https://digital-strategy.ec.europa.eu/en/news/commission-designates-amazons-and-microsofts-cloud-services-under-digital-markets-act) — Data & AI Policy
- [European Health Data Space – Data Quality and Utility Label](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/18853_en) — Data & AI Policy, Draft act
- [European Health Data Space – European Electronic Health Exchange Format specifications](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17512_en) — Data & AI Policy, Draft act
- [European Health Data Space - Requirements for Secure Processing Environments](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17192_en) — Data & AI Policy, Draft act
- [Common incident reporting templates under the NIS2 Directive](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/19595_en) — Data & AI Policy, Draft act
- [European Health Data Space – common specifications for the harmonised software components of EHR systems](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/18579_en) — Data & AI Policy, Draft act
- [European Health Data Space – common specifications for the European digital testing environment](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17513_en) — Data & AI Policy, Draft act
- [Wet verwerking persoonsgegevens COA](https://www.internetconsultatie.nl/verwerkingpersoonsgegevenscoa/b1) — Data & AI Policy, Open for consultation
- [Beantwoording vragen commissie over de basisbescherming van persoonsgegevens in het Koninkrijk n.a.v. Interparlementair Koninkrijksoverleg (IPKO) juni 2026](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28216&did=2026D65338) — Data & AI Policy
- [Motie van het lid Dassen over digitale soevereiniteit voor het ICC door volledig gebruik van Europese digitale dienstverlening](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28193&did=2026D65275) — Data & AI Policy
- [Motie van het lid Martens-America over de persoonsgegevens van winkeldieven door een onafhankelijke organisatie laten verstrekken aan ondernemers](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z27880&did=2026D64633) — Data & AI Policy
- [Burgers krijgen vaak geen antwoord op verzoek inzage, klaagt AP](https://www.binnenlandsbestuur.nl/digitaal/burgers-krijgen-vaak-geen-antwoord-op-verzoek-inzage) — Data & AI Policy
- [UN expert warns about risks of Big Tech’s ‘undue influence’ on Irish regulators](https://www.politico.eu/article/un-warns-big-tech-influence-over-ireland-regulators/?utm_source=RSS_Feed&utm_medium=RSS&utm_campaign=RSS_Syndication) — Data & AI Policy
- [Microsoft enabling ‘large-scale’ surveillance of Palestinians via Dutch data center, complaint claims](https://www.politico.eu/article/microsoft-israel-palestinian-surveillance-data-netherlands/?utm_source=RSS_Feed&utm_medium=RSS&utm_campaign=RSS_Syndication) — Data & AI Policy

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*