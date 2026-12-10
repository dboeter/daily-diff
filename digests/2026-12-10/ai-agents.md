# AI Agents 2026-12-10

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-10) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-10/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-10/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-10/ai-data) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-10/ai-weekly) · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-10/ai-trends)

> Projects: 15 | Active today: 4 | Stable releases: 5 | Prereleases skipped: 13 | Spotted: 3 | Generated: 2026-12-10 08:12 UTC

---

## Highlights

- Claude Code v2.1.341 fixes a memory growth of a gigabyte or more when editing large files repeatedly.
- An issue reports that `AskUserQuestion` calls with `preview` options are rejected with `InputValidationError` on Windows since v2.1.339, with no dialog shown and no fallback.
- Pi v1.9.0 adds Google AI Ultra plan sign-in for Gemini 4 models.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.341](https://github.com/anthropics/claude-code/releases/tag/v2.1.341) adds `customHeadersHelper` for gateway tokens and fixes memory growth of a gigabyte or more when editing large files repeatedly.
- **Hot issue:** [#115029](https://github.com/anthropics/claude-code/issues/115029): an issue reports that `AskUserQuestion` calls with `preview` options are rejected with `InputValidationError` in the terminal on Windows since 2.1.339, with no dialog shown and no fallback.

### OpenCode

- **Release:** [v2.5.1](https://github.com/anomalyco/opencode/releases/tag/v2.5.1) speeds up the desktop tab strip with many tabs, makes the model picker follow other clients, and reports Claude Agent plan limits as quota errors with reset times instead of retrying.

### Pi

- **Release:** [v1.9.0](https://github.com/earendil-works/pi/releases/tag/v1.9.0) adds Google AI Ultra plan sign-in for Gemini 4 models, lets codemode scripts look up tools via `api()`, and ranks models with labels like `preset` and `hf cache` in `/model`.

### Oh My Pi

- **Release:** [v19.4.10](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.10)–[v19.4.11](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.11) remove `async` from the Bash tool, change `disabledExtensions` to add to the global list instead of replacing it, source sandbox disk size from the team's `max_disk_mb`, replace `PipeStreamInfo.kind` for stream identification, drop `@oh-my-pi/pi-utils/xml` in favor of `Bun.XML.parse`, and add Antigravity CLI conversation import with `omp --from-agy`.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-09 | [Google AI Ultra plan in eligible coding agents](https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/) | Hacker News | [83 points, 92 comments](https://news.ycombinator.com/item?id=50830140) | Google's AI Ultra plan now supports Gemini 4 in coding agents including Amp, fx from Vercel, Hermes Agent, omp, OpenClaw, OpenCode, and Pi. |
| 2026-12-09 | [Zerostack Client SDK – the Unix-like library for building agents](https://crates.io/crates/zerostack-client-sdk) | Hacker News | [33 points, 5 comments](https://news.ycombinator.com/item?id=50829799) | — |
| 2026-12-09 | [What Actually Determines AI Agent Runtime](https://dev.to/dannwaneri/what-actually-determines-ai-agent-runtime-2nl8) | Dev.to | [51 reactions, 34 comments](https://dev.to/dannwaneri/what-actually-determines-ai-agent-runtime-2nl8) | The author investigates factors determining AI agent runtime, referencing an audit of twenty open source repositories against PR history. |