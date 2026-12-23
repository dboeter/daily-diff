# Daily Diff 2026-12-23

## Needs attention

[DeepSeek V4.1 Flash (1017)](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#deepseek-v41-flash-1017-will-be-retired-on-february-19-2027) will stop working on February 19, 2027. DeepSeek V4.1 Flash (1214) is the recommended replacement.

## Data

The [AI Functions Asynchronous API is generally available](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#ai-functions-asynchronous-api-is-now-generally-available), supports ai_decide and can run batch workloads from external applications and orchestrators. Before January 31, 2027, rename the [text or path row key in each JSONL input line](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-the-ai-functions-asynchronous-api-will-no-longer-accept-text-and-path-row-keys) to content; the API will no longer accept text for ai_classify and ai_extract or path for ai_parse_document. ai_parse_document batches reading a volume directory need no changes.

The [Oracle integrated change data capture (CDC) connector in Lakeflow Connect](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#oracle-integrated-change-data-capture-cdc-connector-is-now-generally-available) is generally available. It can read changes from Oracle with LogMiner and apply them to Unity Catalog tables in one pipeline.

Persistent streams for [Zerobus Ingest in Lakeflow Connect](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#zerobus-ingest-persistent-streams-are-in-beta) are in Beta. They support exactly-once semantics and let a client resume ingestion after a failure.

[Databricks CLI v1.33.0](https://github.com/databricks/cli/releases/tag/v1.33.0) changes bundle deploy to adopt existing grants when a grants block is first added and revoke principals and privileges not in configuration, with revocations requiring approval or --auto-approve. It also changes bundle deploy to leave secret scope ACLs unchanged when the configuration has no permissions block.

## AI

A published report says OpenRouter has introduced [Verified ZDR](https://openrouter.ai/blog/announcements/verified-zdr/), which OpenRouter says is a new Zero Data Retention tier for providers that pass a quarterly independent audit or stringent third-party risk review.
