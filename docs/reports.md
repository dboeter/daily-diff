# Reports and sources

What each report holds, how repos are covered, where data comes from and what the archive keeps. Implementation details are in [`docs/agents/`](agents/) and terms in [`GLOSSARY.md`](../GLOSSARY.md).

## Reports

| File | Report | Cadence | Content |
| --- | --- | --- | --- |
| `data-platforms.md` | Data Platforms | daily | Action required, vendor release notes, vendor-owned repo releases for Databricks, Snowflake, Azure / Fabric, AWS & GCP, News & discussion, EU data law links |
| `data-stack.md` | Data Stack | daily | Open-source data stack releases, hot issues and news, Releases this week, News & discussion |
| `ai-agents.md` | AI Agents | daily | Releases, hot issues and news of tracked agents and agent tooling, then Spotted |
| `ai-models.md` | AI Models & Labs | daily | Anthropic, OpenAI, Google DeepMind and Meta AI posts, New on OpenRouter, stealth models, Spotted |
| `policy.md` | Data & AI Policy | daily | Data and AI legislation, regulation and guidance (EU, NL, US), News & commentary, Coming up |
| `weekly.md` | Weekly Diff | Mondays | One article on the week and what it means, interpretation in italics; written by Claude Opus |
| `trends.md` | Trends | Mondays | Data and agent GitHub tables, OpenRouter and Hugging Face models, top papers, Most discussed, Signals |

Every report except Weekly Diff opens with **Highlights**, then its tracked sections; on severe security days every page (including Weekly Diff) opens with a code-written 🚨 banner that quotes the source on who is affected and what to do. Data Platforms, Data Stack, AI Agents and AI Models & Labs add **Spotted** (community stories on their topic that are no project's news); Trends ends with **Signals**. Weekly Diff has no Highlights or tables, needs `ANTHROPIC_API_KEY`, and is skipped without it. A daily report with nothing new is skipped (AI Agents is always written). Each day also writes `highlights.json` (up to 2 highlights per report and banner lines), `coming-up.json` (next 30 days), `talked-about.json` (Policy talk and Also talked about) and `candidates.json` (all fetched items for review).

Code decides what is new and renders tables; the LLM writes prose and summaries. Relevance, topic and category judgments come from [Jev](https://typesafe.ai) (TypeSafe), falling back to keyword rules without `TYPESAFE_API_KEY`; verdicts are cached under `digests/`.

## Tracked repos

[README](../README.md#what-it-tracks) lists tracked repos, generated from `config.yml`.

Each tracked repo is covered by stable releases of the last 24h (prereleases only counted, unless the project never shipped a stable release), hot issues (open, gained 20+ comments or 10+ with a regression/security label since the previous day; at most 2, shown once without counts) and news (a community story or its own GitHub Trending entry naming it; stories naming 3+ agents are skipped, and Jev checks the story is about the project). Projects with none appear in one "Quiet today" line. No repo is added automatically; a config edit is required.

The data repos add a **Releases this week** table of stable releases from the last 7 days, each shown once. Databricks and Snowflake repos are on Data Platforms; `data_stack` repos on Data Stack.

## Data sources

| Source | Used for |
| --- | --- |
| [GitHub API](https://github.com) | Stable releases and hot issues of tracked repos |
| [GitHub Trending](https://github.com/trending) + Search API, [OpenRouter](https://openrouter.ai/apps) apps, npm registry | Trends' agent and data tables; daily Trending also feeds project news |
| [Hacker News](https://github.com/HackerNews/API), [Lobste.rs](https://lobste.rs), [Dev.to](https://dev.to) | Project news, Spotted, Trends' Most discussed |
| Anthropic, OpenAI, Google DeepMind sitemaps, [Claude changelog](https://claude.com/changelog) feed and Meta AI blog index | Lab announcements (new URL = new post) |
| [OpenRouter](https://openrouter.ai) models API and rankings, [Hugging Face](https://huggingface.co) Hub API | New and stealth models (daily); token usage and trending models (weekly) |
| [ArXiv](https://arxiv.org) API (cs.AI, cs.CL, cs.LG, cs.DB) | Daily ranked papers; weekly Research top 10 |
| EU: Commission and EDPB RSS, digital-strategy mailing via AgentMail, EUR-Lex SPARQL, European Parliament API, Have your say, Court of Justice press releases | Data & AI Policy: acts, procedures, consultations, enforcement, rulings |
| NL: Tweede Kamer OData + KOOP SRU, Internetconsultatie, AP, Rijksoverheid, RDI, Digitale Overheid RSS | Data & AI Policy: motions, letters, bills, consultations, government news |
| US: Federal Register, Regulations.gov and Congress.gov (`USA_GOV_API_KEY`), Open States (`PLURAL_API_KEY`) | Data & AI Policy: rules, notices, federal and state bills |
| Policy news RSS (`kind: news` in `config.yml`) | Data & AI Policy's News & commentary |
| Vendor release notes (`data.feeds` in `config.yml`): Azure Databricks, Microsoft Fabric, Power BI, Azure updates, AWS What's New (analytics), Snowflake release notes/behavior changes, BigQuery | Data Platforms vendor tables and Action required |
| [GitHub Advisory Database](https://github.com/advisories), for the packages in `data.advisories` | Data pages' Security advisories (high and critical) |
| Engineering blogs and newsletters (`data.community` in `config.yml`) | Data pages' project news and News & discussion |

## Archive

Every day stays under [`digests/`](../digests/) and in the web UI. Issues use report labels (`agents`, `models`, `policy`, `data`, `data-stack`, `trends`, `weekly`), and the morning edition's uses `daily`. The Data Platforms issue lists only the new dates of Action required and links the page for the rest. Each run closes earlier-day issues (Trends and Weekly Diff stay open until the next Monday), leaving issues without a digest label and pull requests alone.

On 2026-12-13 four page ids changed: `ai-data` → `data-platforms`, `ai-policy` → `policy`, `ai-trends` → `trends`, `ai-weekly` → `weekly`. Earlier days keep old file names and JSON keys; old links, feeds and MCP report types still reach the pages.

Older days also hold reports retired or merged in October 2026 (`ai-cli`, `ai-ph`, `ai-infra`, `ai-community`, `ai-hn`, `ai-web`, `ai-trending`, `ai-hf`, `ai-arxiv`) and earlier weekly/monthly rollups.
