# 11: Highlights leave out the most urgent item of the page

Status: needs-triage
Findings: 13 [medium], see `../review.md`

## Problem

- Data, 2026-11-10: the Highlights lead with the Zhipu GLM 5.2 retirement of 2027-02-04. They do not name the Genie One MCP Beta endpoint, which stops answering on 2026-11-30, the nearest date in the Action required table. That row was opened by an earlier report, so it is not new today.
- Agents, 2026-11-10: the Highlights carry "Hermes Agent v0.23.1 raises plugin catalog cap to 16 MiB". They omit two fixes of Claude Code v2.1.321: MCP OAuth requests that sent secrets such as refresh tokens to another host after a redirect, and a read-only Bash command that ran outside the sandbox without a permission prompt. The release section also mixed up those fixes (issue 05).

The Highlights prompt asks for 1–3 bullets with one subject each, and gives no order of importance between a security fix, a deadline and a feature.

## Decide

- [x] Whether a carried Action required row may be a Highlight when its date is near (for example within 30 days), given that Highlights are otherwise about what is new today
- [ ] Whether the Highlights prompt ranks a security fix and a near deadline above a feature, or code names them to the call as it names the no-Highlight rows
- [ ] Replay the two pages of 11-10 with the changed prompt before deciding

## Comments

- 2026-11-11: the maintainer chose a dedicated Security section on every page, incidents and fixes: `../../security-section/spec.md`. It takes the security fixes out of this issue; the near deadline (Genie One) stays here.
- 2026-11-11, later: the placement changed. There is no Security section: a security fix is a marked bullet in its project's release section, built after the story feed (`../../security-section/spec.md`, "Cost").
- 2026-11-15: built for the near deadline (the security fixes are out of scope here: `../../security-section/spec.md`). An Action required row whose end date is within 30 days of the run (`URGENT_ACTION_DAYS`, `urgentActions` in `src/reports/markdown.ts`) is named to the data report's Highlights call as urgent, with its date, source, title and saved summary, even when an earlier report opened it. The prompt says such a near date ranks above a new feature and asks for a bullet on the nearest one (`buildDataProsePrompt`). Tests use the 11-10 case: the Genie One MCP Beta endpoint, ending 2026-11-30, is named; the GLM 5.2 retirement of 2027-02-04 is not. Still open, so `needs-triage`: the replay of the 11-10 data page with the changed prompt was not run, because it needs the production model. The security-fix part of the second box moved to the security spec; the near-deadline part is built.
- 2026-11-16: rule changed (maintainer decision): named on every report for 30 days, one deadline led Highlights, `highlights.json`, Telegram and Teams daily. A row is now named to the Highlights call on the first published data report within 30 days of its end date, and on every data report in its last 7 days (`FINAL_ACTION_DAYS`). The first naming is saved as `urgentNamed` (CST date) on the action in `digests/data-state.json`, written with the state once the report exists; a row named today stays named today, so a same-day re-run names the same rows, and an action saved before this change has no field and counts as not yet named. The prompt now says the Action required table is not shown to the model and that the urgent bullet is not a restated row, so it no longer contradicts "Never restate a row". Tests (Genie One MCP Beta, ends 2026-11-30): named on 10-31 when not yet named and on a re-run that day, not on 11-10 once named on 10-31, named every day from 11-23.
