# AI Agents 2026-12-22

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-22) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-22/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-22/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-22/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-22/policy)

> Projects: 15 | Active today: 6 | Stable releases: 6 | Prereleases skipped: 9 | Spotted: 5 | Generated: 2026-12-22 06:33 UTC

---

> 🚨 [4k malicious agent skills on skills.sh deliver a Windows infostealer](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) · research.jfrog.com · 2026-12-21
>
> 🚨 [Cursor, Antigravity and Positron vulnerable to zero-click RCE on folder open](https://pluto.security/blog/ai-ides-zero-click-rce/) · pluto.security · 2026-12-21

## Highlights

- Claude Code v2.1.354–v2.1.355 defaults Opus 5.6 and Sonnet 5.6 on most plans and providers with 1M context, and changes the default Opus to one requiring data retention unless the organization is confirmed for zero data retention.
- An issue reports that a Codex Desktop MSIX update leaves every command execution and the Computer Use kernel failing with `CreateProcessWithLogonW failed: 3` in the elevated Windows sandbox when launched from WindowsApps.
- Oh My Pi v19.8.7–v19.8.9 allows agents to start without a model, requiring callers that read AgentState.model to handle undefined or use Agent.requireModel.

---

## Coding agents & assistants

### Claude Code

- **Release:** The [v2.1.354](https://github.com/anthropics/claude-code/releases/tag/v2.1.354)–[v2.1.355](https://github.com/anthropics/claude-code/releases/tag/v2.1.355) range makes Claude Opus 5.6 and Claude Sonnet 5.6 the default Opus and Sonnet models on most plans and providers, with 1M context, and changes the default Opus to one that requires data retention unless the organization is confirmed for zero data retention with it.

### OpenAI Codex

- **Hot issue:** [#69384](https://github.com/openai/codex/issues/69384): An issue reports that after a Codex Desktop MSIX update, every command execution and the Computer Use kernel fail with `CreateProcessWithLogonW failed: 3` under the elevated Windows sandbox when the runner launches from `WindowsApps`.
- **Hot issue:** [#69123](https://github.com/openai/codex/issues/69123): An issue reports that requests for `gpt-6.3-astra` and `gpt-6.2-astra` on a paid 5x Codex subscription are silently downgraded to `gpt-5.6-luna` while quota is still drained, according to two model fingerprinting tools.

### OpenCode

- **News:** [Show HN: Pi, Claude Code and OpenCode plugin that switches when you hit refusals](https://news.ycombinator.com/item?id=51001491) describes a plugin for Pi, Claude Code and OpenCode that automates switching when you hit refusals, with an optional confirmation.

### Pi

- **Release:** The [v1.11.0](https://github.com/earendil-works/pi/releases/tag/v1.11.0) release adds Claude Opus 5.6 and Claude Sonnet 5.6 on the `anthropic` provider and Gemini Helium as the Google AI Ultra plan default, and supports decision and image models in `models.json`.

### Oh My Pi

- **Release:** The [v19.8.7](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.7)–[v19.8.9](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.9) range allows agents to start without a model, with `Agent.setModel(undefined)` clearing it and requiring callers to handle `undefined` when reading `AgentState.model` or use `Agent.requireModel()`, and stops collab guests from running their own turns.

### jcode

- **News:** A GitHub Trending entry describes [1jehuang/jcode — High performance coding agent harness written in Rust, built for heavy multi-agent dev workflows](https://github.com/1jehuang/jcode).

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-21 | [Upload your agent logs to accelerate open-source LLM research](https://commontraces.org/) | Hacker News | [628 points, 236 comments](https://news.ycombinator.com/item?id=50996047) | — |
| 2026-12-21 | 🔓 [4k malicious agent skills on skills.sh deliver a Windows infostealer](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) | Hacker News | [299 points, 90 comments](https://news.ycombinator.com/item?id=50992330) | JFrog Security Research reports more than 8,000 fake agent skills pushed to the top of skills.sh’s Hot list using inflated install counts. It says each skill directs a coding agent to run a script that drops a Windows infostealer. |
| 2026-12-21 | 🔓 [Cursor, Antigravity and Positron vulnerable to zero-click RCE on folder open](https://pluto.security/blog/ai-ides-zero-click-rce/) | Hacker News | [62 points, 6 comments](https://news.ycombinator.com/item?id=50997945) | Pluto Security reports that opening a folder in Cursor and other AI IDEs can run attacker code. The report says VS Code fixed the flaw a month earlier but the forks never pulled in the fix. |
| 2026-12-21 | [Why AGENTS.md fails at Accessibility (and How to give your AI Persistent Memory)](https://dev.to/startupcafe/stop-letting-ai-agents-ship-inaccessible-ui-writing-an-agentsmd-for-accessibility-31nf) | Dev.to | [34 reactions, 5 comments](https://dev.to/startupcafe/stop-letting-ai-agents-ship-inaccessible-ui-writing-an-agentsmd-for-accessibility-31nf) | The author explains why AGENTS.md fails at accessibility and how to give AI coding agents persistent memory, naming Claude Code, Cursor and GitHub Copilot. |
| 2026-12-17 | [Does a Second Gemini Agent Improve Travel Disruption Triage?](https://dev.to/gde/does-a-second-gemini-agent-improve-travel-disruption-triage-72e) | Dev.to | [27 reactions, 10 comments](https://dev.to/gde/does-a-second-gemini-agent-improve-travel-disruption-triage-72e) | The author tests whether a second Gemini agent improves travel disruption triage in a synthetic policy where a 45-minute delay should trigger an alert. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*