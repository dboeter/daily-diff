# AI Agents 2026-12-19

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-19) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-19/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-19/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-19/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-19/policy)

> Projects: 15 | Active today: 8 | Stable releases: 8 | Prereleases skipped: 4 | Spotted: 4 | Generated: 2026-12-19 04:56 UTC

---

## Highlights

- Claude Code v2.1.353 fixes a macOS regression where an invalid managed `sandbox` value enabled the sandbox and blocked all sites.
- An issue reports GPT-6.3 Astra appears selectable for Codex native subagents but fails on ChatGPT accounts with an unsupported-model error.
- Oh My Pi v19.8.2 fixes text-based tool calling executing tool-call or edit syntax quoted from files, web pages or messages.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.353](https://github.com/anthropics/claude-code/releases/tag/v2.1.353) fixes a regression in 2.1.352 where an invalid managed `sandbox` value such as `false` turned the sandbox on and blocked all sites on macOS. Skills from MCP servers are now generally available.

### OpenAI Codex

- **Hot issue:** [#68860](https://github.com/openai/codex/issues/68860): An issue reports that GPT-6.3 Astra is listed as selectable for native subagents, but launching one fails with a "The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account" error. The report says the failure occurs in Dot's cloud environment with no local computer attached and across all seven advertised reasoning settings.

### Kilo Code

- **Release:** [v7.10.0](https://github.com/Kilo-Org/kilocode/releases/tag/v7.10.0) enforces organization permissions for MCP tool and resource calls, plugin tools, project tools and code-mode scripts. It also restores anonymous access to the free Kilo Gateway models (`kilo-auto/free`) when signed out.

### OpenCode

- **Release:** [v2.6.4](https://github.com/anomalyco/opencode/releases/tag/v2.6.4) brings back the sessions sidebar, letting users keep top tabs or switch to a sidebar list, with optional grouping by project or status. The unified model picker is now the default in Desktop, retiring the experimental Model favorites toggle while preserving saved favorites and order.

### Oh My Pi

- **Release:** [v19.8.2](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.2) removes the `stripDeepseekSpecialTokens` compatibility flag and no longer strips DeepSeek tool-call markup from structured tool-call arguments or reasoning output. It also fixes text-based tool calling executing tool-call or edit syntax quoted from files, web pages or messages.

### jcode

- **Release:** [v1.10.1](https://github.com/1jehuang/jcode/releases/tag/v1.10.1)–[v1.11.0](https://github.com/1jehuang/jcode/releases/tag/v1.11.0) sends fewer old screenshots in long chats so requests stay smaller, and lets a failed hosted turn be continued locally with F2 without resending the original prompt or submitting a draft.

### Hermes Agent

- **Release:** [v1.0.7](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.7) rolls up 148 merged PRs into a stable release for desktop apps, CLI, Docker and Hermes Cloud. It includes next-prompt suggestions shown as ghost text in the Desktop composer with a setting to turn them off, and faster chat opening and session switching in Desktop.

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

## Agent tooling

### Conductor

- **Release:** A fix in [v0.1.57](https://github.com/microsoft/conductor/releases/tag/v0.1.57) keeps compacted history across tool calls in the `claude` and `openai` providers. Compaction accounts for content already removed, avoiding unnecessary summary requests and preserving summaries that fit the target.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-18 | Open-source ~30 MB Go alternative to OpenAI Skydive ([web-casa/divemakeup](https://github.com/web-casa/divemakeup)) | Hacker News | [280 points, 122 comments](https://news.ycombinator.com/item?id=50947359) | An open-source, roughly 30 MB Go alternative to OpenAI Skydive supports macOS 14+, Windows and Linux with real-time voice and click-through screen annotation. It is read-only by default and uses BYOK with options such as Qwen and Gemini Live. |
| 2026-12-17 | [Show HN: We built an ML engineer agent that topped OpenAI's MLE-bench](https://www.impulselabs.ai/) | Hacker News | [31 points, 3 comments](https://news.ycombinator.com/item?id=50936869) | Impulse Labs says its Impulse AI agent ranked first on OpenAI's MLE-bench and converts data into a deployed model. The company describes it as an autonomous ML engineer requiring no ML experience. |
| 2026-12-18 | [AI Agent Guardrails: The Café's New Barista Did Exactly What It Was Told](https://dev.to/thethirdcup/ai-agent-guardrails-the-cafes-new-barista-did-exactly-what-it-was-told-430) | Dev.to | [58 reactions, 20 comments](https://dev.to/thethirdcup/ai-agent-guardrails-the-cafes-new-barista-did-exactly-what-it-was-told-430) | The Dev.to post frames AI agent guardrails through Pip, a café barista who completed every job on the list by 6 AM. |
| 2026-12-18 | [Introducing Cometflow IDE — An Open-Source AI Development Workspace Built for Developers](https://dev.to/necoz/introducing-cometflow-ide-an-open-source-ai-development-workspace-built-for-developers-5490) | Dev.to | [33 reactions, 2 comments](https://dev.to/necoz/introducing-cometflow-ide-an-open-source-ai-development-workspace-built-for-developers-5490) | A Dev.to post introduces Cometflow IDE, an open-source AI development workspace pitched around using different AI models in one place. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*