# AI Agents 2026-12-04

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-04) · **🟪 AI Agents** · [🟦 AI Models & Labs](https://dboeter.github.io/daily-diff/#2026-12-04/ai-models) · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-04/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-04/ai-data)

> Projects: 15 | Active today: 4 | Stable releases: 4 | Prereleases skipped: 19 | Spotted: 5 | Generated: 2026-12-04 00:55 UTC

---

## Highlights

- Oh My Pi v19.4.2 fires an assistant message's tool calls concurrently, dropping `AgentTool.concurrency` and `resolveToolConcurrency`, so dependent calls must use `ctx.toolCall.earlierSettled(matches)`.
- Pi v1.8.0 has `getShellConfig()` report `commandTransport: "env"` on Git Bash and non-WSL Windows `bash.exe`, so extensions must set `SHELL_COMMAND_ENV_VAR`.
- Conductor v0.1.48 introduces `$continue` workflow continuation, which kicks off a new generation under the same run id.

---

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.336](https://github.com/anthropics/claude-code/releases/tag/v2.1.336) adds hooks and a status line from an organization managed in Anthropic's Enterprise Admin Console, and support for a base URL on Amazon Bedrock, Mantle, Google Cloud's Agent Platform, and Microsoft Foundry connections in organizations managed in Anthropic's Enterprise Admin Console.

### Pi

- **Release:** [v1.8.0](https://github.com/earendil-works/pi/releases/tag/v1.8.0) makes `getShellConfig()` return `commandTransport: "env"` for Git Bash and other `bash.exe` on Windows except WSL launchers, requiring extensions to set `SHELL_COMMAND_ENV_VAR`, and renames OpenRouter's chat-completions image API from `openrouter-images` to `openrouter-chat-images`.

### Oh My Pi

- **Release:** [v19.4.2](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.2) makes tool calls in the same assistant message start concurrently, removing `AgentTool.concurrency` and `resolveToolConcurrency` and requiring dependent calls to use `ctx.toolCall.earlierSettled(matches)`; speculative execution now runs only through tool stream sessions, with `ToolSpeculationPolicy.stream` required and `ToolSpeculationPolicy.finalized` removed.

**Quiet today:** [OpenAI Codex](https://github.com/openai/codex), [Gemini CLI](https://github.com/google-gemini/gemini-cli), [Kilo Code](https://github.com/Kilo-Org/kilocode), [OpenCode](https://github.com/anomalyco/opencode), [jcode](https://github.com/1jehuang/jcode), [Cline](https://github.com/cline/cline), [Command Code](https://github.com/CommandCodeAI/command-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [Hermes Agent](https://github.com/nousresearch/hermes-agent)

---

## Agent tooling

### Conductor

- **Release:** [v0.1.48](https://github.com/microsoft/conductor/releases/tag/v0.1.48) fixes Copilot BYOK so `runtime.provider.model_limits` sends declared context, prompt and output budgets on every session, preventing fallback to the runtime's 128,000-token limit and early compaction; it also adds workflow continuation via `$continue` that starts a new generation while sharing a run id.

**Quiet today:** [OpenShell](https://github.com/NVIDIA/OpenShell), [herdr](https://github.com/herdrdev/herdr)

---

## Spotted

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Agent harnesses need their eBPF](https://ut-infraai.github.io/2026/12/01/agent-harnesses-need-their-ebpf/) | Hacker News | [282 points, 82 comments](https://news.ycombinator.com/item?id=50740535) | The authors present ext, an agent harness inspired by eBPF in which agents author their own execution policies, each of which a verifier checks against the specified rules before loading. |
| [Optimizing Decision Models by Asking Side Questions](https://www.cmpnd.ai/blog/optimizing-decision-models-side-questions.html) | Hacker News | [46 points, 5 comments](https://news.ycombinator.com/item?id=50716882) | The authors introduce SideQuestions, a DSPy optimizer for decision models that works by surfacing additional helpful questions to ask. |
| [Amber Eye: a Slay the Spire engine approaching top-level play](https://8e9f.github.io/amber_eye/) | Lobste.rs | [18 points, 4 comments](https://lobste.rs/s/bi3qf0/amber_eye_slay_spire_engine_approaching) | The author trained a Slay the Spire engine, Amber Eye, from scratch on a desktop over about a month (roughly 13.8 million games) using AlphaZero-style techniques, and reports it won 90 of 100 sample games, including a 19-game streak. |
| [A Practical Guide to Engineering with AI Agents](https://dev.to/javz/a-practical-guide-to-engineering-with-ai-agents-442j) | Dev.to | [36 reactions, 37 comments](https://dev.to/javz/a-practical-guide-to-engineering-with-ai-agents-442j) | The author, a software engineer, describes how their work has changed dramatically over the past five years in a practical guide to engineering with AI agents. |
| [My read-only AI agent found 3 AWS root causes in seconds. Then I learned why it was never wrong.](https://dev.to/aws-builders/my-read-only-ai-agent-found-3-aws-root-causes-in-seconds-then-i-learned-why-it-was-never-wrong-1odd) | Dev.to | [31 reactions, 16 comments](https://dev.to/aws-builders/my-read-only-ai-agent-found-3-aws-root-causes-in-seconds-then-i-learned-why-it-was-never-wrong-1odd) | The author describes how their read-only AI agent named the causes of SQS, Step Functions and Lambda failures in 2 to 6 seconds, and how they then found their own code had supplied two of those causes. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*