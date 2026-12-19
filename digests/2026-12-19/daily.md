# GPT-Live-1.2 brings full-duplex video to ChatGPT and API

OpenAI says [GPT-Live-1.2](https://openai.com/index/introducing-gpt-live-1-2/) brings full-duplex video to ChatGPT and the OpenAI API. It can see what you share while listening and responding to you in real time.

## Needs attention

[Databricks Runtime 20](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#tls-10-tls-11-and-tls_rsa_-cipher-suites-will-be-disabled-in-databricks-runtime-20-and-above) and above will disable TLS 1.0, TLS 1.1 and TLS_RSA_ cipher suites, so upgrade only after confirming servers support TLS 1.2 or above and ECDHE cipher suites. JVM connections using TLS 1.0, TLS 1.1 or TLS_RSA_ will fail with javax.net.ssl.SSLHandshakeException. Adding TLS 1.0 or 1.1 to a client's protocol list does not re-enable them, and some JDBC drivers also fail if their cipher list includes a TLS_RSA_ suite.

## Data

[New Databricks apps](https://learn.microsoft.com/azure/databricks/release-notes/product/2026/december#zero-downtime-deployments-are-now-the-default-for-new-databricks-apps) use zero-downtime deployments by default and do not include pre-installed Python libraries, so teams must declare all dependencies. Existing apps can also turn on zero-downtime deployments.

## AI

Starting with its next Opus model, [Anthropic](https://www.anthropic.com/news/expanding-safeguards-ai-research) says it will block research on pretraining, the first stage of building large language models, as it expands safeguards on Claude for AI research. Since Claude Fable 5.2, Anthropic says it has also made targeted training changes for publicly released models, meant to keep them from advancing substantially beyond Claude Opus 5.5 in this area.

According to a Hacker News report, Meta calls [Muse Glimmer 1.5](https://dev.meta.ai/models/muse-glimmer) its strongest local open model, a 30B model with best-in-class agentic and coding performance for its size.

## Coming up

**21 December:** [European Electronic Health Exchange Format specifications (EHDS)](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17512_en); [Requirements for Secure Processing Environments (EHDS)](https://ec.europa.eu/info/law/better-regulation/have-your-say/initiatives/17192_en).
