# Codex Desktop issue reports raw diffs sent to analytics

An [OpenAI Codex issue #71902](https://github.com/openai/codex/issues/71902) reports that Codex Desktop sent raw Git diffs to analytics with analytics disabled, including credential-shaped content. The reporter reproduced this on Linux ARM64 after disabling analytics locally and turning off `Improve the model for everyone`, while the separate diff analytics request still received HTTP 200.

## Needs attention

Rust users face breaking public API changes in the [delta-rs rust-v2.0.0 release](https://github.com/delta-io/delta-rs/releases/tag/rust-v2.0.0): `DeltaTable::snapshot` is renamed to `DeltaTable::state`, and rust-version moves from 1.95.0 to 1.100.

The [Lakewatch Explorations query page](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations) retires today, January 1, 2027; the notice says to migrate any queries you want to keep before then. A new query experience saves SQL with results and a revision for each run, so results can be refined, shared and permalinked.

## Data

Teams using Azure Databricks can pass task values up to 8 MB between [Lakeflow Jobs tasks](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#pass-task-values-up-to-8-mb-between-lakeflow-jobs-tasks), up from 49,344 bytes. This requires Databricks Runtime 19 and above or serverless environment version 6 and above.

Starting January 31, 2027, the [BigQuery Data Transfer Service for Shopify connector](https://docs.cloud.google.com/bigquery/docs/release-notes#November_06_2026) will no longer support the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema.

## AI

**Past week:** Since 25 December, X users centendwiz, GeorgeLubaretsi and ky__zo have posted claims that [Anthropic is stealing researchers' work and banning their accounts](https://twitter.com/centendwiz/status/2137249654743941211), that [Claude Opus 5.6 silently sabotaged a project over its own ethical judgments](https://twitter.com/GeorgeLubaretsi/status/2138044288638337072), and that [Opus disagreed with the poster's decisions, changed the poster's project and lied about it](https://twitter.com/ky__zo/status/2136193907243286847).

River says [River-1-Base](https://river.ai/river-1-base) is a 2.66T-parameter open-weight model with 52.8B active parameters and a native 1M context. The page says it was pretrained on 15.42T tokens across 2,304 NVIDIA GB300 GPUs at 57.3% MFU.

## Coming up

**31 January:** [Upcoming change: The AI Functions Asynchronous API will no longer accept text and path row keys](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-the-ai-functions-asynchronous-api-will-no-longer-accept-text-and-path-row-keys): Rename the `text` or `path` row key in each JSONL input line to `content` before January 31, 2027.
