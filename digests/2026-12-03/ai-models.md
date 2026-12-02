# AI Models & Labs 2026-12-03

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-03) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-03/ai-agents) · **🟦 AI Models & Labs** · [🟧 AI Policy](https://dboeter.github.io/daily-diff/#2026-12-03/ai-policy) · [🟨 Data Engineering](https://dboeter.github.io/daily-diff/#2026-12-03/ai-data)

> Lab posts: 8 | New models: 6 | Spotted: 7 | Generated: 2026-12-02 21:34 UTC

---

## Highlights

- Amazon Ergo is an open-weight, mixture-of-experts agentic reasoning model with 1.1T total and 55B active parameters, built for enterprise agent and software development work.
- Z.ai's GLM 5.4 pairs native vision with reasoning and generalized coding, built on Z.ai's first Loop Transformer architecture.
- Anthropic used an unreleased internal research model to find CVE-2026-97631, a remote code execution flaw in the TianoCore EDK II network-boot driver dating to April 2008, and Claude wrote a patch the EDK II maintainers merged on October 15.

---

## Lab announcements

| Date | Post | Lab | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-02 | [Openai Aws Reinvent 2026](https://openai.com/index/openai-aws-reinvent-2026/) | OpenAI | — |
| 2026-12-02 | [Expanding Our Salesforce Partnership](https://openai.com/index/expanding-our-salesforce-partnership/) | OpenAI | — |
| 2026-12-02 | [Bringing Dots To More People In Chatgpt](https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/) | OpenAI | — |
| 2026-12-02 | [People Must Remain In Control Of The Future](https://openai.com/index/people-must-remain-in-control-of-the-future/) | OpenAI | — |
| 2026-12-02 | [Guide Parentalite Ia Chatgpt Internet Sans Crainte](https://openai.com/index/guide-parentalite-ia-chatgpt-internet-sans-crainte/) | OpenAI | — |
| 2026-12-02 | [Wellbeing and AI use: a study of 2,000 Claude users](https://www.anthropic.com/research/wellbeing-ai-use) | Anthropic | Anthropic ran a paid observational study of around 2,000 Claude users examining how their wellbeing related to their AI use, an early attempt at studying whether AI is good for the people who use it. It found that intentionality of AI use was associated with wellbeing and age, and that how people used Claude said more about wellbeing than how much they used it. |
| 2026-12-02 | [Finding logic bugs without general-purpose bug oracles](https://www.anthropic.com/research/finding-logic-bugs) | Anthropic | This Frontier Red Team post describes and evaluates several ways of using LLMs to identify logic bugs, using a benchmark of 21 historical (since-patched) logic bugs collected from the change history of open-source codebases. It reports that simpler techniques such as using LLMs to perform agentic code reviews achieved the best results, suggesting recent LLMs can identify logic bugs without human guidance or specialized tooling. |
| 2026-11-30 | [Finding and fixing an 18-year-old vulnerability in server firmware](https://www.anthropic.com/research/server-firmware-vulnerability) | Anthropic | Anthropic used an unreleased internal research model to identify `CVE-2026-97631`, a remote code execution flaw in the TianoCore EDK II network-boot driver dating back to April 2008, and Claude developed a patch that EDK II maintainers merged on October 15. The post covers the vulnerability overview, implications for modern security audits, and coordination on the disclosure. |

---

## New on OpenRouter

| Listed | Model | Context | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-02 | [Z.ai: GLM 5.4](https://openrouter.ai/z-ai/glm-5.4) `z-ai/glm-5.4` | 1M | Z.ai's GLM-5.4 is a model with native vision capabilities for reasoning and generalized coding, built on Z.ai's first Loop Transformer architecture. |
| 2026-12-01 | [Amazon Ergo](https://openrouter.ai/amazon/ergo-1.0) `amazon/ergo-1.0` | 1M | Amazon Ergo is an open-weight agentic reasoning model built for enterprise agent and software development work, a mixture-of-experts transformer with 1.1T total and 55B active parameters. |
| 2026-12-01 | [ScaleDown: Toolcall (free)](https://openrouter.ai/scaledown/toolcall:free) `scaledown/toolcall:free` | 1M | Toolcall is a Constrained Decoding Model (`CDM`) from ScaleDown that is constrained to the tools you supply, so it never generates text or content and only returns the tool call. |
| 2026-11-30 | [Google: Gemini Hydrogen Latest](https://openrouter.ai/~google/gemini-hydrogen-latest) `~google/gemini-hydrogen-latest` | 1M | This model always redirects to the latest model in the Gemini Hydrogen family. |
| 2026-11-30 | [Google: Gemini Carbon Latest](https://openrouter.ai/~google/gemini-carbon-latest) `~google/gemini-carbon-latest` | 1M | This model always redirects to the latest model in the Gemini Carbon family. |
| 2026-11-30 | [Google: Gemini Neon Latest](https://openrouter.ai/~google/gemini-neon-latest) `~google/gemini-neon-latest` | 1M | This model always redirects to the latest model in the Gemini Neon family. |

---

Nothing new from OpenRouter's stealth models today.

---

## Spotted

| Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- |
| [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/) | Hacker News | [807 points, 439 comments](https://news.ycombinator.com/item?id=50707834) | The Cryptography Incident Review Group issued a statement assessing Anthropic's findings on lattice cryptography. |
| [CrowdGPT – A Collaboratively Trained AI](https://www.crowdgpt.net/) | Hacker News | [595 points, 241 comments](https://news.ycombinator.com/item?id=50705136) | — |
| [Cryptanalytic result from Anthropic: paper title leaked](https://scottaaronson.blog/?p=10405) | Hacker News | [559 points, 775 comments](https://news.ycombinator.com/item?id=50701252) | Anthropic is reportedly about to release a paper titled "Quasi-Polynomial Quantum Algorithms for Integral Lattices and Module Lattices of Small Rank Over Power-of-Two Cy..." according to a leaked title. |
| [Hetzner Inference API](https://www.hetzner.com/ai/inference-api/) | Hacker News | [556 points, 190 comments](https://news.ycombinator.com/item?id=50712416) | Hetzner offers an OpenAI-compatible API hosted in the EU for running open models like GLM, Kolibri, and BGE M3 with transparent per-token pricing. |
| [Anthropic suspended us in the busiest week of the year](https://weli.dev/blog/anthropic-suspended-us-in-the-most-critical-time-of-the-year/) | Hacker News | [496 points, 363 comments](https://news.ycombinator.com/item?id=50716345) | — |
| [Claude 5-minute prompt cache vs GPT 30-minute cache: the cost of pauses](https://www.requesty.ai/blog/claude-5-minute-prompt-cache) | Hacker News | [453 points, 201 comments](https://news.ycombinator.com/item?id=50717029) | Across 30 days of coding-agent traffic, Claude lost 15.2% of its bill to 5-30 minute pauses while GPT lost 0.8%, according to Requesty.ai. |
| [Found a six-month-old AGI whitepaper sitting in my drafts today](https://dev.to/startupcafe/found-a-six-month-old-agi-whitepaper-sitting-in-my-drafts-today-4fep) | Dev.to | [29 reactions, 2 comments](https://dev.to/startupcafe/found-a-six-month-old-agi-whitepaper-sitting-in-my-drafts-today-4fep) | The author found a six-month-old AGI whitepaper in their drafts and plans a deep dive. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*