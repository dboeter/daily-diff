# AI Agents 2026-12-06

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-06) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-06/ai-models) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-06/ai-data)

> Projects: 15 | Active today: 3 | Stable releases: 1 | Prereleases skipped: 10 | Spotted: 7 | Generated: 2026-12-06 07:14 UTC

---

## Highlights

- DeepSeek Harness's dsh-v0.2.3-alpha.4 prerelease adds an experimental Environment plugin that runs tools on remote hosts over SSH under sandbox policy, plus an experimental session-resumption plugin to continue interrupted sessions after a restart.
- Oh My Pi v19.4.5 makes DesktopCapabilities.displayCount optional in a breaking change.
- According to a blog post, an agent that queries its own event logs achieves state-of-the-art scores on all major memory benchmarks, with gains that scale with intelligence.

---

## Coding agents & assistants

### Claude Code

- **Hot issue:** [#114233](https://github.com/anthropics/claude-code/issues/114233): an issue reports that Claude in Chrome has blocked all amazon.com URLs since 2026-12-05 with "not allowed due to safety restrictions," affecting the user's own Amazon Ads and KDP seller tools, while other retailer sites load normally.
- **Hot issue:** [#114273](https://github.com/anthropics/claude-code/issues/114273): an issue reports the same amazon.com blocking in Claude in Chrome starting 2026-12-05, confirming it worked on 2026-12-04 and that walmart.com and other retailers remain unaffected.

### Oh My Pi

- **Release:** [v19.4.5](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.5) makes `DesktopCapabilities.displayCount` optional (breaking change), fixes account selection skipping a Claude/Codex account after a saved reset when the follow-up usage refresh fails, and fixes a relay tab keeping a password manager's frame visible after page load.

### DeepSeek Harness

- **Prerelease:** [dsh-v0.2.3-alpha.4](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.3-alpha.4) adds an experimental Environment plugin to run tools on remote hosts via SSH under sandbox policy, and an experimental session-resumption plugin to continue interrupted sessions after restart.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [OpenCode](https://github.com/anomalyco/opencode), [Pi](https://github.com/earendil-works/pi), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

Nothing new from Agent tooling ([OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr), [Conductor](https://github.com/microsoft/conductor)) today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-05 | [Mistral Vibe: The coding agent for chonky codebases](https://mistral.ai/products/vibe/) | Hacker News | [379 points, 131 comments](https://news.ycombinator.com/item?id=50774578) | Mistral's Vibe (formerly Le Chat) is an AI chat and agent for work and code that can chat, think, search, write, code, and automate tasks. |
| 2026-12-06 | [The bitter lesson for agent memory](https://hatchery.build/blog/the-bitter-lesson-for-agent-memory) | Hacker News | [250 points, 84 comments](https://news.ycombinator.com/item?id=50779419) | Research shows letting an agent query its own event logs achieves state-of-the-art results on all major memory benchmarks and scales with intelligence. |
| 2026-12-05 | [I gave Claude a $100 drone and some instructions](https://oleksgorpynich.com/blog/claude-drone) | Hacker News | [150 points, 49 comments](https://news.ycombinator.com/item?id=50778976) | The author tested whether Claude can develop "Aerial Intelligence" by giving it a $100 drone and instructions. |
| 2026-12-05 | OpenAI mcpfs: MCP Filesystem Tools ([openai/mcpfs](https://github.com/openai/mcpfs)) | Hacker News | [126 points, 59 comments](https://news.ycombinator.com/item?id=50773105) | — |
| 2026-12-06 | [Claude Coke: Would Al agents buy cocaine from the dark web?](https://ghollbeck.github.io/claude-coke-blog/) | Hacker News | [55 points, 28 comments](https://news.ycombinator.com/item?id=50779417) | The author ran three experiments where an AI agent instructed to make money encounters escalating risk, from supply chain to simulated dark web checkout. |
| 2026-12-03 | [What Managing Humans Taught Me About Managing Agents](https://dev.to/debashish_ghosal/what-managing-humans-taught-me-about-managing-agents-33m3) | Dev.to | [27 reactions, 7 comments](https://dev.to/debashish_ghosal/what-managing-humans-taught-me-about-managing-agents-33m3) | The author shares lessons from two decades of managing engineers applied to managing AI agents. |
| 2026-12-04 | [Pip the Robot Who Forgot Everything: A Storybook Guide to AI Agent Memory](https://dev.to/amananandrai/pip-the-robot-who-forgot-everything-a-storybook-guide-to-ai-agent-memory-10cp) | Dev.to | [26 reactions, 8 comments](https://dev.to/amananandrai/pip-the-robot-who-forgot-everything-a-storybook-guide-to-ai-agent-memory-10cp) | A storybook-style guide explains AI agent memory concepts through a robot character who forgets everything. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*