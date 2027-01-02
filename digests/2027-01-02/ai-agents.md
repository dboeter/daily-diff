# AI Agents 2027-01-02

[⬛ Overview](https://dboeter.github.io/daily-diff/#2027-01-02) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2027-01-02/ai-models)

> Projects: 17 | Active today: 6 | Stable releases: 7 | Prereleases skipped: 10 | Spotted: 3 | Generated: 2027-01-02 05:52 UTC

---

> 🚨 [Anthropic says it 'unintentionally' sent chat and location data to a third party](https://www.theverge.com/ai-artificial-intelligence/1063985/anthropic-claude-chat-location-data-sift) · theverge.com · 2027-01-01<br>Who is affected: “Anthropic admitted to sending chat, project, and artifact titles from Claude’s web and desktop apps shortly after the discovery, saying that this data sharing impacted users on all plans from June 2024 to December 2026.” What to do: no step for readers found in the source.
>
> 🚨 [My AI Agent Follows Instructions. Even the Malware's.](https://dev.to/startupcafe/my-ai-agent-follows-instructions-even-the-malwares-3n9f) · a Dev.to post · 2026-12-31<br>What to do: not checked, open the source.

## Highlights

- Hermes Agent v1.1.3 makes local TinyASR speech-to-text the default, including for setups pointed at the Nous subscription, while preserving user-chosen speech engines.
- Kilo Code v7.11.5 applies organization shell policy to `sh`, `dash`, and `ksh`.
- Conductor v0.1.61–v0.1.63 warns once per run when cost budgets exclude unpriced executions, which still do not count even in enforce mode.

---

## Coding agents & assistants

### OpenAI Codex

- **Hot issue:** [#71987](https://github.com/openai/codex/issues/71987): An issue reports that promotional Codex credits expired hours before the advertised December 31 end because no time zone was disclosed. The reporter says 44% of their grant, about $1,096 at OpenAI's advertised credit valuation, remained unused after a cutoff consistent with midnight UTC.

### Kilo Code

- **Release:** [v7.11.5](https://github.com/Kilo-Org/kilocode/releases/tag/v7.11.5) keeps VS Code chat send disabled while provider state loads, preventing an early send from showing a misleading `Select model` card instead of the organization permission error. It also applies organization shell policy to `sh`, `dash`, and `ksh`, and fixes evaluation for quoted arguments, `env -C`, and GNU `time`.

### Oh My Pi

- **Release:** [v19.9.2](https://github.com/can1357/oh-my-pi/releases/tag/v19.9.2) fixes Devin's handling of temporary `unavailable` stream errors so it retries when no output has been committed. It also fixes Codex websockets opened for side conversations to close after five idle minutes instead of staying open until the session ends.

### jcode

- **Release:** The [v1.12.2](https://github.com/1jehuang/jcode/releases/tag/v1.12.2)–[v1.12.3](https://github.com/1jehuang/jcode/releases/tag/v1.12.3) range lets compatible Cloud turns move to a new runtime after a tool finishes without repeating the command or resending the message. It also fixes sign-in so a rejected shell key or a late response from an earlier login no longer clears a different saved account.

### Hermes Agent

- **Release:** [v1.1.3](https://github.com/nousresearch/hermes-agent/releases/tag/v1.1.3) makes local speech-to-text the default using TinyASR, including for setups previously pointed at the Nous subscription, while a user-chosen speech engine stays. It also adds a new Marketplace Agents tab with 13 ready-made agents, each a separate copy with its own chats and settings.

**Quiet today:** [Claude Code](https://github.com/anthropics/claude-code), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [FreeHand](https://github.com/microsoft/FreeHand)

---

## Agent tooling

### Conductor

- **Release:** [v0.1.61](https://github.com/microsoft/conductor/releases/tag/v0.1.61)–[v0.1.63](https://github.com/microsoft/conductor/releases/tag/v0.1.63): Conductor fixes installing or updating on Apple Silicon macOS 27+ so a separate Apple helper download is no longer required. It also fixes cost-budget handling to warn once per run when a budget excludes executions without pricing, though unpriced spend still does not count toward the budget even in enforce mode; set `cost.pricing` if one rate applies to every execution of a model.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [T3 Code](https://github.com/pingdotgg/t3code)

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2027-01-01 | [Ask HN: What tools are you using to avoid AI lock in?](https://news.ycombinator.com/item?id=51147014) | Hacker News | [430 points, 397 comments](https://news.ycombinator.com/item?id=51147014) | An Ask HN post asks which tools people use to avoid AI lock-in after Anthropic's fall from grace and amid model and market volatility. The poster frames AI coding agents as critical business infrastructure and cites the risks of relying on a single vendor. |
| 2027-01-02 | [2026 in LLMs: The year of tools in a loop](https://simonwillison.net/2027/Jan/1/2026-in-llms/) | Hacker News | [145 points, 68 comments](https://news.ycombinator.com/item?id=51154827) | Simon Willison's annual review says 2026 was the year of tools in a loop, with useful agents and transformed software development. He points to Anthropic's trillion-dollar IPO and early glimpses of recursive self-improvement. |
| 2027-01-01 | [Ink & Diff: Your AI Moved the Code. Your Map Didn't.](https://dev.to/thethirdcup/ink-diff-your-ai-moved-the-code-your-map-didnt-243f) | Dev.to | [59 reactions, 30 comments](https://dev.to/thethirdcup/ink-diff-your-ai-moved-the-code-your-map-didnt-243f) | A Dev.to post warns that a green dashboard can be a polite lie until you check whether the river moved after AI changed the code. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*