# AI Models & Labs 2026-12-19

[⬛ Overview](https://dboeter.github.io/daily-diff/#2026-12-19) · [🟨 Data Platforms](https://dboeter.github.io/daily-diff/#2026-12-19/data-platforms) · [🟡 Data Stack](https://dboeter.github.io/daily-diff/#2026-12-19/data-stack) · [🟪 AI Agents](https://dboeter.github.io/daily-diff/#2026-12-19/ai-agents) · **🟦 AI Models & Labs** · [🟧 Data & AI Policy](https://dboeter.github.io/daily-diff/#2026-12-19/policy)

> Lab posts: 7 | New models: 3 | Spotted: 7 | Generated: 2026-12-19 04:56 UTC

---

## Highlights

- OpenAI's GPT-Live-1.2 brings full-duplex video to ChatGPT and the OpenAI API, allowing it to see shared video while listening and responding in real time.
- Prime Intellect's INTELLECT-4, a 284B-parameter MoE with 13B active parameters and 1M context, is now listed on OpenRouter for long-running agentic work.

---

## Lab announcements

| Date | Post | Lab | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-19 | [Market Beyond Your Means](https://openai.com/index/market-beyond-your-means/) | OpenAI | — |
| 2026-12-19 | [How We Built Intelligent Ui](https://openai.com/index/how-we-built-intelligent-ui/) | OpenAI | OpenAI explains how it built Intelligent UI in ChatGPT using a new response format, server-side compiler, client runtime, and platform-native renderers. |
| 2026-12-19 | [Human Oversight Of Ai Research](https://openai.com/index/human-oversight-of-ai-research/) | OpenAI | — |
| 2026-12-19 | [Introducing Gpt Live 1 2](https://openai.com/index/introducing-gpt-live-1-2/) | OpenAI | OpenAI is introducing GPT-Live-1.2, which brings full-duplex video to ChatGPT and the OpenAI API. It can see what you share while listening and responding to you in real time. |
| 2026-12-19 | [Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research) | Anthropic | Anthropic is expanding safeguards on the use of Claude for AI research, starting with its next Opus model by blocking research on pretraining, the first stage of building large language models. Since Claude Fable 5.2, it has also made targeted training changes for publicly released models, with both measures meant to keep them from advancing substantially beyond Claude Opus 5.5 in this area. |
| 2026-12-18 | [AI for Scientific Discovery: How Researchers Use Claude](https://www.anthropic.com/research/working-papers/2026-05) | Anthropic | A new Anthropic Institute paper studies how scientists use Claude, drawing on 207,000 research sessions and a survey of 528 scientists. It finds use varies by field and task, with Claude used more in formal sciences relative to researcher counts and for data analysis and writing, but less in health and lab-based physical sciences and for generating ideas and gathering data. |
| 2026-12-18 | [Progress on FlashProve: New features and improved efficiency](https://www.anthropic.com/research/progress-on-flashprove) | Anthropic | Anthropic released an update to FlashProve, an open-source prototype that lets providers attach cryptographic proofs that replies match their committed model without revealing weights, bringing the proofs closer to real-world use. |

---

## New on OpenRouter

| Listed | Model | Context | Summary |
| :--- | :--- | :--- | :--- |
| 2026-12-19 | [Prime Intellect: INTELLECT-4](https://openrouter.ai/prime-intellect/intellect-4) `prime-intellect/intellect-4` · also: [free](https://openrouter.ai/prime-intellect/intellect-4:free) | 1M | INTELLECT-4 is a 284B-parameter Mixture-of-Experts model from Prime Intellect, with 13B active parameters and post-training from DeepSeek-V4-Flash-Base for long-running agentic work. |
| 2026-12-18 | [Google: Gemini Helium Latest](https://openrouter.ai/~google/gemini-helium-latest) `~google/gemini-helium-latest` · also on [Hacker News](https://news.ycombinator.com/item?id=50953587) | 1M | Gemini Helium Latest always redirects to the latest model in the Gemini Helium family. |
| 2026-12-17 | [Nex AGI: Nex-IC](https://openrouter.ai/nex-agi/nex-ic) `nex-agi/nex-ic` | 262K | Nex-IC is a multimodal agentic model from Nex-AGI, built on DeepSeek-V4.1-Flash-1017 for the semiconductor industry and engineered to drive circuit simulators and EDA tools in long-horizon workflows. |

---

Nothing new from OpenRouter's stealth models today.

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-18 | [Lies, damned lies, and AI benchmarks](https://hamel.dev/blog/posts/benchmarks/) | Hacker News | [510 points, 179 comments](https://news.ycombinator.com/item?id=50948647) | The Hamel.dev article argues against choosing an AI model based on someone else's benchmark score. |
| 2026-12-18 | [Muse Glimmer 1.5](https://dev.meta.ai/models/muse-glimmer) | Hacker News | [411 points, 128 comments](https://news.ycombinator.com/item?id=50957517) | Meta calls Muse Glimmer 1.5 its strongest local open model, a 30B model with best-in-class agentic and coding performance for its size. |
| 2026-12-18 | Show HN: 107.9 tok/s on one RTX 3090 with Mistral 5 Nano (95B) ([V3sr/chonk.cpp](https://github.com/V3sr/chonk.cpp)) | Hacker News | [251 points, 82 comments](https://news.ycombinator.com/item?id=50956530) | A Show HN post reports 107.9 tokens per second for Mistral 5 Nano (95B) on a single 24 GB RTX 3090. The setup uses a CUDA MoE hot-expert cache, asynchronous PCIe prefetch, compact GDP3 and MTP-2 rollback for llama.cpp. |
| 2026-12-18 | [Using Apple's foundation models in Wolfram Language sessions](https://community.wolfram.com/t/using-apples-foundation-models-in-wolfram-language-sessions/28659) | Hacker News | [86 points, 24 comments](https://news.ycombinator.com/item?id=50951473) | A Wolfram Community post covers using Apple's foundation models in Wolfram Language sessions and offers a 509.1 KB downloadable desktop notebook. |
| 2026-12-19 | [Muse Video 2](https://dev.meta.ai/models/muse-video) | Hacker News | [76 points, 54 comments](https://news.ycombinator.com/item?id=50960160) | Meta describes Muse Video 2 as turning ideas, images and footage into completed scenes, with control over people, products, motion and sound. |
| 2026-12-15 | [Lyria 4: Evolving music generation into co-production](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/lyria-4/) | Hacker News | [131 points, 131 comments](https://news.ycombinator.com/item?id=50908817) | Google describes Lyria 4 as its best music model yet, with deep musical understanding, studio-grade sound and targeted editing. |
| 2026-12-17 | [How SynthID hides a watermark in AI text (and why it skips code)](https://dev.to/googleai/how-synthid-hides-a-watermark-in-ai-text-and-why-it-skips-code-475d) | Dev.to | [31 reactions, 8 comments](https://dev.to/googleai/how-synthid-hides-a-watermark-in-ai-text-and-why-it-skips-code-475d) | A Dev.to article explains how SynthID hides a watermark in AI text and why it skips code. The author notes that counting fingers once helped identify AI images, before models improved. |

---
*This digest is auto-generated by [Daily Diff](https://github.com/dboeter/daily-diff).*