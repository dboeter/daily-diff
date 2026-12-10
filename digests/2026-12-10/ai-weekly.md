# Weekly Diff 2026-12-10

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-10) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-10/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-10/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-10/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-10/ai-data) · **⬜ Weekly Diff** · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-10/ai-trends)

> Items: 353 | Sources: the pages of 2026-12-01 to 2026-12-10 | Written by claude-opus-5-5 | Text in italics is interpretation | Generated: 2026-12-10 08:12 UTC

---

Azure Databricks has two near dates: [behavior changes for Delta table writes](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-behavior-changes-for-delta-table-writes) apply starting on or after 2026-12-10, and [GPT-5 and GPT-5 mini](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-and-gpt-5-mini-will-be-retired-on-december-11-2026) will be retired on 2026-12-11. Anthropic and OpenAI said in a [joint statement](https://www.anthropic.com/news/joint-statement-cryptography) that their researchers separately found weaknesses in some of the cryptography that protects the internet. In the EU, the AI Act [ban on AI 'nudification' apps](https://digital-strategy.ec.europa.eu/en/news/eu-ban-ai-nudification-apps-starts-apply) started to apply, and two Dutch regulators opened the [Dutch AI Regulatory Sandbox](https://autoriteitpersoonsgegevens.nl/actueel/toezichthouders-bieden-begeleiding-bij-innovatieve-ai-ontwikkeling).

## Databricks deadlines and changed defaults

The Delta write changes cover Databricks Runtime 19 and above and serverless compute. INSERT ... BY NAME will match nested struct fields by name, and positional inserts will match them by position. MERGE and UPDATE will match struct fields by name inside maps and nested arrays. Writes that depend on inconsistent legacy matching can be rejected during the transition.

For the retiring models, Databricks names GPT-6.1 Sol as the recommended replacement for GPT-5 and GPT-6.1 Terra for GPT-5 mini. [GPT-5 nano](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/november#gpt-5-nano-will-be-retired-on-december-11-2026) also retires on 2026-12-11. Databricks says calls to it are not redirected after that date, and it recommends GPT-6 Luna as the replacement.

On or after 2026-12-15, [only Genie requests that use Auto, Cost optimized or Flash](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change-for-genie-model-selection) count toward the free monthly Genie allowance. Current promotions apply to all requests through 2027-01-31.

[Databricks Runtime 19](https://learn.microsoft.com/azure/databricks/release-notes/runtime/19#databricks-runtime-19-december-2-2026) changed CREATE OR REPLACE VIEW to update views in place, so grants, tags and comments are preserved. Dropping a column with governed tags now fails with CANNOT_DROP_TAGGED_COLUMN unless the tags are removed first. Workspaces with the compliance security profile [get the same behavior from 2027-01-05](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#create-or-replace-view-will-soon-preserve-grants-comments-and-tags-by-default-for-workspaces-with-the-compliance-security-profile-enabled).

From the week of 2026-12-07, [new Databricks-provided MCP connectors](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#new-azure-databricks-provided-mcp-connectors-will-use-systemconnectors) are created in system.connectors. A managed ABAC policy will grant account users EXECUTE on these MCPs, including the Genie One MCP. An MCP service is excluded from that grant if it carries the governed tag `block_default_mcp_access` before the rollout.

The [Terraform provider v1.146.0](https://github.com/databricks/terraform-provider-databricks/releases/tag/v1.146.0) removes the connection `secrets` argument as a breaking change.

*Most of these items change defaults in write semantics, view metadata, billing coverage and grants. Their effect therefore lands on workloads that already run, not on new ones.*

## Coding agents: admin controls and token costs

Claude Code shipped several releases. [v2.1.340](https://github.com/anthropics/claude-code/releases/tag/v2.1.340) added `lockedEffortLevel` to managed settings. It also added gateway startup warnings for four settings that Claude Desktop stops accepting on 2026-12-17. [v2.1.339](https://github.com/anthropics/claude-code/releases/tag/v2.1.339) added a warning that auto mode's built-in safety check is ending. The warning appears in sessions that connect to Anthropic directly or through a gateway and don't get the server-side check that replaces it.

An [issue](https://github.com/anthropics/claude-code/issues/115029) reports that 2.1.339 rejects AskUserQuestion calls with option previews in the terminal, with no fallback. Two other issues ([one](https://github.com/anthropics/claude-code/issues/114233), [another](https://github.com/anthropics/claude-code/issues/114273)) report that Claude in Chrome has refused amazon.com with "not allowed due to safety restrictions" since 2026-12-05.

The data platforms added controls of their own. Azure Databricks workspace admins can now [publish native Claude Code and Codex settings](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#configure-native-claude-code-and-codex-settings-beta) through managed configurations, in Beta. [Databricks CLI v1.30.0](https://github.com/databricks/cli/releases/tag/v1.30.0) updates Databricks AI tools that an earlier version installed, on the first run of each new CLI version. `databricks aitools auto-install disable` turns this off.

Usage moved in the OpenRouter app ranking:

- [Claude Code](https://claude.ai/code) was week #2 with 17.06T tokens/week (+43% vs previous week).
- [Hermes Agent](https://hermes-agent.nousresearch.com/) was week #4 with 11.56T tokens/week (-14% vs previous week).
- [pi](https://pi.dev/) was week #5 with 8.41T tokens/week (+35% vs previous week).

On cost, a [Requesty post](https://www.requesty.ai/blog/claude-5-minute-prompt-cache) says that across 30 days of coding-agent traffic, Claude lost 15.2% of its bill to 5 to 30 minute pauses, while GPT lost 0.8%.

*Admin controls appeared in both the agents and the data platforms this week. This suggests coding agents are increasingly configured centrally rather than per developer. The cache figure is one company's measurement on its own traffic, but it makes pause patterns worth watching as a cost factor next to token volume.*

## AI-found weaknesses in cryptography and firmware

According to the joint statement, the weaknesses lie in the underlying mathematics and have always existed. The labs say they do not affect NIST's post-quantum standards and are not an immediate threat to the public. The labs reported them to the US government, which referred to them in its announcement of 2026-12-02.

A [separate statement](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography) from Amazon, Anthropic, Apple, Cloudflare, Google, Meta, Microsoft, OpenAI and Oracle supports US guidance urging organizations to move to the NIST post-quantum standards and to accelerate the migration. [Binnenlands Bestuur reports](https://www.binnenlandsbestuur.nl/digitaal/europa-vreest-afhankelijkheid-van-vs-bij-encryptiedreiging), citing Reuters, that the NSA asked Google, OpenAI and Anthropic to stop their AI research into cryptography. Its headline frames this as a European fear of dependence on the US.

Anthropic also [described CVE-2026-97631](https://www.anthropic.com/research/server-firmware-vulnerability), a remote code execution flaw in the TianoCore EDK II network-boot driver. Anthropic says the flaw went unnoticed for 18 years. EDK II's maintainers merged a refined version of the patch on 2026-10-15. On the data side, Google [fixed a path traversal vulnerability](https://docs.cloud.google.com/bigquery/docs/release-notes#December_07_2026) in Git branch handling in BigQuery Studio, Colab Enterprise and Dataform.

*The labs describe the cryptography weaknesses as no immediate threat, so the concrete signal is the joint push toward post-quantum migration. The Dutch coverage of the NSA request adds a sovereignty angle that may matter to EU clients.*

## EU and Dutch AI rules

AI systems that generate non-consensual sexually explicit and intimate content, or child sexual abuse material, can no longer be placed on the EU market, put into service or used in the EU. The Commission also sent requests for information under the Digital Services Act to Google Play, the Apple App Store, Google Search and Meta. A [consultation on a draft addendum](https://digital-strategy.ec.europa.eu/en/consultations/consultation-draft-guidelines-prohibited-practices-ai-systems-generating-non-consensual-intimate) to the guidelines on these prohibitions runs from 2026-12-02 to 2027-01-08. Politico Europe [writes](https://www.politico.eu/article/europes-ban-on-nudifier-apps-tests-limits-of-policing-ai-powered-internet/?utm_source=RSS_Feed&utm_medium=RSS&utm_campaign=RSS_Syndication) that the ban threatens to expose gaps in how EU AI rules are enforced.

In the Netherlands, the sandbox is a joint initiative of the Autoriteit Persoonsgegevens (AP) and the RDI. It gives developers more clarity during development on how the AI Act applies. The ACM and the AP published a [first version of a guideline](https://autoriteitpersoonsgegevens.nl/actueel/chatbot-moet-klanten-en-burgers-helpen-niet-van-het-kastje-naar-de-muur-sturen) for chatbots in customer contact. Its central point is that a chatbot must actually help people. In a new report, the AP [urges the cabinet](https://www.binnenlandsbestuur.nl/digitaal/tweedeling-dreigt-in-samenleving-door-ai) to hurry with setting up AI Act supervision.

At EU level, the EDPB [selected automated decision-making in recruitment](https://www.insideprivacy.com/data-privacy/edpb-makes-automated-decision-making-in-recruitment-a-2027-enforcement-priority/) as the focus of its 2027 coordinated enforcement action, with attention to Article 22 GDPR.

*For consultancies that build customer chatbots or recruitment tools for Dutch clients, the chatbot guideline and the EDPB's 2027 focus show where regulators are directing attention. The sandbox gives a route to settle AI Act questions while a system is still being built.*

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*