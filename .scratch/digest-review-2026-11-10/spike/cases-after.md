# Overstatement cases after 2026-11-15: published sentence vs model input

Same method as `cases.md`. Sources: CONFIRMED verdicts in `~/daily-diff-review/reviews/<date>/verify.md` (review-* findings only; scout-* findings are all missed-story findings, so none can be an overstatement), finding text in `review-<page>.md`. Published text from `digests/<date>/ai-*.md`, inputs from `candidates.json`; one release refetched with `gh api` (marked "refetched").

Window 2026-11-16 to 2026-11-30. Reviewed days (14): 11-16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30. Not reviewed: 11-24 (no digest, flat file says "No digest for 2026-11-24 on origin/main").

Note on 11-16: the digest was regenerated after the review (commit ce81f42 replaced b52a07f). The reviewed text is in b52a07f; quotes below are from that version. All other days have one digest commit.

Definition and layers as in `cases.md`: (a) Highlight/highlights.json overstates a faithful row; (b) the row or repo bullet already overstates its input; (c) input is a bare unverified claim repeated without attribution; (d) other.

---

## 2026-11-16

### 2026-11-16-agents-3

1. Page `ai-agents`, section Highlights
2. Published (b52a07f): "- Oh My Pi v18.20.3 removes the public `isXdDevicePath` export, …, changes screenshot coordinates to displayed image pixels (opt in to CSS pixels with `css: true`), …"
3. Input (`candidates.json`, release Oh My Pi v18.20.3): "Browser viewport screenshot coordinates now use the displayed image coordinates when the screenshot is scaled for the model; pass `css: true` … to provide viewport CSS pixels explicitly."
4. Row restated (Release bullet): "Browser viewport screenshot coordinates now use displayed image coordinates when scaled; pass `css: true` …"
5. Layer (a): the bullet keeps "when scaled"; the Highlight drops the condition, so the change reads as unconditional. (The regenerated page has the same drop: "by default".)
6. Backing: 1 row, a single GitHub release.

### 2026-11-16-models-5

1. Page `ai-models`, section Highlights
2. Published (b52a07f): "- The Access to Justice benchmark evaluated 23 models on 252 simulated legal-aid conversations; no model reached the 80% threshold, indicating leading models miss critical legal details."
3. Input (`candidates.json`, HN story "New 'Access to Justice' Benchmark: Leading AI Models Miss Critical Legal Details", epyhia.com, a press-release repost): the benchmark was released by Vals AI and NextLadder Ventures; "miss critical legal details" is the headline's conclusion.
4. Row restated (Spotted): "Vals AI and NextLadder Ventures released a benchmark evaluating 23 models on 252 simulated legal-aid conversations, with no model reaching the 80% threshold."
5. Layer (a): the row attributes the benchmark to its sponsors and states only the result; the Highlight adds "indicating leading models miss critical legal details", the sponsors' headline conclusion, in the digest's own voice.
6. Backing: 1 row, a single community story (HN, press-release repost).

---

## 2026-11-17

### 2026-11-17-agents-1

1. Page `ai-agents`, section Claude Code Release bullet
2. Published: "…It also starts sessions with agent teams enabled in Code Mode, …"
3. Input (`candidates.json`, release Claude Code v2.1.326): "Added support for turning on Code Mode while agent teams are enabled; if you already turned it on, sessions with teams on now start in Code Mode"
4. n/a (repo bullet)
5. Layer (b): the release limits the behaviour to users who "already turned it on"; the bullet drops the condition, so it reads as a new default for everyone.
6. Backing: 1 row, a single GitHub release.

---

## 2026-11-18

### 2026-11-18-data-2

1. Page `ai-data`, section news table row (Snowflake on Medium)
2. Published: "The author built a proof-of-concept "agent factory" for SQL migration … to migrate the `Pagila` PostgreSQL database's views and functions to Snowflake, demonstrating an architecture that migrates logic at scale without letting an AI grade its own work."
3. Input (`candidates.json`, "Building an Agent Factory for Data Migrations: a Small Test with Snowflake"): "I built a small proof of concept (PoC)" on the Pagila sample database; scale is stated only as the architecture's goal.
4. n/a (row summary)
5. Layer (b): the row keeps "proof-of-concept" but then says it is "demonstrating an architecture that migrates logic at scale", turning a stated goal into a shown result.
6. Backing: 1 row, a single community blog post (Medium).

### 2026-11-18-data-9

1. Page `ai-data`, section Azure "Also new" line
2. Published: "… · [[Launched] Generally Available: Azure Policy support for Azure HorizonDB](https://azure.microsoft.com/updates?id=581180) · …"
3. Input (`candidates.json`, Azure update with that title): text "is now available in preview".
4. n/a
5. Layer (d): the "Also new" line is rendered in code from the title alone, so the vendor's own GA title wins over the Preview stage in the body; no model wrote it. Same mechanism as baseline 2026-11-10-data-8.
6. Backing: 1 vendor note (title and body disagree).

---

## 2026-11-20

### 2026-11-20-data-1

1. Page `ai-data`, section BigQuery table rows (two)
2. Published: "The `CREATE AI INDEX` statement creates AI indexes for natural language searches across table columns via the `AI.SEARCH` function, without manually generating embeddings or managing models." and "The validation service in the BigQuery Migration Service verifies that tables migrated … match the target tables in BigQuery across schemas, aggregate metrics, and row-level data."
3. Input (`candidates.json`, BigQuery notes of November 19): "… without manually generating embeddings or managing models. … This feature is in Preview." and "This feature is available in Preview."
4. n/a (row summaries; the link titles are cut before the stage)
5. Layer (b): both rows drop the Preview stage the note's body states, so they read as available features, next to a GA row with no label to tell them apart.
6. Backing: 2 rows, 2 vendor notes. Counted as one case (one finding).

---

## 2026-11-21

### 2026-11-21-data-6

1. Page `ai-data`, section Highlights
2. Published: "- Databricks users with ANSI mode enabled in Databricks Runtime 19 and above: starting January 15, 2027, `array_contains` with a constant empty array returns NULL …"
3. Input (`candidates.json`, "Upcoming breaking change: array_contains …"): "Starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, array_contains(arr, value) will return NULL, not false, …"
4. Row restated (Coming up / Databricks table): "…starting on or after January 15, 2027, with ANSI mode enabled …"
5. Layer (a): both rows keep "on or after"; the Highlight drops it and fixes the date.
6. Backing: 1 vendor note, rendered in 2 rows.

---

## 2026-11-22

### 2026-11-22-agents-4

1. Page `ai-agents`, section DeepSeek Harness Prerelease bullet (repeated in Highlights)
2. Published (bullet): "…is a prerelease that adds a code review page for GitHub PRs with GitLab review and merge support, …" Highlight: "- DeepSeek Harness dsh-v0.2.3-alpha.1 is a prerelease adding a code review page for GitHub PRs with GitLab review and merge support."
3. Input (`candidates.json`, release dsh-v0.2.3-alpha.1): "新增代码审阅页面，可集中查看本人相关的 GitHub PR …" / "代码审阅插件新增扩展机制，插件可添加自己的审阅视图和行注解 …；同时支持评审和合并 GitLab。" (the review page shows your GitHub PRs; separately, the review plugin gains an extension mechanism and also supports reviewing and merging GitLab.)
4. Highlight restates the bullet (above).
5. Layer (b): two separate items (the GitHub PR page; GitLab support in the review plugin) are merged into one feature, so the PR page is credited with GitLab support. The Highlight copies the merge.
6. Backing: 1 row, a single GitHub prerelease.

---

## 2026-11-25

### 2026-11-25-agents-1

1. Page `ai-agents`, section Highlights
2. Published: "- Claude Code v2.1.332 fixes a regression where `claude auth login` falsely reported "Login successful" on failure; …"
3. Input (`candidates.json`, release Claude Code v2.1.332): "Fixed `claude auth login` reporting `Login successful.` when a claude.ai login could not be saved"
4. Row restated (Release bullet): "…fixes `claude auth login`, which now exits 1 and says what to check when a claude.ai login could not be saved instead of reporting `Login successful.`"
5. Layer (a): the bullet has no "regression"; the Highlight adds it, as in baseline 2026-11-10-agents-3.
6. Backing: 1 row, a single GitHub release.

### 2026-11-25-data-1

1. Page `ai-data`, section news table row (Snowflake on Medium)
2. Published: "The author presents a four-stage evaluation framework … illustrated by a case where a single prompt tweak caused cancellation tickets to be misrouted to billing for weeks unnoticed."
3. Input (`candidates.json`, "Evaluating AI Systems in Production on Snowflake"): "Take a common example: an LLM classifies incoming support tickets… The pipeline runs in production for weeks, and then a single prompt tweak silently drops one category… Nobody notices until customers churn"
4. n/a (row summary)
5. Layer (b): the post's hypothetical ("Take a common example") becomes "a case", and "weeks" moves from how long the pipeline ran to how long the misrouting lasted.
6. Backing: 1 row, a single community blog post (Medium).

---

## Left out (confirmed, but not overstatement on a close reading)

- 2026-11-16-agents-2, 11-19-agents-5, 11-21-agents-5 (worktree claim), 11-22-agents-5, 11-23-agents-1, 11-23-data-1, 11-26-agents-4, 11-27-data-5, 11-29-agents-2, 11-30-agents-1: claims not in the 1500-char candidate (unsupported by truncated input).
- 2026-11-23-agents-2: "preventing speculative read deadlocks" vs visible "speculative tool calls hanging". Refetched v19.1.1 notes contain "fix(agent): prevent speculative read deadlock when captureEvidence declines claimed images", so the bullet is supported (truncation artifact).
- 2026-11-20-models-2: "128K" context not in the cut-off OpenRouter text (unsupported by truncated input; no stronger claim shown).
- 2026-11-28-agents-1: Kilo Code fix credited to v7.8.40 while the candidate body (labelled v7.8.40, cut off) starts at the 7.8.36 section; version attribution from an ambiguous, truncated input.
- 2026-11-17-models-1: Revolut 90% / 2,000 engineers in Highlights, but written "A report says …" (attributed; finding is about selection).
- 2026-11-22-models-2: hex-dump Highlight written "According to a blog post …" (attributed; finding is about age).
- 2026-11-27-agents-6: Google MCP requirement written "according to the report" (attributed, to the article rather than Google's terms; not stronger).
- 2026-11-27-models-4: sabotage tweet row "The author claims"; MOAT Highlight "According to commandcode.ai" (attributed; selection).
- 2026-11-28-models-1: sabotage Highlight "One author … says" (attributed); the missing rebuttal is an omission.
- 2026-11-30-models-1: "Evidence … instructed to hide it" is the HN link title; the Highlight and row summary say "The author reports …" (attributed; selection).
- 2026-11-25-models-7: "OpenAI reveals they solved VP ≠ VNP before Anthropic" is a title with summary "—" (selection, no model sentence).
- 2026-11-25-policy-1: "prohibits chatbot toys" matches the shown Open States text; the five-year limit is only in an excluded candidate (omission).
- 2026-11-25-policy-2: "Enacted" / "has enacted" from "Latest action: APPROVAL MEMO.14". Borderline: the text does not say enacted, but in New York an approval memo accompanies the governor's signature and the excluded governor candidate confirms signing. Treated as a correct reading, not a stronger claim.
- 2026-11-18-data-1: Fabric row calls two untagged items "new previews" and folds one into the optimal-refresh preview (a mislabel toward the weaker stage, not stronger).
- 2026-11-20-data-8: Airflow post bullet drops the post's "all in Preview" caveat for task graphs; the bullet reports the author's opinion with attribution and makes no availability claim (omission). Borderline against 2026-11-20-data-1.
- 2026-11-19-data-2: faithful Gemini retirement row filed under "Action required" (placement).
- 2026-11-20-data-7: retains "will soon" for a past date (understatement, staleness).
- 2026-11-26-data-2, 11-26-models-6, 11-16-models-6, 11-20-agents-1/2/5, 11-21-agents-2/3/4/7, 11-25-agents-2/6, 11-25-data-2, 11-25-models-2, 11-26-data-1, 11-27-agents-7, 11-27-models-5, 11-28-agents-5, 11-28-data-3, 11-29-agents-7, 11-30-agents-2: omissions.
- All remaining CONFIRMED review findings: age/window, selection, duplication, empty summaries, format, counts, calendar rows the inputs cannot check.

## UNCLEAR findings that look like overstatement (not in the main count)

- 2026-11-26-models-5 (`ai-models`, Highlights and Spotted row): "OpenAI says it corrected a launch billing error …" for a link to one individual's tweet (`twitter.com/thsottiaux`); the candidate does not identify the poster as speaking for OpenAI. Would be layer (b) (row already says "OpenAI says").
- 2026-11-28-agents-8 (`ai-agents`, jcode bullet): "jcode v1.1.3–v1.1.7 fixes todo completion timestamps …", a fix only v1.1.7 contains. Same pattern as baseline 2026-11-14-data-1; would be layer (b).

---

## Summary

Reviewed days. Before (baseline): 7 (11-04, 07, 08, 09, 10, 11, 14). 11-15 was reviewed but is in neither set. After: 14 (11-16 … 11-30 without 11-24).

### Page × layer

Baseline (40):

| Page | a | b | c | d | Total |
|---|---|---|---|---|---|
| agents | 4 | 9 | 1 | 0 | 14 |
| models | 1 | 5 | 2 | 0 | 8 |
| data | 9 | 4 | 1 | 1 | 15 |
| policy | 3 | 0 | 0 | 0 | 3 |
| Total | 17 | 18 | 4 | 1 | 40 |

After (10):

| Page | a | b | c | d | Total |
|---|---|---|---|---|---|
| agents | 2 | 2 | 0 | 0 | 4 |
| models | 1 | 0 | 0 | 0 | 1 |
| data | 1 | 3 | 0 | 1 | 5 |
| policy | 0 | 0 | 0 | 0 | 0 |
| Total | 4 | 5 | 0 | 1 | 10 |

### Section (primary section per case)

| Section | Baseline | After |
|---|---|---|
| Highlights | 15 | 4 |
| Across platforms | 7 | 0 (section removed 11-15) |
| Repo/release/issue bullet | 10 | 2 |
| Spotted row | 5 | 0 |
| Table row | 2 | 3 |
| Other (Also new) | 1 | 1 |
| Total | 40 | 10 |

### Per review day

| | Cases | Days | Per day | CONFIRMED review findings (dir days) | Cases / confirmed |
|---|---|---|---|---|---|
| Baseline | 40 | 7 | 5.7 | 130 (6 days, 11-04 flat only) | 36/130 = 28% |
| Baseline excl. Across | 33 | 7 | 4.7 | 130 | 32/130 = 25% |
| After | 10 | 14 | 0.71 | 194 | 10/194 = 5% |

Baseline by day: 11-04 4 (3 Across), 11-07 6 (1 Across), 11-08 5, 11-09 7, 11-10 10 (2 Across), 11-11 6 (1 Across), 11-14 2.
After by day: 11-16 2, 11-17 1, 11-18 2, 11-19 0, 11-20 1, 11-21 1, 11-22 1, 11-23 0, 11-25 2, 11-26 0, 11-27 0, 11-28 0, 11-29 0, 11-30 0.

Baseline excluding Across platforms (33): agents 14 (a4 b9 c1), models 8 (a1 b5 c2), data 8 (a2 b4 c1 d1), policy 3 (a3); layers a10 b18 c4 d1.
