# Architecture and pipeline

How the digest is built. Per-report rules and state live in [tracked-sources.md](tracked-sources.md).

## Pipeline

`src/index.ts` runs four phases:

1. **`fetchAllData`**: all network I/O in parallel. No fetcher throws; a failure is its empty value with `fetchSuccess: false`. Weekly-only fetches (OpenRouter apps and rankings, npm, Hugging Face, the trending topic search and ranking, `composeTrendingReport`) are gated on `isWeeklyRun`.
2. **Matching and routing**: the same-event check over Tracked lines (`dropLineRepeats`), story repeat filtering (`dropShownRepeats`), the security judgment (`judgeSecurityStories`), community feed and about judgments, `matchProjectNews`, same-day news repeats, topic routing, Spotted selection and same-day repeats, and `attachAlso` for the "also on" links.
3. **Summaries**: one LLM call per agents-report section and one for every page's Spotted rows (and Trends' Most discussed rows on a weekly run), before the page builders so Highlights calls see them.
4. **Save phase**: the `buildXxxReport` builders in `src/reports/pages.ts` make the other LLM calls (row summaries, then Highlights/prose) and return `SavedReport`s. Then the LLM health gate runs, Weekly Diff is written on a weekly run, report bars are added, reports and state are written, and `highlights.json` and `coming-up.json` are generated. The pipeline never touches GitHub Issues: `pnpm publish-issues` (`src/cli/publish-issues.ts`) publishes the saved pages, in the daily workflow after the push.

Every chat-model call goes through `callLlm` (`src/core/llm.ts`, at most 5 concurrent). Its `via` argument targets another provider for the weekly writer (`src/weekly/writer.ts`, Claude Opus). Jev judgments except ArXiv's go through `judgeItems` (`src/core/jev.ts`) with a committed verdict cache and trace.

## Source files

`src/` is grouped by area with the area prefix dropped inside its folder (`policy/relevance.ts`). Tests mirror `src/` under `src/__tests__/`; fixtures live in `src/__tests__/fixtures/`.

| Path                                            | Responsibility                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/index.ts`                                  | Pipeline phases and `main()`                                                                               |
| `src/core/strings.ts`                           | Fixed report strings: `REPORTS`, `REPORT_LABELS`, `WEEKLY_REPORT_IDS`, headings, messages, `PROSE_COLUMNS` |
| `src/core/config.ts`                            | Loads and validates `config.yml` into `RadarConfig`; throws on missing data                                |
| `src/core/github.ts`                            | GitHub API (`githubGet`), releases, star history, issue creation and closing, label colors                 |
| `src/core/hot-issues.ts`                        | Hot-issue listing, gain counting, selection, fix status, state and snapshot                                |
| `src/core/llm.ts`                               | `callLlm` (limiter, retries), token budgets, LLM health gate, `saveFile`                                   |
| `src/core/clock.ts` / `recording.ts`            | Run clock and network recording/replay                                                                     |
| `src/core/date.ts`                              | UTC dates and `isWeeklyRun`                                                                                |
| `src/core/http.ts`                              | `fetchOk` (User-Agent, timeout, retry) and `apiKeyFor`                                                     |
| `src/core/regex.ts`                             | `escapeRegex`, `dropInvisible`                                                                             |
| `src/core/lines.ts`                             | Same-event `Line` model, similarity prefilter, shown-lines log                                             |
| `src/core/shown-releases.ts`                    | Releases state (`withoutShownReleases`)                                                                    |
| `src/core/rss.ts`                               | RSS 2.0 and Atom parsing, 7-day news age limit                                                             |
| `src/core/jev.ts`                               | Jev client and `judgeItems`, the cached judgment layer                                                     |
| `src/core/report-state.ts`                      | `ReportedState`: shown items, stages, deadlines                                                            |
| `src/core/new-items.ts`                         | `collectNewItems` and the `planWrites`/`commitWrites` save protocol                                        |
| `src/reports/prompts.ts` / `prompts-pages.ts`   | Repo-section and page prompts                                                                              |
| `src/reports/markdown.ts`                       | Markdown assembly and code-rendered tables                                                                 |
| `src/reports/summarized-table.ts`               | LLM row summaries, `N: text` parsing, cleanup helpers                                                      |
| `src/reports/pages.ts`                          | Page builders (`buildXxxReport`)                                                                           |
| `src/reports/project-news.ts` / `news-about.ts` | News matching and Jev about-project verdicts                                                               |
| `src/reports/coming-up.ts`                      | `coming-up.json`                                                                                           |
| `src/reports/day-lines.ts`                      | Tracked lines, `applyLineCheck`, `attachAlso`                                                              |
| `src/sources/`                                  | Single-file fetchers: HN, ArXiv, lab posts, Hugging Face, Dev.to, Lobste.rs, OpenRouter                    |
| `src/spotted/`                                  | Spotted pool and log, topic routing, same-event checks                                                     |
| `src/trending/`                                 | Trending scrape, search, ranking, classification, matching, research state                                 |
| `src/weekly/`                                   | Weekly Diff source, saved days, writer                                                                     |
| `src/security/`                                 | Security story judgment and banner lines                                                                   |
| `src/policy/`                                   | Data & AI Policy fetch, sources, relevance, deadlines                                                      |
| `src/data/`                                     | Vendor feeds, Snowflake/BigQuery adapters, data relevance, community feeds                                 |
| `src/providers/`                                | `LlmProvider` implementations and factory                                                                  |
| `src/cli/`                                      | `publish-issues`, `notify`, `close-stale`, `manifest`, `readme`, `check-feeds`                             |

## Report outputs

Files written to `digests/YYYY-MM-DD/`:

| File                     | Label        | Notes                                                                                                                                                                                       |
| ------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai-agents.md`           | `agents`     | Daily, always written: Highlights, the `agents` and `agent_tooling` sections, Spotted                                                                                                       |
| `ai-models.md`           | `models`     | Daily: Highlights, lab announcements, New on OpenRouter, stealth models, Spotted; skipped without one of those                                                                              |
| `policy.md`              | `policy`     | Daily, skipped when no new item is kept: Highlights, one section per jurisdiction, News & commentary, Coming up                                                                             |
| `data-platforms.md`      | `data`       | Data Platforms; skipped when `hasDataNews` is false                                                                                                                                         |
| `data-stack.md`          | `data-stack` | Data Stack; skipped when `hasDataNews` is false                                                                                                                                             |
| `trends.md`              | `trends`     | Weekly: Highlights, Agents & coding tools, Data tools, Models, Research, Most discussed, Signals; kept under GitHub's 64 KB issue limit                                                     |
| `weekly.md`              | `weekly`     | Weekly, Weekly Diff: one 700–1000 word article, interpretation in italics; no tables or Highlights; skipped without `ANTHROPIC_API_KEY`, a shown item, a working writer or a buildable week |
| `highlights.json`        | —            | Code-built: each published page's first 2 Highlights as plain text, plus the day's security banner lines under `banner`                                                                     |
| `highlight-entries.json` | —            | Code-built: each Highlight's text mapped to the entry anchor its Highlights call numbered; not rebuilt by `regen-highlights.ts`                                                             |
| `talked-about.json`      | —            | Code-built: the day's best stories routed to `policy` or `other`/below the Spotted bar, for the Overview's Policy talk and Also talked about lists                                          |
| `coming-up.json`         | —            | Code-built: dated items of the next 30 days from every page's state; written even when pages are skipped                                                                                    |
| `candidates.json`        | —            | Code-built: every fetched item (shown or not) for the nightly review; not a report                                                                                                          |

Each Jev judgment writes a trace (`arxiv-`, `policy-`, `data-`, `community-`, `data-stack-community-`, `trending-`, `spotted-`, `security-`, `about-`, `same-event-trace.json`): per item its answers and decision. Traces record `sources` counts (`fetched` null = failed), `rendered` and `rank` or a `dropped_reason` (`threshold`, `cap`, `routing`, `repeat`, `unpublished`). Policy and data traces are saved before a skip or failed LLM call; ArXiv's `rendered` means kept for the research state. The security trace records `flagged`, `banner`, `confirmed`, answers, placement and `shown`; the same-event trace records each drop or Tracked line by step (`same_item`, `tracked`, `earlier_days`, `news`, `same_day`, `banner`, `discussed`, `discussion`) with its best match in `of`. `llm-trace.json` records each call's `label`, `outcome`, `chars`, model, tokens and cost; `reportLlmUsage` logs usage per model and puts it on the run page.

A weekly run: `WEEKLY_REPORT_WEEKDAY` (Monday, UTC) or `DIGEST_FORCE_WEEKLY=1`. The week starts after the previous weekly run (`weekSince`): 7 days back, or the newest earlier Trends page after a missed Monday, capped at `MAX_WEEK_DAYS` (14). Research, Most discussed and Weekly Diff read that week; live sources are 7-day figures.

## Labs and helper scripts

- `pnpm tsx scripts/replay.ts <YYYY-MM-DD> [--recording <file>] [--live-jev] [--publish [--push] [--notify]]`: rebuilds a recorded day in a temporary worktree; outputs under `.scratch/replay/<date>/`.
- `pnpm tsx scripts/regen-highlights.ts [YYYY-MM-DD] [--notify]`: rebuilds a day's `highlights.json` without an LLM call.
- `node --env-file=.env --import tsx scripts/trends-prose.ts <YYYY-MM-DD>... [--facts] [--out <folder>]`: writes a published Trends page's Highlights and Signals again with today's prompt, facts and news, beside the published ones, under `dist/trends-prose/`; the page is not changed. `--facts` prints the facts and news blocks without an LLM call. `--fill-state` calls no model either: it adds the pages' star gains and model tokens to `digests/trending-state.json` for a date that has none.
- `pnpm tsx scripts/rejudge-research.ts [YYYY-MM-DD] [--dry-run]`: re-scores saved research entries with Jev's ArXiv questions.
- `.scratch/weekly-diff/article.ts`: Weekly Diff lab; output under `.scratch/weekly-diff/<date>/`.
- `scripts/jev-lab.ts`: Data & AI Policy Jev lab; output under `.scratch/ai-policy/lab/`.
- `scripts/same-event-lab.ts <from> <to>`: replays the same-event check over published days.
- `scripts/model-compare.ts <capture folders>`: blind-compares production prompts with a candidate model.
- Lab scripts write under `.scratch/`, never under `digests/`; usage details are in their headers.
