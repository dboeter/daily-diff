# Report conventions

Page grammar, notifications, the morning edition and adding a report. The web UI and feeds are in [web-ui.md](web-ui.md).

## Key conventions

- Fixed report strings live in `src/core/strings.ts`. `config.yml` holds each repo section's title and subject; reports are English-only, one Markdown file and one GitHub issue per report.
- Pages use sentence-case headings and a `---` rule between `##` sections (`highlightsSection` and the weekly source rely on it). Dated tables order columns: date, linked item, source/platform, table-specific columns, then the prose column (`PROSE_COLUMNS`).
- Item lists are Markdown tables rendered in code; the LLM writes only row summaries (`src/reports/summarized-table.ts`). Backticked tokens are checked against the row's source or project block (`checkCodeTokens`): respelled identifiers take the source spelling; unknown ones lose backticks. A failed summaries call shows descriptions; a failed prose call shows `MSG.summaryFailed`, except Data & AI Policy which is then skipped.
- **Highlight links**: each Highlights call numbers entries (`numberEntries`, `src/reports/entries.ts`) as `[E3]`, ending each bullet (or policy sentence) with its entry number (`entryNumberRule`). Code maps it to the entry anchor (`entryAnchor`, an FNV-1a hash of the entry's links; `site/index.html` implements the same function). `takeEntryMarkers` strips markers before assembly and logs bullets with missing/invalid numbers. Links land in `highlight-entries.json`; the web UI links Highlights from it.
- **Page layout**: (security banner →) `## Highlights` → tracked sections → `## Spotted` (→ `## Coming up`). Highlights are 1–3 bullets (one subject each; agents/models pages in one model-written sentence; Data & AI Policy prose); code keeps the first `MAX_HIGHLIGHTS` (3) on daily pages and `highlights.json` carries the first 2. A models page without lab posts or new models has at most 2 and states no absence (`NO_MODEL_NEWS_NOTE`). Daily pages have no Signals; Signals (Trends) is the only place for trend claims. Interpretation belongs only in Weekly Diff, in italics; Trends Signals state in plain text what their figures prove. Prompts give exact `##` headings and forbid titles (`NO_TITLE_RULE`); cleanup handles titles, code links and nested headings.
- **Security banner**: on banner days every published page (Weekly Diff above its lede) opens, after the meta line's rule, with a code-written blockquote: one `🚨 [title](link) · source · date` paragraph per event (`withBanner`).
- **Meta line** (`REPORT_META.line`): `Name: n` counts with `Spotted: n` last, then `Sources:` where the list varies (Data & AI Policy, Trends, Weekly Diff), then `Generated:`. Repo-section bullets use `**Release:**` (`boldLabelColonInside`).
- Retired reports stay in `REPORT_LABELS` only for archive access; don't add generation code back. Titles stay cadence-neutral.
- Four page ids were renamed on 2026-12-13 (`OLD_REPORT_IDS`): `data-platforms`, `policy`, `trends`, `weekly`; old ids (`ai-data`, `ai-policy`, `ai-trends`, `ai-weekly`) still work through `reportFileIds`, `currentReportId`, manifest aliases, web UI routes, feeds, `latest/` and the MCP server.
- Weekly reports gate fetch and save on `isWeeklyRun` and are listed in `WEEKLY_REPORT_IDS` (Weekly Diff first).
- `callLlm` defaults to 8192 tokens; listing calls use `LLM_TOKENS_LISTING` (16384, gpt-4o's cap). Reasoning tokens count against the budget. `callLlm` retries 429s, connection failures, unavailable models and empty/cut-off answers, releasing its concurrency slot during waits. Never bypass it with direct SDK calls.
- **LLM health gate**: `assertLlmHealthy` throws when at least `LLM_MIN_SAMPLES` calls ran and at least half failed. `main()` checks after all reports are built and before writing, so an outage exits non-zero with nothing committed, no issues opened and no Telegram message sent (local runs may still change builder state). `reportLlmHealth()` notes lost calls in the step summary.
- **Providers**: the factory logs only the provider name, never keys or URLs. The scheduled run uses `deepseek-v4.1-flash` on OpenCode Go (`src/providers/opencode-go.ts`) with `OPENCODE_REASONING_EFFORT=high`; sign-in uses the job's GitHub identity token, requiring an `x-opencode-session` header. All providers and keys: see [docs/configuration.md](../../docs/configuration.md). `LLM_FALLBACK_PROVIDER` (scheduled run: the same model on OpenRouter) answers a call the run's own provider fails, and every later call once that provider is down (quota, refused key, connection, gateway error); such a call is `rerouted` in `llm-trace.json`, not lost, and the switch is a warning on the run page. The health gate aborts only when the fallback fails too. A provider without its key is left out.
- **One digest per UTC day**: workflow concurrency serializes runs; a scheduled guard skips days whose `digests/YYYY-MM-DD` exists. `workflow_dispatch` always proceeds.
- `pnpm publish-issues [YYYY-MM-DD]` edits the issue of each of the day's pages (found by label and title, today's or an old one: `reportIssueTitles`) and opens missing ones for the newest digest day only: `close-stale` keeps the issues created last, so one opened for an older day would close the current ones. A failed request fails the workflow run and skips `close-stale`, so yesterday's issues stay open; the notification and the site deploy still run. Run `pnpm publish-issues` and `pnpm close-stale` by hand to finish the day.
- `pnpm close-stale` keeps the newest open digest day's issues per retention group (daily labels together, each weekly label alone), closing older ones; retired labels are in `DIGEST_ISSUE_LABELS`. Pull requests are excluded.
- **Telegram**: retries network failures, 429s and 5xx three times; then the run is marked failed but stale issues still close and the site deploys.
- **Teams**: `pnpm notify` posts both data pages' Highlights as one card under banner lines about an AI lab or data tool/platform (`about`: `ai_lab`, `data_tool`). No data highlights and no such line means no post; an alert alone links to the Overview. Telegram shows all banner lines above the reports. Both read `highlights.json` (`bannerOf`). Delivery uses `TEAMS_WEBHOOK_URL`; unset skips silently and failures are logged.
- A new GitHub issue label gets its color in `LABEL_COLORS` (`src/core/github.ts`).

## Morning edition

After the health gate, `publishDaily` (`src/daily/edition.ts`) passes daily pages without link bars, the last two editions (or page highlights) and Coming up to `buildDaily`. The run provider makes two calls:

- The editor ranks and groups numbered entries across pages. Code checks every assignment, including verbatim action and consequence evidence from one eligible entry for Needs attention. The writer sees only assigned sources and cannot change groups, order, lead or sections.
- Code checks the draft and renders the article with source links; the security banner goes directly below the headline.
- A failed or empty edition leaves the existing highlights overview and notifications. Reruns clear all three files before writing.

Outputs: `daily.md` (overview article; manifest date marked `daily: true`; no separate feed or issue), `editorial-plan.json` (lead, approved groups, exclusions), `daily.json` (source entries, selections, drops, word count, calendar). The main RSS feed uses one article in place of the day's topic reports and keeps weekly items. See [docs/editorial.md](../../docs/editorial.md) for policy and `pnpm editorial:eval`.

## Adding a new report type

1. Add a data fetcher (never throw; return its empty value with `fetchSuccess: false`). For a repo-backed report, add its key to `SECTION_KEYS` in `src/core/config.ts` (loaded as `SectionConfig` with `title`, `subject`, `repos`), add a `<!-- tracked:<key> -->` / `<!-- /tracked:<key> -->` pair in `README.md`, and run `pnpm readme`. Other `config.yml` keys need schema entries in `RawConfig`/`RadarConfig`/`loadConfig`. Weekly reports gate on `isWeeklyRun` and go in `WEEKLY_REPORT_IDS`.
2. Add its prompt builder in `src/reports/prompts-pages.ts` (page) or `prompts.ts` (repo section).
3. Add emoji, color, name and issue label to `REPORTS`, plus one line to `REPORT_ABOUT` in `src/core/strings.ts` (unique square emoji, not green/red; cadence-neutral name).
4. Add `buildXxxReport` in `src/reports/pages.ts` returning a `SavedReport`.
5. Wire it into `fetchAllData` and the save phase in `src/index.ts`.
6. Add a `LABEL_COLORS` entry in `src/core/github.ts`.
7. When retiring: move its id and label to the archive part of `REPORT_LABELS`, add its issue label to `DIGEST_ISSUE_LABELS`, and add its id to the archive list in `mcp/src/index.ts`'s `get_report` description.
8. Update `README.md`, `docs/reports.md` and the relevant `docs/agents/` reference.
