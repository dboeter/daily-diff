# AI Agents 2026-12-03

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-03) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-03/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-03/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-03/ai-data)

> Projects: 15 | Active today: 5 | Stable releases: 9 | Prereleases skipped: 15 | Spotted: 5 | Generated: 2026-12-02 21:34 UTC

---

## Highlights

- OpenAI Codex rust-v0.173.0 adds synchronous PreToolUse hooks that can block a tool's execution when they fail.
- GoModel, an open-source AI gateway written in Go, provides one OpenAI- and Anthropic-compatible endpoint for 39 providers, with caching, failover, and usage tracking.
- − Hermes Agent v0.23.6 removes the ByteRover and RetainDB memory providers.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.334](https://github.com/anthropics/claude-code/releases/tag/v2.1.334) fixes requests failing when thinking is turned off on models that don't support disabling it, and fixes mTLS certificate sessions switching to expired files after a temporary HTTP 400 error.
- **News:** [Show HN: A GUI for polishing the text your coding agent writes](https://news.ycombinator.com/item?id=50713581) presents an editor for iterating on messages with Claude Code or pi, with live preview before handing back.

### OpenAI Codex

- **Release:** [rust-v0.173.0](https://github.com/openai/codex/releases/tag/rust-v0.173.0) shares MCP connections by default and adds synchronous `PreToolUse` hooks that can block tool execution on failure.

### Gemini CLI

- **Release:** [v0.72.0](https://github.com/google-gemini/gemini-cli/releases/tag/v0.72.0) fixes resuming the most recently active session instead of the most recently started, expands Windows home-relative paths, and handles nested `.gitignore` negations under `dir/**` patterns.

### jcode

- **Release:** [v1.2.5](https://github.com/1jehuang/jcode/releases/tag/v1.2.5)–[v1.4.0](https://github.com/1jehuang/jcode/releases/tag/v1.4.0) adds ACP integration with image attachments and durable session restoration in v1.4.0, and introduces a serverless HTTPS TUI with BYOK Vault in v1.3.0.

### Hermes Agent

- **Release:** [v0.23.6](https://github.com/nousresearch/hermes-agent/releases/tag/v0.23.6) moves Feishu, QQ Bot, DingTalk, and Weixin to plugins (auto-installed for existing setups) and removes the ByteRover and RetainDB memory providers.

**Quiet today:** [Kilo Code](https://github.com/Kilo-Org/kilocode), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Oh My Pi](https://github.com/can1357/oh-my-pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [The Exponential Rise of Agent Instruction Files](https://homes.cs.washington.edu/~reshabh/posts/exponential-rise-of-agent-instruction-files.html) | Hacker News | [78 points, 57 comments](https://news.ycombinator.com/item?id=50688056) | The number of AGENTS.md files on GitHub grew about 70-fold in fifteen months, though nothing currently ensures coding agents follow the rules written in them. |
| Truss: A programming language optimized for agent-written software ([finiteloop/truss](https://github.com/finiteloop/truss)) | Hacker News | [67 points, 37 comments](https://news.ycombinator.com/item?id=50733838) | — |
| [Show HN: GoModel – an open-source AI gateway – LiteLLM alternative](https://gomodel.enterpilot.io/) | Hacker News | [65 points, 36 comments](https://news.ycombinator.com/item?id=50715415) | GoModel is an open-source AI gateway written in Go providing one OpenAI- and Anthropic-compatible endpoint for 39 providers with features like caching, failover, and usage tracking. |
| [How we made an AI workflow 100x cheaper and 27% faster: we stopped asking an LLM to decide](https://dev.to/anis_meziani_52aab42304a8/how-we-made-an-ai-workflow-100x-cheaper-and-27-faster-we-stopped-asking-an-llm-to-decide-k7i) | Dev.to | [38 reactions, 61 comments](https://dev.to/anis_meziani_52aab42304a8/how-we-made-an-ai-workflow-100x-cheaper-and-27-faster-we-stopped-asking-an-llm-to-decide-k7i) | The author replaced LLMs in a workflow processing 3,500 supplier emails and 800 order acknowledgements weekly, achieving 100x cost reduction and 27% speed improvement by stopping LLM-based decisions. |
| [What If Developers Could Bring Their Own AI Models to a Cursor-Like IDE?](https://dev.to/necoz/what-if-developers-could-bring-their-own-ai-models-to-a-cursor-like-ide-1gb2) | Dev.to | [38 reactions, 5 comments](https://dev.to/necoz/what-if-developers-could-bring-their-own-ai-models-to-a-cursor-like-ide-1gb2) | The author explores the idea of developers bringing their own AI models to a Cursor-like IDE. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*