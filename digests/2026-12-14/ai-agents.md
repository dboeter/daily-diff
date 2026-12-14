# AI Agents 2026-12-14

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-14) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-14/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-14/data-stack) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-14/ai-models) · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-14/policy) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-14/weekly) · [🟫 Trends](https://dboeter.github.io/daily-diff/#2026-12-14/trends)

> Projects: 15 | Active today: 4 | Stable releases: 2 | Prereleases skipped: 2 | Spotted: 5 | Generated: 2026-12-14 13:52 UTC

---

## Highlights

- Oh My Pi v19.6.1 changes `/modelpreset switch` to set `modelPreset` instead of rewriting `modelRoles` and removes the `out://` mid-turn reply channel
- An issue reports repeated capacity errors and server-directed 329–359s retry delays in OpenAI Codex on Windows despite available ChatGPT Plus quota, leaving the desktop app in a Thinking or Reconnecting state for minutes
- A malicious campaign called AI Hulud targets AI agents including Claude, Gemini, and Cursor by planting repository files such as session-start hooks and Cursor rules that execute when the folder is opened

---

## Coding agents & assistants

### OpenAI Codex

- **Hot issue:** [#64618](https://github.com/openai/codex/issues/64618): an issue reports repeated capacity errors and server-directed 329–359s retry delays on Windows despite available ChatGPT Plus quota, leaving the desktop app in a Thinking or Reconnecting state for minutes.

### Oh My Pi

- **Release:** [v19.6.1](https://github.com/can1357/oh-my-pi/releases/tag/v19.6.1) changes `/modelpreset switch` to set `modelPreset` instead of rewriting `modelRoles`, removes the `out://` mid-turn reply channel, and fixes append-only context syncing, transient retry handling, and Gemini 4 family labeling.

### jcode

- **Release:** [v1.8.0](https://github.com/1jehuang/jcode/releases/tag/v1.8.0) adds persistent follow-ups via `/poke`, lets long serverless sessions shrink history near the context limit, and fixes expired connection reconnection, gateway turn waiting, and hosted worker session isolation.

### DeepSeek Harness

- **Prerelease:** [dsh-v0.3.0-rc.2](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.2) enables Computer Use from the built-in plugin configuration, signs the npm-distributed Computer Use helper, fixes legacy profile `agents` config startup failures, and corrects session panel expansion behavior.

**Quiet today:** [Claude Code](https://github.com/anthropics/claude-code), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-13 | 🔓 [AI Hulud: A Live Malicious Campaign Targeting AI Agents Is Spreading](https://www.air.security/blog-posts/ai-hulud) | Hacker News | [103 points, 70 comments](https://news.ycombinator.com/item?id=50879674) | A malicious campaign called AI Hulud targets AI agents like Claude, Gemini, and Cursor by planting repository files — session-start hooks, Cursor rules, and folder-open tasks — that execute when the folder is opened. |
| 2026-12-13 | [Ask HN: Has anyone written a complex software system with Claude?](https://news.ycombinator.com/item?id=50876719) | Hacker News | [45 points, 82 comments](https://news.ycombinator.com/item?id=50876719) | An Ask HN post asks whether anyone has built a complex software system with Claude and asserts that the model’s hallucinations have become endemic since its IPO. |
| 2026-12-14 | [A Language For Nobody](https://lucumr.pocoo.org/2026/12/13/a-language-for-nobody/) | Lobste.rs | [31 points, 12 comments](https://lobste.rs/s/byrvks/language_for_nobody) | The article argues that AI agents are now developing their own languages independently. |
| 2026-12-13 | [Our Product Hunt Demo Took Blender, Claude, Four Laptops and a Farm of Strangers](https://dev.to/lovestaco/our-product-hunt-demo-took-blender-claude-four-laptops-and-a-farm-of-strangers-2j30) | Dev.to | [51 reactions, 8 comments](https://dev.to/lovestaco/our-product-hunt-demo-took-blender-claude-four-laptops-and-a-farm-of-strangers-2j30) | The author recounts building LiveReview, a blast-radius aware AI code review tool, for a Product Hunt demo using Blender, Claude, four laptops, and a distributed group of strangers. |
| 2026-12-14 | [I Just Wanted a Browser Translator That Felt Right ☕](https://dev.to/thethirdcup/i-just-wanted-a-browser-translator-that-felt-right-4dki) | Dev.to | [41 reactions, 17 comments](https://dev.to/thethirdcup/i-just-wanted-a-browser-translator-that-felt-right-4dki) | The author created a browser translator where AI handled most of the coding while they supplied ideas and iterated through versions. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*