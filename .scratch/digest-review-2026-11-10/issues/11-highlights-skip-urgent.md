# 11: Highlights leave out the most urgent item of the page

Status: resolved
Findings: 13 [medium], see `../review.md`

## Problem

- Data, 2026-11-10: the Highlights lead with the Zhipu GLM 5.2 retirement of 2027-02-04. They do not name the Genie One MCP Beta endpoint, which stops answering on 2026-11-30, the nearest date in the Action required table. That row was opened by an earlier report, so it is not new today.
- Agents, 2026-11-10: the Highlights carry "Hermes Agent v0.23.1 raises plugin catalog cap to 16 MiB". They omit two fixes of Claude Code v2.1.321: MCP OAuth requests that sent secrets such as refresh tokens to another host after a redirect, and a read-only Bash command that ran outside the sandbox without a permission prompt. The release section also mixed up those fixes (issue 05).

The Highlights prompt asks for 1–3 bullets with one subject each, and gives no order of importance between a security fix, a deadline and a feature.

## Decide

- [x] Whether a carried Action required row may be a Highlight when its date is near (for example within 30 days), given that Highlights are otherwise about what is new today
- [x] Whether the Highlights prompt ranks a security fix and a near deadline above a feature, or code names them to the call as it names the no-Highlight rows (near deadline: code names it, 2026-11-15; security fix: moved to the security spec)
- [x] Replay the two pages of 11-10 with the changed prompt before deciding (replaced by a check of the published data reports, 2026-12-11: no recording or prompt capture of 11-10 is left)

## Comments

- 2026-11-11: the maintainer chose a dedicated Security section on every page, incidents and fixes: `../../security-section/spec.md`. It takes the security fixes out of this issue; the near deadline (Genie One) stays here.
- 2026-11-11, later: the placement changed. There is no Security section: a security fix is a marked bullet in its project's release section, built after the story feed (`../../security-section/spec.md`, "Cost").
- 2026-11-15: built for the near deadline (the security fixes are out of scope here: `../../security-section/spec.md`). An Action required row whose end date is within 30 days of the run (`URGENT_ACTION_DAYS`, `urgentActions` in `src/reports/markdown.ts`) is named to the data report's Highlights call as urgent, with its date, source, title and saved summary, even when an earlier report opened it. The prompt says such a near date ranks above a new feature and asks for a bullet on the nearest one (`buildDataProsePrompt`). Tests use the 11-10 case: the Genie One MCP Beta endpoint, ending 2026-11-30, is named; the GLM 5.2 retirement of 2027-02-04 is not. Still open, so `needs-triage`: the replay of the 11-10 data page with the changed prompt was not run, because it needs the production model. The security-fix part of the second box moved to the security spec; the near-deadline part is built.
- 2026-11-16: rule changed (maintainer decision): named on every report for 30 days, one deadline led Highlights, `highlights.json`, Telegram and Teams daily. A row is now named to the Highlights call on the first published data report within 30 days of its end date, and on every data report in its last 7 days (`FINAL_ACTION_DAYS`). The first naming is saved as `urgentNamed` (CST date) on the action in `digests/data-state.json`, written with the state once the report exists; a row named today stays named today, so a same-day re-run names the same rows, and an action saved before this change has no field and counts as not yet named. The prompt now says the Action required table is not shown to the model and that the urgent bullet is not a restated row, so it no longer contradicts "Never restate a row". Tests (Genie One MCP Beta, ends 2026-11-30): named on 10-31 when not yet named and on a re-run that day, not on 11-10 once named on 10-31, named every day from 11-23.
- 2026-12-11: checked on the published data reports instead of a replay, and resolved.
  - Not live until 12-06: `ddb67bc` and `bf00d68` sat on `feat/review-tickets-11-10` and reached `main` with PR #349 on 2026-12-05 at 09:53 CET, after that day's run (07:30 UTC). From 11-16 to 12-05 production had no urgent naming. Two signs agree: no `urgentNamed` in `digests/data-state.json` before the 12-06 digest (`git log -S urgentNamed`), and the Genie One MCP Beta row (ends 11-30) sat in Action required on every data report from 11-16 to 11-29 with no Highlight. Gemini 3.6 Flash (ends 11-19) had no Highlight on 11-16, 11-17 or 11-18; it got one on 11-19 only because that day's retirement note was a new row.
  - Days checked with the rule live: 12-06, 12-08, 12-09, 12-10, 12-11 (no run on 12-07), every one with a near row. On each, the nearest row was named and a Highlight named its deadline:
    - 12-06: Delta table write changes (ends 12-10, opened 12-03, a carried row) named (`urgentNamed` 2026-12-06), its Highlight the third bullet, after the GPT-5 and GPT-5 nano retirements of 12-11.
    - 12-08, 12-09, 12-10: the same Delta row, in its last 7 days, named again and the first Highlight each day.
    - 12-11: GPT-5 and GPT-5 mini (ends 12-11, `urgentNamed` 2026-12-11), the first Highlight, which also covers GPT-5 nano.
  - Still open: none in this ticket. The 11-10 Genie One case itself cannot be checked again (the row has passed).
