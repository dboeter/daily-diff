# 10: Fetched stories that matter lose the selection

Status: needs-triage
Findings: 12 [high], see `../review.md`

## Problem

On 2026-11-09 and 11-10 the reviewers found stories the digest fetched and did not show, while weaker rows were shown. The traces of those days give the reason for each:

- Fireworks AI breach (11-10, high): three Hacker News submissions of one event, none shown. "Fireworks AI Hacked" (Bloomberg) was routed to models at 0.70 and cut by the Hacker News row cap (`cap`). The Forbes copy was routed to models at 0.46, under `SPOTTED_MIN_TOPIC_PROBABILITY` (`threshold`). The Tell HN about Notion AI went to `other` (`routing`). The cap ranks each submission by its own points, so an event split over three submissions ranks lower than it would as one.
- "Claude Fable 5.2 launch offers" (11-10): models at 0.97, cut by the cap. Eight Hacker News stories at 0.66 or more were cut by the cap on the models page that day.
- Google TPU 8tx and 8i Max (11-10): two submissions. One was routed to models at 0.50 and listed on the Overview under "Also talked about". The other was routed to agents at 0.48 (`threshold`).
- AI Policy, US and Dutch items under the keep bar (`threshold`): "GOP bucks Trump on Nvidia" (Politico US, relevance 0.344, 11-10), "Local data center fights are fueling a wider backlash" (Politico US, 0.144, 11-09), "Mooi dat onze overheid achterloopt met AI" (Binnenlands Bestuur, 0.371, an opinion piece, 11-09). The FDA final rule on an AI cytology device (Federal Register, 11-10) has relevance 0.754 and is still `threshold`: US items also need an impact on the reader. The US had one row on 11-10 and none on 11-09; the Netherlands had none on 11-09.

Related: issue 08 covers news no source fetches, and its last item asks the same question for two lab posts.

## Decide

- [x] Same event, several submissions: rank the event once, by its best or summed points, before the row cap (Jev's same-event check already groups them after selection)
- [ ] The Hacker News cap of 6 rows a page on a launch day: keep it, or let it grow with the number of stories over the topic bar
- [ ] AI Policy: replay the four dropped items in the Jev lab (`scripts/jev-lab.ts`) and decide whether a jurisdiction with no kept item takes its best item near the bar, as a data section does
- [x] Review repo: a story the Overview lists ("Also talked about", `talked-about.json`) counts as shown. `scripts/collect.sh` and `scripts/candidates.py` do not read that file, so the TPU story reads as `excluded`

## Comments

- 2026-11-11: the maintainer chose a dedicated Security section on every page, incidents and fixes: `../../security-section/spec.md`. It gives a security story its own slots, so the Fireworks case leaves this issue; the row cap and the policy items stay here.
- 2026-11-11, later: the placement changed. There is no Security section: a severe incident is a banner on every page, and any other flagged story is marked and keeps an own slot where it shows today. The Fireworks case is still covered by that slot.
- 2026-11-16:
  - Same event: no change (maintainer, 2026-11-15). Ranking an event by its best submission changes no row: that submission already ranks at its own points, and `dropSameDayRepeats` removes the weaker copies after selection and refills their slots. Only summed points could lift an event, at an estimated 70,000 to 95,000 Jev tokens a night (50 to 68 routed stories a day, 11-04 to 11-15), and the security slot already covers the Fireworks case.
  - Review repo: `scripts/candidates.py` reads `talked-about.json`, so an Overview story is `shown` (`shown_in: overview`); the TPU story of 11-10 now reads as shown (`~/daily-diff-review` `a3006c0`).
  - Still open: the Hacker News cap on a launch day, and the AI Policy replay in the Jev lab (it spends TypeSafe credits: needs the balance first).
