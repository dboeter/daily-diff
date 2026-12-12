# AI Agents 2026-12-12

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-12) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-12/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-12/ai-policy) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-12/ai-data) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-12/data-stack)

> Projects: 15 | Active today: 9 | Stable releases: 7 | Prereleases skipped: 3 | Spotted: 1 | Generated: 2026-12-12 14:40 UTC

---

## Highlights

- Pi v1.10.0 breaks the `codemode` tool's `reachesTools` to return no tools, requiring extensions to declare late-registered tools via `pi.registerPendingNamespace()`.
- OpenAI Codex makes GPT-6.3 Astra the default model in its bundled catalog and adds availability on Amazon Bedrock and Google Vertex AI.
- DeepSeek Harness prerelease dsh-v0.3.0-rc.1 adds a code review page with agent collaboration, MCP and CLI connectors for Linear, Notion, and Chinese platforms (腾讯文档, 飞书, 企业微信, 腾讯会议, 钉钉), QR-code remote connection, voice I/O, and a plugin market with Git sources.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.346](https://github.com/anthropics/claude-code/releases/tag/v2.1.346) fixes Claude ignoring the next message after pressing Esc on `/compact` or `!` commands, "Summarize from here" losing conversation history, long conversations failing with "Prompt is too long" after large `CLAUDE.md` changes, and subagents ending early without a result after starting a Monitor; adds `sandbox.allowNewRepositories` for macOS to allow sandboxed commands to clone or create git repositories.

### OpenAI Codex

- **Release:** [rust-v0.177.3](https://github.com/openai/codex/releases/tag/rust-v0.177.3) makes GPT-6.3 Astra the default model in the bundled catalog and adds availability on Amazon Bedrock and Google Vertex AI; hides unsupported persistent reasoning options on Bedrock and Vertex AI and Fast mode on Vertex AI.

Also on [OpenRouter](https://openrouter.ai/openai/gpt-6.3-astra).

### OpenCode

- **Release:** [process-daemon-v0.6.1](https://github.com/anomalyco/opencode/releases/tag/process-daemon-v0.6.1) publishes opencode-pty 0.6.1 (protocol 9) as `@opencode/pty@0.6.1`.

### Pi

- **Release:** [v1.10.0](https://github.com/earendil-works/pi/releases/tag/v1.10.0) breaks `codemode` tool's `reachesTools` to return no tools, requiring extensions to declare late-registered tools via `pi.registerPendingNamespace()`; adds GPT-6.3 Astra on `openai` and `openai-codex` providers, llama.cpp thinking levels from chat templates, and faster rendering of long transcripts (50,000 lines in ~8 ms vs 57 ms).

### Oh My Pi

- **Release:** [v19.5.1](https://github.com/can1357/oh-my-pi/releases/tag/v19.5.1) adds `continuesTurn` flag to `onTurnEnd` hooks in `@oh-my-pi/pi-agent-core`, fixes watchdog timeout preserving streamed output, and improves context compaction token counting; updates `@oh-my-pi/pi-ai` with per-credential request caps and fixes for Cowork HTTPS abort, Antigravity CLI history compaction, and Qwen-Coder tool calls on Ollama; adds CoralBricks subscription provider for DeepSeek V4.1 Flash Value, DeepSeek V4.1 Flash Abliterated, and Amazon Ergo 1.0 Value in `@oh-my-pi/pi-catalog`.

### jcode

- **Release:** [v1.6.1](https://github.com/1jehuang/jcode/releases/tag/v1.6.1) fixes serverless sessions so mid-turn messages reach the agent immediately, adds fallback to local runtime when the serverless gateway is unreachable, and prevents long serverless turns from failing mid-way with authorization errors; improves ACP client reattachment after daemon restart with account failover, and ensures OpenAI never defaults to internal-only models like `codex-auto-review`.

### DeepSeek Harness

- **Prerelease:** [dsh-v0.3.0-rc.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.1) adds a code review page with agent collaboration, MCP and CLI connector management (Linear, Notion, 腾讯文档, 飞书, 企业微信, 腾讯会议, 钉钉), Web remote connection via QR code/device pairing, session status panel, read/unread status, DeepSeek session import with chat mode, voice input/output, plugin market with Git repository sources, and experimental plugins for session resume, timeline, sidebar chat, and IM (QQ, Telegram, 飞书, Lark).

### Hermes Agent

- **News:** [GitHub Trending] NousResearch/hermes-agent — The agent that grows with you](https://github.com/NousResearch/hermes-agent) gained 336 stars today on GitHub Trending.

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code)

---

## Agent tooling

### Conductor

- **Release:** [v0.1.54](https://github.com/microsoft/conductor/releases/tag/v0.1.54) fixes Claude agents with structured output to work with models that reject forced tool calls (Opus 5.5, Sonnet 5.5) without workflow YAML changes, and makes the `claude` and `openai` providers distinguish exhausted quota and context-window limits from transient failures so they honor server-provided retry delays.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-11 | [I asked my agent for a Kubernetes cluster. It built me Buubernetes](https://blog.nginx.org/blog/i-asked-my-agent-for-a-kubernetes-cluster-it-built-me-buubernetes-complete-with-nginx-gateway-fabric-your-agent-can-do-it-to) | Hacker News | [60 points, 52 comments](https://news.ycombinator.com/item?id=50855832) | The author asked an AI agent for a Kubernetes cluster and received "Buubernetes" instead, as they wanted to evaluate architectures with only basic NGINX skills. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*