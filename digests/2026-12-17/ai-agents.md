# AI Agents 2026-12-17

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-17) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-17/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-17/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-17/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-17/policy)

> Projects: 15 | Active today: 7 | Stable releases: 12 | Prereleases skipped: 6 | Spotted: 5 | Generated: 2026-12-17 05:39 UTC

---

> 🚨 [Redis confirms breach: 8.4 MB of backups from 26 customer databases taken](https://redis.io/blog/security-incident-redis-development-systems-122026/) · redis.io · 2026-12-16

## Highlights

- Claude Code releases fix resumed sessions that could re-run a command or edit after the program was killed or crashed.
- Cline adds a Local Models tab for running models on the local machine through Ollama or LM Studio.
- Opensky, an open-source OpenAI Skydive alternative, controls macOS, Windows and Linux desktops by voice or text and can run offline with Ollama and Whisper.

---

## Coding agents & assistants

### Claude Code

- **Release:** The [v2.1.349](https://github.com/anthropics/claude-code/releases/tag/v2.1.349)–[v2.1.351](https://github.com/anthropics/claude-code/releases/tag/v2.1.351) releases fix resumed sessions potentially re-running a command or edit after Claude Code was killed or crashed, and add opt-in beta subscriptions to events from MCP servers on Pro, Max and Ultra.
- **Hot issue:** [#117799](https://github.com/anthropics/claude-code/issues/117799): An issue requests a setting to display raw Markdown instead of rendering it in the terminal, saying the rendered output can lose markup such as backticks and rely on color for distinctions.
- **Hot issue:** [#117861](https://github.com/anthropics/claude-code/issues/117861): An issue reports that first-run setup offers color and colorblind-friendly display options but not screen reader mode, leaving blind users to know the setting and flag in advance.

### OpenAI Codex

- **Hot issue:** [#68137](https://github.com/openai/codex/issues/68137): An issue reports that weekly Codex usage showed 51.1% fewer local tokens at 12% used and that the weekly reset date moved several days early after the Chat/Work merge. The report says the client cannot establish whether the merge caused either change.

### OpenCode

- **News:** [OpenCode – Degraded Performance](https://news.ycombinator.com/item?id=50926021) is a Hacker News item linking to live status and incident history for OpenCode Console and hosted inference.

### Oh My Pi

- **Release:** The [v19.7.1](https://github.com/can1357/oh-my-pi/releases/tag/v19.7.1) release replaces `/reload-plugins` with `/reload keep` to reload the same sources without invalidating the prompt cache, and moves `splitBtwInject` and `BtwInjectParts` to `@oh-my-pi/pi-coding-agent/session/btw-inject`.

### Cline

- **Release:** The [v4.1.29](https://github.com/cline/cline/releases/tag/v4.1.29)–[v4.1.30](https://github.com/cline/cline/releases/tag/v4.1.30) releases add a Local Models tab for running models on this machine with Ollama or LM Studio, and make Cline ask before starting in a folder you haven't trusted because its rules, skills, hooks and plugins load automatically.

### Hermes Agent

- **Release:** The [v1.0.5](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.5)–[v1.0.6](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.6) releases fix Hermes Cloud mobile push notifications by keeping outgoing notifications available in relay mode and remembering the result of a restart when a new gateway process takes over, and add named SSH machines as agent devices.

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [Pi](https://github.com/earendil-works/pi), [jcode](https://github.com/1jehuang/jcode), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

## Agent tooling

### Conductor

- **Release:** [v0.1.56](https://github.com/microsoft/conductor/releases/tag/v0.1.56) rejects workflows that define duplicate step names, with an error naming the duplicate. It also fixes `conductor service` on Windows to retry transient sharing violations when reading control-channel files, saved state and heartbeats.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-16 | Opensky – Open-source alternative to OpenAI Skydive ([saadkamal/opensky](https://github.com/saadkamal/opensky)) | Hacker News | [475 points, 121 comments](https://news.ycombinator.com/item?id=50920909) | Opensky is an open-source alternative to OpenAI Skydive for controlling macOS, Windows and Linux desktops by voice or text. It can use ChatGPT or Gemini Live, or run offline with Ollama and Whisper. |
| 2026-12-16 | Show HN: LocalGPT – a ChatGPT-style iOS/Android app for your own LLM server ([yazinsai/localgpt](https://github.com/yazinsai/localgpt)) | Hacker News | [39 points, 13 comments](https://news.ycombinator.com/item?id=50914919) | LocalGPT is a Show HN mobile app for iOS and Android that connects to a self-hosted LLM server. It supports connecting by QR code or server URL and works with Ollama, llama.cpp, LM Studio or vLLM. |
| 2026-12-15 | Show HN: DeskDive – 16 MB Rust open-source alternative to OpenAI Skydive ([lymvista/DeskDive](https://github.com/lymvista/DeskDive)) | Hacker News | [32 points, 7 comments](https://news.ycombinator.com/item?id=50905062) | DeskDive is a 16 MB Rust open-source alternative to OpenAI Skydive for Linux, Windows and macOS. The project claims sub-6 ms capture and support for DeepSeek, Gemini Live, Ollama and stdio MCP. |
| 2026-12-17 | [How to Make ANY Free Chatbot Work With Your Multi-File Codebase](https://dev.to/reptclip/how-to-make-any-free-chatbot-work-with-your-multi-file-codebase-1h5n) | Dev.to | [30 reactions, 4 comments](https://dev.to/reptclip/how-to-make-any-free-chatbot-work-with-your-multi-file-codebase-1h5n) | A Dev.to guide explains how to make free-tier chatbots such as ChatGPT or Claude work with a multi-file codebase. |
| 2026-12-16 | [6 Best AI Observability Platforms](https://dev.to/therealmrmumba/6-best-ai-observability-platforms-6jc) | Dev.to | [29 reactions, 4 comments](https://dev.to/therealmrmumba/6-best-ai-observability-platforms-6jc) | A Dev.to article lists six AI observability platforms and opens with a production scenario about a support agent. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*