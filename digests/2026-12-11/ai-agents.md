# AI Agents 2026-12-11

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-11) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-11/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-11/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-11/ai-data)

> Projects: 15 | Active today: 7 | Stable releases: 9 | Prereleases skipped: 7 | Spotted: 2 | Generated: 2026-12-11 14:53 UTC

---

## Highlights

- Oh My Pi v19.5.0 introduces breaking changes: it removes `StreamOptions.relocateDemotedReasoning` and `getSessionOwnersDir()`, stops automatic continuation of Anthropic subscription replies, replaces the `prompt-cache-prewarm` axis with `prompt-cache-refresh`, and renames `@mcp:` to `@int:` and `mention.mcp` to `mention.integration`.
- An issue reports that OpenAI Codex Dot operations (list projects, read/create local threads) fail with MCP error -32000 on macOS while direct Codex app usage works; the regression started December 9, 2026.
- Artex, a community-maintained, self-hosted AI autonomous penetration testing system that is model-agnostic and produces evidence-backed findings, is released under AGPL-3.0.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.345](https://github.com/anthropics/claude-code/releases/tag/v2.1.345) adds workflow resume via `p` in `/workflows`, fixes conversations stuck on "Prompt is too long" when MCP tools exceed request size, and adds automatic model switching for cryptanalysis-safeguarded messages (Fable 5.2→5.1, Opus 5.5→5).

### OpenAI Codex

- **Release:** [rust-v0.176.1](https://github.com/openai/codex/releases/tag/rust-v0.176.1)–[rust-v0.177.1](https://github.com/openai/codex/releases/tag/rust-v0.177.1) adds ChatGPT plugin search via `/plugins`, conversation switching with preserved output, Vim numeric counts (`3w`, `2dd`), automation review cards, and OpenTelemetry export through managed gateway; fixes steering message loss during compaction, plugin mention preservation, project instruction timeouts, hook argument leaks into metadata, sandbox protection on worker resume, and OpenBSD clipboard loss.
- **Hot issue:** [#66659](https://github.com/openai/codex/issues/66659): an issue reports that Dot operations (list projects, read/create local threads) fail with MCP error -32000 on macOS while direct Codex app usage works; started December 9, 2026.

### Pi

- **Release:** [v1.9.1](https://github.com/earendil-works/pi/releases/tag/v1.9.1) ships Radius memberships with Inference, updates system prompt to name the active model in a `model` section that follows model switches, defaults Radius to `deepseek-v4.1-flash`, and fixes exported session header usage accounting, slow resizes with non-ASCII text, `pi update` preserving Bun shebang, hang on exit/reload, and orphaned MCP wrapper processes on Windows.

### Oh My Pi

- **Release:** [v19.5.0](https://github.com/can1357/oh-my-pi/releases/tag/v19.5.0) breaks: removes `StreamOptions.relocateDemotedReasoning`, stops automatic continuation of Anthropic subscription replies after pauses/limits, replaces `prompt-cache-prewarm` axis with `prompt-cache-refresh` (`"prewarm"`/`"replay"`), renames `@mcp:` to `@int:` and `mention.mcp` to `mention.integration`, removes `getSessionOwnersDir()`; adds Agent.continue(firstRequestEffort), improves Shake planning by skipping compacted history, makes pending tool requirements retry without forcing tools; adds `claudeCacheKeepaliveHeldUntil` and `StreamOptions.dumpRefusals` for refused Anthropic request diagnostics.

### jcode

- **Release:** [v1.6.0](https://github.com/1jehuang/jcode/releases/tag/v1.6.0) delivers live serverless streaming with token counts, API bridge sessions that wait for MCP discovery and support read-only/allowlisted tools, headless `--effort` for reasoning levels, color-coded context notices, queued follow-ups beside prompt, swarm wait showing running workers, auto-poke skip reasons, masked credential failures; fixes serverless account retry, hosted turn supersession on reload, ACP session persistence on 503, and tool restriction bypass via delegation.

### DeepSeek Harness

- **Prerelease:** [dsh-v0.3.0-alpha.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-alpha.1) adds import of logged-in DeepSeek sessions with chat mode, remote device management in settings, unified session panel with auto-fold/hover/stop, improved code review with line-anchored comments and filters, sidebar terminal handoff back to Agent, faster session/plugin/search/listing speeds, drag-session-to-input for references; fixes multi-table overflow, manual model add errors, mode menu offset, git merge/rebase baseline misattribution, Feishu/QQ bot reconnect, settings save under home patch, history jump bar visibility, Windows PDF/Office render hang, session relist input lock, grep/glob partial results, custom Anthropic routing thinking signature, plugin management entry, config hot-reload plugin restart, draft preservation on card close, pi-ai image token estimation, and connector detail preview/install.

### Hermes Agent

- **Release:** [v1.0.1](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.1)–[v1.0.2](https://github.com/nousresearch/hermes-agent/releases/tag/v1.0.2) rolls up ~311 PRs since v1.0.0 and ships desktop builds for all platforms (macOS, Windows x64/arm64/universal, Linux AppImages, Microsoft Store, Docker, CLI); v1.0.2 fixes desktop chat switching flicker/composer unmount/scroll jump, live dictation transcript display, Portal Simple controls reachability, signed-out Webapp message box; improves `hermes import` to restore only provider-declared paths with exact undo points, and fixes NixOS module `HERMES_HOME` launch detection.

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [OpenCode](https://github.com/anomalyco/opencode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-11 | Artex: AI autonomous penetration testing system ([BaaRai/ARTEX](https://github.com/BaaRai/ARTEX)) | Hacker News | [179 points, 65 comments](https://news.ycombinator.com/item?id=50846892) | Artex is a community-maintained, self-hosted AI penetration testing system that is model-agnostic, produces evidence-backed findings, and is licensed under AGPL-3.0. |
| 2026-12-11 | [How to Find Building Blocks in the Standard Playbook Collection with the AI Assistant in Exastro](https://dev.to/exastro_comm/how-to-find-building-blocks-in-the-standard-playbook-collection-with-the-ai-assistant-in-exastro-1dbj) | Dev.to | [43 reactions, 0 comments](https://dev.to/exastro_comm/how-to-find-building-blocks-in-the-standard-playbook-collection-with-the-ai-assistant-in-exastro-1dbj) | The author explains how engineers can locate reusable building blocks in Exastro's standard playbook collection using its AI assistant. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*