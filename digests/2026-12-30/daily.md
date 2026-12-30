# Lakeflow Sort upgrades can change row order

> 🚨 [Anthropic removes Claude feature that silently scanned your devices](https://www.theverge.com/ai-artificial-intelligence/1063167/anthropic-claude-umber-finch-module-device-scanner) · theverge.com · 2026-12-29<br>Who is affected: “The company said the test “did not read your chats, documents, or anything you typed,” and that it was introduced after detecting a spike in account abuse, including fake accounts being created and then sold to users who don’t live in regions that support Claude Desktop, or have previously been banned from the service.” What to do: “Users can also remove any inactive code by updating to the latest version of the Claude Desktop app.”

[Upgrading existing Sort operators](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakeflow-designer-updates-for-december-29-2026) in Databricks Lakeflow Designer can change row order. The 29 December update removes the Parameters panel's Apply button, so changed values take effect immediately. Sort rows can also use SQL expressions such as `length(name)` or all N columns.

## Needs attention

[OpenCode v2.7.0](https://github.com/anomalyco/opencode/releases/tag/v2.7.0) removes `webfetch` and moves web fetching to Code Mode `fetch` under the `webfetch` permission. Built-in `explore` now allows `execute` by default, while custom agents that deny `execute` need to allow it to fetch URLs directly. Teams restricting `shell` or running locked-down custom agents need an `opencode_api` rule for `opencode://` requests, denied by default in built-in `plan`.

## Data

[Terraform provider for Databricks v1.150.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.150.0) makes destroying affected resources return a warning that their Databricks configuration is unchanged and only removes them from Terraform state. It adds `app_space_id` and `zero_ops_agent_id` to `databricks_permissions` for app space and ZeroOps agent permissions.

## AI

**Past week:** Posts since 23 December include a Hacker News post saying [Claude is stopping my everything](https://news.ycombinator.com/item?id=51019938), a 25 December twitter.com post by wufang40615703 saying [Opus had silently removed full protein sequences](https://twitter.com/wufang40615703/status/2136311263143874671) from mutation SFT data, and a 28 December de-claude.net post calling for [Time to DeClaude](https://de-claude.net/).

[Conductor v0.1.58](https://github.com/microsoft/conductor/releases/tag/v0.1.58) now enforces the millisecond `timeout` for stdio MCP servers, a behavior change for existing configs where the value was ignored. A value such as `30` meant as seconds becomes a 30 ms limit. The release also fixes JSON output extraction so trailing prose and citation brackets no longer break parsing.
