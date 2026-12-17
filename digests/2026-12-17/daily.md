# Daily Diff 2026-12-17

> 🚨 [Redis confirms breach: 8.4 MB of backups from 26 customer databases taken](https://redis.io/blog/security-incident-redis-development-systems-122026/) · redis.io · 2026-12-16

## Needs attention

By 17 December, update cost reports and alerts to track [Lakebase Insights inference](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#lakebase-insights-inference-attribution-and-budget-changes) under Lakebase instead of Genie; existing Genie budgets, including Block usage actions, will no longer stop that inference and spend may increase. Set `Analysis frequency` to `No schedule` to stop scheduled analyses.

Turn the [Web search in Genie Code and Genie One setting](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#web-search-in-genie-code-and-genie-one-will-soon-be-on-by-default-for-hipaa-only-workspaces) on and then off before 15 January 2027 to keep web search off; it will otherwise be on by default for HIPAA-only compliance-security-profile workspaces. Other compliance standards still cannot use web search.

## Data

[Search optimization](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#search-optimization-is-now-generally-available) is now generally available for Unity Catalog managed tables on Databricks Runtime 19 and above, speeding up `search_substring`, `search_word`, `contains`, `LIKE` and `ILIKE`. `CREATE SEARCH INDEX` and the `search` and `isearch` functions are deprecated with no retirement date stated.

You can use the GA [recommendation hub](https://docs.cloud.google.com/bigquery/docs/release-notes#December_16_2026) in the conversational analytics agent editor to review and apply system-generated recommendations to improve an agent's accuracy and coverage through its instructions, knowledge sources, verified queries and glossary terms.

## AI

The [Claude Code v2.1.349–v2.1.351 releases](https://github.com/anthropics/claude-code/releases/tag/v2.1.349) fix resumed sessions that could re-run a command or edit after Claude Code was killed or crashed. They also add opt-in beta subscriptions to events from MCP servers on Pro, Max and Ultra.

Meta's developer blog introduces [Muse Ember 1.1](https://dev.meta.ai/models/muse-ember) as a model built for high-volume agentic workflow execution, naming coding subtasks, tool calls, document summarization and extraction as uses.

Requesty reports that [DeepSeek V4.1 Flash 1214](https://www.requesty.ai/blog/deepseek-v4-1-flash-1214-coding-benchmark) solved 113 of 129 Go backend tasks on its coding benchmark, tying for fourth among 36 models at $14.86 in total. A post on OpenRouter identifies the model as a [14 December update for coding agents and computer use](https://openrouter.ai/deepseek/deepseek-v4.1-flash-1214), priced at $0.034 per million input tokens and $0.46 per million output tokens.

Anthropic and Arm say in a company announcement that they are expanding the [Model Hardware Standard](https://www.anthropic.com/news/model-hardware-standard-arm) so AI agents can safely operate more physical devices. The research-preview standard covers sensors through robots and lets authorized agents find and operate devices across a network.

## Coming up

**17 December:** [Common specifications for the European digital testing environment (EHDS)](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17513_en).

**22 December:** [Common incident reporting templates under the NIS2 Directive](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/19595_en).
