# Security: a banner for severe incidents, marked rows for the rest

Status: placement decided on 2026-11-11. The decisions under "Decided" are the maintainer's. The spike is done (`spike/results.md`). Steps 3 and 4 are built and on `main` (PR #240, merged 2026-11-14); step 5, the check of the nightly runs, is done ("Step 5: three weeks of runs", 2026-12-06), and the fifth question (`about`) and the severity bar of 1.15 decided after it are built ("The fifth question", 2026-12-06): the story question writes `security-verdicts.json` and `security-trace.json`, and a flagged story shows the 🔓 marker (with "Not confirmed by the vendor, a researcher or the press" when no vendor, researcher or press backs it) and takes its own slot. The banner is built on the pages, the Overview, Telegram and the Teams post (Roadbook T-152 and T-153, `src/security/banner.ts`, `src/cli/notify.ts`).

## Why

The nightly reviews of 2026-11-07 to 11-10 found security news that was fetched and then lost or misreported:

- The Fireworks AI breach was fetched three times on 11-10 and shown on no page (`../digest-review-2026-11-10/issues/10-fetched-but-not-shown.md`).
- Claude Code v2.1.321 fixed MCP OAuth requests that sent refresh tokens to another host, and a Bash command that ran outside the sandbox. The Highlights left both out (issue 11 there).
- Three overstated Highlights were security or privacy claims that rested on one post (issue 05 there).

## Decided

1. **Readers**: the maintainer and the colleagues who read only the Data page.
2. **Scope**: incidents (a breach, a leak, a vulnerability) and security fixes. A fix that follows an incident an earlier digest reported must point back to it.
3. **Messages**: security items go into `highlights.json`, so Telegram and the Teams post carry them. Which items, see "Decided on 2026-11-13"; a banner alone sends the Teams post (decided 2026-11-13).
4. **Placement**: a banner for the severe incidents, a marker and an own slot for the other security stories, a marked bullet for a fix. No Security page and no Security table on the pages.

## Placement

| What                                 | Where it shows                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A severe incident                    | A banner on every page, on the Overview and in both messages                                     |
| Any other flagged story              | Where it shows today (its project's News, Spotted, "Also talked about"), marked, in its own slot |
| A security fix                       | A marked bullet in its project's release section                                                 |
| A hot issue with a security label    | Unchanged: its bullet already shows the label                                                    |
| A vendor note with a security change | Its row in the vendor table, marked; not checked yet                                             |

Why, from the spike:

- **A banner crosses pages.** No story in 13 days concerned a data platform. A severe incident in a tool the colleagues use reaches them only through something on every page. A banner also needs no choice of page. It is the one deliberate exception to "one item, one page, once" (`../digest-structure/spec.md`).
- **The banner rule is three Jev answers**: the story is flagged, its severity is 1.5 or more, and the claim is by the vendor, a researcher or the press. In 13 days that is 5 events, 2 to 3 a week. It passes the backdoored Claude Code extension of 2026-10-31, the maintainer's example.
- **The rule has two known faults.** 2 of its 8 stories in 13 days were out of scope (security news about something other than AI or data tooling): about one wrong banner a week, on every page and in the colleagues' Teams channel. It also leaves out the Claude Code email leak, which was one user's report; that story is then a marked row. So the banner is checked for a week before it shows, see "Order of work".
- **No table.** About one security event a day shows across all pages, so a table would hold no row or one row on most days. The fault the reviews found was that such a story was cut: the three Fireworks submissions fell to the row cap, the topic bar and the routing. An own slot fixes that, and the item still shows once, on one page.
- **No Security page.** It would be empty on many days, and the colleagues who read only Data would not open it.
- **A fix is a bullet, not a row.** About 19 release lines a day have a security effect.

## Shape

Proposed; the maintainer has decided the placement, not these details.

- **Banner**: code-rendered, above `## Highlights` on every page published that day and at the top of the Overview. One line per event: the story's title linked, its source ("a Hacker News post", "Wiz Research") and its date. No model prose: free prose is where security claims went wrong (issue 05 of the 11-10 review). Several submissions of one event are one line. Under it stand the source's own sentences on who is affected and what to do (added 2026-12-28, `src/security/advice.ts`): Jev picks them, code copies them, so there is still no model prose.
- **Shown once.** A banner line shows on the day its story is first seen. A later fix or postmortem that clears the rule is a new line. It names the earlier line only once the link is built (the last build step).
- **Messages**: `highlights.json` is keyed by report, so the banner lines are stored once, under a key of their own, not once per report. Telegram shows them once, above the reports. The Teams post today holds only the `ai-data` highlights and is skipped when there are none (`sendTeams`, `src/cli/notify.ts`), so it must take the banner lines too.
- **Marker**: one emoji before the row's title, defined in `GLOSSARY.md`. Not green or red, and not ⚠️, which the Data page uses for a deprecation.
- **Own slot**: a flagged story skips the row caps only: the per-source row cap (Spotted) and the per-source cap (the Overview's lists). In Spotted it needs `SECURITY_MIN_POINTS` instead of the points floor (2026-11-18). It still needs the topic bar (`SPOTTED_MIN_TOPIC_PROBABILITY`), since the page of a flagged story is deferred (see Deferred). It stays in the list it belongs to and takes no other story's row.
- **Without Jev** (no key, or more than half the calls failing) there is no banner and no marker that day. There is no keyword fallback, see the evidence.
- **A wrong banner is on every page.** The answers are cached like the topic verdicts, so a wrong one is fixed by editing and pinning it, and a trace file lists every flagged story with its three answers.

## Cost

The digest's Jev key and the local key are on one TypeSafe organization, and the spike emptied its credits. Estimates from the spike's token counts; the price per token and the digest's daily use today are not known.

| Part                                                       | Jev tokens a day             |
| ---------------------------------------------------------- | ---------------------------- |
| Stories, all four spike questions                          | about 140,000                |
| Stories, severity and claim asked only for a flagged story | about 35,000 at most (built) |
| Release lines, every line of every release body            | about 200,000                |

Measured on 2026-11-14 for the built two-stage request: the flag alone costs about 490 tokens a story, the kind, severity and claim about 1,170 more for a flagged one, and asked apart they gave the spike's answers. Spotted routed 47 to 61 fresh stories a day (11-05 to 11-10), plus a few news stories, so about 35,000 tokens on the first night; a story seen the day before is cached, so later nights cost less.

So the story feed comes first, with the flag asked for every fresh story and the other answers only for a flagged one. The release-line feed waits until a week of the story feed shows what it costs.

## Feeds

1. **Community stories**: one Jev question per fresh story, cached like the topic verdicts; a flagged story gets the severity and claim questions too. The topic request sees only the stories no project took, so this is a request of its own, about 80 to 115 stories a day. A story that clears the banner rule is a banner line; any other flagged story is marked and has its own slot.
2. **Release notes**: a judgment per line of the full release body. A heading check is not enough, see the evidence. The spike found about 19 such lines a day, so a line is not a row: a flagged line is a marked bullet in its project's release section. Built after the story feed, see "Cost".
3. **Hot issues** with a security label, which code already knows.
4. **Vendor notes** on the Data page that Jev marks as a security change (not checked yet).

## What the evidence says about the design

Four days of `candidates.json` (11-07 to 11-10, the file exists since 11-07), a keyword scan and hand labels, no Jev call:

- **Volume**: 0 to 3 real items a day. 11-08: Claude Code's "Don't Ask Again" passwords in public files, the Claude Code email leak. 11-10: Fireworks (three submissions), the Gemini annotator allegation, the two v2.1.321 fixes.
- **Keywords cannot be the gate.** False hits: "Hungary: Communist-era files released, up to 60k former agents revealed", a Rust app framework, Terraform's `secrets` argument, a prompt-injection essay.
- **Fixes have no security heading.** The v2.1.321 fixes are plain "Fixed …" bullets. The email-leak fix in v2.1.317 reads "Added a check that asks before a web or shell tool call sends your account email address to the network": no "security", no "fix", no "leak".
- **A release body is far longer than what the model sees.** v2.1.317 is 12,278 characters and v2.1.321 16,683; the section prompt gets 2,000 (`RELEASE_BODY_CHARS`). A security line past the cut is never seen today.
- **The fix can come first.** v2.1.317 shipped on 11-03. The Hacker News story about the leak was shown on 11-07, as News and as a Highlight, with no word that it was fixed four days before. So the link runs both ways: a new fix looks back at open incidents, and a new incident looks back at recent fix lines.
- **Text is often missing.** All three Fireworks candidates have empty text.

## Linking an incident and its fix

- A state file keeps each shown security item (a banner line, a marked story or a fix bullet) for N days, like the data state's `actions`.
- A new fix line is asked against the open incidents of its project; a new incident against that project's recent fix lines. A match adds "fixes the leak reported on 11-07" or "fixed in v2.1.317 (11-03)" to the item.
- This crosses the show-once rules (`dropShownRepeats`, the hot-issue state, one link once on Spotted). A follow-up is a new item that names the earlier one; the earlier item is not shown again.
- Acceptance case: the email leak (story 11-05, shown 11-07) and v2.1.317 (11-03). Replayed over those days, the story shown on 11-07 says it is fixed.
- Not covered: a later change to a fix. The v2.1.321 line that narrows the email check scores 0.43 as a security line and 0.22 and 0.11 against the leak stories (spike, 2026-11-11), so it is neither flagged nor linked. If such a change must show, it needs a link to the earlier fix line of its project; that is not tested.

## Decided on 2026-11-13

- **Which items the messages carry.** Telegram carries every banner line, added by code. The Teams post carries the banner lines about an AI lab (Anthropic, OpenAI or Google), a lab's own product included (Claude Code, Codex, Gemini CLI: decided 2026-11-14), or a data platform or tool. A marked story or a fix reaches either message only when its page's Highlights pick it. Telling the two apart needs a fifth Jev question, what the event concerns (an AI lab, a data platform or tool, or something else), which the spike did not ask: test it on the spike's flagged stories before the banner step.
- **A banner on a day without a data report** sends the Teams post on its own, since reaching the colleagues is the reason for the banner. It does not publish a page that was skipped; it shows on the Overview and on the pages that exist.
- **No points signal, and no allegation shown as fact.** Points say a story is popular, not that it is true. A banner needs a claim by the vendor, a researcher or the press. A flagged story that is one person's claim (`claim_by: individual`) is never written as an incident: its marked row reads "Not confirmed by the vendor, a researcher or the press", written by code, and it makes no Highlight (built 2026-11-14; the wording is also true when the source is unclear or Jev gave no answer). The email leak (1,612 points) stays a marked row.

## Changed on 2027-01-02

- **Who is likeliest is not enough.** On 2026-12-28 a banner opened every page on the title of a tweet, "Anthropic engineer confirms putting a trojan in Claude Desktop": Jev gave the vendor or a researcher 0.57, one person 0.32. A claim is now confirmed when the vendor, a researcher and the press together get 0.65 or more (`BACKED_MIN`), and never when the link is a post on a forum or social network (`isUserPost`), as nothing shows who holds the account.
- Over the 51 flagged stories with saved answers from 2026-11-14 to 2027-01-01 this takes away that banner and no other, and one marker reads "Not confirmed" that did not (the HDCP story of 12-13, 0.64). The lowest true banner has 0.68.
- **A claim hides nothing.** A later story is no repeat of an unconfirmed claim (`dropShownRepeats`), so the vendor's or the press's own report still gets its row and its banner.

## Deferred

- **Page of a flagged story no project took.** Deferred until it happens in a nightly run (the spike's Fireworks stories were such a case, before the marker existed). Until then such a story goes where today's selection puts it, and the security trace shows it (`flagged: true`, `placed: null` with its `dropped_reason`). The step 5 check of a week of traces looks for it. The proposal when it happens: the page of its best page topic, with no topic bar; a story routed to no page goes to "Also talked about".

## Step 5: three weeks of runs (2026-12-06)

Data: the 21 `security-trace.json` files from 2026-11-14 to 2026-12-06. There is no digest for 2026-12-01 and 12-02: the scheduled run of 12-01 was cancelled, and the next run, at 21:21Z on 12-02, wrote the 12-03 folder. No Jev call was made for this check.

### Counts

| ISO week | Days | Stories judged | New stories | Newly flagged | Banner-grade events |
| -------- | ---- | -------------- | ----------- | ------------- | ------------------- |
| 46       | 2    | 126            | 98          | 1             | 1                   |
| 47       | 7    | 402            | 275         | 15            | 2                   |
| 48       | 7    | 342            | 241         | 3             | 2                   |
| 49       | 5    | 270            | 205         | 4             | 1                   |

A story is new on the first day its id is in a trace; a later day reads its answers from `security-verdicts.json`. Week 47 holds a cluster: 7 flagged stories on 11-22, most about prompt leaks at inference providers.

### Cost

From the measured cost per story (about 490 tokens for the flag, about 1,170 more for the detail of a flagged one) and the new stories per day: about 13,000 to 27,000 Jev tokens a night, 20,000 on average, and 34,000 on the first night. That is under the spec's estimate of 35,000. These are estimates from counts, not billed tokens.

### Banner-grade lines

The banner rule (flagged, severity 1.5 or more, claim by the vendor, a researcher or the press) passed 6 events in 23 days. One of them was banner-grade on two days (11-21 and 11-22); "shown once" makes that one line.

| Day   | Story                                                                          | Severity (confidence) | Claim by             | Placed today          | Verdict      | Reason                                                                                             |
| ----- | ------------------------------------------------------------------------------ | --------------------- | -------------------- | --------------------- | ------------ | -------------------------------------------------------------------------------------------------- |
| 11-14 | CVE-2026-6460: arbitrary code execution in Postgres                            | 1.70 (0.55)           | vendor or researcher | Spotted               | In scope     | Postgres is in the colleagues' stack; a code-execution flaw asks them to update.                   |
| 11-18 | Microsoft's agent-framework PyPI package compromised with a credential stealer | 1.99 (1.00)           | vendor or researcher | Spotted               | In scope     | A backdoored release of an agent library, the spec's own example of a banner.                      |
| 11-21 | Leaky AI supply chain is exposing secret user data at an alarming rate         | 1.53 (0.28)           | press                | nowhere (`threshold`) | Out of scope | An article about a trend, not one incident in a tool the reader uses; nothing to update or rotate. |
| 11-29 | GGUF models with hidden malware on Hugging Face reached 2,400 victims          | 1.64 (0.44)           | vendor or researcher | Spotted               | In scope     | Malware in model files that readers download from Hugging Face.                                    |
| 11-29 | Character.ai bankruptcy auctions 21M users' private conversations              | 1.70 (0.55)           | press                | Overview              | Out of scope | A privacy story about a consumer app in bankruptcy, not a security event in AI or data tooling.    |
| 12-04 | DoorDash says customer data was accessed in an AI-assisted breach              | 1.98 (0.97)           | vendor or researcher | nowhere (`routing`)   | Out of scope | A breach at a company outside the reader's tools; "AI-assisted" describes the attacker.            |

3 of 6 are in scope: about one wrong banner a week, as the spec predicted under "Placement". The three wrong ones are the fault the spec named (security news about something other than AI or data tooling). The fifth question of "Decided on 2026-11-13" (what the event concerns: an AI lab, a data platform or tool, or something else) is aimed at exactly that, but is not tested: it could drop Character.ai and DoorDash, and the trend article may still read as being about AI.

Three other things the traces show:

- **The severity bar sits on low-confidence scores.** 2 of the 3 in-scope events and the trend article had a severity confidence under 0.6. A bar on the score alone keeps them; a bar that also needs confidence would lose the Postgres CVE (0.55) and the GGUF malware (0.44).
- **Near misses under the bar**, all on 11-22: Together.ai's prompt leakage (1.25, vendor or researcher), "Data Processing Incidents on Inference Providers" (1.21) and "Prompt Canaries Detect Prompt Leaks at AI Providers" (1.17). They were marked rows on Spotted. Notion's MCP server adding upsell instructions to agent context (1.37) was one person's claim, so it could not pass.
- **The deferred case happened.** Two banner-grade stories were placed nowhere (the trend article under the topic bar, DoorDash routed to no page). A banner shows on every page, so that does not block the banner, but it settles nothing about the "Deferred" placement of marked stories.

### The fifth question (2026-12-06)

Decided by the maintainer on 2026-12-06: the fifth question goes into the banner rule, and the severity bar drops from 1.5 to 1.15. Built in Roadbook T-151: `about` (`ai_lab`, `ai_tool`, `data_tool`, `other`) in the detail call, and a banner needs `about` other than `other`. The Teams post (T-153) takes `ai_lab` and `data_tool`.

Pilot (`pilot-about.ts`, answers in `pilot-about.json`; the first wording in `pilot-about-v1.json`): `about` asked alone of the 23 stories flagged from 11-14 to 12-06 and the 5 test-fixture stories, 56 Jev calls over two wordings. A story the Spotted log had pruned went without its description. The first wording put the Forbes story on the Fireworks breach under `other` (0.36), so the second asks for the victim, not the attacker, and lists an inference provider under `ai_tool`.

With the second wording, the new rule (severity 1.15 or more, a vendor, researcher or press claim, `about` not `other`) gives 7 banner-grade stories in 23 days, 5 events once the three prompt-leak stories of 11-22 count as one, against 6 events for the old rule:

| Day   | Story                                                       | Severity   | `about` (confidence) | Old rule | New rule | Right?                                                           |
| ----- | ----------------------------------------------------------- | ---------- | -------------------- | -------- | -------- | ---------------------------------------------------------------- |
| 11-14 | CVE-2026-6460 in Postgres                                   | 1.70       | data_tool (1.00)     | banner   | banner   | yes                                                              |
| 11-18 | Microsoft agent-framework on PyPI with a credential stealer | 1.99       | ai_tool (0.95)       | banner   | banner   | yes                                                              |
| 11-21 | Leaky AI supply chain (a trend article)                     | 1.53       | other (0.44)         | banner   | none     | yes                                                              |
| 11-22 | Data Processing Incidents on Inference Providers            | 1.21       | ai_tool (0.96)       | none     | banner   | yes, a prompt leak at inference providers                        |
| 11-22 | Together.ai: Prompt Leakage for Requests                    | 1.25       | ai_tool (0.99)       | none     | banner   | yes                                                              |
| 11-22 | Prompt Canaries Detect Prompt Leaks at AI Providers         | 1.17       | ai_lab (0.69)        | none     | banner   | yes, the same event as the two above                             |
| 11-22 | FBI's criminal database hacked (two stories)                | 1.31, 1.35 | other (1.00)         | none     | none     | yes                                                              |
| 11-29 | GGUF models with malware on Hugging Face                    | 1.64       | ai_tool (0.92)       | banner   | banner   | yes                                                              |
| 11-29 | Character.ai auctions 21M users' conversations              | 1.70       | ai_tool (0.91)       | banner   | banner   | doubtful: an AI service by the letter, but no tool a reader uses |
| 12-04 | DoorDash customer data, AI-assisted breach                  | 1.98       | other (1.00)         | banner   | none     | yes                                                              |

So 6 of 7 stories are right (4 of 5 events), against 3 of 6. Three of the seven are one event on 11-22. The same-event check of the Spotted pool (`dropSameDayRepeats`) runs on rows, not on banner lines, so T-152 has to make one banner line of one event. Character.ai stays a banner under any wording that keeps "an AI service" in scope, as the spec's scope sentence does.

### Decisions the banner build waits on

All three were taken by the maintainer on 2026-12-06: the fifth question goes into the rule first, the TypeSafe balance covers the pilot, and the severity bar drops to 1.15.

## Order of work

1. Spike: done, `spike/results.md`.
1. Placement: decided.
1. The story question with its verdict cache and trace. Nothing shows yet.
1. The marker and the own slot.
1. A week of runs: the cost in tokens, and every line the banner rule would have shown, checked by hand. Done: "Step 5: three weeks of runs".
1. The banner on the pages, the Overview and in both messages. Done: Roadbook T-152 and T-153.
1. The release-line feed, then the state and the incident-to-fix link.

`GLOSSARY.md` and `AGENTS.md` change with the step that changes what they describe.
