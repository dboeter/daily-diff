# One event, one line: a duplicate check over all content

Status: counted 2026-12-06 (Roadbook T-167); the build is T-168. Request (maintainer, 2026-12-06): "Duplicate events check should apply to ALL content. I often notice duplicates." Example: the 12-06 agents page showed two hot issues, #114233 and #114273, both on Claude in Chrome blocking amazon.com.

## What exists

The same-event check (`src/spotted/same-event.ts`) covers community stories only: a fresh story that repeats an event a page showed on an earlier day leaves the pool (`dropShownRepeats`), project News drops same-day news repeats (`dropSameDayNewsRepeats`), and a Spotted or talked-about row that repeats a row above it today is removed (`dropSameDayRepeats`). Releases, hot issues, lab posts, vendor notes, AI Policy items, OpenRouter models, Trends rows and the planned banner lines are never compared, with each other or with the stories.

## Count: 2026-11-23 to 12-06

Data: the 12 published days (no 12-01, 12-02), every page, read in full by an agent that listed each pair of lines reporting one event, same day or up to two published days apart (`pairs.json`, 29 pairs). Left out by design: a Highlight restating a row of its page, and the standing tables (Action required, Coming up, Stealth models). The high-confidence pairs were checked by hand against the pages.

| Group                                 | Pairs | Examples                                                                                                                                                                                                  |
| ------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The same item shown twice             | 5     | Hermes Agent v0.23.4 on 11-24 and 11-25; jcode v1.1.7 on 11-28 and 11-29; a BigQuery TabFM note on 11-24 and 11-26; one EU consultation twice on 12-03; the EU nudification ban on 12-03 and 12-04        |
| One event, two kinds of content       | 6     | MiniMax M4 and Qwen4 35B as a New on OpenRouter row and a Spotted story (12-04, 12-05/06); Polars CLI as project News and a release (12-03); a Dutch AP guideline as a policy item and a news row (12-03) |
| One event, two items of the same kind | 10    | the two hot issues of 12-06; three Databricks notes on CREATE OR REPLACE VIEW grants on 12-05; a skills issue and the PR that fixes it (Trends, 3 pairs)                                                  |
| Two Spotted stories                   | 8     | the Anthropic cryptanalysis stories of 11-29 to 12-03; Claude sabotaging research (11-27, 11-28)                                                                                                          |

Of the 29, 10 are high confidence, 10 medium and 9 low. Six of the eight Spotted pairs are low confidence or carry a new development, and the two same-day ones were judged by the existing check: Jev called the Anthropic pair of 12-03 a new development and the two OpenAI money stories of 12-05 different events. So the existing check works where it runs; the duplicates come from the content it never sees.

### Why the same item shows twice

- **Releases**: the 24-hour window counts back from the run's own start, which moves by hours from day to day. Hermes v0.23.4 was published at 08:17 UTC on 11-24; the 11-24 run started at 09:41 and showed it, and the 11-25 run, which started at 08:14, still had it in its window. jcode v1.1.7 (07:11 on 11-28, runs at 07:32 and 07:07) the same. No state records a shown release.
- **AI Policy**: the Commission mailing's newsroom redirect is resolved before the id is made (`src/policy/commission-mail.ts`), but for these items it ended on the site's own `news-redirect/<n>` page, not the item's page. On 12-03 the consultation came from the mailing and the website under two links, and the nudification ban came back on 12-04 under its `news-redirect` link: the id differs, so neither the one-row-per-id rule nor the policy state matched.
- **Vendor notes**: BigQuery reworded the TabFM note ("is the default model used by" to "as the default model for"), and a note's state id is its title and date (`dedupeKey`, `src/data/vendors.ts`), so it was new on 11-26.

## Design

Two layers: code for the same item, Jev for the same event.

1. **The same item, in code, no Jev.**
   - A release, prerelease or hot issue shows once ever, per repo and tag: a shown-releases state like `hot-issues-state.json`. This also makes the release window independent of the run's start time.
   - AI Policy follows a `news-redirect/<n>` page to the item it points to before the id is made, or else matches on source, date and title.
   - A vendor note with the same link and date as a reported one, and a title differing by a few words, is the same note.
2. **The same event, by Jev, over every line.** After every page is selected, before rendering, one pass over all the day's lines (every page, every kind, the banner lines and Highlights' sources too), in page order, each line compared with the lines shown above it today and on the last `SPOTTED_MAX_AGE_DAYS` days, with the existing `same_event` question widened from "community story" to "item" and its state (title, site, kind). A repeat with no new development is removed; its slot is refilled where the section has a cap.
   - **Which line stays**: the primary source over the commentary: a release, lab post, vendor note, policy item or OpenRouter row over a hot issue, and a hot issue over a community story. So MiniMax M4 keeps its OpenRouter row and loses the Spotted row; of the two hot issues, the one with the larger gain stays. The kept line could carry the dropped one's link as "also: …"; the build decides with the maintainer.
   - **Within a vendor's notes**, the same feature's GA note and its "coming soon" note stay apart: a coming-soon note followed by its GA note is a new development (the vendor code already keeps the GA note).
   - Saved verdicts, keyed by the line's id and a fingerprint of what it was compared with, as the current cache does.
3. **Cost.** The check asks Jev once per line that has an earlier line to compare with: about 40 content lines a day across the pages, against about 25 Spotted stories now. Estimate, not measured: a Jev call with a small state costs about 490 tokens (the security flag, 2026-11-14), and the `earlier` list adds about 15 tokens per earlier line; with about 30 earlier lines a call costs about 1,000 tokens, so about 40,000 tokens a night, twice the security question's 20,000. Saved verdicts make a re-run free. T-168 measures it with a lab run on two recorded days before it goes into the nightly run.

## Open for the maintainer

1. **Skills issue and PR (Trends)**: a request and the PR that answers it read as one item. Merge them into one line, or keep both since the two sections list different things?
2. **The kept line**: show the dropped line's link next to the kept one ("also on Hacker News"), or drop it silently?
