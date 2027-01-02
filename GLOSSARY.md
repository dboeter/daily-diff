# Daily Diff

A digest generator for data & AI, in two equal halves: it turns releases, vendor notes, lab posts, legislation and community stories of data platforms, the open-source data stack, AI agents and AI models into reports a data or AI practitioner can read in one sitting.

## Language

### Publication

**Run**: one execution of the pipeline, scheduled or manual. _Avoid_: Job, build.

**Weekly Run**: a run that also produces the Weekly Digest.

**Digest**: the set of reports of one cadence for one day; a Daily Digest and, on the weekly day, a separate Weekly Digest. _Avoid_: Edition, run output.

**Daily Digest**: Data Platforms, Data Stack, AI Agents, AI Models & Labs and Data & AI Policy.

**Weekly Digest**: the Trends page and the Weekly Diff, published once a week. _Avoid_: Weekly rollup (the retired summary of a week's dailies).

**Report**: one titled document within a digest. _Avoid_: Digest (for a single report), summary.

**Window**: the time range a report's data covers. _Avoid_: Period (reader-facing only).

**Summary**: LLM-written text inside a report, as opposed to code-rendered parts. _Avoid_: Report.

**Failure Notice**: fixed text standing in for a failed summary; not a Quiet project. _Avoid_: Placeholder.

**Highlights**: the few items from a digest picked for notifications and the web UI's Overview; not the `## Highlights` section itself. _Avoid_: Summary, brief.

**Overview**: the web UI page for one day: security banner, morning edition article when available (or each report's Highlights grouped by domain), Coming up, Full coverage, Also talked about and Policy talk.

**Report Bar**: the line under a report's title linking the day's Overview and its other reports. _Avoid_: Nav, menu.

**Tracked**: the part of a daily page built from `config.yml` lists (projects, vendor feeds, legislative files, policy feeds) and lab posts, with a quiet line when there is no news. Nothing moves from Spotted to Tracked without a config edit.

**Spotted**: the best community stories (Hacker News, Lobste.rs, Dev.to) that are not a Tracked Project's News Item, routed by topic and shown once. _Avoid_: Discussions, Worth a Look.

**Also talked about**: the Overview's list of the day's most-discussed community stories that no page shows: `other` topic stories and stories under the Spotted topic bar. Policy stories have their own **Policy talk** list.

**Policy talk**: the Overview's list of the day's most-discussed policy-topic community stories, beside Also talked about with its own slots.

**Coming up**: dated items of the next 30 days (Data & AI Policy deadlines and calendar, Data Platforms Action required dates, Stealth Model expiries), listed on the Overview and in Telegram; Data & AI Policy also ends with its own.

### Tracking

**Tracked Project**: one named entry on a repo list in `config.yml` (Databricks and Snowflake on Data Platforms; the open-source stack on Data Stack; Coding agents & assistants and Agent tooling on AI Agents), followed for releases, hot issues and news. _Avoid_: Repo, agent (for a list entry).

**Repo**: the GitHub repository a Tracked Project or trending row points at. _Avoid_: Project (for the repository itself).

**Release**: a stable release of a Tracked Project. _Avoid_: Release (for a prerelease).

**Prerelease**: a nightly, alpha, beta, release candidate, preview or canary build. _Avoid_: Release, preview.

**Hot Issue**: an open issue on a Tracked Project's repo with real engagement (comments plus 👍), or less on a regression or security issue, however old; counted without bots and bare slash commands; shown once. _Avoid_: Popular issue.

**News Item**: a community story or Community Feed post naming a Tracked Project that Jev judges is about it (not a passing mention). Lab posts and a project's place on GitHub Trending are not News Items. _Avoid_: Mention.

**News Match**: the link between a News Item and the Tracked Project it names. _Avoid_: Match (bare).

**Repeat**: a line reporting an event another line shows today or on the last two published days, with no new development; dropped by the Same-event Check, and out of later digests too. A follow-up with new facts is not a Repeat. _Avoid_: Duplicate (that is one item listed twice).

**Same-event Check**: keeps one line per event across pages (not prose, standing tables or Trends' ranking tables): in code for identical items, by Jev for the same event. A primary source stays over a Hot Issue, and a Hot Issue over a community story, but a story on a model also stays beside its price listing. The check names the line each Repeat repeats, and that line links it as "also on Hacker News"; a line it cannot match to one, or that has news of its own beside it, is kept. _Avoid_: Dedup.

**Vendor Feed**: a data platform's release notes (Databricks, Snowflake, Azure / Fabric / Power BI, BigQuery) read by Data Platforms; a Snowflake behavior-change bundle is one item. _Avoid_: Blog, vendor news.

**Community Feed**: an engineering blog or newsletter (RSS/Atom) a data page reads via `config.yml`'s `page`; a post about a Tracked Project is its News Item, the rest Jev judges for News & discussion. _Avoid_: Blog feed, source.

**News & discussion**: a data page's section of Community Feed posts Jev kept that are no Tracked Project's News Item. Not Spotted. _Avoid_: Blogs, Reading list.

**Quiet**: a Tracked Project with nothing worth reporting in the window; a failed check is not Quiet. _Avoid_: Inactive, idle.

**Stealth Model**: an unannounced model offered anonymously on OpenRouter under a code name. _Avoid_: Cloaked model, anonymous model.

### Trending

**New**: an item that first appeared recently, marked 🆕; in Action required, a date the page shows for the first time. _Avoid_: Fresh, hot (for an existing item).

**Rising**: an existing item whose usage jumped recently; not New. _Avoid_: New, trending (for momentum alone).

**Trending**: an item in the weekly Trends page's agent, data or Hugging Face tables two weeks in a row or more. Only Hugging Face shows 🔥. _Avoid_: Hot, popular.

**Security Marker**: 🔓 before a story's title: Jev flagged it as a security or privacy event in an AI tool, AI provider or data tool. A Security Advisory carries it too. Unconfirmed claims also read "Not confirmed by the vendor, a researcher or the press" and make no Highlight: claims that are likely one person's, and every claim in a post on a forum or social network. _Avoid_: Alert, warning.

**Security Advisory**: a published flaw of high or critical severity in a package of the data stack (`data.advisories` in `config.yml`), from GitHub's advisory database. A data page lists it once, in its Security advisories section, with the version to update to. _Avoid_: Vulnerability, Security event (that is a community story).

**Security Banner**: 🚨 lines above Highlights on every page published that day and at the top of the Overview, one per severe security event: Jev severity ≥ 1.15, a confirmed claim (by vendor, researcher or press, on a page of theirs), and about an AI lab, another AI tool/service or a data platform/tool. Code-written, shown once the day its story is first seen; several stories on one event are one line. Under it stands its **advice**: the source's own sentences on who is affected and what to do about the event. _Avoid_: Alert, Security section.

**Established Repo**: a repo that is not New; only Established Repos appear in the agent category tables. Data tables also take New repos with enough stars.

**Star Gain**: stars a repo gained in the last 7 days. _Avoid_: Momentum.

**Relative Gain**: Star Gain divided by the stars a week earlier.

**In Scope / Out of Scope**: whether a trending item belongs in one of the Categories. _Avoid_: Relevant, irrelevant.

**Category**: the kind of project an In Scope item is, deciding its Trends table. Five agent categories under Agents & coding tools: **Coding Agent** (writes code), **Agent Harness & Framework** (harness, SDK, framework or runtime), **Multi-Agent & Orchestration** (runs and coordinates agents), **Agent Tooling** (memory, context, skills, MCP servers, sandboxes), **Other Agent** (personal, research, browser or vertical agents). Six data categories under Data tools: **Pipelines & Orchestration**, **Query Engines & Databases**, **Lakehouse & Table Formats**, **Streaming**, **Quality, Catalogs & Lineage**, **Other Data Tool**.

**Standalone Tool**: a product someone runs on its own (CLI, IDE, app, cloud agent); plugins, MCP servers and proxies are not. _Avoid_: Product, app (for this distinction).

**Radar**: the Trends page's weekly list of Standalone Tools drawn from GitHub, OpenRouter and npm. Agents only; data tools never appear. _Avoid_: New-agents list, watchlist.

**Data Radar**: the Trends page's Data tools section: data category tables of open-source repos with 1,000+ stars ranked by Star Gain from a weekly GitHub search over data topics. _Avoid_: Data trends, data watchlist.

**Signal**: a paragraph of the Trends page's Signals: a short news story on code-computed figures, with a bold headline that states a fact. _Avoid_: Trend, insight.

**Reading**: a sentence of interpretation in the Weekly Diff, set in italics. A Signal states what its figures prove instead. _Avoid_: Takeaway, analysis.

**Cross-source Match**: the judgment that an OpenRouter app, npm package and repo are the same product. _Avoid_: Match (bare), link.
