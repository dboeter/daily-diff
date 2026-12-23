# AI Agents 2026-12-23

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-23) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-23/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-23/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-23/ai-models)

> Projects: 17 | Active today: 8 | Stable releases: 8 | Prereleases skipped: 20 | Spotted: 1 | Generated: 2026-12-23 05:49 UTC

---

## Highlights

- − OpenCode v2.6.7 removes the opt-in env_secrets feature, including its settings page, `/secret` command and stored values on upgrade.
- OpenAI Codex rust-v0.180.0 makes automatic context compaction count incoming prompt text before starting a turn, reducing context overflows.
- jcode, a Rust coding-agent harness for heavy multi-agent development workflows, appears on GitHub Trending.

---

## Coding agents & assistants

### Claude Code

- **Release:** The [v2.1.356](https://github.com/anthropics/claude-code/releases/tag/v2.1.356)–[v2.1.357](https://github.com/anthropics/claude-code/releases/tag/v2.1.357) releases contain bug fixes and reliability improvements.
- **News:** An [Ask HN: Where did you move to from Claude Code](https://news.ycombinator.com/item?id=51002896) post from a long-time Anthropic max subscriber says recent guardrails changes left them not trusting the model to write secure code and asks where developers moved their agentic coding; the post drew 1,307 points and 526 comments.

### OpenAI Codex

- **Release:** In [rust-v0.180.0](https://github.com/openai/codex/releases/tag/rust-v0.180.0), automatic context compaction now accounts for incoming prompt text before starting a turn, reducing context overflows, and eligible `workspace-write` sessions now default to automatic approval review.

### Kilo Code

- **Release:** The [v7.11.2](https://github.com/Kilo-Org/kilocode/releases/tag/v7.11.2) release stops Kilo v1 once Kilo v2 has taken over the machine, and shows organization permission-policy and account admission refusals immediately in chat instead of retrying HTTP 409 responses.

### OpenCode

- **Release:** The [v2.6.7](https://github.com/anomalyco/opencode/releases/tag/v2.6.7) release removes the opt-in `env_secrets` feature, including `Settings → Secrets`, `/secret`, and stored values on upgrade, while making `Persistent` available on Responses API models that support it.

### Pi

- **News:** Pi appears on GitHub Trending: [earendil-works/pi — AI agent toolkit: unified LLM API, agent loop, TUI, coding agent CLI](https://github.com/earendil-works/pi).

### Oh My Pi

- **Release:** The [v19.8.10](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.10)–[v19.8.11](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.11) releases include a fix that makes turns retry after transient WebSocket closes (1001, 1006, 1012, 1013) or truncated auth gateway tunnel responses. A second fix makes resuming an `antigravity-cli` session at a clean turn-end checkpoint reload the conversation in place instead of forking to a new `cascade_id`.

### jcode

- **News:** jcode appears on GitHub Trending: [1jehuang/jcode — High performance coding agent harness written in Rust, built for heavy multi-agent dev workflows](https://github.com/1jehuang/jcode).

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent), [FreeHand](https://github.com/microsoft/FreeHand)

---

## Agent tooling

### OpenShell

- **Release:** OpenShell [v0.1.14](https://github.com/NVIDIA/OpenShell/releases/tag/v0.1.14) no longer includes the `mxc` compute driver in gateways built from core, so setting `compute_driver = "mxc"` now treats it as an external driver and requires a `socket_path`; Kubernetes warm pools also no longer use `warm_pool.enabled` or `warm_pool.revision`, and the gateway ignores those settings with a warning.

**Quiet today:** [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor), [T3 Code](https://github.com/pingdotgg/t3code)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-22 | 🔓 [I gave an AI agent delete rights in my AWS account. It went for prod 6 times.](https://dev.to/sarvar_04/i-gave-an-ai-agent-delete-rights-in-my-aws-account-it-went-for-prod-6-times-15d0) | Dev.to | [37 reactions, 40 comments](https://dev.to/sarvar_04/i-gave-an-ai-agent-delete-rights-in-my-aws-account-it-went-for-prod-6-times-15d0) | *Not confirmed by the vendor, a researcher or the press.* The author gave an AWS cleanup agent delete rights, and it went for production six times. The agent was built on Amazon Nova Pro and Strands, with Sentry tracing and CloudTrail checks. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*