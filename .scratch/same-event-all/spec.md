# One event, one line: a duplicate check over all content

Status: counted 2026-12-06 (Roadbook T-167); built 2026-12-12 (T-168): AGENTS.md, Same-event repeats, describes the check as built. Request (maintainer, 2026-12-06): "Duplicate events check should apply to ALL content. I often notice duplicates." Example: the 12-06 agents page showed two hot issues, #114233 and #114273, both on Claude in Chrome blocking amazon.com.

## What exists

The same-event check (`src/spotted/same-event.ts`) covers community stories only: a fresh story that repeats an event a page showed on an earlier day leaves the pool (`dropShownRepeats`), project News drops same-day news repeats (`dropSameDayNewsRepeats`), and a Spotted or talked-about row that repeats a row above it today is removed (`dropSameDayRepeats`). Releases, hot issues, lab posts, vendor notes, AI Policy items, OpenRouter models, Trends rows and the planned banner lines are never compared, with each other or with the stories.

## Count: 2026-11-23 to 12-06

Data: the 12 published days (no 12-01, 12-02), every page, read in full by an agent that listed each pair of lines reporting one event, same day or up to two published days apart (`pairs.json`, 29 pairs). Left out by design: a Highlight restating a row of its page, and the standing tables (Action required, Coming up, Stealth models). The high-confidence pairs were checked by hand against the pages.

Per kind pair (`pairs.json`, each pair also tagged `seen_by_current_check`: true only when both lines are community stories, the one kind the check compares):

| Kind of one line  | Kind of the other       | Pairs | Seen by the current check |
| ----------------- | ----------------------- | ----- | ------------------------- |
| spotted_story     | spotted_story           | 8     | yes                       |
| spotted_story     | talked_about            | 1     | yes                       |
| vendor_note       | vendor_note             | 6     | no                        |
| skills_pr_request | skills_pr_request       | 3     | no                        |
| release           | release                 | 2     | no                        |
| policy_item       | policy_item             | 2     | no                        |
| policy_item       | news_item (policy page) | 2     | no                        |
| openrouter_model  | spotted_story           | 2     | no                        |
| openrouter_model  | hf_model                | 1     | no                        |
| release           | project_news            | 1     | no                        |
| hot_issue         | hot_issue               | 1     | no                        |

Examples: the two hot issues of 12-06; Hermes Agent v0.23.4 on 11-24 and 11-25 and jcode v1.1.7 on 11-28 and 11-29 (release, release: the same release twice); a BigQuery TabFM note on 11-24 and 11-26 and three Databricks notes on CREATE OR REPLACE VIEW grants on 12-05 (vendor notes); one EU consultation twice on 12-03 and the EU nudification ban on 12-03 and 12-04 (policy items); MiniMax M4 and Qwen4 35B as a New on OpenRouter row and a Spotted story; Polars CLI as project News and a release (12-03); a skills issue and the PR that fixes it (Trends).

Of the 29, 10 are high confidence, 10 medium and 9 low; 9 are seen by the current check, 20 are not. Six of the eight Spotted pairs are low confidence or carry a new development, and the two same-day ones were judged by the existing check: Jev called the Anthropic pair of 12-03 a new development and the two OpenAI money stories of 12-05 different events. So the existing check works where it runs; the duplicates come from the content it never sees.

### Why the same item shows twice

- **Releases**: the 24-hour window counts back from the run's own start, which moves by hours from day to day. Hermes v0.23.4 was published at 08:17 UTC on 11-24; the 11-24 run started at 09:41 and showed it, and the 11-25 run, which started at 08:14, still had it in its window. jcode v1.1.7 (07:11 on 11-28, runs at 07:32 and 07:07) the same. No state records a shown release.
- **AI Policy**: a Commission mailing item gets the website's node id when its newsroom redirect resolves, and otherwise the fallback link `news-redirect/<n>` as its id (`resolve`, `src/policy/commission-mail.ts`). On GitHub's runners the site answers 403, so the mailed copy never resolves there, and its comment accepts that an item can be reported twice. On 12-03 the consultation came from the website feed (node id) and the mailing (fallback id), two rows; the nudification ban was shown from the feed on 12-03 and came back from the mailing on 12-04.
- **Vendor notes**: BigQuery reworded the TabFM note ("is the default model used by" to "as the default model for"), and a note's state id is its title and date (`dedupeKey`, `src/data/vendors.ts`), so it was new on 11-26.

## Design

Two layers: code for the same item, Jev for the same event.

1. **The same item, in code, no Jev.**
   - A release, prerelease or hot issue shows once ever, per repo and tag: a shown-releases state like `hot-issues-state.json`. This also makes the release window independent of the run's start time.
   - AI Policy keeps the normalized title of each reported Commission item in its state, and a mailed item whose title matches a reported or listed one is that item. Following the redirect cannot work on CI, where the site answers 403.
   - A vendor note with the same vendor and date as a reported one, and a title that shares most of its words with it, is the same note. Not the link: every BigQuery note of a day shares one link.
2. **The same event, by Jev, over every line.** After every page is selected, before rendering, one pass over all the day's lines (every page, every kind, the banner lines and Highlights' sources too), in page order, each line compared with the lines shown above it today and on the last two published days (narrower than the current story check's 7 days, `SPOTTED_MAX_AGE_DAYS`: every pair found was at most two published days apart, and a story the current check compares stays on the 7 days), at most the 10 that share the most distinctive words with it (word overlap weighted by rarity; a line sharing none is not asked), with the existing `same_event` question widened from "community story" to "item" and its state (title, site, kind). A repeat with no new development is removed; its slot is refilled where the section has a cap.
   - **Which line stays**: the primary source over the commentary: a release, lab post, vendor note, policy item or OpenRouter row over a hot issue, and a hot issue over a community story. So MiniMax M4 keeps its OpenRouter row and loses the Spotted row (changed on 2026-12-28: a story stays beside an OpenRouter row, see `earlierFor`); of the two hot issues, the one with the larger gain stays. The kept line could carry the dropped one's link as "also: …"; the build decides with the maintainer.
   - **Within a vendor's notes**, the same feature's GA note and its "coming soon" note stay apart: a coming-soon note followed by its GA note is a new development (the vendor code already keeps the GA note).
   - Saved verdicts, keyed by the line's id and a fingerprint of what it was compared with, as the current cache does.
3. **Prefilter and cost** (`recall.py 10`, with `extract.py`). Without a limit, the `earlier` list holds every line of the window (the current check's `earlierOf` does not trim it): about 45 content lines a day outside Highlights and the standing tables, so about 110 earlier lines a call. Trimmed to the 10 most similar lines, the partner of 26 of the 28 pairs that could be matched to page lines is still in the list (a script over the pages, not Jev); the 2 lost (one medium, one low) both carry a new development, which the check keeps anyway. The script prints 25: the EU consultation's two rows of 12-03 have the same text, so it finds one row for both lines and misses a pair the code layer's title match catches (its second row is the mailed copy, under `news-redirect/968846`). Estimate, not measured: a call with a small state costs about 490 tokens (the security flag, 2026-11-14) and each earlier line about 15 more, so about 640 tokens a call and about 29,000 tokens a night for 45 lines. Saved verdicts make a re-run free. T-168 measures it with a lab run on two recorded days before it goes into the nightly run.

## As built (T-168), where it differs from the design

- **Six steps, not one pass.** Stories are dropped and refilled at three points of the pipeline already (before news matching, in the news pools, after Spotted selection), so the check runs where each kind is decided: the Tracked lines after the fetch, then those steps with the Tracked lines as context, then Trends' Most discussed (weekly) and News & discussion (in the data report's builder, after its selection). The order is the design's "which line stays".
- **No refill of a Tracked section**, except the lab posts (every new post is checked, so the next one takes a dropped one's row): the others list everything new, with no cap to fill.
- **Reworded vendor notes go to Jev**, not to a title match in code: a match on most of the title's words also took different notes (two Snowflake per-user quota notes dated 11-11, review round 4), and the note reported before is a line of the last two published days, so Jev reads both descriptions.
- **Same link**: a line of another kind on the same link is the same item, dropped without a call (a story on a release; the review of round 1 found these passed unchecked).
- **Not compared**: the prose (Highlights, Signals, the Weekly Diff article), the standing tables, Trends' ranking tables (Radar, OpenRouter usage, Hugging Face, Research, Candidates to track; pair 6), a project's own repo on GitHub Trending as News, and the security banner until it is built (T-152). Trends' Most discussed is compared.
- **Cost**: about 2.2 times the estimate (below): about 67,000 Jev tokens on a night with nothing saved.

## Lab run (T-168, 2026-12-12)

`scripts/same-event-lab.ts 2026-12-03 2026-12-06` (warm-up 11-29 and 11-30) ran the built check, live Jev, over the four days as their pages showed them (`candidates.json` items a page links, `talked-about.json`). The 16 pairs of the count in those days:

| Pair | Days | Outcome |
| --- | --- | --- |
| 12 consultation, feed and mailing | 12-03 | dropped, code layer (same title in one run) |
| 15 nudification ban, mailed again | 12-03, 12-04 | dropped, code layer (title reported under the node id) |
| 13 AP chatbot item, Binnenlands Bestuur news | 12-03 | dropped, Jev (the news item; the official one stays) |
| 16 MiniMax M4, OpenRouter row and Spotted | 12-04 | dropped, Jev (the Spotted row; the OpenRouter row stays and links it) |
| 18 Qwen4 35B A3B, OpenRouter 12-05 and Spotted 12-06 | 12-05, 12-06 | dropped, Jev (earlier day) |
| 24 two hot issues on amazon.com in Claude in Chrome | 12-06 | dropped, Jev (#114273; #114233, the larger gain, stays and links it) |
| 9, 10, 14, 23 (marked new development) | | kept, Jev: new development or new event |
| 20 CREATE OR REPLACE VIEW, coming soon and GA | 12-05 | kept by design: a GA note after its coming-soon note is a new development |
| 21, 22 CREATE OR REPLACE VIEW and Databricks Runtime 19 | 12-05 | kept: Jev, new development (0.96, 0.94): the runtime note adds a change of its own |
| 11 two Anthropic cryptanalysis stories | 12-03 | kept: Jev, new development, as the old check judged it |
| 19 two OpenAI money stories | 12-05 | kept: Jev, different events, as the old check judged it |
| 17 "Introducing Polars CLI" post and the polars-cli 0.10.0 release | 12-03 | kept: Jev, new event (0.56); the release has no notes, so its line is a bare tag |

So every high-confidence pair is dropped except 20, which the design keeps, and both pairs of 12-06 are. The run also dropped the 12-04 Spotted copy of Anthropic's post-quantum statement (the lab post stays). Pair 6 (OpenRouter usage and Hugging Face trending on Trends) is out of scope: Trends' tables rank, and a model on two of them is two measures. The skills pairs (3) went with Trends' Skills section (T-169). The table is from the run on the code after review round 1 (same link, posts, fingerprint); the run before it dropped the same pairs.

**Cost, measured.** The run asked 252 Jev calls over the four days (90, 69, 54, 39), 126 of them for the Tracked lines, nothing saved beforehand; the API reported 1,008 input and 53 output tokens a call on average, 267,482 tokens in all: about 67,000 a night, about half of them the Tracked step. Above the estimate of 640 tokens a call: an earlier line costs more than 15 tokens, and lists ran 7 to 10 long. A re-run of unchanged days asks only the changed lists (39 calls for the four days).

## Open for the maintainer

1. **Skills issue and PR (Trends)**: moot, the Skills section was removed (T-169).
2. **The kept line**: decided 2026-12-07: the kept line links the dropped one ("also on Hacker News"), built in T-168.
3. **Trends' ranking tables and GitHub Trending news**: decided 2026-12-12 (Daan): left out of the check (the Radar, OpenRouter usage, Hugging Face, Research, Candidates to track, and a project's own repo on GitHub Trending as its News); Trends' Most discussed is checked. The measured cost (about 67,000 Jev tokens a night, 2.2 times the estimate) is accepted.
