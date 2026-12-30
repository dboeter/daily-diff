# AI Agents 2026-12-30

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-30) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-30/data-platforms) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-30/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-30/policy)

> Projects: 17 | Active today: 5 | Stable releases: 4 | Prereleases skipped: 7 | Spotted: 2 | Generated: 2026-12-30 05:59 UTC

---

> 🚨 [Anthropic removes Claude feature that silently scanned your devices](https://www.theverge.com/ai-artificial-intelligence/1063167/anthropic-claude-umber-finch-module-device-scanner) · theverge.com · 2026-12-29<br>Who is affected: “The company said the test “did not read your chats, documents, or anything you typed,” and that it was introduced after detecting a spike in account abuse, including fake accounts being created and then sold to users who don’t live in regions that support Claude Desktop, or have previously been banned from the service.” What to do: “Users can also remove any inactive code by updating to the latest version of the Claude Desktop app.”

## Highlights

- − OpenCode v2.7.0 removes `webfetch`, moving web fetching to Code Mode `fetch` and requiring custom agents that deny `execute` to allow it for direct URL fetching.
- − Oh My Pi v19.9.0 breaks media generation by requiring eval, replacing `generate_image` and `tts` with `media` tools and their settings with `media.enabled`.
- Conductor v0.1.58 now enforces the millisecond `timeout` for stdio MCP servers, turning a value meant as 30 seconds into a 30 ms limit for existing configs.

---

## Coding agents & assistants

### Claude Code

- **News:** A Hacker News post, [How Claude Code's compaction changed and what it means for your context](https://news.ycombinator.com/item?id=51110228), describes a major change to Claude Code's compaction and its implications for a user's context. The author says the finding came from chasing a hunch.

### OpenCode

- **Release:** [v2.7.0](https://github.com/anomalyco/opencode/releases/tag/v2.7.0) removes the `webfetch` tool, moving web fetching to Code Mode `fetch` under the `webfetch` permission; built-in `explore` now allows `execute` by default, and custom agents that deny `execute` need to allow it to fetch URLs directly. The release also adds an `opencode_api` permission for `opencode://` requests, denied by default in the built-in `plan` agent; an `opencode_api` rule is needed when restricting `shell` or running locked-down custom agents.

### Oh My Pi

- **Release:** [v19.9.0](https://github.com/can1357/oh-my-pi/releases/tag/v19.9.0) breaks media generation by requiring eval and replacing the `generate_image` and `tts` tools with `media.image.gen`, `media.image.edit`, and `media.speech.speak`; approval rules need updating to use `media`. The `generate_image.enabled` and `speechgen.enabled` settings are replaced by `media.enabled`, which defaults to `true`.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [Pi](https://github.com/earendil-works/pi), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent), [FreeHand](https://github.com/microsoft/FreeHand)

---

## Agent tooling

### OpenShell

- **Release:** [v0.1.15](https://github.com/NVIDIA/OpenShell/releases/tag/v0.1.15) removes `--credential KEY=VALUE` and refuses to send provider credentials or token grants to plaintext upstreams unless `allow_plaintext_credentials: true` is set. Export the credential and pass `--credential KEY` instead; `--credential KEY=` still removes one on update.

### Conductor

- **Release:** [v0.1.58](https://github.com/microsoft/conductor/releases/tag/v0.1.58) now enforces the millisecond `timeout` for stdio MCP servers, a behavior change for existing configs where the value was ignored. A value such as `30` meant as seconds becomes a 30 ms limit, and the release also fixes JSON output extraction so trailing prose and citation brackets no longer break parsing.

**Quiet today:** [herdr](https://github.com/herdrdev/herdr), [T3 Code](https://github.com/pingdotgg/t3code)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-29 | Show HN: Trapman – Endless honeypot maze for AI attack agents like ARTEX ([colombo-77/trapman](https://github.com/colombo-77/trapman)) | Hacker News | [88 points, 12 comments](https://news.ycombinator.com/item?id=51102137) | — |
| 2026-12-29 | [Pip and the Two Truths: What an AI Agent Should Do When Its Memories Disagree](https://dev.to/amananandrai/pip-and-the-two-truths-what-an-ai-agent-should-do-when-its-memories-disagree-2c8g) | Dev.to | [30 reactions, 20 comments](https://dev.to/amananandrai/pip-and-the-two-truths-what-an-ai-agent-should-do-when-its-memories-disagree-2c8g) | This sequel to Pip the Robot Who Forgot Everything is a storybook guide to agent memory, asking what an AI agent should do when its memories disagree. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*