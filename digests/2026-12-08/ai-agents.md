# AI Agents 2026-12-08

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-08) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-08/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-08/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-08/ai-data)

> Projects: 15 | Active today: 6 | Stable releases: 5 | Prereleases skipped: 9 | Spotted: 3 | Generated: 2026-12-08 10:48 UTC

---

## Highlights

- Hermes Agent canary release canary.20261208T064730Z-v0.23.6 failed with 10 red jobs across Linux desktop core E2E tests and Windows install/update E2E tests.
- OpenCode v2.4.6 adds audio and video file reading on Gemini native APIs with rolling media budgets and automatic payload recovery when providers reject oversized requests.
- Conductor v0.1.51 adds `on_failure` routing for sequential agents to handle terminal failures via a handler and gate timeouts with fallback choices for `human_gate` and `questions` steps.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.339](https://github.com/anthropics/claude-code/releases/tag/v2.1.339) adds a prompt before a conversation continues on a different account with a "don't ask again" option and `CLAUDE_CODE_DISABLE_ACCOUNT_DIALOG=1` to disable it; fixes worktrees being incorrectly removed, Edit rewriting mixed line endings, first message after pause sent twice, `/btw` incorrectly recharging full conversation, and recurring tasks skipping runs.
- **News:** [Claude now burns your own tokens preparing bug reports for Anthropic](https://news.ycombinator.com/item?id=50788769) reports that Claude Code now uses the user's tokens to prepare unprompted feedback drafts for Anthropic.

### OpenCode

- **Release:** [v2.4.6](https://github.com/anomalyco/opencode/releases/tag/v2.4.6) adds audio and video file reading on Gemini native APIs with rolling media budgets, automatic media and payload recovery when providers reject oversized requests, inline attachment mentions in the Desktop composer, and a managed policy `experimental.server.pair` to disable remote access for enterprise.

### Oh My Pi

- **Release:** [v19.4.9](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.9) removes the `encourageEdits` setting and changes `TempDir.create()` to use relative prefixes under the OS temp directory; fixes background job completions being lost, V2 remote compaction for GPT-6.2 Sol and Azure OpenAI, and adds `onProviderRetry` and `stallSignal` to `StreamOptions` for provider retry callbacks.

### jcode

- **Release:** [v1.5.0](https://github.com/1jehuang/jcode/releases/tag/v1.5.0) introduces serverless sessions using your own provider accounts with a choice of serverless or local execution during onboarding, a serverless dashboard showing session status and idle time, and separates estimated EC2 compute costs from AWS billing totals in the dashboard.

### Hermes Agent

- **Hot issue:** [#163973](https://github.com/NousResearch/hermes-agent/issues/163973): an issue reports that canary release canary.20261208T064730Z-v0.23.6 failed with 10 red jobs across Linux desktop core E2E tests and Windows install/update E2E tests.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

## Agent tooling

### Conductor

- **Release:** [v0.1.51](https://github.com/microsoft/conductor/releases/tag/v0.1.51) adds `on_failure` routing for sequential agents to handle terminal failures via a handler, and gate timeouts with fallback choices for `human_gate` and `questions` steps.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-07 | [Show HN: Frostbyte – A lightweight Linear alternative for you and Claude Code](https://getfrostbyte.dev/?via=hn) | Hacker News | [42 points, 26 comments](https://news.ycombinator.com/item?id=50802246) | Frostbyte is a project tracker designed for agent-built software that converts ideas, bugs, and user requests into planned releases for tools like Claude Code, Codex, or Cursor. |
| 2026-12-06 | [Mid-conversation system instructions in the Gemini API](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-api-mid-conversation-updates/) | Hacker News | [99 points, 36 comments](https://news.ycombinator.com/item?id=50785466) | The Gemini API now supports updating system instructions and tools mid-conversation while preserving the prompt cache. |
| 2026-12-07 | [From Self-Sustaining Agents to "Binge Building": Are We Entering Software’s Avatar Era?](https://dev.to/amananandrai/from-self-sustaining-agents-to-binge-building-are-we-entering-softwares-avatar-era-16ci) | Dev.to | [26 reactions, 13 comments](https://dev.to/amananandrai/from-self-sustaining-agents-to-binge-building-are-we-entering-softwares-avatar-era-16ci) | A Dev.to article discusses perspectives from Microsoft AI and Google DeepMind researchers on self-sustaining agents and "binge building" in software development. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*