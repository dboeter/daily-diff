# AI Agents 2026-12-09

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-09) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-09/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-09/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-09/ai-data)

> Projects: 15 | Active today: 7 | Stable releases: 7 | Prereleases skipped: 13 | Spotted: 5 | Generated: 2026-12-09 11:03 UTC

---

## Highlights

- OpenAI Codex rust-v0.175.0 removes the legacy `codex cloud` and `codex apply` commands and deprecates the `-c`/`--config` flag, replacing them with `codex exec --cloud` for scripted Cloud runs.
- OpenShell v0.1.12 requires gateways and supervisors to be upgraded together because older supervisors cannot serve routes with the new gateway, and it changes `firewall_rule.name` to reference the allowing/denying policy instead of the connection policy, breaking existing log queries.
- Hermes Agent v1.0.0 rejects the old body-only webhook signature header, moves six chat integrations to plugins, consolidates slash commands, removes the subagent step cap by default, and stops bundling Chromium with Desktop.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.340](https://github.com/anthropics/claude-code/releases/tag/v2.1.340) fixes crashes in Intel Linux containers on Apple silicon, hangs when git doesn’t respond, missing messages after a killed session, and lost pasted text; adds `lockedEffortLevel` for org admins and Google sign-in for Vertex AI organizations.

### OpenAI Codex

- **Release:** [rust-v0.175.0](https://github.com/openai/codex/releases/tag/rust-v0.175.0) deprecates `-c`/`--config` and removes legacy `codex cloud`/`codex apply` commands; adds `codex exec --cloud` for scripted Cloud runs, expands `/diff` to show all worktree changes, and lets you limit TUI width via `tui.max_conversation_width`.

### Gemini CLI

- **Release:** [v0.73.0](https://github.com/google-gemini/gemini-cli/releases/tag/v0.73.0) fixes IDE command path quoting on Windows, normalizes hook commands with leading environment variables, enforces origin consistency in MCP OAuth flow, and implements `session/close` in the ACP protocol.

### OpenCode

- **Release:** [v2.5.0](https://github.com/anomalyco/opencode/releases/tag/v2.5.0) makes `plugin.use` policy stricter by checking what npm actually installs (wildcards no longer match Git/URL sources); pools remote MCP server connections across directories and adds Copilot Auto tier variants.

### Hermes Agent

- **Release:** [v1.0.0](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.0) rejects the old body-only webhook signature header, moves Feishu/Lark, Weixin, QQ Bot, DingTalk, WeCom, and Yuanbao to plugins, consolidates slash commands (`/reload mcp`, `/verbose`, `/resume`, `/loop`), removes the subagent step cap by default, and stops bundling Chromium with Desktop.

**Quiet today:** [Kilo Code](https://github.com/Kilo-Org/kilocode), [Pi](https://github.com/earendil-works/pi), [Oh My Pi](https://github.com/can1357/oh-my-pi), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

## Agent tooling

### OpenShell

- **Release:** [v0.1.12](https://github.com/NVIDIA/OpenShell/releases/tag/v0.1.12) requires upgrading gateways and supervisors together because older supervisors cannot serve routes with the new gateway; `firewall_rule.name` on decision records now names the policy that allowed or denied the request, not the connection policy, breaking existing log queries.

### Conductor

- **Release:** [v0.1.52](https://github.com/microsoft/conductor/releases/tag/v0.1.52) makes working directories share a run base across child workflows so relative paths resolve from that base instead of the workflow YAML directory; fixes `reasoning.effort` and `runtime.default_reasoning_effort` for Claude 5 models and `claude-opus-4-7`/`claude-opus-4-8`, and corrects cost estimates for those model IDs.

**Quiet today:** [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-08 | [Copilot Fusion](https://blog.github.com/ai-and-ml/copilot-fusion-1-among-coding-agents-at-one-third-the-cost/) | Hacker News | [203 points, 123 comments](https://news.ycombinator.com/item?id=50811663) | GitHub's Copilot Fusion selects models, workflows, and reasoning effort per turn for agentic coding tasks and ranked first on the Artificial Analysis Coding Agent Index, according to the GitHub blog. |
| 2026-12-08 | [Asked coding agents to record the problems while working, they recorded nothing](https://deepsense.ai/blog/harness-engineering-for-coding-agents-9-patterns-for-more-reliable-ai-assisted-development/) | Hacker News | [50 points, 21 comments](https://news.ycombinator.com/item?id=50805448) | Deepsense.ai reports that coding agents asked to record problems during work recorded nothing, and the article discusses how AI testing differs from software testing, covering golden sets, RAG, agent evaluation, and monitoring for reliable production AI systems. |
| 2026-12-08 | Show HN: Minimail – A Gmail client for multiple accounts and AI agents ([riseandignite/minimail](https://github.com/riseandignite/minimail)) | Hacker News | [42 points, 24 comments](https://news.ycombinator.com/item?id=50807502) | — |
| 2026-12-08 | [What's the One Thing You Never Let AI Touch in Your Codebase?](https://dev.to/harsh2644/whats-the-one-thing-you-never-let-ai-touch-in-your-codebase-ken) | Dev.to | [38 reactions, 62 comments](https://dev.to/harsh2644/whats-the-one-thing-you-never-let-ai-touch-in-your-codebase-ken) | A Dev.to article poses the question of what part of a codebase developers never let AI touch, imagining an AI assistant with full repo access. |
| 2026-12-07 | [Reuse, Recreate, or Clone? Give Each Browser AI Task the Right Session](https://dev.to/gde/reuse-recreate-or-clone-give-each-browser-ai-task-the-right-session-5a5k) | Dev.to | [28 reactions, 32 comments](https://dev.to/gde/reuse-recreate-or-clone-give-each-browser-ai-task-the-right-session-5a5k) | A Dev.to article discusses strategies for managing browser AI task sessions—reuse, recreate, or clone—illustrated by two event briefs passing through the same browser AI feature. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*