# AI Agents 2026-12-15

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-15) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-15/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-15/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-15/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-15/policy)

> Projects: 15 | Active today: 4 | Stable releases: 3 | Prereleases skipped: 9 | Spotted: 5 | Generated: 2026-12-15 19:25 UTC

---

## Highlights

- An issue reports that Claude Code VS Code extension 2.1.346 on Windows makes Bash tool results 3–7× larger and context grow ~2.4× faster per call; rolling back to 2.1.339 restores normal behavior
- Claude Code v2.1.347 adds /eval-builder (beta on paid plans) to test /code-review on past PRs and a safety check that refuses rm on home, disk, or top-level system folders
- − Kilo Code v7.9.0 removes autocomplete as Mistral retires Codestral on Dec 31

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.347](https://github.com/anthropics/claude-code/releases/tag/v2.1.347) adds `/eval-builder` (beta on paid plans) to test `/code-review` on past PRs, introduces `/desktop` and `claude --desktop` to copy sessions to Claude Desktop, and adds a safety check that refuses `rm` on home, disk, or top-level system folders on macOS, Linux, and WSL.
- **Hot issue:** [#116934](https://github.com/anthropics/claude-code/issues/116934): an issue reports that since VS Code extension 2.1.346 on Windows, Bash tool results are 3–7× larger and context grows ~2.4× faster per call; rolling back to 2.1.339 restores normal behavior.
- **Hot issue:** [#116860](https://github.com/anthropics/claude-code/issues/116860): an issue reports the usage ring next to the model picker disappeared from Claude Desktop on Windows after the Dec 13 web update, with no app update or setting to restore it.
- **News:** [The 8 Claude Code mods I'm using right now](https://dev.to/playfulprogramming/the-8-claude-code-mods-im-using-right-now-1fg5) describes the author's personal configuration mods for Claude Code.

### Kilo Code

- **Release:** [v7.9.0](https://github.com/Kilo-Org/kilocode/releases/tag/v7.9.0) removes autocomplete (Mistral retiring Codestral on Dec 31), adds `kilo account personal` with organization selection in VS Code, and enforces organization policy for managed approvals, telemetry, BYOK credentials, and model visibility.

### jcode

- **Release:** [v1.9.0](https://github.com/1jehuang/jcode/releases/tag/v1.9.0) adds video attachments and `--video` flag for supported models, spoken replies via `/jarvis`, live worker progress in hosted todo lists, and numbered prompt rows above the input box.

### Hermes Agent

- **News:** [NousResearch/hermes-agent — The agent that grows with you](https://github.com/NousResearch/hermes-agent) appeared on GitHub Trending with +671 stars.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Oh My Pi](https://github.com/can1357/oh-my-pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-14 | [Gemini Agent](https://gemini.google/overview/agent/) | Hacker News | [613 points, 303 comments](https://news.ycombinator.com/item?id=50893169) | Google announces a new Gemini agent that provides personal morning briefs and can delegate tasks. |
| 2026-12-15 | [Brazil's Nubank will provide an MCP server for AI agents](https://nu-mcp.nubank.com.br/?lang=en) | Hacker News | [117 points, 57 comments](https://news.ycombinator.com/item?id=50899739) | Nubank plans to offer an MCP server letting AI agents pay and manage finances securely. |
| 2026-12-15 | [The Anthropic and OpenAI SDKs blew up my Go binary size by 75 MB](https://jo3-l.dev/posts/chonky-sdk/) | Hacker News | [85 points, 27 comments](https://news.ycombinator.com/item?id=50906767) | The author reports that adding the Anthropic and OpenAI SDKs increased their Go binary size by 75 MB, discussing dead‑code elimination. |
| 2026-12-14 | [Launch HN: AgentJam (YC W25) – Allow your agent to speak to any agent on the web](https://news.ycombinator.com/item?id=50891739) | Hacker News | [78 points, 45 comments](https://news.ycombinator.com/item?id=50891739) | YC W25 startup AgentJam launches a network enabling agents to discover, message, and pay each other for tasks. |
| 2026-12-15 | [Perplexity: The Browser in the Agent API](https://www.perplexity.ai/hub/blog/introducing-the-browser-in-the-agent-api) | Hacker News | [66 points, 38 comments](https://news.ycombinator.com/item?id=50905922) | Perplexity adds a Chromium browser capability to its Agent API so agents can read pages that search and fetch cannot. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*