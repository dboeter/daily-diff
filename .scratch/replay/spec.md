# Replay a digest day

Status: resolved

Built 2026-11-21 (branch `feat/replay-recorder`): recorder, clock, script and both workflows. The first CI recording was read back on 2026-12-11, and the replay workflow was dispatched on 2026-12-13 (below).

## Goal

Rebuild a past day's pages with the current code from that day's own network responses, without fetching anything again. Use case: a fix lands (2026-11-20: no hot-issue counts, a higher hot-issue bar) and the day it was meant for should show it.

A replay can only rebuild a day whose run was recorded. Days before the recorder ships (2026-11-20 included) cannot be replayed.

## Why record at `fetch`, not the fetched data

Selection runs inside the fetchers: `fetchHotIssues` returns `selectHotIssues`' result, `fetchProject` drops prereleases, `fetchHnData` applies the Spotted pool filter. A capture of `fetchAllData`'s return value would replay those old decisions, so a change like the new hot-issue bar would not show. Every network call, the GitHub, feed, Jev and both LLM SDKs' calls, goes through Node's global `fetch` (`fetchOk`, `githubGet`, the raw `fetch` calls in `src/sources/`, `src/core/jev.ts`). One wrapper there records every response, and on replay it serves them, so all code from the first fetcher on runs again.

## Design

1. **Recorder** (`src/core/recording.ts`). With `DIGEST_RECORD=<file>`, wrap `globalThis.fetch` once at startup. Per request, store the key (method, URL with secrets redacted, a hash of the body) and the response (status, the headers the code reads: `content-type`, `retry-after`, the `x-ratelimit-*` headers `rateLimitNote` logs, and the body text; a body that failed partway keeps its bytes and the failure, which a replay repeats; a request that failed before any response, such as a timeout, keeps its error, status 0, which a replay throws again). A key holds a list of responses in order, because retries repeat a URL. The LLM hosts are not recorded: their prompts are already in the `llm-prompts` artifact. The GitHub issue and label writes (`createGitHubIssue`, labels) are never recorded. The file header holds the run's start time, `GITHUB_SHA` (a local run: the checked-out commit) and the run's date (the UTC date since 2026-12-06, the CST date before), which a replay builds as its day. Written gzipped.
2. **Secrets**: the repo is public, so anyone signed in can download its artifacts. Store no request headers. Check every keyed source (api.data.gov, Open States, AgentMail, Jev, OpenRouter, GitHub) for a key in the URL or body, and redact it from the key before hashing. AgentMail is not recorded at all (its mail is the maintainer's inbox), nor the Commission redirect links taken from it (`/redirection/item/`, may carry a subscriber id): on a replay the Commission mail source fails, an expected miss.
3. **Clock**: one `nowMs()` (`src/core/clock.ts`), pinned by `main()` at start in every mode (a live run too, so its `since=` values are the header's instant), to the header's start time on replay, used at every unpinned site: `src/sources/arxiv.ts:485`, `labs.ts:391`, `lobsters.ts:120`, `openrouter.ts` defaults, `fetchWeeklyStarGain` (`src/core/github.ts:289`), `src/trending/compose.ts:375`, `src/reports/markdown.ts:626/636`, `src/reports/pages.ts:603`, `src/index.ts:385`. Without it, the `since=` parameters change and no key matches.
4. **Replay** (`scripts/replay.ts <YYYY-MM-DD>`):
   - Download the day's recording (artifact `digest-recording-<date>-<run id>`, the newest unexpired one of the date).
   - Make a git worktree of the current code, and replace its whole `digests/` with the recording's `GITHUB_SHA`'s (states, verdict caches, and no later day folders), so the run starts from the state that day's run started from.
   - Run `main()` with `DIGEST_REPLAY=<file>`: the wrapper serves recorded responses. A miss on a non-LLM host fails as a network error, so the fetcher returns its empty value, and is logged. A recorded Jev answer is always served; a Jev miss goes to the keyword fallback unless `--live-jev` is given, which asks it live (credits: a replay spike emptied them on 2026-11-11). LLM calls go live.
   - Write nothing outside the worktree, open no issues, send no message.
5. **Output**: the replayed day folder in `.scratch/replay/<date>/`, with a diff against the published files. `--publish` replaces `digests/<date>/` with the replayed folder (reports, JSON files and traces stay consistent), regenerates the manifest, and edits the bodies of that day's existing issues (no new issues). Allowed only for the latest digest day: later days' states (hot issues shown once ever, the Spotted log) were built from the original pages, so a republished older day can repeat or lose items. `--push` (needs `--publish`) commits the day folder and the site files and pushes them before any issue is edited, so a failed push never leaves the issues ahead of `main`. `--notify` (needs `--publish`) then runs `pnpm notify`.
6. **Workflow**: the daily workflow sets `DIGEST_RECORD` and uploads the file as an artifact next to `llm-prompts-<run id>`, named by the recording's own date, kept 90 days (GitHub's maximum; the maintainer's choice, 2026-11-20).
7. **Replay workflow** (`.github/workflows/replay-digest.yml`, the maintainer's choice, 2026-11-20): `workflow_dispatch` with inputs `date` (required), `publish` and `notify` (both default false) and `live_jev` (default false). It runs `scripts/replay.ts` with the same flags, so the script stays the one implementation and the workflow adds no logic of its own.
   - `concurrency: daily-digest` (the daily workflow's group, queued, not cancelled; GitHub keeps one pending run per group, so a run queued behind a pending one cancels it), so a replay never overlaps a daily run that moves the same state files.
   - Without `publish`: it uploads the replayed folder and the diff as an artifact (`replay-<date>-<run id>`) and writes the diff's summary to `$GITHUB_STEP_SUMMARY`. Nothing is committed.
   - With `publish`: the script's latest-day check applies. The script (`--publish --push`) commits only `digests/<date>/` (message `replay: <date>`) and the site files, pushes, edits that day's issues, notifies with `notify`, and the workflow starts `deploy-site.yml`, as the daily workflow does, since a push made with `GITHUB_TOKEN` starts no workflow. It never commits the state files from the worktree.
   - Permissions: `contents: write`, `issues: write`, `actions: write` (download the recording from the daily run, start the deploy). Secrets: the daily workflow's LLM settings (a test fails when the two workflows' differ); `TYPESAFE_API_KEY` only when `live_jev` is set.

## The first CI recording (checked 2026-12-11)

- **Size.** 2026-12-06: 11.5 MB gzipped (11,498,792 bytes; 700 responses, 164 of them Jev answers). 2026-12-08: 10.5 MB, 2026-12-09: 9.3 MB, 2026-12-10: 9.4 MB. 90 days at about 11 MB is about 1 GB of artifacts.
- **Secrets.** No key or token in the 2026-12-06 recording: the keyed sources (Congress.gov, Regulations.gov, Open States, Jev) send their key in a header, which is never stored, and a scan for the local key values and the GitHub, OpenRouter and Anthropic token prefixes finds none. The workflow's secret net deleted the 2026-12-11 recording: it also checked `ANTHROPIC_BASE_URL` (set 2026-12-10), an endpoint that GitHub issue bodies quote (`https://api.anthropic.com` is in 4 responses of 2026-12-06). It checks credentials only since.
- **Replay with unchanged code** (a worktree at the recorded commit `63456f7`, no live Jev, LLM calls on Anthropic): every recorded Jev question was answered from the recording. Two misses, both explained: the AgentMail inbox (never recorded, by design) and Have your say's `text=artificial intelligence` search, which timed out on CI (`TimeoutError` at 07:15:17Z) and was not recorded because no response came. The recorder now keeps such failures, so later recordings replay them without a miss.
- **Against the published day.** `about-`, `arxiv-`, `community-`, `data-`, `security-` and `spotted-trace.json`, `coming-up.json` and `talked-about.json` are byte-identical. `candidates.json` and `policy-trace.json` lack only the 16 Commission mail items (`news-redirect` links), which come from AgentMail; the pages, `highlights.json` and `llm-trace.json` differ in LLM prose only, written by another model.
- **First recording after both fixes, 2026-12-12** (replayed at its commit `4a9aa1d`, no live Jev, LLM calls on Anthropic; checked 2026-12-13). The secret net let 2026-12-12 and 2026-12-13 through. The only source miss is the AgentMail inbox. It causes 13 same-event Jev misses: each of those questions lists the day's two Commission mail items among the lines it is compared with, so without the mail it is asked in other words. The about, arxiv, community, data, data-stack-community, security and spotted traces, `coming-up.json` and `talked-about.json` are byte-identical. `candidates.json`, `policy-trace.json` and `same-event-trace.json` differ only by the 6 Commission items from the mail (2 `news-redirect`, 4 by node id; none is in a recorded response). The pages differ in LLM prose. No request failed before a response that day.
- **What a replay can match.** While the inbox is unrecorded (a privacy choice, Design 2), a day with Commission mail replays without its mail items and without the Jev answers that compare against them; the maintainer accepted this as the done-when check on 2026-12-13.
- **Replay with the code of 2026-12-11** (`72d67f0`): 18 same-event and 1 security Jev question are new, because their code changed since 2026-12-06, and they take the keyword fallback without `--live-jev`; Have your say asks the same timed-out search. A replay of an older day with much later code is expected to miss on changed Jev questions.

## The replay workflow's first runs (2026-12-13)

- **Without publish**, 2026-12-12 at `37e37b59` ([run 49169917791](https://github.com/dboeter/daily-diff/actions/runs/49169917791)): succeeded, uploaded `replay-2026-12-12-49169917791` (the day folder, the diff and the log, 243 KB) and committed nothing. 66 misses, all from code newer than the recording: the AgentMail inbox, the arXiv `cs.DB` search (added after 2026-12-12) and 64 Jev questions whose code changed.
- **With publish**, 2026-12-10 ([run 49170445801](https://github.com/dboeter/daily-diff/actions/runs/49170445801)): the Replay step failed before any commit ("--publish replays the latest digest day only (2026-12-13)"), and `main` stayed at `37e37b59`. The Deploy the site step still ran, as its condition allows, and redeployed `main` unchanged.

## Out of scope (first version)

- The weekly pages (Trends, Weekly Diff): `loadWeek` and the star history make their own GitHub calls and read the week's saved days. Add them once the daily replay works.
- Reusing the captured LLM answers for prompts that did not change. That would make a replay cheaper and change only what the code change touches. It is a good second step.

## Done when

- With unchanged code and the network blocked, a replay of a recorded day has no misses but the AgentMail inbox and the Jev questions that compare against its items (accepted 2026-12-13), and its `candidates.json` and Jev traces are byte-identical to the published ones.
- With the 2026-11-20 hot-issue changes applied to such a day, the replayed agents page shows no counts and only issues over the new bar.
- The replay workflow, dispatched without `publish` for a recorded day, uploads the replayed folder and a diff and commits nothing; with `publish` on an older day, it fails before any commit.
- The recording's size is measured on the first CI run (a local `pnpm start` spends Jev credits and moves state), so 90 days of artifacts can be checked against it.
