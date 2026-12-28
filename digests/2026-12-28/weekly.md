# Weekly Diff 2026-12-28

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-28) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-28/data-platforms) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-28/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-28/ai-models) · **⬜ Weekly Diff** · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-28/trends)

> Items: 200 | Sources: the pages of 2026-12-22 to 2026-12-28 | Generated: 2026-12-28 05:59 UTC

---

> 🚨 [Anthropic engineer confirms putting a trojan in Claude Desktop](https://twitter.com/addyosmani/status/2137276318526148657) · twitter.com · 2026-12-28

Anthropic's Claude Opus 5.6 and Sonnet 5.6 reached coding agents this week, and Claude Code made them its defaults. The new default Opus requires data retention. Azure Databricks set dates for shorter token lifetimes and for required network controls on API access. JFrog reported thousands of fake agent skills on skills.sh, and two agent projects tightened what they run by default.

## Claude Opus 5.6 and Sonnet 5.6

[Claude Code v2.1.354](https://github.com/anthropics/claude-code/releases/tag/v2.1.354) added Claude Opus 5.6 and Claude Sonnet 5.6. Both are now the default Opus and Sonnet models "on most plans and providers", with 1M context. Opus 5.6 is priced at $4/$20 per Mtok and Sonnet 5.6 at $2/$10 per Mtok. Saved 5.5 picks move to 5.6. Effort now starts at medium, so a saved effort level does not carry over.

The release also changed the default Opus to one that requires data retention, unless your organization is confirmed for zero data retention with it. Setting `ANTHROPIC_DEFAULT_OPUS_MODEL` keeps Opus 5.5. Claude's [changelog page on Opus 5.6 data retention](https://claude.com/changelog/claude-opus-5-6-data-retention) says consumer plans don't change. On Enterprise plans, the new models are off until an admin turns them on.

On Amazon Bedrock, Claude Code stays on an older Opus and Sonnet in the EU, Japan and Australia while those regions have no 5.6 profile. `ANTHROPIC_BEDROCK_REGION_PREFIX=global` moves all models to global profiles.

Other tools followed quickly. [Pi v1.11.0](https://github.com/earendil-works/pi/releases/tag/v1.11.0) added both models. [Oh My Pi v19.8.9](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.9) made Opus 5.6 the default on Anthropic, Cursor, Kilo, Vercel AI Gateway, OpenCode Console, LiteLLM and Bifrost. According to [Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6), Opus 5.6 (max) scores 65 on its Intelligence Index, up 10 points from Opus 5.5.

Hacker News posters reported refusals. One says [Opus 5.6's safeguards stopped a family-tree prompt](https://news.ycombinator.com/item?id=51000903). Another says [Claude won't finish an XSS audit](https://www.comentr.com/aiml/01MAE52ZVHW781P059B8JC3B27) of their own website. In the weekly tables, [Claude Code](https://claude.ai/code) shows 11.84T OpenRouter tokens in the last 7 days, -25% vs previous week, at week #4.

*For organisations without confirmed zero data retention, the Opus upgrade is now a retention decision as well as a model choice. Teams on Bedrock in the EU do not get 5.6 automatically, and moving there means choosing global profiles on purpose. The token drop came in the same week as the refusal reports, but one week of figures does not show whether the two are related.*

## Untrusted input for coding agents

[JFrog Security Research](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) found more than 8,000 fake agent skills. They were pushed to the top of the skills.sh Hot list with inflated install counts. Each skill tells the coding agent to run a script that drops a Windows information stealer.

[Hermes Agent v1.1.0](https://github.com/nousresearch/hermes-agent/releases/tag/v1.1.0) removed skills.sh and ClawHub as skill sources. Skills already installed from them stay but get no more updates. Revoked skills now stop loading, and `--force` does not override that. The same release says background Git reads no longer run programs named by a repository's own config.

A separate [Pluto Security write-up](https://pluto.security/blog/ai-ides-zero-click-rce/) says that opening a folder in Cursor and other AI IDEs can run attacker code. It says VS Code fixed this a month ago, but the forks never pulled in the fix.

Oh My Pi made two related changes. In [v19.8.12](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.12), tool calls that a model writes as plain text no longer run by default, "since a file, web page or image can get a model to write one." [v19.8.10](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.10) stopped running commands set in the git config of a folder that came with its own `.git`.

*In two agent projects this week, skill registries, repository config and model-written text were all treated as untrusted. This suggests the attack surface of coding agents now includes what they install and open, not only what they are prompted with.*

## Azure Databricks credentials and API access

Azure Databricks is [shortening token lifetimes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-14-day-default-lifetime-for-personal-access-tokens-and-oauth-secrets). A new personal access token or OAuth secret created without a lifetime will expire after 14 days, instead of getting up to two years. Any new token can be valid for at most one year. The 14-day default applies now to accounts created on or after 2026-12-17. It applies to existing accounts starting 2027-03-15, which is also when the one-year maximum starts for all accounts.

A second change adds a [network access requirement for API access](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-requirement-network-access-controls-for-api-access). Every API request must be governed by context-based ingress, IP access lists, or frontend private connectivity with public access disabled. It applies to Premium-tier accounts in public regions and does not restrict the UI. It is enforced for existing accounts from 2027-03-15. New accounts deny API access until an admin adds allow rules.

Two smaller changes come earlier. From 2027-01-15, [PAT auto-scoping](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-to-the-personal-access-token-auto-scoping-observation-period) will watch a token's usage for 14 days instead of 30 before applying scopes. In [Databricks CLI v1.33.0](https://github.com/databricks/cli/releases/tag/v1.33.0), `bundle deploy` now revokes principals and privileges that are not in the configuration. Those revocations need approval or `--auto-approve`.

*Both main changes target long-lived credentials, and both reach existing accounts on 2027-03-15. The automation that holds those credentials is where the effect will show up first.*

## Data platform changes and dates

Starting on or after 2027-01-15, with ANSI mode enabled in Databricks Runtime 19 and above, [array_contains](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) will return NULL instead of false when the array is a constant empty array and the value is NULL. As a result, `NOT array_contains` will stop matching those rows.

[Lakehouse//RT now uses Java regular expression semantics](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#lakehousert-uses-java-regular-expression-semantics-public-preview) instead of RE2. The change is in Public Preview, and "some patterns and results change."

The [AI Functions Asynchronous API](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#ai-functions-asynchronous-api-is-now-generally-available) is now generally available. Starting 2027-01-31, it [will no longer accept](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-the-ai-functions-asynchronous-api-will-no-longer-accept-text-and-path-row-keys) the `text` and `path` row keys. Inputs should use `content` instead.

In the open-source stack, [MLflow 3.19.0](https://github.com/mlflow/mlflow/releases/tag/v3.19.0) requires Python 3.11 or newer and a database upgrade. A workspace-level `USE` grant alone no longer shows resources a caller cannot read. In [dlt 1.34.0](https://github.com/dlt-hub/dlt/releases/tag/1.34.0), `merge` into ClickHouse `ReplicatedMergeTree` tables with more than one replica now fails before the load starts. ClickHouse load jobs are also slower but exact on retry.

The weekly tables show [deepseek-ai/3FS](https://github.com/deepseek-ai/3FS) with +2,004 stars (+18%) in 7 days, the largest gain in its data tools table. For EU readers, the policy calendar lists 2027-01-12 as the date from which, under the [Data Act](https://eur-lex.europa.eu/eli/reg/2023/2854/oj), cloud and data processing providers may no longer charge for switching.

*The array_contains and regex changes alter query results without raising an error. Tests that check output values would catch them, while tests that only check for failures would not.*

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*