# Digest review 2026-12-14 … 12-27: what readers get out of it

Read from `origin/main` (22fb44fd): 14 days of topic pages, the 12 morning editions since 16 December, the Weekly Diffs of 14 and 21 December (older issues only for comparison), and Trends of 21 December. The reader I judged for is the one the project describes: a data or AI consultant in the Netherlands with clients mostly on Azure, Databricks and Snowflake.

The review itself made no pipeline run, replay or Jev call. Corrected on 28 December, while the findings were being fixed: findings 6 and 15, the Trends and TikTok items under "Low", and "Operations".

## What was done with the findings

The fixes are on the branch `fix/digest-review-2026-12-27`, under the Roadbook tickets T-405 to T-412.

| Finding | Change                                                                                                                                                                    | Ticket     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1       | The message asks whether the edition was useful, and the answer lands on the day's issue. The webhook is the maintainer's to create                                       | T-408      |
| 2       | Jev names the line a story repeats, and a second question sets the two side by side; a story that repeats no named line, or has news of its own, stays on the page        | T-405      |
| 3       | Anthropic's launch pages and the Claude changelog are read; no story goes for a price listing; a changed default comes with its exceptions and the way back               | T-405, 406 |
| 4       | An alert quotes who is affected and what to do from its source, or says that the source gives no step or was not read                                                     | T-407      |
| 5       | Monday's edition opens with the Weekly Diff's first story; dated actions return 60, 30 and 3 days ahead                                                                   | T-408      |
| 6       | Power BI, security advisories for the data packages, NOS and Rapporteur are read; court rulings can be policy items; a Hacker News story from 300 points is always judged | T-409      |
| 7, 8, 9 | The top story comes first and gives the headline; a linked page is credited to its own site; "Needs attention" and the calendar are filtered by reader and date           | T-408      |
| 10, 11  | At most two data stories per vendor; the editor sees a theme that kept returning during the week                                                                          | T-408      |
| 12, 13  | The Weekly Diff's writer gets the week's most discussed stories; code checks length and format; each section ends with who should do what                                 | T-410      |
| 14      | Data tools under 50 new stars and discussions under Spotted's points are left out                                                                                         | T-410      |
| 15      | Fixed before the review, see the finding                                                                                                                                  | –          |
| 16      | New "Action required" rows are marked, and the issue shows only those                                                                                                     | T-411      |
| Low     | Each item fixed, or fixed before the review where it says so                                                                                                              | T-412      |

Tried on 28 December with the real models:

- **Jev, the same-event questions (finding 2).** The five wrongly merged stories stay on the page, and so does the most-voted one. Of the other nine merges of a day, five were a maker's page merged into a price listing, and those stay now (finding 3). Two of the last four still drop. The other two, Raschka's "Mistral 5 Architecture Notes" and Willison on Claude 5.6, now stay, because the second question finds news of their own. Four repeats of an earlier day's story still drop, and two now stay: a second complaint that Opus 5.6 blocks family-tree research, and Vercel's bulletin on the malicious skills of skills.sh. The answers for the fourteen stories in the test are in `src/__tests__/fixtures/same-event-2026-12.json`.
- **Price listings (finding 3).** No story goes for an OpenRouter listing any more. Of the eight December stories that Jev took for one, seven were the maker's own page, two of them on Hugging Face and GitHub, and one was Willison's review. This changes the rule of 12 December in `.scratch/same-event-all/spec.md`, under which MiniMax M4 kept its listing and lost its story.
- **Jev, the alert questions (finding 4).** The Redis alert quotes replacing the package signing key, the skills.sh alert removing the skills installed from a surge.sh host.
- **The daily model.** The morning edition for nine December days, and the whole run of 17 and 22 December replayed on recorded data.
- **Claude Opus.** The Weekly Diff of 21 December left out all EU and Dutch policy, so the prompt asked for a section on it. The one replayed for 28 December then filled that section with consultations on health records and police data, and left out the week's fake agent skills and the Cursor flaw. With the next prompt, the week of 28 December opens with those two and has one EU rule, on cloud switching charges. That draft was too long and had lists; the correction step put both right. The prompt changed a little after that run, tried on the daily model only: with the eleven package advisories of that week added (Snowflake, MLflow, Kafka, orjson), all fourteen security events were told in five of five drafts, but as strings of version ranges until the prompt asked for one sentence per package with the version to update to.
- **The feeds.** Every new feed answers GitHub's runners. Politico Europe refuses every request with a 403 since 24 December and is no longer read.

## Verdict

The digest is a reliable record of what vendors released, with good links and few factual errors in what I checked. It is weaker at telling a reader what mattered. In these two weeks the biggest stories were often dropped, shown late or left in a folded list, security alerts did not say what to do, and the colleagues' Teams channel received nothing.

## High

### 1. The Teams channel has never received a post

The run log of 24 December shows `TEAMS_WEBHOOK_URL` empty, and the secret does not exist in the repository. `.scratch/data-watch/issues/05-teams.md` has been waiting for a person since 17 October. There is also no measure of readership: the site has no analytics, and none of the last 200 published issues has a reaction or comment.

Fix: create the webhook and set the secret. Then add one simple signal, such as a "useful / not useful" link in the message.

### 2. The same-event check drops big stories and links them to unrelated items

Five of the 14 Hacker News stories merged into another item of the same day were merged into the wrong one. Each left a wrong "also on Hacker News" link.

| Day    | Story dropped                                               | Merged into                                      | Jev confidence |
| ------ | ----------------------------------------------------------- | ------------------------------------------------ | -------------- |
| 20 Dec | It's Time to Declaude                                       | jcode v1.11.1                                    | 0.48           |
| 22 Dec | Opus 5.6 blocks any research in number theory… (705 points) | Anthropic's "How AI is changing AI research"     | 0.76           |
| 24 Dec | Claude 5.6 kills guaranteed JSON outputs… (603 points)      | Databricks "Unwrap Cribl text logs in Lakewatch" | 0.72           |
| 26 Dec | Anthropic employee confirms Opus 5.6's paranoia…            | FreeHand v0.2.0                                  | 0.11           |
| 27 Dec | Anthropic is speedrunning the "trust" problem               | jcode v1.12.0                                    | 0.26           |

The 24 December story was the costly one. Structured outputs on Opus 5.6 and Sonnet 5.6 no longer guarantee a match with the schema, there is a new stop reason `schema_enforcement_failed`, and Bedrock returns a 400. Anthropic tells developers to update their app before switching models. No page says so.

The period's most-voted story in my sample (2,949 points, "Anthropic is becoming one of the greatest threats to scientific freedom") was dropped as a repeat twice, at 0.38 and 0.28. Of the 65 drops that have a confidence, 25 are below 0.5.

Cause, in `src/spotted/same-event.ts`: Jev answers whether a line repeats something in its list, not which line. `todayMatch` then assumes it is the one with the most similar words. `isRepeatEvent` has no minimum confidence.

Fix: ask which line is repeated, keep the story when confidence is low, and use the five cases above as tests.

### 3. The Claude 5.6 launch was buried, and its data-retention terms were left incomplete

- Anthropic's launch page (1,293 points) was merged into an OpenRouter price listing on 22 December. It was first linked on 25 December, in the last Spotted row.
- On 22 December the editor ranked the launch first, but the edition printed it third, after MLflow and SQL Server drivers.
- Readers were told that the new default Opus "requires data retention unless the organization is confirmed for zero data retention with it". They were not told that this means at least 30 days, or that it also applies on Bedrock, Google Cloud and Microsoft Foundry.
- The release note the pipeline had already fetched says how to stay on Opus 5.5 (`ANTHROPIC_DEFAULT_OPUS_MODEL`) and that Enterprise plans have it off until an admin enables it. Neither was passed on. On 23 December the editor left the story out as "Already covered".

Cause: Anthropic publishes launch pages at the root of its site, and `src/sources/labs.ts` only reads `/news/`, `/research/`, `/engineering/` and `/learn/`. Its sitemap shows the same for earlier models, so the next launch will be missed too.

Fix: read the root-level model pages and the Claude changelog feed (`claude.com/changelog/rss.xml`), which listed the structured-outputs change on 21 December. When a lab's own page and a price listing describe one event, keep the lab's page.

### 4. Security alerts do not say what to do

| Alert                                 | What the source tells users to do                                                                                                          | What readers got                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Redis breach, 17 Dec                  | Users of packages.redis.io must replace the signing key before the next install or update                                                  | A banner with only the headline. The row's summary is "—", so the edition's editor never received the story |
| Fake agent skills, 22 Dec             | Check which skills are installed. On an infected Windows machine, change browser-saved passwords from a clean device and reinstall Windows | What the malware does. "4k" in the banner, "more than 8,000" in the article                                 |
| Cursor, Antigravity, Positron, 22 Dec | Open unfamiliar repositories in a browser or disposable VM, check `product.json`                                                           | What the flaw does                                                                                          |

On 22 December "Needs attention" was about MLflow instead.

Fix: a 🚨 item must have a line that says who is affected and what to do, taken from the source. If the source gives none, say that.

### 5. The most important Databricks change is not in any morning message

From 15 March 2027, new Databricks tokens in existing accounts expire after 14 days by default, and API access on the Premium tier needs network controls. That can break clients' pipelines, and the Weekly Diff of 21 December rightly opens with it. The change first appeared on 15 December, a day before the first morning edition. The edition only picks up older deadlines three days ahead (`CARRIED_ACTION_DAYS` in `src/daily/entries.ts`), so the first mention would come on 12 March.

On Monday 21 December the message held one Hermes Agent item and two European health-data dates, with the Weekly Diff as a bare link.

Fix: open Monday's message with the Weekly Diff's first story, and remind readers of large deadlines at 60 and 30 days.

### 6. Relevant stories that no source covers

- **Meta smart glasses, 24 December.** The Amsterdam District Court ordered Meta to stop selling them in the Netherlands and barred it from using recordings of people there to train AI, with penalties of €100,000 a day from 18 January. Three Hacker News stories (1,217, 1,008 and 583 points) were dropped by the title filter in `src/sources/hn.ts`, and the policy spec leaves courts out "for now". I read news reports, not the ruling.
- **orjson, 10 December.** Five flaws in every version up to 3.13.0, with no upstream patch a day later. Readers only saw Prefect and Dagster dropping the package. The Weekly Diff says neither release note names the vulnerability.
- **Power BI.** R and Python visuals stop working in published reports in May 2027. Microsoft announced it on the Power BI blog on 9 November 2026, before this period. No page reported it, because Power BI has no feed in `config.yml`.

Fix: add Power BI, security advisories for the data packages you track, and one Dutch tech news source. Let stories with many points past the title filter so Jev can judge them. Reconsider leaving courts out.

## Medium

| #   | Where          | Finding                                                                                                                                                                                                                                                                                        | Fix                                                                                 |
| --- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 7   | Edition        | The top-ranked story is not printed first in 5 of 11 editions (18, 22, 23, 24, 27 Dec), because sections have a fixed order. 10 of 12 have no headline, only the date.                                                                                                                         | Print the top story first and use it as the headline                                |
| 8   | Edition        | Vendors' own pages are credited to "a Hacker News report" or "a published report" in six editions (19, 20, 23, 24, 25, 27 Dec). `rowDraft` takes the Source column instead of the linked site.                                                                                                 | Name the source from the link                                                       |
| 9   | Edition        | "Needs attention" and the calendar ignore who the reader is: a HIPAA setting (US health care) on 17 Dec, a GPT-5 retirement on 18 Dec that had already happened on 11 Dec, and health-data consultations in four editions. The 16 Dec item has no date or action, against `docs/editorial.md`. | Filter by reader profile and by date                                                |
| 10  | Edition        | The 57 stories are balanced between AI (27) and data (26), with 4 on policy. But 21 of the 26 data stories are about Databricks; Snowflake and open-source data tools have one each.                                                                                                           | Decide whether this mix is intended                                                 |
| 11  | All            | The reaction against Anthropic was the period's largest theme: 40 of the 100 most-voted stories in my sample. The editor left each one out as an isolated anecdote, so no edition reported the pattern.                                                                                        | Follow a story across days                                                          |
| 12  | Weekly Diff    | The writer never sees "Also talked about" (`talked-about.json`). The 21 Dec issue reports Claude Code usage down 23% without mentioning the reaction, Anthropic's new safeguards or Mistral 5.                                                                                                 | Give the writer those stories                                                       |
| 13  | Weekly Diff    | The 21 Dec issue has six bullets, bold labels and about 1,200 words. Its prompt asks for 700–1,000 words and forbids both. The closing remarks rarely say who should do what, and "not a lasting shift" ended a section on 16 Nov, 14 Dec and 21 Dec.                                          | Check length and format in code; end sections with advice, as the 10 Dec issue does |
| 14  | Trends         | About 4,800 words. 38 of 48 data-tool rows gained fewer than 50 stars and 14 fewer than 10. "Most discussed" includes stories with 12 to 20 points.                                                                                                                                            | Drop rows under a minimum                                                           |
| 15  | Trends         | "Candidates to track", with `config.yml` code, is for the maintainer. It also suggested `fivetran/great_expectations`, although Great Expectations is already tracked.                                                                                                                         | None: `fe2025c3` removed it on 21 Dec, after that day's digest                      |
| 16  | Data Platforms | In the Markdown and issue versions "Action required" is 31–86% of the words. On five days it had no new row, and new rows are not marked. The web page folds dates beyond 30 days, which also hides the 15 March changes.                                                                      | Mark new rows; show only those in the issue                                         |

## Low

- GitHub Trending counts as project news 11 times ("14 stars added today" on 24 Dec) and became a Highlight on 23 Dec.
- 27 of 141 Spotted rows come from Dev.to. One serial author fills 7 of the 16 Dev.to entries in "Also talked about"; this was already noted on 28 October.
- 31 of 473 rows have no summary, 25 of them on AI Models.
- Some Highlights say nothing: "Mistral's post covers… adding no details" (21 Dec), "Apache Arrow users gain the major 27.0.0 release" (22 Dec).
- The policy Highlights of 15 Dec are all about the US, although the page had EU and Dutch items.
- The 18 Dec edition reports the TikTok fine twice, as €1.91 and €1.9 billion. Fixed on 19 December (`26d5b63d`), with a test on that edition.
- The T3 Code bullet of 25 Dec has broken Markdown.
- Trends of 21 Dec calls Qwen4-35B-A3B a 56B model. Hugging Face counts the parameters in the files; Qwen's model card counts 35B for the model, 20B for n-gram embeddings and 2B for the draft layer. 13 of the 94 model rows since November differ from their names like this.
- Trends of 21 Dec ranks Hermes fifth with 14.71T tokens and pi fourth with 13.75T. OpenRouter's `rank` field contradicts its own token counts; its page lists the apps by tokens.
- `docs/agents/conventions.md` still says Teams gets the data pages' Highlights; the code sends the morning edition.

## Works well

- Claims link to primary sources, and the seven Databricks notes I compared with the Weekly Diff of 21 December were reported accurately. One date is missing: the one-year maximum for tokens also starts on 15 March 2027.
- The Weekly Diff is the most useful page. It connects releases to costs and deadlines, and the advice to consultancies in the 10 December issue is the model to follow.
- The morning edition is short (59–386 words) and quiet days stay quiet.
- From 17 to 24 December every digest was ready before 08:00 Amsterdam time.

## Operations

The scheduled runs of 25, 26 and 27 December failed because the OpenCode Go monthly quota was used up; those days were published by hand. The OpenRouter fallback (PR #490) was merged on 27 December, and the scheduled weekly run of 28 December succeeded. Before 17 December the digest was often late: 17 of the last 45 were ready only after 09:00 Amsterdam time.

## How the Hacker News sample was made

I took the period's stories with more than 250 points from the Algolia search API, kept those whose title matches a list of AI and data words, and looked at the top 100. Seven were in a morning edition, 43 on a page only, 28 only in the folded "Also talked about", 6 fetched but not shown, and 16 never fetched. The word list is mine, so treat the counts as an indication.

## Not checked

- Trends of 14 December.
- The number of Telegram subscribers.

## Web sources

- Structured outputs: https://claude.com/changelog/structured-outputs-v2
- Opus 5.6 data retention: https://support.claude.com/en/articles/15425695-covered-models and https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
- Meta ruling: https://cyprus-mail.com/2026/12/24/dutch-court-orders-meta-to-halt-sales-of-smart-glasses-in-the-netherlands
- orjson: https://blog.trailofbits.com/2026/12/10/unpatched-critical-vulnerabilities-in-orjson/ and https://cloudsmith.com/blog/orjson-vulnerabilities-how-to-identify-and-contain-them
- Redis: https://redis.io/blog/security-incident-redis-development-systems-122026/
- Power BI: https://learn.microsoft.com/en-us/power-bi/visuals/service-r-visuals and the Power BI blog's "Announcing the retirement of R and Python visuals in Power BI"
- Fake skills: https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/
- Editor flaw: https://pluto.security/blog/ai-ides-zero-click-rce/
