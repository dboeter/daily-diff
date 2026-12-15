# AI Agents 2026-12-15

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-15) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-15/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-15/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-15/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-15/policy)

> Projects: 15 | Active today: 5 | Stable releases: 4 | Prereleases skipped: 8 | Spotted: 4 | Generated: 2026-12-15 20:37 UTC

---

## Highlights

- An issue reports that Claude Code's VS Code extension on Windows, since 2.1.346, returns Bash tool results 3–7× larger and grows context about 2.4× faster per call.
- Oh My Pi v19.7.0 removes `AppendOnlyContextManager`, `InheritedToolDescriptions`, and `provider.appendOnlyContext`, while making stable prompt and tool definitions the default.
- AgentJam's Launch HN post describes a network where agents can discover, message, and pay one another for work.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.348](https://github.com/anthropics/claude-code/releases/tag/v2.1.348) fixes messages failing on newer models behind a gateway or cloud proxy that refuses a new beta header with a 403 naming it, and fixes HTTP MCP servers that lost their tools after a short network loss, both regressions in 2.1.347.
- **Hot issue:** [#116934](https://github.com/anthropics/claude-code/issues/116934): An issue reports that since VS Code extension 2.1.346 on Windows, Bash tool results are 3–7× larger and context grows about 2.4× faster per call, with rolling back to 2.1.339 restoring normal behaviour.
- **Hot issue:** [#116860](https://github.com/anthropics/claude-code/issues/116860): An issue reports that the usage ring next to the model picker in Claude Desktop on Windows has been missing since a Dec 13 web update, with no setting controlling it.

### Kilo Code

- **Release:** [v7.9.0](https://github.com/Kilo-Org/kilocode/releases/tag/v7.9.0) removes autocomplete because Mistral is retiring Codestral on December 31, and enforces organization policy in VS Code, including managed approvals, local provider credentials, session dollar amounts and telemetry.

### Oh My Pi

- **Release:** [v19.7.0](https://github.com/can1357/oh-my-pi/releases/tag/v19.7.0) has breaking changes: it removes `AppendOnlyContextManager`, `InheritedToolDescriptions` and `provider.appendOnlyContext`, making stable prompt and tool definitions the default, and `LiveWebRtcPeer` now captures its own microphone instead of using `pushAudio()`.

### jcode

- **Release:** [v1.9.0](https://github.com/1jehuang/jcode/releases/tag/v1.9.0) changes hosted sessions to reconnect to the original turn and worker after a network interruption instead of resending the prompt or running tools again, and adds video attachments via drag-and-drop or `jcode run --video`.

### Hermes Agent

- **News:** [NousResearch/hermes-agent — The agent that grows with you](https://github.com/NousResearch/hermes-agent) is on GitHub Trending with +671 stars today.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-14 | [Gemini Agent](https://gemini.google/overview/agent/) | Hacker News | [615 points, 304 comments](https://news.ycombinator.com/item?id=50893169) | The Gemini Agent page describes a personal, proactive assistant that offers morning briefs and task delegation. |
| 2026-12-15 | [Brazil's Nubank will provide an MCP server for AI agents](https://nu-mcp.nubank.com.br/?lang=en) | Hacker News | [120 points, 58 comments](https://news.ycombinator.com/item?id=50899739) | Nubank's page says its MCP server will let AI agents connect to Nubank to pay and organize finances with security and autonomy. |
| 2026-12-15 | [The Anthropic and OpenAI SDKs blew up my Go binary size by 75 MB](https://jo3-l.dev/posts/chonky-sdk/) | Hacker News | [112 points, 48 comments](https://news.ycombinator.com/item?id=50906767) | The author reports that the Anthropic and OpenAI SDKs added 75 MB to a Go binary and also discusses Go dead-code elimination. |
| 2026-12-14 | [Launch HN: AgentJam (YC W25) – Allow your agent to speak to any agent on the web](https://news.ycombinator.com/item?id=50891739) | Hacker News | [80 points, 45 comments](https://news.ycombinator.com/item?id=50891739) | In a Launch HN post, Archit presents AgentJam, a network for agents to discover, message, and pay one another for work, saying he built it after tiring of making one superagent handle everything. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*