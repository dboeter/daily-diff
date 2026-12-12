# 10: Fetched stories that matter lose the selection

Status: resolved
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
- [x] The Hacker News cap of 6 rows a page on a launch day: keep it, or let it grow with the number of stories over the topic bar (kept, 2026-12-11)
- [x] AI Policy: replay the four dropped items in the Jev lab (`scripts/jev-lab.ts`) and decide whether a jurisdiction with no kept item takes its best item near the bar, as a data section does
- [x] Review repo: a story the Overview lists ("Also talked about", `talked-about.json`) counts as shown. `scripts/collect.sh` and `scripts/candidates.py` do not read that file, so the TPU story reads as `excluded`

## Comments

- 2026-11-11: the maintainer chose a dedicated Security section on every page, incidents and fixes: `../../security-section/spec.md`. It gives a security story its own slots, so the Fireworks case leaves this issue; the row cap and the policy items stay here.
- 2026-11-11, later: the placement changed. There is no Security section: a severe incident is a banner on every page, and any other flagged story is marked and keeps an own slot where it shows today. The Fireworks case is still covered by that slot.
- 2026-11-16:
  - Same event: no change (maintainer, 2026-11-15). Ranking an event by its best submission changes no row: that submission already ranks at its own points, and `dropSameDayRepeats` removes the weaker copies after selection and refills their slots. Only summed points could lift an event, at an estimated 70,000 to 95,000 Jev tokens a night (50 to 68 routed stories a day, 11-04 to 11-15), and the security slot already covers the Fireworks case.
  - Review repo: `scripts/candidates.py` reads `talked-about.json`, so an Overview story is `shown` (`shown_in: overview`); the TPU story of 11-10 now reads as shown (`~/daily-diff-review` `a3006c0`).
  - Still open: the Hacker News cap on a launch day, and the AI Policy replay in the Jev lab (it spends TypeSafe credits: needs the balance first).
- 2026-12-11, the row cap counted from `spotted-trace.json` (every day with a trace, 10-28 … 12-11; `cap` is set only after the topic bar, the age rule and the points floor pass, so every `cap` story was over the topic bar). A story the cap cuts is carried and comes back the next day, so the drops repeat; the unique stories and the ones no day showed (not a row, not talked about) are the counts that matter.

  | Period                                      | Source, page   | Cap drops | Unique stories | Never shown |
  | ------------------------------------------- | -------------- | --------- | -------------- | ----------- |
  | 10-28 … 11-18 (22 days, HN floor 5 points)  | HN, models     | 154       | 55             | 26          |
  |                                             | HN, agents     | 4         | 4              | 0           |
  |                                             | Dev.to, agents | 61        | 27             | 15          |
  |                                             | Dev.to, models | 1         | 1              | 0           |
  | 11-19 … 12-11 (20 days, HN floor 30 points) | HN, models     | 27        | 17             | 4           |
  |                                             | Dev.to, agents | 9         | 6              | 1           |
  - The cap cut no story on data or policy, and Lobste.rs never hit its cap. Only the models page fills its 6 HN rows.
  - The 11-18 points floor (`SPOTTED_MIN_POINTS`, HN 5 → 30) did most of what a bigger cap would have done: HN models cap drops went from about 7 a day to about 1.4, on 10 of 20 days, at most 7 (12-03). Of the 17 stories cut since, 13 showed the next day as carried rows.
  - The 4 never shown: SubQSavant (4M context), Gemini 4 Live, Neural Amp Modeler A2 (all cut 12-03 … 12-06, four days each) and the MiniMax M4 benchmarks (12-05, 12-06). A carried story never counts as in the day's window, so it ranks below every fresh story and can be cut for days in a row until it ages out.
  - The 11-10 launch day itself: 11 HN models stories cut (8 at 0.66 or more), under the old 5-point floor. The trace keeps no points, so how many would pass the 30-point floor cannot be counted.
  - Decision (maintainer, 2026-12-11): keep the cap of 6. The points floor already keeps the models page to stories with real discussion, and most stories the cap cuts show the next day.

- 2026-12-11: the AI Policy replay, the one open box, moved to roadbook T-158 (milestone M-24, Data & AI Policy).
- 2026-12-12, T-158 (M-24): the four policy items replayed in the Jev lab (`scripts/jev-lab.ts add 10-policy-items.json`, the items as `candidates.json` of 11-09 and 11-10 holds them), under the old AI-only question and the new data & AI question with the new reader profile:

  | Item                                                                                                 | Old: keep, relevance | New: keep, relevance | New: topic, significance, US impact |
  | ---------------------------------------------------------------------------------------------------- | -------------------- | -------------------- | ----------------------------------- |
  | FDA: classification of the digital cervical cytology slide imaging system with AI (Federal Register) | drop, 0.753          | drop, 0.752          | 0.88, 0.75, 0.25                    |
  | "GOP bucks Trump on Nvidia" (Politico US)                                                            | drop, 0.344          | drop, 0.452          | 0.56, 0.76, 1.71                    |
  | "Local data center fights are fueling a wider backlash" (Politico US)                                | drop, 0.144          | drop, 0.300          | 0.42, 0.44, 0.43                    |
  | "Mooi dat onze overheid achterloopt met AI" (Binnenlands Bestuur)                                    | drop, 0.371          | drop, 0.298          | 0.52, 0.30, —                       |

  The FDA rule fails only the US impact gate; the other three fail the topic or the relevance bar. On the seven lab days (2026-12-05 … 12-11, `../../data-and-ai/spec.md`), a jurisdiction left empty would have taken mostly US notices Jev judged of no effect outside the US, an off-topic EU proposal and a Dutch education paper.
  - Decision (maintainer, 2026-12-12): no fill rule. A jurisdiction with no kept item stays empty. The last box is closed.
