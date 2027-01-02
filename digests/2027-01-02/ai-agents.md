# AI Agents 2027-01-02

[⬛ Overview](https://dboeter.github.io/daily-diff/#2027-01-02) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2027-01-02/ai-models)

> Projects: 17 | Active today: 6 | Stable releases: 7 | Prereleases skipped: 10 | Spotted: 3 | Generated: 2027-01-02 05:52 UTC

---

> 🚨 [Anthropic says it 'unintentionally' sent chat and location data to a third party](https://www.theverge.com/ai-artificial-intelligence/1063985/anthropic-claude-chat-location-data-sift) · theverge.com · 2027-01-01<br>Who is affected: “Anthropic admitted to sending chat, project, and artifact titles from Claude’s web and desktop apps shortly after the discovery, saying that this data sharing impacted users on all plans from June 2024 to December 2026.” What to do: no step for readers found in the source.

## Highlights

- An issue reports that OpenAI Codex promotional credits expired at midnight UTC on December 31, hours before the advertised date ended and without a disclosed time zone.
- Hermes Agent v1.1.3 makes local TinyASR the default speech-to-text, detecting 75 languages and downloading only the model for the user's language, while user-selected engines stay active.
- Oh My Pi v19.9.2 stops OpenAI Responses and Codex sessions from keeping a second in-memory copy of the conversation.

---

## Coding agents & assistants

### OpenAI Codex

- **Hot issue:** [#71987](https://github.com/openai/codex/issues/71987): An issue reports that promotional Codex credits expired at midnight UTC on December 31, hours before the advertised date ended, without a disclosed time zone. The reporter says approximately 44% of a 62,500-credit grant remained unused, about $1,096 at OpenAI's advertised valuation.

### Kilo Code

- **Release:** [v7.11.5](https://github.com/Kilo-Org/kilocode/releases/tag/v7.11.5) fixes managed shell policy evaluation for quoted arguments, `env -C` working directories and GNU `time` output options, and applies organization shell policy to `sh`, `dash` and `ksh`.

### Oh My Pi

- **Release:** [v19.9.2](https://github.com/can1357/oh-my-pi/releases/tag/v19.9.2) stops OpenAI Responses and Codex sessions from keeping a second in-memory copy of the conversation, and closes Codex websockets for side conversations after five idle minutes instead of keeping them open until the session ends.

### jcode

- **Release:** [v1.12.2](https://github.com/1jehuang/jcode/releases/tag/v1.12.2)–[v1.12.3](https://github.com/1jehuang/jcode/releases/tag/v1.12.3) fixes account sign-in so Jcode checks the subscription with the account just approved even if the shell still has an older API key, and stops a rejected shell key or late login response from clearing a different saved account.

### Hermes Agent

- **Release:** Hermes Agent [v1.1.3](https://github.com/nousresearch/hermes-agent/releases/tag/v1.1.3) adds a new Agents tab in the Marketplace with 13 ready-made agents and makes local speech-to-text via TinyASR the default. TinyASR detects 75 languages and downloads only the model for the user's language, while setups with a speech engine the user picked stay on it.

**Quiet today:** [Claude Code](https://github.com/anthropics/claude-code), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [FreeHand](https://github.com/microsoft/FreeHand)

---

## Agent tooling

### Conductor

- **Release:** The [v0.1.61](https://github.com/microsoft/conductor/releases/tag/v0.1.61)–[v0.1.63](https://github.com/microsoft/conductor/releases/tag/v0.1.63) range fixes the installer on Apple Silicon so macOS 27+ no longer requires a separate Apple helper download, and fixes cost-budget warnings so Conductor warns once per run when a budget excludes executions without pricing even if other executions are priced. Unpriced spend still does not count toward the budget even in enforce mode.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [T3 Code](https://github.com/pingdotgg/t3code)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2027-01-01 | [Ask HN: What tools are you using to avoid AI lock in?](https://news.ycombinator.com/item?id=51147014) | Hacker News | [430 points, 397 comments](https://news.ycombinator.com/item?id=51147014) | An Ask HN post asks how practitioners are avoiding AI vendor lock-in after Anthropic’s fall from grace. It also cites single-vendor risk and market volatility. |
| 2027-01-02 | [2026 in LLMs: The year of tools in a loop](https://simonwillison.net/2027/Jan/1/2026-in-llms/) | Hacker News | [145 points, 68 comments](https://news.ycombinator.com/item?id=51154827) | Simon Willison’s annual review of 2026 LLMs cites Anthropic’s trillion-dollar IPO and calls agents a useful software category. |
| 2027-01-01 | [Ink & Diff: Your AI Moved the Code. Your Map Didn't.](https://dev.to/thethirdcup/ink-diff-your-ai-moved-the-code-your-map-didnt-243f) | Dev.to | [59 reactions, 30 comments](https://dev.to/thethirdcup/ink-diff-your-ai-moved-the-code-your-map-didnt-243f) | A Dev.to post warns that a green dashboard can be misleading until you check whether the underlying code has moved. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*