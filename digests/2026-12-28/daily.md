# Daily Diff 2026-12-28

> 🚨 [Anthropic engineer confirms putting a trojan in Claude Desktop](https://twitter.com/addyosmani/status/2137276318526148657) · twitter.com · 2026-12-28

## AI

An issue reports that [Codex Cloud](https://github.com/openai/codex/issues/71248) cannot resume an existing workspace after the exec-server WebSocket returns HTTP 502. Health reporting still showed running and connected as the task environment went offline, the issue says, and once startup fails the terminal reports the selected environment unavailable.

Google DeepMind says it is updating its Generative AI Prohibited Use Policy to explicitly prohibit using its models to reduce the security of widely used cryptography. The company says the update follows discussions with defenders and U.S. government engagement and aligns with existing restrictions on cyberattacks and CBRN misuse. ([Google DeepMind](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/))

A published report highlights Nvidia's [Nemotron Dory2.0 4B](https://huggingface.co/nvidia/NVIDIA-Nemotron-Labs-Dory2.0-4B-GGUF), a 4B-parameter text-generation model on Hugging Face, and describes the looped 4B model as competitive with Gemma 4 26B and Qwen 3.6 35B.

[Oh My Pi v19.8.15](https://github.com/can1357/oh-my-pi/releases/tag/v19.8.15) removes the `ANTHROPIC_OAUTH_GRANT_TTL_MS` export and directs callers to `authPolicyFor("anthropic")?.grantTtlMs` from `@oh-my-pi/pi-catalog/compat/auth`. The release also fixes the auth gateway to honor structured output formats across compatible upstreams and return HTTP 400 instead of free text when an upstream cannot honor them.

## Coming up

**1 January:** [Lakewatch Explorations](https://learn.microsoft.com/azure/databricks/release-notes/lakewatch#lakewatch-explorations).

**4 January:** [Data Quality and Utility Label (EHDS)](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/18853_en).
