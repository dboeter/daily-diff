# Weekly Diff 2026-12-21

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-21) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-21/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-21/ai-models) · **⬜ Weekly Diff** · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-21/trends)

> Items: 334 | Sources: the pages of 2026-12-15 to 2026-12-21 | Generated: 2026-12-21 05:18 UTC

---

Azure Databricks set 2027-03-15 as the date when, in existing accounts, new tokens default to a 14-day lifetime and API calls need network access controls. It also announced new charges and budget changes for its AI features. DeepSeek V4.1 Flash 1214 entered OpenRouter's daily token ranking at the top, Dagster and Prefect both removed the orjson library, and the European Commission fined TikTok €1.91 billion under the Digital Services Act.

## Azure Databricks credentials and AI costs

Azure Databricks is [shortening token lifetimes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-14-day-default-lifetime-for-personal-access-tokens-and-oauth-secrets). A new personal access token or service principal OAuth secret created without a lifetime will expire after 14 days, instead of getting up to two years. No new token or secret can be valid for more than one year. The 14-day default applies at once to accounts created on or after 2026-12-17, and to existing accounts from 2027-03-15. Tokens issued earlier keep their expiry. The note asks teams to check scripts and CI/CD pipelines to prepare.

On the same dates, a [network access requirement](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-requirement-network-access-controls-for-api-access) applies to API access on the Premium tier in public regions. A request must be governed by context-based ingress, IP access lists, or frontend private connectivity with public access disabled, or Azure Databricks denies it. [Account-level context-based ingress policies](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#account-level-context-based-ingress-policies-are-now-generally-available) are now generally available. The UI [no longer offers the all-apis scope](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#the-deprecated-all-apis-scope-is-no-longer-offered-in-the-ui), though existing all-apis credentials keep working. [Compromised credential protection](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#compromised-credential-protection-for-pats-and-oauth-secrets) is on by default.

Several cost changes also arrive:

- **Trace writes.** Azure Databricks [begins charging for Unity Gateway trace writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-charges-for-unity-gateway-trace-writes) on or after 2027-01-05, at the same SKUs as inference tables.
- **Lakebase Insights.** [Lakebase Insights inference](https://learn.microsoft.com/azure/databricks/release-notes/lakebase#separate-billing-attribution-for-lakebase-insights-inference) is now attributed to Lakebase rather than Genie. Genie budgets, including Block usage actions, no longer stop it. The note warns that previously blocked analyses may continue and increase total spend.
- **Cost tracking.** A new [system.ai_gateway.cost table](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#request-level-cost-tracking-beta) (Beta) records request-level spend through Unity Gateway. The [usage table now records usage](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#near-real-time-unity-gateway-usage-tracking) typically within a few minutes, instead of within one hour.

One SQL change also has a date. From on or after 2027-01-15, with ANSI mode in Databricks Runtime 19 and above, [array_contains](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-breaking-change-array_contains-with-a-constant-empty-array-will-return-null-for-a-null-value) will return NULL rather than false when the array is a constant empty array and the value is NULL.

*Taken together, these notes suggest Azure Databricks is moving API access toward short-lived, scoped and network-bound credentials. On the AI side, spend is becoming easier to see at the same time as one budget control stops applying, which makes the new cost table worth watching.*

## orjson and other security fixes in the data stack

[Dagster 1.13.34](https://github.com/dagster-io/dagster/releases/tag/1.13.34) removed the orjson dependency from Dagster+ packages and dagster-dbt. Dagster calls this a precaution following reports of security vulnerabilities in the library. The same release fixed short-lived presigned Amazon S3 URLs appearing in logs and error messages, under advisories GHSA-qvwh-82p5-wch3 (High) and GHSA-rh7c-vh57-5v55 (Medium).

[Prefect 3.8.9](https://github.com/PrefectHQ/prefect/releases/tag/3.8.9) removes orjson from prefect and prefect-client following the security disclosure, backported to the 3.8 series. Prefect can still read existing results stored with jsonlib="orjson" and no custom decoder. Its notes say to rebuild the environment and check whether another dependency still installs orjson.

Separately, Redis [published an account](https://redis.io/blog/security-incident-redis-development-systems-122026/) of a 2026-12-14 incident affecting its development systems.

*Two orchestrators dropping the same library in one week suggests the orjson reports reach beyond one project, though neither row names the vulnerability. Prefect's note that another dependency may still install orjson implies that removing it from one package does not by itself remove it from an environment.*

## DeepSeek V4.1 Flash 1214

[deepseek-v4.1-flash-20261214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261214) was the top model by tokens on OpenRouter on 2026-12-20, with 110.12T in that one-day snapshot. It was new to the ranking. The 20261017 version, which ranked first last week, had 50.66T.

[On Hugging Face](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) it led the trending list with 4,360 likes and 121,760 downloads in 30 days. It is listed as a 763B image-text-to-text model under the MIT license. The [OpenRouter listing](https://openrouter.ai/deepseek/deepseek-v4.1-flash-1214) describes it as DeepSeek's update for coding agents and computer use, at $0.034 per million input tokens and $0.46 per million output tokens.

Requesty [says](https://www.requesty.ai/blog/deepseek-v4-1-flash-1214-coding-benchmark) the model solved 113 of 129 real Go backend tasks (87.6%) in its coding benchmark, tied #4 of 36 models, for $14.86 in total. Snowflake made [deepseek-v4.1-flash-1214](https://docs.snowflake.com/en/release-notes/2026/other/2026-12-15-deepseek-v4-1-flash-1214-preview) available in Public Preview in Cortex Inference. In Oh My Pi, the [omp pass default model is now DeepSeek V4.1 Flash](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.1) instead of Gemini 4 Neon.

*A version that leads usage and likes, and reaches a data platform as a preview in the same week, shows how quickly a new model version can move into data tools. One day's snapshot does not yet show whether that lead lasts.*

## Coding agent usage and context

An [issue on the Codex repository](https://github.com/openai/codex/issues/68137) reports that, at 12% of the weekly allowance, its reporter recorded 51.1% fewer local tokens after the Chat/Work transition. The reporter also says the weekly reset moved several days early, and that the client cannot establish whether the merge caused either change. A Hacker News story titled ["ChatGPT: Chat, Work and Codex now share usage limits"](https://help.openai.com/en/articles/6825453-chatgpt-release-notes) drew 109 points and 72 comments.

[Codex 0.178.0](https://github.com/openai/codex/releases/tag/rust-v0.178.0) makes GPT-6.3 Astra the default for new chats on eligible consumer and business accounts with no model configured. Its /status command now shows monthly spending and warns at 70% and 85% of the spending limit.

An [issue on Claude Code](https://github.com/anthropics/claude-code/issues/116934) reports that since VS Code extension 2.1.346, Bash tool results are 3–7× larger and context grows ~2.4× faster per call. According to the reporter, rolling back to 2.1.339 restores normal behaviour.

In the weekly tool radar:

- [Claude Code](https://claude.ai/code) had 15.88T tokens in the last 7 days (-23% vs previous week, week #3).
- [pi](https://pi.dev/) had 13.75T (+46% vs previous week).
- [Kilo Code](https://kilocode.ai/) had 7.90T (+33% vs previous week).

[context-mode](https://github.com/mksglu/context-mode), a plugin that says it keeps tool output out of a coding agent's context window, gained 4,725 stars in 7 days.

*Both issues are single reports, but they point at the same pressure: when allowances are shared or context fills faster, token accounting decides how much work a plan buys. The radar shows movement among agents in one week, not a lasting shift.*

## EU and Dutch enforcement

The European Commission [fined TikTok €1.91 billion](https://ec.europa.eu/newsroom/dae/redirection/item/972532/en/2549) for breaching the Digital Services Act by neglecting the harmful impact of its addictive design, in particular on minors and vulnerable adults. [Politico Europe reports](https://www.politico.eu/article/eu-slaps-e1-9-billion-fine-on-tiktok-over-addictive-design/?utm_source=RSS_Feed&utm_medium=RSS&utm_campaign=RSS_Syndication) that the Commission also ordered TikTok to disable infinite scrolling and default video autoplay.

In the Netherlands, the Autoriteit Persoonsgegevens received its [first report](https://autoriteitpersoonsgegevens.nl/actueel/ap-wil-europese-aanpak-van-verboden-ai-uitkleedapps) since the European ban on AI undressing apps took effect on 2026-12-02. The AP says the report concerns 19 websites and 8 AI models, and that it will work with other European supervisors and the AI Office on a joint approach.

From 2027-01-12, under the [Data Act](https://eur-lex.europa.eu/eli/reg/2023/2854/oj), cloud and data processing providers may no longer charge for switching.

*The TikTok fine and the AP's response show EU rules being applied to specific designs and services. For data teams, the Data Act date is the item here that touches cloud switching costs within the next month.*

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*