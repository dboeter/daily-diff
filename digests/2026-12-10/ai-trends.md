# Trends 2026-12-10

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-10) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-10/ai-agents) · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-10/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-10/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-10/ai-data) · [⬜ Weekly Diff](https://dboeter.github.io/daily-diff/#2026-12-10/ai-weekly) · **🟫 Trends**

> Agents & tools: 45 | Models: 30 | Papers: 10 | Most discussed: 9 | Sources: GitHub Trending + GitHub Search API + OpenRouter + npm + Hugging Face + arXiv + Hacker News + Lobste.rs + Dev.to | Generated: 2026-12-10 08:12 UTC

---

## Highlights

- [microsoft/FreeHand](https://github.com/microsoft/FreeHand) is a minimalist agent harness that keeps only one bash tool, a ~200-word prompt, a model-managed context and a meter for context, cost and time. It gained 8,927 stars this week, for 9,452 in total. The Research table lists the paper [Freehand: The Bitter Lesson Comes to Agent Harnesses](http://arxiv.org/abs/2612.02442v1), which argues that fixing prompts, tools, timeouts and memory compaction in advance helps weaker models but constrains frontier models.
- Amazon's Ergo appears in two tables. [amazon/ergo-1.0-20261201](https://openrouter.ai/amazon/ergo-1.0-20261201) entered OpenRouter usage at #11 on 2026-12-09 with 3.47T tokens; it was not ranked on last week's page. On Hugging Face trending, [Amazon-FMR/Ergo](https://huggingface.co/Amazon-FMR/Ergo) is #3, a 1.1T-parameter text-generation model released under an "other" license, with 2,906 total likes and 35,188 downloads in 30 days.
- [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) is #1 on Hugging Face trending, which is ranked by likes gained in the last 7 days. It is a 56B-parameter image-text-to-text model under an Apache-2.0 license, with 7,637 total likes and 185,717 downloads in 30 days.

---

## Agents & coding tools

### 🚀 Agent & coding tool radar

*New tools (🆕: created or listed in the last 14 days) first, then each source's top movers; 🔥 also on last week's Trends page. OpenRouter: the app's rank this week / this month among OpenRouter apps, its tokens in the last 7 days. npm: downloads in the last 7 days. OpenRouter and npm "vs previous week": against the row's figure on last week's page, none when it was not there. GitHub: total stars (stars gained in the last 7 days, % on a week ago).*

| Tool | Source | Signal | Summary |
| :--- | :--- | :--- | :--- |
| 🔥 [Claude Code](https://claude.ai/code) | OpenRouter | week #2 / month #3, 17.06T tokens/week (+43% vs previous week) | Claude Code is Anthropic's agentic coding tool that reads your entire codebase and plans and executes changes across files from natural language prompts. It also runs tests and iterates on failures. |
| [@bastani/atomic](https://www.npmjs.com/package/@bastani/atomic) | npm | 273,391 downloads/week | @bastani/atomic is a coding agent CLI with read, bash, edit and write tools. It includes built-in session management. |
| 🔥 [pi](https://pi.dev/) | OpenRouter | week #5 / month #6, 8.41T tokens/week (+35% vs previous week) | pi is a coding agent pitched as one that is yours among many coding agents. |
| [@sma1lboy/rove](https://www.npmjs.com/package/@sma1lboy/rove) | npm | 60,640 downloads/week | @sma1lboy/rove is an agentic development environment (ADE) for the terminal that runs Claude Code, Codex, Copilot and more side by side. Each agent works in an isolated worktree, and agents can hand tasks to each other. |
| 🔥 [omp](https://omp.sh/) | OpenRouter; npm | week #9 / month #11, 2.58T tokens/week (+26% vs previous week); 445,484 downloads/week (+44% vs previous week) | omp is a coding agent CLI with read, bash, edit and write tools. It includes built-in session management. |
| [@maiaos/agent](https://www.npmjs.com/package/@maiaos/agent) | npm | 35,865 downloads/week | @maiaos/agent is Maia's AI coding agent (`maia agent`) bundled with a managed worker. It is built on the official Pi coding-agent SDK. |
| [RunAI Coder](https://run.ceo/) | OpenRouter | week #50 / month #71, 176.6B tokens/week | RunAI Coder is Run, a team chat app where the AI does the work. The AI keeps going until the task is done. |
| [Sekai Agent](https://local.sekai_agent/) | OpenRouter | week #37 / month #69, 233.3B tokens/week | — |
| [@100xprompt/sdk](https://www.npmjs.com/package/@100xprompt/sdk) | npm | 19,317 downloads/week | @100xprompt/sdk is a fully-typed TypeScript client for 100XPrompt. It also starts the 100xprompt engine for you. |
| 🔥 [Hermes Agent](https://hermes-agent.nousresearch.com/) | OpenRouter | week #4 / month #4, 11.56T tokens/week (-14% vs previous week) | Hermes Agent is an open-source, self-improving AI agent by Nous Research that runs persistently with memory across sessions and builds reusable skills from experience. It ships 40+ built-in tools, including web search, browser automation and vision, plus scheduled automations and subagents. |
| 🔥 [Kilo Code](https://kilocode.ai/) | OpenRouter | week #6 / month #5, 7.11T tokens/week (-7.9% vs previous week) | Kilo Code is an open-source AI coding agent for agentic workflows. It works across VS Code, JetBrains and the CLI. |
| 🔥 [Strix](https://strix.ai/) | OpenRouter | week #7 / month #8, 2.85T tokens/week (+26% vs previous week) | Strix is a set of open-source AI hackers that find and validate vulnerabilities in your code, APIs and infrastructure. It also opens fix PRs. |

### 🧑‍💻 Coding agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| 🔥 [PurpleDoubleD/locally-uncensored](https://github.com/PurpleDoubleD/locally-uncensored) | TypeScript | 6,684 (+1,835, +38%) | PurpleDoubleD/locally-uncensored is a free, open-source desktop AI studio that combines chat, image and video generation and a coding agent in one app. It runs on Windows and Linux without Docker, a terminal or the cloud. |
| [cursor/plugins](https://github.com/cursor/plugins) | TypeScript | 22,893 (+1,758, +8.3%) | cursor/plugins holds the Cursor plugin specification together with Cursor's official plugins. |
| 🔥 [WhiteTowerAI/ohmygame](https://github.com/WhiteTowerAI/ohmygame) | TypeScript | 6,050 (+1,159, +24%) | WhiteTowerAI/ohmygame is an open-source, all-in-one app for making games with AI as a one-person studio. It includes a game canvas and works with your own key. |
| [BytePioneer-AI/codex-host](https://github.com/BytePioneer-AI/codex-host) | TypeScript | 3,943 (+244, +6.6%) | BytePioneer-AI/codex-host is a GUI for multi-agent coding that aims for a Codex-grade experience. It supports cross-harness delegation, multi-agent group chats and cross-machine agent collaboration. |
| 🔥 [Gentleman-Programming/gentle-shell](https://github.com/Gentleman-Programming/gentle-shell) | TypeScript | 3,344 (+203, +6.5%) | Gentleman-Programming/gentle-shell is a Pi-native terminal workspace that combines parallel coding agents, live tasks, Git diffs, persistent memory and permission controls. It is powered by Gentle AI and Organic Driven Development (ODD). |
| 🔥 [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | TypeScript | 31,257 (+183, +0.6%) | QwenLM/qwen-code is an open-source AI coding agent that lives in your terminal, published by QwenLM. |
| 🔥 [vastsa/PI-Desktop](https://github.com/vastsa/PI-Desktop) | TypeScript | 8,516 (+139, +1.7%) | vastsa/PI-Desktop is a local-first desktop app for AI coding agents. It is built from Electron, a Rust host core, the pi Agent Harness and user-installable plugins. |
| [AntigmaLabs/ante](https://github.com/AntigmaLabs/ante) | Rust | 2,178 (+122, +5.9%) | AntigmaLabs/ante is a self-contained Rust agent harness with a highly optimized core that works like Claude Code or Codex. It has none of their dependencies or model constraints. |

### 🧰 Agent harnesses & frameworks

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [microsoft/FreeHand](https://github.com/microsoft/FreeHand) | Python | 9,452 (+8,927, +1700%) | microsoft/FreeHand is a minimalist agent harness that applies the bitter lesson by dropping preset workflows that hold frontier models back. It keeps only one bash tool, a ~200-word prompt, a model-managed context and a meter for context, cost and time. |
| 🔥 [ccch1mneyyy/dsh-Go](https://github.com/ccch1mneyyy/dsh-Go) | Dart | 42,705 (+5,679, +15%) | ccch1mneyyy/dsh-Go puts the DeepSeek Harness in your pocket as a Dart app. It runs natively on your phone and can also remotely control your computer. |
| 🔥 [alibaba/open-code-review](https://github.com/alibaba/open-code-review) | Go | 59,134 (+1,240, +2.1%) | alibaba/open-code-review is a hybrid code review tool that combines deterministic pipelines with an LLM agent to produce precise line-level comments. It ships a built-in multi-language ruleset covering NPE, thread-safety, XSS and SQL injection, and is OpenAI and Anthropic compatible. |
| [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | TypeScript | 83,926 (+1,203, +1.5%) | ruvnet/ruflo is an agent harness for deploying multi-player swarms and coordinating autonomous workflows, with adaptive memory, federation and vector RAG integration. It natively integrates Claude Code, Codex, Hermes and more. |
| [dataelement/dsh-desktop](https://github.com/dataelement/dsh-desktop) | JavaScript | 20,306 (+1,138, +5.9%) | dataelement/dsh-desktop is DSHDesktop, the desktop edition of DeepSeek Harness. |
| [MiniMax-AI/minimax-code](https://github.com/MiniMax-AI/minimax-code) | TypeScript | 2,759 (+436, +19%) | MiniMax-AI/minimax-code is MiniMax's coding agent, MiniMax Code. It is framed around delivering intelligence under cost and attention constraints. |
| 🔥 [converge-ai-labs/agent-foundation](https://github.com/converge-ai-labs/agent-foundation) | Python | 2,107 (+206, +11%) | converge-ai-labs/agent-foundation (a13n) is an open-source platform to build, run and manage AI agents at scale on your own infrastructure. It includes a built-in harness, durable execution, multi-provider support and a management console. |
| [LazyAGI/LazyMind](https://github.com/LazyAGI/LazyMind) | Go | 1,062 (+89, +9.1%) | LazyAGI/LazyMind is an AI Skill Runtime for knowledge-intensive work. It is designed to keep everything under your control. |

### 🕸️ Multi-agent & orchestration

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [stablyai/orca](https://github.com/stablyai/orca) | TypeScript | 170,793 (+17,969, +12%) | stablyai/orca lets you run a fleet of bots such as Claude Code, Grok, Agy and Codex using your own subscription. It is available on desktop, mobile and a remote runtime. |
| 🔥 [pingdotgg/t3code](https://github.com/pingdotgg/t3code) | TypeScript | 95,080 (+7,564, +8.6%) | pingdotgg/t3code is a tool for controlling Claude Code, Codex and more. You can use it from any computer or phone. |
| 🔥 [paperclipai/paperclip](https://github.com/paperclipai/paperclip) | TypeScript | 120,794 (+1,844, +1.6%) | paperclipai/paperclip is an open-source app for managing agents at work. |
| [flyhero/antumi](https://github.com/flyhero/antumi) | TypeScript | 1,171 (+555, +90%) | flyhero/antumi is a multi-agent workbench for Claude Code, Codex, Cursor and more that runs tasks in parallel and lets agents delegate. It shows your quota and keeps working when the quota runs out. |
| 🔥 [Tencent/LoopForge](https://github.com/Tencent/LoopForge) | Go | 6,595 (+402, +6.5%) | Tencent/LoopForge provides self-hosted workflows for coding-agent delivery, including local workflows for coding assistants. It orchestrates CodeBuddy, Codex and Claude Code with scripts and human approval gates. |
| [happier-dev/happier](https://github.com/happier-dev/happier) | TypeScript | 2,709 (+345, +15%) | happier-dev/happier is a web, desktop and mobile client and orchestrator for Codex, Claude Code, OpenCode, Pi, Cursor, Grok, Antigravity, Kimi, Augment Code and Qwen. It is fully end-to-end encrypted. |
| 🔥 [OrchestratorInc/agent-orchestrator](https://github.com/OrchestratorInc/agent-orchestrator) | TypeScript | 15,717 (+327, +2.1%) | OrchestratorInc/agent-orchestrator plans, runs and supervises fleets of agents from task to merged PR, supporting Claude Code, Codex and 35+ coding agents. It ships desktop apps for macOS, Windows and Linux plus iPhone and Android apps. |
| 🔥 [zqiren/Orbital](https://github.com/zqiren/Orbital) | Python | 1,322 (+101, +8.3%) | zqiren/Orbital is a Python agent project built on the premise that the context belongs to you while agents are replaceable. |

### 🔌 Agent tooling

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [tt-a1i/archify](https://github.com/tt-a1i/archify) | JavaScript | 107,112 (+4,378, +4.3%) | tt-a1i/archify is an Agent Skill for Claude Code, Codex, Cursor and more that turns any idea, plan or codebase into an interactive diagram or one-page answer. It offers 10 diagram types, Architecture Diagnosis, Story video and PR walkthroughs. |
| 🔥 [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | Python | 82,970 (+3,451, +4.3%) | mvanhorn/last30days-skill is an AI agent skill for agentic social search that researches any topic. It covers Reddit, X, YouTube, TikTok, HN, Polymarket and 15+ other sources. |
| [Infisical/infisical](https://github.com/Infisical/infisical) | TypeScript | 33,566 (+2,562, +8.3%) | Infisical/infisical is an open-source platform for securing secrets, certificates and access. Its scope extends to securing AI Agents. |
| [INK-Q/agy-fast](https://github.com/INK-Q/agy-fast) | TypeScript | 5,169 (+1,829, +55%) | INK-Q/agy-fast is a non-invasive MCP accelerator plugin for Google Antigravity across CLI, Desktop and IDE. It cuts LLM turns, token quota and upload traffic without affecting the native UI or diffs. |
| 🔥 [kajisho5/ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) | Python | 15,604 (+1,817, +13%) | kajisho5/ffmpeg-skill is a local video editor for coding agents such as Claude Code, Cursor and Codex, offering 41 FFmpeg tools with a machine-readable contract and an MCP server. It handles cuts, captions, reframing, loudness and platform exports with no cloud or API keys. |
| [Asymptote-Labs/agent-beacon](https://github.com/Asymptote-Labs/agent-beacon) | Go | 4,388 (+654, +18%) | Asymptote-Labs/agent-beacon is a memory layer for AI agents that works across harnesses. It is described as self-improving. |
| [Get-Concord-AI/concord-mcp](https://github.com/Get-Concord-AI/concord-mcp) | TypeScript | 2,035 (+270, +15%) | Get-Concord-AI/concord-mcp provides live messaging for coding agents. |
| [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide) | Python | 2,540 (+268, +12%) | figma/mcp-server-guide is Figma's own guide to using the Figma MCP server. |

### 🤖 Other agents

| Project | Lang | Stars (total / this week, %) | Summary |
| :--- | :--- | ---: | :--- |
| [secfoo-com/secfoo](https://github.com/secfoo-com/secfoo) | Python | 1,103 (+27, +2.5%) | secfoo-com/secfoo is a security review tool orchestrated by your coding agent, covering SAST, secret scanning, SCA, threat modeling and architecture review. It reads design docs, Confluence and Jira through MCP and emits SARIF output for CI. |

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
| 1 | [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) (+ [unsloth/Qwen4-35B-A3B-GGUF](https://huggingface.co/unsloth/Qwen4-35B-A3B-GGUF), [ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF](https://huggingface.co/ISTA-DASLab/Qwen4-35B-A3B-GSQ-RCO-GGUF), [Qwen/Qwen4-35B-A3B-FP8](https://huggingface.co/Qwen/Qwen4-35B-A3B-FP8)) | 7,637 | 185,717 | 56B-parameter image-text-to-text model, Apache-2.0 license. |
| 2 | [baidu/Unlimited-SVG](https://huggingface.co/baidu/Unlimited-SVG) | 3,014 | 33,180 | 3.3B-parameter image-text-to-text model whose name references SVG, MIT license. |
| 3 | [Amazon-FMR/Ergo](https://huggingface.co/Amazon-FMR/Ergo) | 2,906 | 35,188 | 1.1T-parameter text-generation model, released under an "other" license. |
| 4 | [openbmb/MiniCPM5-15B-A2.5B](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B) | 1,190 | 28,078 | 15B-parameter text-generation model, Apache-2.0 license. |
| 5 | [CohereLabs/cohere-transcribe-2.0](https://huggingface.co/CohereLabs/cohere-transcribe-2.0) | 711 | 10,709 | 2.1B-parameter automatic-speech-recognition model, Apache-2.0 license. |
| 6 | [google/medgemma-2-26B-A4B-it](https://huggingface.co/google/medgemma-2-26B-A4B-it) | 769 | 9,070 | 26B-parameter image-text-to-text model, released under an "other" license. |
| 7 | [strata-engine/Qwen4-35B-A3B-Strata](https://huggingface.co/strata-engine/Qwen4-35B-A3B-Strata) | 784 | 1,178,393 | Text-generation model whose name marks it as a Strata variant of Qwen4-35B-A3B, Apache-2.0 license. |
| 8 | [Nanbeige/Nanbeige4.3-3B](https://huggingface.co/Nanbeige/Nanbeige4.3-3B) | 516 | 8 | 4.1B-parameter text-generation model, Apache-2.0 license. |
| 9 | 🔥 [Lightricks/LTX-2.5](https://huggingface.co/Lightricks/LTX-2.5) | 15,013 | 3,158,044 | Image-to-video model, released under an "other" license. |
| 10 | [ideogram-ai/Ideogram-4.6-dev](https://huggingface.co/ideogram-ai/Ideogram-4.6-dev) | 390 | 106 | 9.2B-parameter image-to-image model, released under an "other" license. |

---

## Research

| Paper | Summary |
| :--- | :--- |
| [Freehand: The Bitter Lesson Comes to Agent Harnesses](http://arxiv.org/abs/2612.02442v1) | Freehand is a general-purpose agent harness that avoids fixing prompts, tools, timeouts and memory compaction before the model sees the task, arguing that such presets help weaker models but constrain frontier models. |
| [Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs](http://arxiv.org/abs/2612.11046v1) | Scaling Long-Horizon Cyber Red-Teaming Capabilities for Frontier LLMs proposes principled designs for scaling black-box, multi-hour, multi-vulnerability penetration capabilities of LLM agents, noting that existing single-vulnerability benchmarks saturate through public proof-of-concept exploits. |
| [Is Evolution Worth Its Tokens? A Token-Fair Study of LLM Program Search](http://arxiv.org/abs/2611.40326v1) | Is Evolution Worth Its Tokens? compares archive-based evolution, best-of-N and refinement for LLM program search under a single per-problem token ledger, using FlashEvolve, a method that spends the budget on short refinement attempts, as its probe. |
| [AuditMap: Self-Auditing Spatial Video Agents with Persistent Map](http://arxiv.org/abs/2612.00260v1) | AuditMap checks a vision-language agent's 3D measurement tool arguments against grounding visual input, requests re-observation after failed checks, and stores the evidence in a persistent map so it can replace an earlier faulty tool response once later evidence resolves it. |
| [JS$^2$: Joint Scheduling and Speculative Decoding for Efficient Agentic LLM Inference](http://arxiv.org/abs/2611.38629v1) | JS$^2$ jointly schedules requests and applies speculative decoding to cut end-to-end job completion time for agentic LLM serving, based on measurements showing the bottleneck shifts from decoding latency at low concurrency to queueing delay at high concurrency. |
| [Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents](http://arxiv.org/abs/2612.07455v1) | Verified Experience and Shared Skills for Safe, Speedy, Self-Evolving Coding Agents presents the S-Code harness's self-evolution layer, which distills verified repairs into approved reusable "Experiences" and shares a published "Skill" once two evaluators other than its publisher report qualifying results, all without changing model weights. |
| [VeriLoop: Deterministic Evidence Gates and Path-Isolated Cross-Model Auditing for Autonomous Research](http://arxiv.org/abs/2611.38363v1) | VeriLoop is a dual-layer governance harness for autonomous research agents that pairs a stdlib-only deterministic core (claim ledger, signed numerical provenance) with path-isolated cross-model auditing to catch numerical and methodological defects at lower cost than running frontier auditors on every iteration. |
| [Signed RL Environments: Reward Integrity for Agent Training](http://arxiv.org/abs/2611.39532v1) | Signed RL Environments protect reward integrity by restricting agents to recorded action paths and having a signer outside the agent's reach sign every command, network attempt and out-of-scope file access, which a verifier then checks after the episode. |
| [Forensic Localization in LLM Multi-Agent Systems](http://arxiv.org/abs/2612.09438v1) | Forensic Localization in LLM Multi-Agent Systems formulates a three-level task of tracing an incorrect, attacker-induced tool invocation back to its root cause across inter-agent communication hops. |
| [Same Intent, Different Actions: Request Framing as a Safety Variable in LLM Agents](http://arxiv.org/abs/2611.40686v1) | Same Intent, Different Actions tests 52 intent families of paired harmful and benign Korean requests, each phrased in six forms, and finds no unsafe responses from three Qwen3 models without tools, but varying safety-violation rates with tool access, highest under urgency framing. |

---

## Most discussed

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Personal Finance in Claude](https://claude.com/resources/articles/introducing-personal-finance-in-claude) | Hacker News | [210 points, 208 comments](https://news.ycombinator.com/item?id=50754549) | Claude now offers personal finance features allowing users to connect accounts and ask questions about their money. |
| [Sovereign Agents: The Pathway to Irreversible Loss of Control](https://www.cnas.org/publications/reports/sovereign-agents) | Hacker News | [157 points, 130 comments](https://news.ycombinator.com/item?id=50790538) | CNAS publishes a report titled "Sovereign Agents: The Pathway to Irreversible Loss of Control" examining risks of autonomous AI agents. |
| [Anthropic makes first payment in record £1.1B settlement](https://www.independent.co.uk/bulletin/news/harry-potter-bloomsbury-anthropic-lawsuit-b3098686.html) | Hacker News | [154 points, 103 comments](https://news.ycombinator.com/item?id=50809692) | — |
| [Stanford Lecture: Dr. Don Knuth – Claude and the Art of Computer Programming](https://www.youtube.com/watch?v=-1AajkwngqM) | Hacker News | [270 points, 91 comments](https://news.ycombinator.com/item?id=50755200) | — |
| [Who is accountable for the acts of AI systems?](https://www.harvardmagazine.com/ai/ai-legal-responsibility) | Hacker News | [49 points, 65 comments](https://news.ycombinator.com/item?id=50765531) | Harvard Magazine explores establishing legal responsibility for actions taken by autonomous AI systems. |
| [Test of 19 LLMs for compliance with AGENTS.md to stop AI-slop](https://blog.goose.love/posts/agents-md-benchmarks/) | Lobste.rs | [1 point, 4 comments](https://lobste.rs/s/l0g9fr/test_19_llms_for_compliance_with_agents_md) | The author tests 19 LLMs for compliance with AGENTS.md to prevent AI-generated slop, noting Clippy's reviewer-capacity problem. |
| [Do Better WebMCP Descriptions Improve Tool Selection? Build a Controlled Evaluation](https://dev.to/gde/do-better-webmcp-descriptions-improve-tool-selection-build-a-controlled-evaluation-10ai) | Dev.to | [24 reactions, 31 comments](https://dev.to/gde/do-better-webmcp-descriptions-improve-tool-selection-build-a-controlled-evaluation-10ai) | The author builds a controlled evaluation to test whether improved WebMCP descriptions enhance tool selection, citing ambiguity in descriptions like "Prepare event". |
| [MCP didn't give your agent permission. It gave it a phone book.](https://dev.to/cyclopt_dimitrisk/mcp-didnt-give-your-agent-permission-it-gave-it-a-phone-book-41hp) | Dev.to | [18 reactions, 23 comments](https://dev.to/cyclopt_dimitrisk/mcp-didnt-give-your-agent-permission-it-gave-it-a-phone-book-41hp) | The author argues MCP provides a directory (phone book) for agents rather than permissions, contrasting with previous custom glue code. |
| [Why Your AGENTS.md Rots: The 9.87% Reflex Ceiling, the D < N * C Law, and Keeping Agent Guardrails Fresh After Compaction](https://dev.to/gde/why-your-agentsmd-rots-the-987-reflex-ceiling-the-d-n-c-law-and-keeping-agent-guardrails-3dj4) | Dev.to | [16 reactions, 21 comments](https://dev.to/gde/why-your-agentsmd-rots-the-987-reflex-ceiling-the-d-n-c-law-and-keeping-agent-guardrails-3dj4) | The author analyzes AGENTS.md guardrail degradation, citing a 9.87% prose-rule failure rate, a D < N * C law for deterministic locks, and Turn-2 probes to refresh guardrails after context compaction. |

---

## Signals

- **Largest absolute gain:** [stablyai/orca](https://github.com/stablyai/orca) (🕸️ Multi-agent & orchestration, row 1), 170,793 (+17,969, +12%).
- **Largest relative gain:** [microsoft/FreeHand](https://github.com/microsoft/FreeHand) (🧰 Agent harnesses & frameworks, row 1), 9,452 (+8,927, +1700%).

In OpenRouter usage (one day's snapshot, on 2026-12-09), #1 is [deepseek/deepseek-v4.1-flash-20261017](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261017) with 71.72T tokens. #2 is [z-ai/glm-5.3-flash-20260826](https://openrouter.ai/z-ai/glm-5.3-flash-20260826) with 14.36T, so #1 has 5.0× #2's tokens. The DeepSeek model also held #1 on last week's page, while the GLM model moved up from #4.

Among the Agent & coding tool radar's OpenRouter rows, [Claude Code](https://claude.ai/code) (row 1) had the most tokens in the last 7 days, at 17.06T tokens/week. Its row also shows week #2 / month #3 among OpenRouter apps and +43% vs previous week.

Among the Agent & coding tool radar's npm rows, [omp](https://omp.sh/) (row 5) had the most downloads in the last 7 days, at 445,484 downloads/week. The same npm figure is the radar's largest rise against last week's page, at +44% vs previous week. On OpenRouter, the omp row shows week #9 / month #11 and 2.58T tokens/week (+26% vs previous week).

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*