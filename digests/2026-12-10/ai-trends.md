# Trends 2026-12-10

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-10) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-10/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-10/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-10/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-10/ai-data) · **🟫 Trends**

> Agents & tools: 45 | Models: 30 | Papers: 10 | Most discussed: 9 | Sources: GitHub Trending + GitHub Search API + OpenRouter + npm + Hugging Face + arXiv + Hacker News + Lobste.rs + Dev.to | Generated: 2026-12-10 08:12 UTC

---

## Highlights

- [microsoft/FreeHand](https://github.com/microsoft/FreeHand) gained 8,927 stars this week (+1,700%), the largest relative star gain across all GitHub tables tracked, reflecting interest in its minimal single-bash-tool agent harness design.
- On OpenRouter's 2026-12-09 snapshot, [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) led with 71.72T tokens, 5.0× the second-ranked model [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) at 14.36T.
- [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) topped the Hugging Face trending list by 7-day likes gained, while [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) held the most total likes (15,013) and 30-day downloads (3.16M).

---

## Agents & coding tools

### 🚀 Agent & coding tool radar

*New tools (🆕: created or listed in the last 14 days) first, then each source's top movers; 🔥 also on last week's Trends page. OpenRouter: the app's rank this week / this month among OpenRouter apps, its tokens in the last 7 days. npm: downloads in the last 7 days. OpenRouter and npm "vs previous week": against the row's figure on last week's page, none when it was not there. GitHub: total stars (stars gained in the last 7 days, % on a week ago).*

| Tool | Source | Signal | Summary |
| :--- | :--- | :--- | :--- |
| 🔥 [Claude Code](https://claude.ai/code) | OpenRouter | week #2 / month #3, 17.06T tokens/week (+43% vs previous week) | Claude Code is Anthropic's agentic coding tool that reads your entire codebase, plans and executes changes across files, runs tests, and iterates on failures from natural language prompts. It distinguishes itself by iterating on test failures automatically. |
| [@bastani/atomic](https://www.npmjs.com/package/@bastani/atomic) | npm | 273,391 downloads/week | @bastani/atomic is an atomic coding agent CLI with read, bash, edit, write tools and session management. It distinguishes itself by bundling those four specific tools with session management. |
| 🔥 [pi](https://pi.dev/) | OpenRouter | week #5 / month #6, 8.41T tokens/week (+35% vs previous week) | pi is a coding agent positioned as personally owned by the user. It distinguishes itself with the tagline "this one is yours." |
| [@sma1lboy/rove](https://www.npmjs.com/package/@sma1lboy/rove) | npm | 60,640 downloads/week | @sma1lboy/rove is an agentic development environment (ADE) for your terminal that runs Claude Code, Codex, Copilot and more side by side in isolated worktrees, handing tasks to each other. It distinguishes itself by running multiple agents in isolated worktrees with task handoff. |
| 🔥 [omp](https://omp.sh/) | OpenRouter; npm | week #9 / month #11, 2.58T tokens/week (+26% vs previous week); 445,484 downloads/week (+44% vs previous week) | omp is a coding agent CLI with read, bash, edit, write tools and session management. It distinguishes itself by offering the same four-tool toolkit as @bastani/atomic from a different source. |
| [@maiaos/agent](https://www.npmjs.com/package/@maiaos/agent) | npm | 35,865 downloads/week | @maiaos/agent is Maia's AI coding agent and managed worker built on the official Pi coding-agent SDK. |
| [RunAI Coder](https://run.ceo/) | OpenRouter | week #50 / month #71, 176.6B tokens/week | RunAI Coder is a team chat app where the AI does the work and keeps going until it's done. It distinguishes itself by persisting until task completion within a team chat interface. |
| [Sekai Agent](https://local.sekai_agent/) | OpenRouter | week #37 / month #69, 233.3B tokens/week | — |
| [@100xprompt/sdk](https://www.npmjs.com/package/@100xprompt/sdk) | npm | 19,317 downloads/week | @100xprompt/sdk is a TypeScript SDK for 100XPrompt providing a fully-typed client and the 100xprompt engine it starts for you. It distinguishes itself by including the 100xprompt engine that it starts automatically. |
| 🔥 [Hermes Agent](https://hermes-agent.nousresearch.com/) | OpenRouter | week #4 / month #4, 11.56T tokens/week (-14% vs previous week) | Hermes Agent is an open-source, self-improving AI agent by Nous Research that runs persistently with memory across sessions and builds reusable skills from experience, with 40+ built-in tools including web search, browser automation, vision, scheduled automations and subagents. It distinguishes itself by building reusable skills from experience across persistent sessions. |
| 🔥 [Kilo Code](https://kilocode.ai/) | OpenRouter | week #6 / month #5, 7.11T tokens/week (-7.9% vs previous week) | Kilo Code is an open-source AI coding agent that works across VS Code, JetBrains, and CLI to help developers ship code faster with agentic workflows. It distinguishes itself by supporting VS Code, JetBrains, and CLI simultaneously. |
| 🔥 [Strix](https://strix.ai/) | OpenRouter | week #7 / month #8, 2.85T tokens/week (+26% vs previous week) | Strix is an open-source AI hacker that finds and validates vulnerabilities in your code, APIs, and infrastructure and opens fix PRs. It distinguishes itself by automatically opening fix PRs for validated vulnerabilities. |

### 🧑‍💻 Coding agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| 🔥 [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored) | TypeScript | 6,684 (+1,835, +38%) | PurpleDoubleD/locally-uncensored is an all-in-one local AI studio for desktop with chat, image and video generation and a coding agent in one free, open-source app for Windows and Linux requiring no Docker, no terminal, no cloud. |
| [cursor/plugins](https://github.com/cursor/plugins) | TypeScript | 22,893 (+1,758, +8.3%) | cursor/plugins is the Cursor plugin specification and official plugins. |
| 🔥 [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) | TypeScript | 6,050 (+1,159, +24%) | WhiteTowerAI/ohmygame is an open-source studio for making games with AI providing a game canvas and bring-your-own-key model in one app. It distinguishes itself by focusing on game development with a dedicated game canvas. |
| [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host) | TypeScript | 3,943 (+244, +6.6%) | BytePioneer-AI/codex-host is a Codex-grade GUI for multi-agent coding enabling seamless cross-harness delegation, multi-agent group chats, and cross-machine agent collaboration. |
| 🔥 [Gentleman-Programming/gentle-shell](https://github.com/Gentleman-Programming/gentle-shell) | TypeScript | 3,344 (+203, +6.5%) | Gentleman-Programming/gentle-shell is a Pi-native workspace for AI-assisted development bringing parallel coding agents, live tasks, Git diffs, persistent memory, and permission controls into one terminal interface powered by Gentle AI and Organic Driven Development (ODD). |
| 🔥 [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | TypeScript | 31,257 (+183, +0.6%) | QwenLM/qwen-code is an open-source AI coding agent that lives in your terminal. It distinguishes itself by running entirely in the terminal. |
| 🔥 [vastsa/PI-Desktop](https://github.com/vastsa/PI-Desktop) | TypeScript | 8,516 (+139, +1.7%) | vastsa/PI-Desktop is a local-first AI coding agent desktop built with Electron + Rust host core + pi Agent Harness + user-installable plugins. |
| [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante) | Rust | 2,178 (+122, +5.9%) | AntigmaLabs/ante is a self-contained agent harness with a highly optimized core that works like Claude Code or Codex with none of their dependencies or model constraints. It distinguishes itself by having zero dependencies or model constraints from major tools. |

### 🧰 Agent harnesses & frameworks

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [microsoft/FreeHand](https://github.com/microsoft/FreeHand) | Python | 9,452 (+8,927, +1700%) | microsoft/FreeHand is an agent harness keeping only one bash tool, a ~200-word prompt, a context the model manages itself, and a meter for context, cost and time, leaving the rest to the model. It distinguishes itself by providing only a single bash tool and model-managed context with metering. |
| 🔥 [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go) | Dart | 42,705 (+5,679, +15%) | ccch1mneyyy/dsh-Go is dsh-go, a DeepSeek Harness that runs natively on a phone and can remote-control your computer. It distinguishes itself by running on-device on a phone with remote computer control. |
| 🔥 [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | Go | 59,134 (+1,240, +2.1%) | alibaba/open-code-review is a hybrid architecture code review tool with deterministic pipelines + LLM Agent, precise line-level comments, built-in multi-language ruleset (NPE, thread-safety, XSS, SQL injection), OpenAI & Anthropic compatible. It distinguishes itself by combining deterministic pipelines with LLM Agent and a built-in multi-language ruleset for specific vulnerability classes. |
| [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | TypeScript | 83,926 (+1,203, +1.5%) | ruvnet/ruflo is the original agent harness for deploying intelligent multi-player swarms, coordinating autonomous workflows, and building conversational AI systems with adaptive memory, self-learning intelligence, federation, vector RAG integration, and native Claude Code / Codex / Hermes integration. |
| [dataelement/dsh-desktop](https://github.com/dataelement/dsh-desktop) | JavaScript | 20,306 (+1,138, +5.9%) | dataelement/dsh-desktop is DSHDesktop, the DeepSeek Harness desktop version. It distinguishes itself as the desktop variant of DeepSeek Harness. |
| [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code) | TypeScript | 2,759 (+436, +19%) | MiniMax-AI/minimax-code is MiniMax Code delivering intelligence under cost and attention constraints. It distinguishes itself by optimizing for cost and attention constraints. |
| 🔥 [converge-ai-labs/agent-foundation](https://github.com/converge-ai-labs/agent-foundation) | Python | 2,107 (+206, +11%) | converge-ai-labs/agent-foundation is a13n, a platform to build, run, and manage AI agents at scale on your own infrastructure with a built-in harness, durable execution, multi-provider support, and a management console. |
| [LazyAGI/LazyMind](https://github.com/LazyAGI/LazyMind) | Go | 1,062 (+89, +9.1%) | LazyAGI/LazyMind is an AI Skill Runtime for knowledge-intensive work which makes everything under your control. It distinguishes itself by targeting knowledge-intensive work with user control as a core principle. |

### 🕸️ Multi-agent & orchestration

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [stablyai/orca](https://github.com/stablyai/orca) | TypeScript | 170,793 (+17,969, +12%) | stablyai/orca lets you run a fleet of bots with your own subscription (e.g. Claude Code, Grok, Agy, Codex) available on desktop, mobile and remote runtime. It distinguishes itself by running a fleet of bots on your own subscription across desktop, mobile, and remote runtime. |
| 🔥 [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | TypeScript | 95,080 (+7,564, +8.6%) | pingdotgg/t3code is the best way to control Claude Code, Codex and more from any computer or phone. It distinguishes itself by enabling control of multiple agents from any computer or phone. |
| 🔥 [paperclipai/paperclip](https://github.com/paperclipai/paperclip) | TypeScript | 120,794 (+1,844, +1.6%) | paperclipai/paperclip is the open-source app everyone uses to manage agents at work. It distinguishes itself as the open-source app for managing agents in workplace settings. |
| [flyhero/antumi](https://github.com/flyhero/antumi) | TypeScript | 1,171 (+555, +90%) | flyhero/antumi is a multi-agent workbench for Claude Code, Codex, Cursor and more where you see your quota, keep working when it runs out, run tasks in parallel, and let agents delegate. It distinguishes itself by showing quota visibility, continuing when quota expires, and enabling parallel tasks with agent delegation. |
| 🔥 [Tencent/LoopForge](https://github.com/Tencent/LoopForge) | Go | 6,595 (+402, +6.5%) | Tencent/LoopForge is a self-hosted workflow platform for coding-agent delivery that orchestrates CodeBuddy, Codex and Claude Code with scripts and human approval gates, including local workflows for coding assistants. It distinguishes itself by using scripts and human approval gates for orchestration across multiple coding agents. |
| [happier-dev/happier](https://github.com/happier-dev/happier) | TypeScript | 2,709 (+345, +15%) | happier-dev/happier is a web, desktop & mobile client and orchestrator for Codex, Claude Code, OpenCode, Pi, Cursor, Grok, Antigravity, Kimi, Augment Code, Qwen with fully end-to-end encryption. It distinguishes itself by supporting 10+ coding agents with full end-to-end encryption across all platforms. |
| 🔥 [OrchestratorInc/agent-orchestrator](https://github.com/OrchestratorInc/agent-orchestrator) | TypeScript | 15,717 (+327, +2.1%) | OrchestratorInc/agent-orchestrator plans, runs and supervises fleets of agents from task to merged PR with desktop (macOS, Windows, Linux) + iPhone & Android apps supporting Claude Code, Codex & 35+ coding agents. It distinguishes itself by managing the full lifecycle from task to merged PR with mobile apps and 35+ agent support. |
| 🔥 [zqiren/Orbital](https://github.com/zqiren/Orbital) | Python | 1,322 (+101, +8.3%) | zqiren/Orbital emphasizes that context is yours and agents are replaceable. It distinguishes itself by making user-owned context and agent replaceability core principles. |

### 🔌 Agent tooling

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [tt-a1i/archify](https://github.com/tt-a1i/archify) | JavaScript | 107,112 (+4,378, +4.3%) | tt-a1i/archify turns any idea, plan, or codebase into an interactive diagram or one-page answer with 10 diagram types, Architecture Diagnosis, Story video and PR walkthroughs as an Agent Skill for Claude Code, Codex, Cursor and more. |
| 🔥 [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | Python | 82,970 (+3,451, +4.3%) | mvanhorn/last30days-skill is an AI agent skill that researches any topic across Reddit, X, YouTube, TikTok, HN, Polymarket and 15+ sources. It distinguishes itself by researching across 15+ specific social and data sources. |
| [Infisical/infisical](https://github.com/Infisical/infisical) | TypeScript | 33,566 (+2,562, +8.3%) | Infisical/infisical is the open-source platform for securing secrets, certificates, access, and AI Agents. |
| [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast) | TypeScript | 5,169 (+1,829, +55%) | INK-Q/agy-fast is a non-invasive MCP accelerator plugin for Google Antigravity (CLI/Desktop/IDE) that cuts LLM turns (-34%), token quota (-31%), and upload traffic (-40%) without affecting native UI or diffs. |
| 🔥 [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | Python | 15,604 (+1,817, +13%) | kajisho5/ffmpeg-skill is a local video editor for coding agents with 41 FFmpeg tools, a machine-readable contract, and an MCP server for Claude Code, Cursor and Codex supporting cut, captions, reframe, loudness, platform exports with no cloud or API keys. |
| [Asymptote-Labs/agent-beacon](https://github.com/Asymptote-Labs/agent-beacon) | Go | 4,388 (+654, +18%) | Asymptote-Labs/agent-beacon is the cross-harness, self-improving memory layer for AI agents. |
| [Get-Concord-AI/concord-mcp](https://github.com/Get-Concord-AI/concord-mcp) | TypeScript | 2,035 (+270, +15%) | Get-Concord-AI/concord-mcp provides live messaging for coding agents. It distinguishes itself as a live messaging system specifically for coding agents. |
| [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide) | Python | 2,540 (+268, +12%) | figma/mcp-server-guide is a guide on how to use the Figma MCP server. It distinguishes itself as documentation for the Figma MCP server. |

### 🤖 Other agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [secfoo-com/secfoo](https://github.com/secfoo-com/secfoo) | Python | 1,103 (+27, +2.5%) | secfoo-com/secfoo orchestrates security review by your coding agent with SAST, secret scanning, SCA, threat modeling and architecture review using Claude Code, Copilot, Codex, Gemini, Cursor or an API key, reading design docs, Confluence and Jira through MCP with SARIF output for CI. |

---

## Candidates to track

These repos trended two weeks in a row (🔥) and are not tracked, by the config.yml section they fit.

- `agents.repos`: [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored), [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame), [Gentleman-Programming/gentle-shell](https://github.com/Gentleman-Programming/gentle-shell), [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code), [vastsa/PI-Desktop](https://github.com/vastsa/PI-Desktop)
- `infra.repos`: [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill), [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill)
- No matching section: [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go), [alibaba/open-code-review](https://github.com/alibaba/open-code-review), [converge-ai-labs/agent-foundation](https://github.com/converge-ai-labs/agent-foundation), [pingdotgg/t3code](https://github.com/pingdotgg/t3code), [paperclipai/paperclip](https://github.com/paperclipai/paperclip), [Tencent/LoopForge](https://github.com/Tencent/LoopForge), [OrchestratorInc/agent-orchestrator](https://github.com/OrchestratorInc/agent-orchestrator), [zqiren/Orbital](https://github.com/zqiren/Orbital)

<details><summary>config.yml lines to track one</summary>

`agents.repos`:

```yaml
    - id: locally-uncensored
      repo: PurpleDoubleD/locally-uncensored
      name: locally-uncensored
    - id: ohmygame
      repo: WhiteTowerAI/ohmygame
      name: ohmygame
    - id: gentle-shell
      repo: Gentleman-Programming/gentle-shell
      name: gentle-shell
    - id: qwen-code
      repo: QwenLM/qwen-code
      name: qwen-code
    - id: pi-desktop
      repo: vastsa/PI-Desktop
      name: PI-Desktop
```

`infra.repos`:

```yaml
    - id: last30days-skill
      repo: mvanhorn/last30days-skill
      name: last30days-skill
    - id: ffmpeg-skill
      repo: kajisho5/ffmpeg-skill
      name: ffmpeg-skill
```

</details>

---

## Models

### OpenRouter usage

Top models by tokens (prompt + completion) on OpenRouter on 2026-12-09, one day's snapshot. Last week: the model's rank on last week's page, new when it was not ranked there.

| # | Model | Tokens | Last week |
| ---: | :--- | ---: | :---: |
| 1 | [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) | 71.72T | 1 |
| 2 | [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) | 14.36T | 4 |
| 3 | [deepseek/deepseek-v4.1-flash-20260910](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20260910) | 12.60T | 3 |
| 4 | [anthropic/claude-opus-5.5-20260921](https://openrouter.ai/anthropic/claude-opus-5.5-20260921) | 10.81T | 6 |
| 5 | [openai/gpt-6-luna-20260922](https://openrouter.ai/openai/gpt-6-luna-20260922) | 7.87T | 5 |
| 6 | [tencent/hy4-flash-20261116](https://openrouter.ai/tencent/hy4-flash-20261116) | 7.66T | 2 |
| 7 | [moonshotai/kimi-k3.1-pro-20261023](https://openrouter.ai/moonshotai/kimi-k3.1-pro-20261023) | 6.72T | 8 |
| 8 | [nvidia/nemotron-3-ultra-550b-a55b-20260604](https://openrouter.ai/nvidia/nemotron-3-ultra-550b-a55b-20260604) | 4.47T | 10 |
| 9 | [minimax/minimax-m3.1-flash-20261019](https://openrouter.ai/minimax/minimax-m3.1-flash-20261019) | 4.35T | 7 |
| 10 | [anthropic/claude-haiku-5.5-20261007](https://openrouter.ai/anthropic/claude-haiku-5.5-20261007) | 3.52T | 14 |
| 11 | [amazon/ergo-1.0-20261201](https://openrouter.ai/amazon/ergo-1.0-20261201) | 3.47T | new |
| 12 | [meta/muse-spark-1.3-contributor-20260902](https://openrouter.ai/meta/muse-spark-1.3-contributor-20260902) | 3.35T | 12 |
| 13 | [z-ai/glm-5.3-20260816](https://openrouter.ai/z-ai/glm-5.3-20260816) | 3.25T | 9 |
| 14 | [google/gemini-4-neon-20261118](https://openrouter.ai/google/gemini-4-neon-20261118) | 3.23T | 13 |
| 15 | [anthropic/claude-sonnet-5.5-20260928](https://openrouter.ai/anthropic/claude-sonnet-5.5-20260928) | 3.10T | 17 |
| 16 | [typesafe/jev-1.13-20260917](https://openrouter.ai/typesafe/jev-1.13-20260917) | 3.10T | 11 |
| 17 | [nvidia/nemotron-3.5-super-vl-20261015](https://openrouter.ai/nvidia/nemotron-3.5-super-vl-20261015) | 2.88T | 19 |
| 18 | [typesafe/jev-1.14-20261014](https://openrouter.ai/typesafe/jev-1.14-20261014) | 2.85T | 18 |
| 19 | [openai/gpt-6.2-sol-20261117](https://openrouter.ai/openai/gpt-6.2-sol-20261117) | 2.81T | new |
| 20 | [z-ai/glm-5.4-20261202](https://openrouter.ai/z-ai/glm-5.4-20261202) | 2.28T | new |

### Hugging Face trending

*Ranked by likes gained in the last 7 days; 🔥 also on last week's Trends page; quantised copies of a release share its row.*

| # | Model | Likes (total) | Downloads (30 days) | Summary |
| ---: | :--- | ---: | ---: | :--- |
| 1 | [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) (+ [unsloth/Qwen4-35B-A3B-GGUF](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF), [ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF), [Qwen/Qwen4-35B-A3B-FP8](https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8)) | 7,637 | 185,717 | 56B image-text-to-text model, Apache-2.0 license. |
| 2 | [baidu/Unlimited-SVG](https://huggingface.co/baidu/Unlimited-SVG) | 3,014 | 33,180 | 3.3B image-text-to-text model, MIT license. |
| 3 | [Amazon-FMR/Ergo](https://huggingface.co/Amazon-FMR/Ergo) | 2,906 | 35,188 | 1.1T text-generation model, other license. |
| 4 | [openbmb/MiniCPM5-15B-A2.5B](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B) | 1,190 | 28,078 | 15B text-generation model, Apache-2.0 license. |
| 5 | [CohereLabs/cohere-transcribe-2.0](https://huggingface.co/CohereLabs/cohere-transcribe-2.0) | 711 | 10,709 | 2.1B automatic-speech-recognition model, Apache-2.0 license. |
| 6 | [google/medgemma-2-26B-A4B-it](https://huggingface.co/google/medgemma-2-26B-A4B-it) | 769 | 9,070 | 26B image-text-to-text model, other license. |
| 7 | [strata-engine/Qwen4-35B-A3B-Strata](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata) | 784 | 1,178,393 | text-generation model, Apache-2.0 license. |
| 8 | [Nanbeige/Nanbeige4.3-3B](https://huggingface.co/Nanbeige/Nanbeige4.3-3B) | 516 | 8 | 4.1B text-generation model, Apache-2.0 license. |
| 9 | 🔥 [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) | 15,013 | 3,158,044 | image-to-video model, other license. |
| 10 | [ideogram-ai/Ideogram-4.6-dev](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev) | 390 | 106 | 9.2B image-to-image model, other license. |

---

## Research

| Paper | Summary |
| :--- | :--- |
| [Freehand: The Bitter Lesson Comes to Agent Harnesses](http://arxiv.org/abs/2612.02442v1) | Freehand introduces a general-purpose agent harness that avoids fixed presets, showing that mainstream harnesses' predetermined decisions become a cage for frontier models. |
| [Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs](http://arxiv.org/abs/2612.11046v1) | Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs provides principled designs for scaling autonomous black-box red-teaming agents that chain vulnerabilities across segmented networks and sustain multi-hour execution, addressing gaps in existing single-vulnerability benchmarks. |
| [Is Evolution Worth Its Tokens? A Token-Fair Study of LLM Program Search](http://arxiv.org/abs/2611.40326v1) | Is Evolution Worth Its Tokens? A Token-Fair Study of LLM Program Search compares archive-based evolution, best-of-N, and refinement under a token-fair budget using FlashEvolve, which allocates tokens to short refinement attempts. |
| [AuditMap: Self-Auditing Spatial Video Agents with Persistent Map](http://arxiv.org/abs/2612.00260v1) | AuditMap introduces an auditing method that verifies 3D measurement tool arguments against visual input, requests re-observation on failure, and maintains a persistent map to correct earlier errors when new evidence arrives. |
| [JS$^2$: Joint Scheduling and Speculative Decoding for Efficient Agentic LLM Inference](http://arxiv.org/abs/2611.38629v1) | JS$^2$ presents a joint scheduling and speculative decoding framework that addresses the shifting bottleneck from decoding latency to queueing delay under high concurrency in agentic LLM serving. |
| [Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents](http://arxiv.org/abs/2612.07455v1) | Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents presents S-Code's self-evolution layer that distills verified repairs into reusable Experiences and publishes Skills after approval by two independent evaluators. |
| [VeriLoop: Deterministic Evidence Gates and Path-Isolated Cross-Model Auditing for Autonomous Research](http://arxiv.org/abs/2611.38363v1) | VeriLoop introduces a dual-layer governance harness with a deterministic core for claim ledger and signed numerical provenance to audit autonomous research agents. |
| [Signed RL Environments: Reward Integrity for Agent Training](http://arxiv.org/abs/2611.39532v1) | Signed RL Environments introduces signed RL environments where every agent action is signed by an external signer to ensure reward integrity and prevent reward hacking. |
| [Forensic Localization in LLM Multi-Agent Systems](http://arxiv.org/abs/2612.09438v1) | Forensic Localization in LLM Multi-Agent Systems formulates forensic localization as a three-level task to trace incorrect tool invocations back to their root cause in multi-agent systems. |
| [Same Intent, Different Actions: Request Framing as a Safety Variable in LLM Agents](http://arxiv.org/abs/2611.40686v1) | Same Intent, Different Actions evaluates safety across 52 intent families and six Korean request forms, finding no unsafe responses without tools but varying violation rates with tools, highest under urgency across three Qwen3 models. |

---

## Most discussed

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Personal Finance in Claude](https://claude.com/resources/articles/introducing-personal-finance-in-claude) | Hacker News | [210 points, 208 comments](https://news.ycombinator.com/item?id=50754549) | Claude now offers personal finance features, letting users ask about their money by connecting accounts. |
| [Sovereign Agents: The Pathway to Irreversible Loss of Control](https://www.cnas.org/publications/reports/sovereign-agents) | Hacker News | [157 points, 130 comments](https://news.ycombinator.com/item?id=50790538) | — |
| [Anthropic makes first payment in record £1.1B settlement](https://www.independent.co.uk/bulletin/news/harry-potter-bloomsbury-anthropic-lawsuit-b3098686.html) | Hacker News | [154 points, 103 comments](https://news.ycombinator.com/item?id=50809692) | — |
| [Stanford Lecture: Dr. Don Knuth – Claude and the Art of Computer Programming](https://www.youtube.com/watch?v=-1AajkwngqM) | Hacker News | [270 points, 91 comments](https://news.ycombinator.com/item?id=50755200) | — |
| [Who is accountable for the acts of AI systems?](https://www.harvardmagazine.com/ai/ai-legal-responsibility) | Hacker News | [49 points, 65 comments](https://news.ycombinator.com/item?id=50765531) | Harvard Magazine explores establishing legal responsibility for autonomous AI agents. |
| [Test of 19 LLMs for compliance with AGENTS.md to stop AI-slop](https://blog.goose.love/posts/agents-md-benchmarks/) | Lobste.rs | [1 point, 4 comments](https://lobste.rs/s/l0g9fr/test_19_llms_for_compliance_with_agents_md) | The author tests 19 LLMs for compliance with AGENTS.md to reduce AI-slop, noting Clippy's reviewer-capacity problem. |
| [Do Better WebMCP Descriptions Improve Tool Selection? Build a Controlled Evaluation](https://dev.to/gde/do-better-webmcp-descriptions-improve-tool-selection-build-a-controlled-evaluation-10ai) | Dev.to | [24 reactions, 31 comments](https://dev.to/gde/do-better-webmcp-descriptions-improve-tool-selection-build-a-controlled-evaluation-10ai) | The author investigates whether improved WebMCP descriptions enhance tool selection via a controlled evaluation, noting ambiguous descriptions like "Prepare event." |
| [MCP didn't give your agent permission. It gave it a phone book.](https://dev.to/cyclopt_dimitrisk/mcp-didnt-give-your-agent-permission-it-gave-it-a-phone-book-41hp) | Dev.to | [18 reactions, 23 comments](https://dev.to/cyclopt_dimitrisk/mcp-didnt-give-your-agent-permission-it-gave-it-a-phone-book-41hp) | The author explains that MCP provides a tool directory rather than permissions, replacing custom glue code with a standardized protocol. |
| [Why Your AGENTS.md Rots: The 9.87% Reflex Ceiling, the D < N * C Law, and Keeping Agent Guardrails Fresh After Compaction](https://dev.to/gde/why-your-agentsmd-rots-the-987-reflex-ceiling-the-d-n-c-law-and-keeping-agent-guardrails-3dj4) | Dev.to | [16 reactions, 21 comments](https://dev.to/gde/why-your-agentsmd-rots-the-987-reflex-ceiling-the-d-n-c-law-and-keeping-agent-guardrails-3dj4) | The author analyzes why AGENTS.md guardrails degrade, citing a 9.87% reflex ceiling, the D < N * C law for deterministic locks, and Turn-2 probes to maintain guardrails after context compaction. |

---

## Signals

[microsoft/FreeHand](https://github.com/microsoft/FreeHand) recorded the largest relative star gain across all 33 GitHub rows at +1,700% (8,927 stars this week), per the Agent harnesses & frameworks table. [stablyai/orca](https://github.com/stablyai/orca) posted the largest absolute gain at +17,969 stars (+12%) in Multi-agent & orchestration. In Coding agents, [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored) led both absolute (+1,835) and relative (+38%) gains. [flyhero/antumi](https://github.com/flyhero/antumi) had the highest relative gain in Multi-agent & orchestration at +90% (+555 stars), while [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast) led Agent tooling at +55% (+1,829 stars).

On OpenRouter's 2026-12-09 one-day snapshot, [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) ranked #1 with 71.72T tokens, 5.0× the #2 model [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) at 14.36T. The top 10 included two models each from Anthropic and DeepSeek, and one each from Minimax, MoonshotAI, NVIDIA, OpenAI, Tencent, and Z.ai.

In the Agent & coding tool radar, [Claude Code](https://claude.ai/code) led OpenRouter apps with 17.06T tokens/week (+43% vs previous week). [omp](https://omp.sh/) topped npm downloads at 445,484/week and showed the largest week-over-week rise at +44%. [@bastani/atomic](https://www.npmjs.com/package/@bastani/atomic) followed at 273,391 downloads/week.

Hugging Face trending placed [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) first by 7-day likes gained (7,637 total likes, 185,717 30-day downloads). [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) held the highest total likes (15,013) and 30-day downloads (3,158,044) among the top 10.

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*