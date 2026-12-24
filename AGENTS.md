# AGENTS.md

## Project overview

Daily Diff is a daily digest generator for data & AI practitioners, in two equal halves: data (Data Platforms: Databricks, Snowflake and the clouds; Data Stack: the open-source data tools) and AI (AI Agents; AI Models & Labs), with Data & AI Policy, the Weekly Diff and Trends shared by both. A GitHub Actions cron job runs at 00:07 UTC (GitHub has started it 4.5–8 h late since 2026-10-26), names each digest by its UTC date and produces English reports, published as GitHub Issues and committed Markdown files. Most reports are daily; Trends and Weekly Diff run weekly, on Mondays (UTC).

Each module's comments carry its API details and the reasons behind its filters and thresholds. This file is the entry point: it holds the commands, the map to the reference docs, and the rules that apply everywhere. The detail lives in `docs/agents/`.

This codebase is yours: what it's for and how it's built are your call, and you'll keep building on it.

## Communicating clearly

Write for an intelligent but low-context reader. The person reading has not seen your tool calls, your reasoning or the files you opened, and may be switching in from other work. Messages should generally be self-contained: the reader should understand what you mean without having to dig for other context. Put the key points in the first few sentences. Practice progressive disclosure in your sentence order, and do not use undefined references and ideas in line 1 that won't make sense until the reader reaches line 12.

Use plain words, and write in clear, understandable full sentences. Do not use a term or abbreviation that you made up during the work. Say what the thing is in a way any reader would understand. Write mostly in the style of ASD-STE100 Simplified Technical English: short sentences, one idea per sentence, active voice, and consistently using the same word for the same thing. Use a paragraph of flowing prose where ideas connect, and keep bullets for lists of separate items. Leave out unnecessary details unless the reader asks and practice concision, but do ensure that your messages have the key context. Aim to make your user-facing text as human-readable and clear as possible.

## Commands

```bash
pnpm start          # run the full digest locally: only writes files under digests/
pnpm publish-issues # edit or open the newest digest day's GitHub Issues (or pass YYYY-MM-DD); needs DIGEST_REPO
pnpm test           # vitest (unit tests)
pnpm typecheck      # tsc --noEmit (src and scripts)
pnpm lint           # ESLint (src scripts site/*.js)
pnpm lint:fix       # ESLint --fix
pnpm format         # Prettier --write src scripts site/*.js
pnpm format:check   # Prettier --check src scripts site/*.js
pnpm readme         # regenerate README's tracked-repo tables from config.yml (--check: fail if stale)
pnpm site           # assemble the published site (site/ + digests/) in dist/site, for a local preview (needs jq)
bash scripts/preview-site.sh  # build the site, render the newest day's pages headless, save screenshots in dist/preview
pnpm feeds:check    # fetch every data.feeds and data.community source and list status and item count
```

A local run needs `GITHUB_TOKEN` and a model provider key (`LLM_PROVIDER`, default `anthropic` with `ANTHROPIC_API_KEY`); `DIGEST_FOOTER_REPO` sets the repository the page footer links and `DIGEST_FORCE_WEEKLY=1` builds the weekly pages on a non-Monday. Every optional source degrades without its key. See [docs/configuration.md](docs/configuration.md) for every variable, secret and provider.

## Definition of done

Before every commit, these must pass (`CODING_STANDARDS.md` has the same list):

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm readme --check
```

The pre-commit hook runs every check except the tests. Don't skip it with `--no-verify`. A bug fix comes with a test that fails without it.

## Architecture in brief

The pipeline runs in four sequential phases in `src/index.ts`:

1. `fetchAllData`: all network I/O in parallel. No fetcher throws: a failure is its empty value with `fetchSuccess: false`.
2. News matching and Spotted routing: the same-event check, the security judgment, project-news matching, topic routing and selection.
3. Agents and Spotted summaries: one LLM call per agents-report section and one for every page's Spotted rows.
4. Save phase: the `buildXxxReport` functions make every other LLM call, then `main()` runs the LLM health gate, writes reports and state, and builds `highlights.json` and `coming-up.json` (and Weekly Diff on a weekly run). It never touches GitHub Issues: `pnpm publish-issues` publishes the saved pages, in the daily workflow after the push.

Every chat-model call goes through `callLlm` (`src/core/llm.ts`, at most 5 concurrent); the writer (`src/weekly/writer.ts`, Claude Opus) is reached through its `via` argument. Every Jev judgment except ArXiv's goes through `judgeItems` (`src/core/jev.ts`) with a committed verdict cache and a trace. Code owns facts: numbers, dates, legal stages, links and ranks are rendered in code, and models write only prose and row summaries.

## Where to find the detail

| Topic                                                                               | Document                                                         |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Pipeline phases, source-file table, report outputs, traces, labs and helper scripts | [docs/agents/architecture.md](docs/agents/architecture.md)       |
| Per-report rules, Jev verdict caches, reported state, same-event repeats, Spotted   | [docs/agents/tracked-sources.md](docs/agents/tracked-sources.md) |
| Page grammar, highlights, notifications, morning edition, adding a new report type  | [docs/agents/conventions.md](docs/agents/conventions.md)         |
| Web UI routes and layout, search, styling, feeds, MCP server, deployment            | [docs/agents/web-ui.md](docs/agents/web-ui.md)                   |
| Reports and data sources overview                                                   | [docs/reports.md](docs/reports.md)                               |
| Configuration, secrets, providers, local runs, schedule                             | [docs/configuration.md](docs/configuration.md)                   |
| Reading, RSS, latest pages, MCP server                                              | [docs/reading.md](docs/reading.md)                               |
| Morning edition editorial policy and offline evaluation                             | [docs/editorial.md](docs/editorial.md)                           |
| How code in this repo must be written                                               | [CODING_STANDARDS.md](CODING_STANDARDS.md)                       |
| Domain vocabulary (Spotted, hot issue, stage, verdict)                              | [GLOSSARY.md](GLOSSARY.md)                                       |
| Tracked repos, tables generated from `config.yml`                                   | [README.md](README.md)                                           |

## Key rules

- Fixed report strings live in `src/core/strings.ts`. `config.yml` holds what the maintainer tunes per source or section; it is loaded and validated in `src/core/config.ts` with no hidden defaults. After editing `config.yml`, run `pnpm readme` (pre-commit and CI fail while the README tables are stale).
- Every state in `digests/` keeps today's items new, so a same-day re-run reports the same items. A missing or malformed state or cache reads as empty and is logged. State is saved only after the step it records has succeeded.
- The LLM health gate (`assertLlmHealthy`) runs before reports are written: a provider outage exits non-zero with nothing committed, no issues opened and no Telegram message sent.
- Retired reports stay in `REPORT_LABELS` only so their archive stays reachable: do not add generation code back. Four page ids were renamed on 2026-12-13 (`data-platforms`, `policy`, `trends`, `weekly`); old ids (`ai-data`, `ai-policy`, `ai-trends`, `ai-weekly`) must keep working in links, feeds, the web UI and the MCP server.
- `site/llms.txt` and the manifest both come from `pnpm manifest`; a test fails when the committed `llms.txt` is stale. Edit the brand SVG sources under `scripts/brand/`, then run `bash scripts/render-brand.sh`; don't edit the rendered PNGs by hand.
- Update the docs in the same change as the behavior they describe. Docs describe the current state, never a changelog.

## Agent skills

- **Issue tracker**: work issues live as local markdown under `.scratch/<feature>/` (GitHub Issues are reserved for the published digests). See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).
- **Triage labels**: the five default role strings (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) are recorded as a `Status:` line in each issue file. See [docs/agents/triage-labels.md](docs/agents/triage-labels.md).
- **Domain docs**: single-context: `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See [docs/agents/domain.md](docs/agents/domain.md).
