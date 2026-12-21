# AI Agents 2026-12-18

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-18) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-18/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-18/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-18/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-18/policy)

> Projects: 15 | Active today: 6 | Stable releases: 9 | Prereleases skipped: 11 | Spotted: 2 | Generated: 2026-12-18 05:03 UTC

---

## Highlights

- OpenCode v2.6.0–v2.6.3 moves Desktop GUI plugins to Psychoscript, requiring imports to change from the old GUI paths.
- An issue reports that Claude Code's Windows desktop app crashes on startup with 2.1.347 on Ivy Bridge CPUs lacking AVX2.
- Claude Code adds `/code-review --stack` to review a branch and its stacked branches in one run, with findings grouped by branch.

---

## Coding agents & assistants

### Claude Code

- **Release:** The [v2.1.352](https://github.com/anthropics/claude-code/releases/tag/v2.1.352) release fixes a 2.1.349 regression that caused Claude in Chrome to replace a page being filled in more often when requesting another website after `/compact`. It adds `/code-review --stack` to review a branch and the branches it is stacked on in one run, with findings grouped by branch.
- **Hot issue:** [#117863](https://github.com/anthropics/claude-code/issues/117863): An issue reports that the Windows desktop app crashes on startup with Claude Code 2.1.347 on Ivy Bridge CPUs lacking AVX2, citing a Bun 1.5.0 segfault. The report says version 2.1.345 worked on the same machine.

### OpenAI Codex

- **Release:** The [rust-v0.179.0](https://github.com/openai/codex/releases/tag/rust-v0.179.0) release fixes sandbox approval so retrying a sandboxed command without sandbox restrictions requires separate approval. Another fix preserves read-only sandbox restrictions when accessing directories through symlinks.

### Gemini CLI

- **Release:** The [v0.74.1](https://github.com/google-gemini/gemini-cli/releases/tag/v0.74.1) release is a patch that cherry-picks commit `34a994f` to the `release/v0.74.0-pr-30864` branch to create version 0.74.1.

### OpenCode

- **Release:** The [v2.6.0](https://github.com/anomalyco/opencode/releases/tag/v2.6.0)–[v2.6.3](https://github.com/anomalyco/opencode/releases/tag/v2.6.3) range moves Desktop GUI plugins to Psychoscript, requiring imports to change from `@opencode/plugin/gui*` to `@opencode/plugin/gui-experimental/*`. It removes the legacy sidebar, Inbox layout, old tab groups, and old organize/tab-grouping settings.
- **Hot issue:** [#55446](https://github.com/anomalyco/opencode/issues/55446): An issue reports that the desktop and web sidebar show a flat recent-session list and requests collapsible per-project groups like Codex's Projects view.
- **Hot issue:** [#72299](https://github.com/anomalyco/opencode/issues/72299): An issue reports that OpenCode Desktop 2.6's Rune rewrite breaks Windows screen-reader access, leaving NVDA unable to read assistant replies or switch browse mode. The report says the custom `RuneWindow` UIA tree has no Document control and assistant replies are non-focusable leaf text nodes.

### Oh My Pi

- **Release:** The [v19.8.0](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.0)–[v19.8.1](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.1) range removes `DEFAULT_SPOTLIGHT_URL`, deriving the Spotlight endpoint from `STENCIL_CLOUD_URL` instead. It adds the `stencil-systemone` API for Stencil Cloud judgments with image inputs sent as OpenRouter media parts.

### jcode

- **Release:** The [v1.10.0](https://github.com/1jehuang/jcode/releases/tag/v1.10.0) release fixes background build failures so they show the compiler error or failing test instead of just the final exit message. Hosted API-key turns now show live costs based on the model that answered instead of staying at $0.0000.

**Quiet today:** [Kilo Code](https://github.com/Kilo-Org/kilocode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | [I ran an AI support bot on a local model (here's what broke)](https://dev.to/nathan_tarbert/i-ran-an-ai-support-bot-on-a-local-model-heres-what-broke-2j91) | Dev.to | [47 reactions, 22 comments](https://dev.to/nathan_tarbert/i-ran-an-ai-support-bot-on-a-local-model-heres-what-broke-2j91) | The author ran an AI support bot on a local model and reports what broke while testing the open-source answerLoops. |
| 2026-12-15 | [Building a Software Factory: Full Tutorial](https://dev.to/studio1hq/building-a-software-factory-full-tutorial-36kd) | Dev.to | [28 reactions, 4 comments](https://dev.to/studio1hq/building-a-software-factory-full-tutorial-36kd) | The author provides a full tutorial for an AI software factory in which multiple coding agents process a queue of tickets. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*