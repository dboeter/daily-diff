# Daily Diff 2026-12-22

> 🚨 [4k malicious agent skills on skills.sh deliver a Windows infostealer](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) · research.jfrog.com · 2026-12-21
>
> 🚨 [Cursor, Antigravity and Positron vulnerable to zero-click RCE on folder open](https://pluto.security/blog/ai-ides-zero-click-rce/) · pluto.security · 2026-12-21

## Needs attention

[MLflow v3.19.0](https://github.com/mlflow/mlflow/releases/tag/v3.19.0) requires Python 3.11 or newer and includes breaking changes across authorization, credentials, execution and API behavior, including workspace visibility, version-tier `DENY` grants, AI Gateway secrets, ADLS URIs, model-code execution, scoring errors, JSON payloads and OTLP batch limits.

## Data

Native SQL Server vector support is generally available in both the Python and Node.js drivers. The [mssql-python](https://azure.microsoft.com/updates?id=583697) 1.20.0 driver supports float32 and float16 vectors, bulk copy and Arrow so Python applications can read and write embeddings without JSON strings. The [tedious](https://azure.microsoft.com/updates?id=583702) driver for Node.js supports vector parameters and columns natively.

## AI

[Claude Code](https://github.com/anthropics/claude-code/releases/tag/v2.1.354) v2.1.354–v2.1.355 makes Claude Opus 5.6 and Claude Sonnet 5.6 the default Opus and Sonnet models on most plans and providers, with 1M context. It changes the default Opus to one that requires data retention unless the organization is confirmed for zero data retention with it. [Pi](https://github.com/earendil-works/pi/releases/tag/v1.11.0) v1.11.0 adds both models on the `anthropic` provider. OpenRouter lists [Claude Opus 5.6](https://openrouter.ai/anthropic/claude-opus-5.6), succeeding Claude Opus 5.5 at the same price, and [Claude Sonnet 5.6](https://openrouter.ai/anthropic/claude-sonnet-5.6), succeeding Claude Sonnet 5.5 at the same per-token price.

A [Pluto Security report](https://pluto.security/blog/ai-ides-zero-click-rce/) says opening a folder in Cursor, Antigravity or Positron can run attacker code in a zero-click RCE. The report says VS Code fixed the flaw a month earlier but these forks never pulled in the fix.

Kimi says its [K3.2 Flash](https://www.kimi.ai/blog/kimi-k3-2-flash) is its first Flash model for everyday work, with a 1M context window and native image and video input.

A [JFrog Security Research report](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/) says more than 8,000 fake agent skills were pushed to the top of skills.sh’s Hot list using inflated install counts. It says each skill directs a coding agent to run a script that drops a Windows infostealer.

## Coming up

**22 December:** [Common incident reporting templates under the NIS2 Directive](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/19595_en).
