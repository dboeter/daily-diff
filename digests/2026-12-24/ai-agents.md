# AI Agents 2026-12-24

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-24) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-24/data-platforms) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-24/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-24/policy)

> Projects: 17 | Active today: 6 | Stable releases: 6 | Prereleases skipped: 18 | Spotted: 6 | Generated: 2026-12-24 05:53 UTC

---

## Highlights

- Hermes Agent v1.1.0 prevents terminal commands from accessing Hermes, plugin, or MCP-header secrets.
- Oh My Pi v19.8.12–v19.8.14 makes agents refuse text-form tool calls unless `textToolCalls` is enabled.
- Kilo Code v7.11.3 updates dependencies to address high-severity Dependabot security alerts.

---

## Coding agents & assistants

### Claude Code

- **Release:** Claude Code [v2.1.358](https://github.com/anthropics/claude-code/releases/tag/v2.1.358) improves Windows auto mode by checking an `rm` in Git Bash whose target isn't written out, such as `cd out && rm -rf *`, instead of asking or refusing.

### OpenAI Codex

- **News:** A Hacker News item is titled [OpenAI just banned Codex from composing music through code](https://news.ycombinator.com/item?id=51033607).

### Kilo Code

- **Release:** Kilo Code [v7.11.3](https://github.com/Kilo-Org/kilocode/releases/tag/v7.11.3) restores speech-to-text transcription for managed accounts by routing audio transcription requests through the Kilo Gateway. The release updates dependencies to address high-severity Dependabot security alerts.

### Pi

- **News:** A GitHub Trending item is titled [earendil-works/pi — AI agent toolkit: unified LLM API, agent loop, TUI, coding agent CLI](https://github.com/earendil-works/pi).

### Oh My Pi

- **Release:** The [v19.8.12](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.12)–[v19.8.14](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.14) releases make agents ignore `dialect` and `dialectResolver` and refuse tool calls written as text unless `textToolCalls` is `true`. All files in an `@@` or magic edit call must now be in the same repository.

### Hermes Agent

- **Release:** Hermes Agent [v1.1.0](https://github.com/nousresearch/hermes-agent/releases/tag/v1.1.0) no longer lets terminal commands see Hermes, plugin or MCP-header secrets. Revoked skills stop loading, and `--force` does not override it.

**Quiet today:** [Gemini CLI](https://github.com/google-gemini/gemini-cli), [OpenCode](https://github.com/anomalyco/opencode), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [FreeHand](https://github.com/microsoft/FreeHand)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor), [T3 Code](https://github.com/pingdotgg/t3code)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-23 | [Independent Assessment of Anthropic’s Agent Control and Monitoring Systems](https://metr.org/blog/2026-12-22-anthropic-control-assessment/) | Hacker News | [215 points, 182 comments](https://news.ycombinator.com/item?id=51019266) | METR researchers embedded at Anthropic assessed whether its internal agents could get away with serious harm despite the company's monitoring and control systems. |
| 2026-12-23 | [Firecracker vs. GVisor for AI Agent Sandboxes](https://e2b.dev/resources/firecracker-vs-gvisor-for-ai-agent-sandboxes) | Hacker News | [146 points, 75 comments](https://news.ycombinator.com/item?id=51028083) | The e2b.dev post compares Firecracker and gVisor for AI agent sandboxes across isolation, Linux and Docker compatibility, 2026 security disclosures, GPU support and pause/resume. |
| 2026-12-23 | [Perplexity for Engineering](https://www.perplexity.ai/hub/blog/introducing-perplexity-for-engineering) | Hacker News | [68 points, 31 comments](https://news.ycombinator.com/item?id=51028620) | Perplexity describes a coding agent that switches among frontier models mid-task, runs on any machine and keeps working after the laptop closes. |
| 2026-12-23 | [What Claude 3D Builds produces](https://compilecad.com/claude-3d-builds) | Hacker News | [34 points, 29 comments](https://news.ycombinator.com/item?id=51023248) | compilecad.com explains what Claude 3D Builds exports in STEP and 3MF files, what its Try it and stress test compute, and its plans and limits. |
| 2026-12-24 | [A Gitmas Carol: A Holiday Gift for Devs, with Three Ghosts](https://dev.to/necoz/a-gitmas-carol-a-holiday-gift-for-devs-with-three-ghosts-4am2) | Dev.to | [38 reactions, 3 comments](https://dev.to/necoz/a-gitmas-carol-a-holiday-gift-for-devs-with-three-ghosts-4am2) | The author built A Gitmas Carol, a holiday gift for developers with three ghosts, using GitHub Copilot Fusion; the third ghost reads TODOs. |
| 2026-12-23 | [Your Agent Gets Dumber at a Specific Turn. Here's How to Find It.](https://dev.to/debashish_ghosal/your-agent-gets-dumber-at-a-specific-turn-heres-how-to-find-it-5ajj) | Dev.to | [26 reactions, 7 comments](https://dev.to/debashish_ghosal/your-agent-gets-dumber-at-a-specific-turn-heres-how-to-find-it-5ajj) | The author reports that around turn 30 of a long session, an agent can start quietly lying by summarizing work it contradicted, and gives a way to locate that turn. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*