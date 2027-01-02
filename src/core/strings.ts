/**
 * Centralized report strings: report names, labels, footers and status messages.
 */

import type { Jurisdiction } from "./config.ts";

// ---------------------------------------------------------------------------
// Status & error messages (used in index.ts)
// ---------------------------------------------------------------------------

export const MSG = {
  projectsNoActivity: "No stable releases, hot issues or news items today.",
  summaryFailed: "⚠️ Summary generation failed.",
} as const;

/**
 * A page's only Highlight when code dropped every bullet the model wrote (`dropNoHighlightRows`).
 * Not in MSG: MSG notices mark a failed call. highlights.json leaves both out.
 */
export const NO_HIGHLIGHT_NOTE = "No item stands out today.";

// ---------------------------------------------------------------------------
// Report headers & labels (used in markdown.ts, index.ts)
// ---------------------------------------------------------------------------

/**
 * Report names and GitHub issue labels. Each live report has one name: its H1, its GitHub issue title,
 * its web UI page-list entry and RSS label and its Telegram label all derive from it. Until
 * October 2026 a report could carry four different ones ("Agent Tooling
 * Weekly" in the H1, "AI Infrastructure Digest" in the sidebar). Names stay
 * cadence-neutral: the archive holds daily and weekly issues of a report.
 */
// In reading order: the report bar and the web UI's page list show them this way. A report's mark is a
// square: `emoji` where only text goes (issue titles, the report bar, Telegram, Teams), `color` its
// hex value (manifest.json `colors`; the web UI shows no report colors). Green and red squares
// are left out: those colors mean added and going away (the diff gutter), and the black square is
// the Overview's. Every other square is taken, so Data Stack's mark is a circle, in its square's
// neighbour's color (`.scratch/data-and-ai/spec.md`, Defaults).
export const REPORTS = {
  "data-platforms": { emoji: "🟨", color: "#FDCB58", name: "Data Platforms", label: "data" },
  "data-stack": { emoji: "🟡", color: "#FDCB58", name: "Data Stack", label: "data-stack" },
  "ai-agents": { emoji: "🟪", color: "#9D7BDB", name: "AI Agents", label: "agents" },
  "ai-models": { emoji: "🟦", color: "#55ACEE", name: "AI Models & Labs", label: "models" },
  policy: { emoji: "🟧", color: "#F4900C", name: "Data & AI Policy", label: "policy" },
  // Weekly Diff is the article's own name, the maintainer's choice of 2026-11-16: the one name
  // with a cadence word, on a page that has no daily edition.
  weekly: { emoji: "⬜", color: "#B0B7BF", name: "Weekly Diff", label: "weekly" },
  trends: { emoji: "🟫", color: "#C1694F", name: "Trends", label: "trends" },
} as const satisfies Record<string, { emoji: string; color: string; name: string; label: string }>;

export const isReportId = (id: string): id is ReportId => Object.hasOwn(REPORTS, id);

export type ReportId = keyof typeof REPORTS;
export const LIVE_REPORT_IDS = Object.keys(REPORTS) as ReportId[];

/**
 * The four page ids renamed on 2026-12-13 (`.scratch/data-and-ai/spec.md`, milestone 6), each with
 * its id now: the id names its half, and the shared pages have no prefix. The archive's days before
 * then keep their files under the old id (docs/reports.md, Archive), so a reader of an earlier day
 * looks for both names (`reportFileIds`), and an old link, feed or MCP type reaches the page
 * (`currentReportId`, manifest.json `aliases`).
 */
export const OLD_REPORT_IDS: Readonly<Record<string, ReportId>> = {
  "ai-data": "data-platforms",
  "ai-policy": "policy",
  "ai-trends": "trends",
  "ai-weekly": "weekly",
};

/** The id a page has now: an id from before the rename gives its new id, any other id itself. */
export const currentReportId = (id: string): string =>
  Object.hasOwn(OLD_REPORT_IDS, id) ? OLD_REPORT_IDS[id]! : id;

/** A live report's file names in `digests/<date>/`: its id, then its id before the rename, if any. */
export const reportFileIds = (id: ReportId): string[] => [
  id,
  ...Object.keys(OLD_REPORT_IDS).filter((old) => OLD_REPORT_IDS[old] === id),
];

/**
 * The reports that run weekly (see WEEKLY_REPORT_WEEKDAY in date.ts); the
 * rest are daily. The one list: the issue retention groups (github.ts) and the
 * web UI's week group (manifest.json `weekly`) derive from it.
 */
export const WEEKLY_REPORT_IDS: ReportId[] = ["weekly", "trends"];

/** Each live report in one line, for `llms.txt` (`pnpm manifest`); README's page table says the same. */
export const REPORT_ABOUT: Record<ReportId, string> = {
  "data-platforms":
    "Databricks, Snowflake, Azure / Fabric, AWS and GCP: vendor changes that need action, release notes and the vendors' open-source repos",
  "data-stack":
    "Releases, hot issues and news of the open-source data stack it tracks, and posts from its blogs",
  "ai-agents": "Releases, hot issues and news of the coding agents and agent tooling it tracks",
  "ai-models":
    "New posts from Anthropic, OpenAI, Google DeepMind and Meta AI, newly listed models and stealth models",
  policy:
    "New data and AI legislation, regulation and guidance in the EU, the Netherlands and the US, with dates",
  weekly: "One article on what changed in the week and what it means",
  trends: "What is rising: data and AI tools, models, papers and the week's most discussed stories",
};

/** A report file's H1. */
export const reportHeading = (id: ReportId, dateStr: string) => `# ${REPORTS[id].name} ${dateStr}`;

/** A report's GitHub issue title. */
export const reportIssueTitle = (id: ReportId, dateStr: string) =>
  `${REPORTS[id].emoji} ${REPORTS[id].name} ${dateStr}`;

/**
 * The marks and names a report's issues carried before today's, newest first: the archived issues keep
 * them. Read from the repository's issues on 2026-12-27; an issue without the report's label is left
 * out, since `editGitHubIssue` finds an issue by its label too.
 */
const OLD_ISSUE_NAMES: Partial<Record<ReportId, readonly string[]>> = {
  "data-platforms": ["🟨 Data Engineering", "🗄️ Data Engineering", "🗄️ Data Engineering Watch"],
  "ai-agents": ["🤖 AI Agents", "🤖 AI Agents Digest"],
  "ai-models": ["🧠 AI Models & Labs"],
  policy: ["🟧 AI Policy", "⚖️ AI Policy", "⚖️ Policy Watch"],
};

/** Every title a report's issue of that day can have: today's (`reportIssueTitle`), then the old ones. */
export const reportIssueTitles = (id: ReportId, dateStr: string): [string, ...string[]] => [
  reportIssueTitle(id, dateStr),
  ...(OLD_ISSUE_NAMES[id] ?? []).map((name) => `${name} ${dateStr}`),
];

/**
 * Wording of the repo sections (config.yml agents and agent_tooling in the
 * agents report, the data sections in the data report), all daily: an infra
 * report was a weekly one of its own until October 2026. What a
 * section covers and its LLM subject live in config.yml next to its repos, so
 * re-scoping it is a config edit.
 */
export const PROJECT_SCOPE = { window: "last 24h", period: "today" } as const;

/**
 * The link a kept line carries to a line the same-event check dropped as its repeat
 * (`src/spotted/same-event.ts`): after a table row's title, and under a project's section.
 */
export const SAME_EVENT = {
  alsoOn: "also on",
  projectAlsoOn: "Also on",
} as const;

/**
 * A hot issue's row, written by code (`withHotIssueLinks`): `label` is the bullet's bold label, in
 * the prompt's bullet form and matched in the rendered section.
 */
export const HOT_ISSUE = {
  label: "Hot issue",
} as const;

const SOURCES = "Sources:";
const generated = (utcStr: string) => `Generated: ${utcStr} UTC`;

/** The meta line under every report's H1. */
export const REPORT_META = {
  sources: (list: string) => `${SOURCES} ${list}`,
  /**
   * The meta line itself, one template on every page: the page's counts (each `Name: n`), then its
   * sources where the list says something (policy, Trends, Weekly Diff), then when it was generated.
   */
  line: (parts: string[], utcStr: string) => `> ${[...parts, generated(utcStr)].filter(Boolean).join(" | ")}`,
  /** A repo page's count of prereleases its sections left out (stable releases only). */
  prereleasesSkipped: (n: number) => `Prereleases skipped: ${n}`,
  /** The count of a page's Spotted rows, last of its counts. */
  spotted: (n: number) => `Spotted: ${n}`,
} as const;

/** "1 comment", "2 comments". */
export const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** One line naming a page's tracked sections with nothing to show (the models page, the data report). */
export const nothingNew = (names: string[], period = "today") =>
  `Nothing new from ${names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0]} ${period}.`;

/** The report bar's first link: the day's overview of every report's highlights. */
export const OVERVIEW = { emoji: "⬛", name: "Overview" } as const;

/** The digest's name as its wordmark writes it, lowercase, where plain text opens a message (Telegram, Teams). */
export const WORDMARK = "daily diff";

/** The morning edition uses the dated title on days without a lead headline. */
export const DAILY_EDITION = {
  fallbackTitle: (date: string) => `Daily Diff ${date}`,
  headings: {
    attention: "Needs attention",
    data: "Data",
    ai: "AI",
    policy: "Policy",
  },
  /** Where an entry stands that is a big story of the past week, for the editor and the trace only. */
  weekPlace: "Discussed this week",
  weekText: "(title only)",
  /** Opens a story that rests mostly on those. */
  weekLabel: "**Past week:**",
  /** Ends Monday's opening, the Weekly Diff's first story. */
  weeklyLink: "Read the Weekly Diff",
  /** Its GitHub issue, where readers say whether it was useful. */
  issueLabel: "daily",
  issueTitle: (date: string) => `${OVERVIEW.emoji} Daily Diff ${date}`,
  feedback: {
    /** Closes the issue. */
    issue:
      "Was this edition useful? React to this issue with 👍 or 👎, or comment what was missing or not worth your time.",
    /** Closes the message, followed by the link to the issue. */
    question: "Was this useful?",
    link: "👍 or 👎 on GitHub",
  },
} as const;

/**
 * The diff gutter's sign on a highlight about something going away (deprecation, retirement,
 * removal, end of support, shutdown), the minus sign U+2212; an unsigned highlight reads as +.
 * Only the model writing Highlights knows which is which, so it writes the sign.
 */
export const GOING_AWAY = "−";

/**
 * The table columns of prose (a row's summary, an action's what to do), by header. The web UI
 * shows a table with such a column as items: the prose cell at full width under the row's other
 * cells. A header renamed in a table below must be renamed here too.
 */
export const PROSE_COLUMNS = ["Summary", "What to do"];

// Every table of dated items has one column order: the date, the linked item, its source (or lab,
// platform), the table's own columns, the prose column last. Headings are in sentence case.

/** The Overview's lists of stories routed to no page (talked-about.json): `policy`, then the rest. */
export const TALKED_ABOUT = { heading: "Also talked about", policyHeading: "Policy talk" } as const;

/** The dated items of the next 30 days from every page (coming-up.json), on the Overview and in Telegram. */
/** The line under the edition on what the run checked (`src/reports/coverage.ts`). */
export const COVERAGE = {
  answered: (answered: number, total: number) =>
    answered === total ? `All ${total} sources answered.` : `${answered} of ${total} sources answered.`,
  /** Opens the line, with the `*` of its italics or without. */
  opening: /^\*?(?:All \d+|\d+ of \d+) sources answered\./,
  notChecked: (names: string) => `Not checked: ${names}.`,
  more: (count: number) => `${count} more`,
  quiet: (pages: string) => `Nothing new: ${pages}.`,
  partlyQuiet: (pages: string) => `Nothing new in the sources that answered: ${pages}.`,
  notWritten: (pages: string) => `New items, but the page could not be written: ${pages}.`,
  /** The check without which no story can become an alert. */
  securityCheck: "security alerts from community stories",
  advisories: "GitHub security advisories",
  openRouter: "OpenRouter",
  /** A page's sources when the whole fetch failed before it knew them apart. */
  allOf: (page: string) => `every source of ${page}`,
  /** A page's sources answered, and choosing from them failed. */
  selection: "the selection of new items",
  issuesOf: (project: string) => `issues of ${project}`,
  changelogOf: (lab: string) => `changelog of ${lab}`,
} as const;

export const COMING_UP = {
  heading: "Coming up",
  stealthTitle: (name: string) => `${name} (stealth model) expires`,
  stealthSource: "OpenRouter",
} as const;

/**
 * Section headings of the LLM-written reports: every page opens with
 * Highlights; the weekly Trends page ends in Signals, the one place for trend
 * claims. Until October 2026 each prompt named its own ("Today's Highlights"
 * in a weekly report, "Research Trend Signal", "Community Pulse", …).
 */
export const SECTIONS = {
  highlights: "Highlights",
  signals: "Signals",
} as const;

// Weekly: the week's article (src/weekly/). The model writes the whole body; these are its meta line.
export const WEEKLY_REPORT = {
  /** The items the week's pages showed, which the article was written from. */
  items: (n: number) => `Items: ${n}`,
  sources: (from: string, to: string) => `the pages of ${from} to ${to}`,
} as const;

// Weekly: what is moving. The prose call writes Highlights and Signals around the rest.
export const TRENDS_REPORT = {
  /** The meta line's counts: the rows of each table section the page shows. */
  counts: (tools: number, data: number, models: number, papers: number, discussed: number) =>
    `Agents & tools: ${tools} | Data tools: ${data} | Models: ${models} | Papers: ${papers} | Most discussed: ${discussed}`,
  sources:
    "GitHub Trending + GitHub Search API + OpenRouter + npm + Hugging Face + arXiv + Hacker News + Lobste.rs + Dev.to",
  agentsHeading: "Agents & coding tools",
  /** The data radar: the data category tables, rendered in code like the agents' (renderTrendingTables). */
  dataHeading: "Data tools",
  dataLegend:
    "<details><summary>How to read this</summary>\n\nOpen-source projects with at least 1,000 stars that gained 50 or more in seven days. Growth compares stars gained in seven days with the starting total. 🆕 marks projects created in the last 14 days.\n\n</details>",
  /** Retired heading, kept so weekly source parsing strips it from archived Trends pages. */
  candidatesHeading: "Candidates to track",
  modelsHeading: "Models",
  openRouterHeading: "OpenRouter usage",
  /** Code only: the rankings snapshot is one day's tokens. */
  openRouterIntro: (date: string, lastWeek = false) =>
    `Top models by tokens (prompt + completion) on OpenRouter${date ? ` on ${date}` : ""}, one day's snapshot.` +
    (lastWeek ? " Last week: the model's rank on last week's page, new when it was not ranked there." : ""),
  openRouterHeader: "| # | Model | Tokens |\n| ---: | :--- | ---: |",
  /** With a ranking saved by the previous weekly run: its rank, or "new" for a model not in it. */
  openRouterHeaderLastWeek: "| # | Model | Tokens | Last week |\n| ---: | :--- | ---: | :---: |",
  openRouterNewcomer: "new",
  hfHeading: "Hugging Face trending",
  /** Code only (`renderHfTable`). */
  hfIntro:
    "*Ranked by likes gained in the last 7 days; 🔥 also on last week's Trends page; quantised copies of a release share its row.*",
  hfHeader:
    "| # | Model | Likes (total) | Downloads (30 days) | Summary |\n| ---: | :--- | ---: | ---: | :--- |",
  researchHeading: "Research",
  researchTableHeader: "| Paper | Summary |\n| :--- | :--- |",
  mostDiscussedHeading: "Most discussed",
  // Tables rendered in code (renderTrendingTables), one `##` per table, nested under agentsHeading or dataHeading.
  radarHeading: "🚀 Agent & coding tool radar",
  radarHeader: "| Tool | Last 7 days | Summary |\n| :--- | ---: | :--- |",
  radarLegend:
    "<details><summary>How to read this</summary>\n\n" +
    "🆕 tools were created or listed in the last 14 days and appear first. " +
    "OpenRouter tokens and npm downloads compare with the previous report when available. Ranks are by tokens among OpenRouter's public apps. " +
    "GitHub growth is stars gained in seven days divided by the starting total.\n\n</details>",
  categoryHeader:
    "| Project | Stars gained (7 days) | Growth | Total stars | Summary |\n| :--- | ---: | ---: | ---: | :--- |",
  categoryTitles: {
    coding_agent: "🧑‍💻 Coding agents",
    harness_framework: "🧰 Agent harnesses & frameworks",
    multi_agent: "🕸️ Multi-agent & orchestration",
    agent_tooling: "🔌 Agent tooling",
    other_agent: "🤖 Other agents",
    data_pipelines: "🔀 Pipelines & orchestration",
    data_engines: "🗄️ Query engines & databases",
    data_lakehouse: "🧊 Lakehouse & table formats",
    data_streaming: "🌊 Streaming",
    data_governance: "🧭 Quality, catalogs & lineage",
    other_data: "📊 Other data tools",
  },
} as const;

// Community stories routed by topic (src/spotted/), rendered in code on their topic's page.
/** The 🔓 marker of a story Jev flagged as a security or privacy event (`src/security/stories.ts`). */
export const SECURITY = {
  marker: "🔓 ",
  /**
   * Opens the summary cell or news bullet of a flagged story whose claim Jev did not find backed by the
   * vendor, a researcher or the press: one person's report, an unclear source, or no answer (a failed call).
   * Worded to be true in all three cases (maintainer, 2026-11-13: no allegation shown as fact).
   */
  unconfirmed: "*Not confirmed by the vendor, a researcher or the press.* ",
  /** Ends such a story's title in `talked-about.json`. */
  unconfirmedTitle: " (not confirmed)",
  /** Opens each line of the banner above a page's title (`src/security/banner.ts`): not the row's 🔓, nor the Data page's ⚠️. */
  bannerMarker: "🚨 ",
  /** What the weekly source calls the banner, as the place that showed a story. */
  bannerHeading: "Security banner",
  /** A banner line's source when the story is a text post, with no article of its own. */
  bannerPost: (source: string) => `a ${source} post`,
  /** The key of the banner lines in `highlights.json`, beside the pages' ids. */
  bannerKey: "banner",
  /** Who is affected and what to do, in the source's own words (`src/security/advice.ts`). */
  affected: (quote: string) => `Who is affected: “${quote}”`,
  step: (quote: string) => `What to do: “${quote}”`,
  /** The page was read and no sentence tells a reader what to do. */
  noStep: "What to do: no step for readers found in the source.",
  /** The page or the check on it gave no answer: apart from "no step", which is about the source. */
  unreadStep: "What to do: not checked, open the source.",
  /** Between a banner line's date and its advice: one Markdown line, so whatever reads the 🚨 line has both. */
  adviceBreak: "<br>",
};

export const SPOTTED = {
  heading: "Spotted",
  tableHeader: "| Story | Source | Discussion | Summary |\n| :--- | :--- | :--- | :--- |",
  datedTableHeader: "| Date | Story | Source | Discussion | Summary |\n| :--- | :--- | :--- | :--- | :--- |",
  /** The Source column, and the source of a story matched as project news. */
  sources: { hn: "Hacker News", lobsters: "Lobste.rs", devto: "Dev.to" },
  /** The Discussion cell, e.g. "312 points, 95 comments"; a Dev.to story's points are reactions. */
  counts: (source: "hn" | "lobsters" | "devto", points: number, comments: number) =>
    `${plural(points, source === "devto" ? "reaction" : "point")}, ${plural(comments, "comment")}`,
} as const;

// Daily: AI legislation, regulation and official guidance. The table is rendered in code.
export const POLICY_REPORT = {
  /** One section per jurisdiction, in the report's order (config.ts JURISDICTIONS). */
  headings: {
    eu: "EU",
    nl: "Netherlands",
    us_federal: "US federal",
    us_states: "US states",
    other: "Elsewhere",
  } satisfies Record<Jurisdiction, string>,
  // Stage is "—" for items without one (most feed items).
  tableHeader: "| Date | Item | Source | Stage | Summary |\n| :--- | :--- | :--- | :--- | :--- |",
  /** The last section: open deadlines and calendar dates of the next 30 days (src/policy/deadlines.ts). */
  deadlinesHeading: "Coming up",
  /** Names that open many titles, with the abbreviation Coming up shows for them (`comingUpTitle`). */
  deadlinesShortNames: { "European Health Data Space": "EHDS" } as Record<string, string>,
  deadlinesWindow: "Deadlines and dates in the next 30 days.",
  deadlinesHeader: "| Date | Item | Source |\n| :--- | :--- | :--- |",
  /** The source column of a config.yml `policy.calendar` date. */
  calendarSource: "Calendar",
  /** After the jurisdiction sections: items from `kind: news` feeds (news and commentary outlets). */
  newsHeading: "News & commentary",
  newsTableHeader: "| Date | Item | Source | Summary |\n| :--- | :--- | :--- | :--- |",
  /** The meta line's count, and the log's. */
  newItems: (n: number) => plural(n, "new item"),
  /** The meta line's count, in the `Name: n` form every page's counts have. */
  newItemsCount: (n: number) => `New items: ${n}`,
  noNewItems: "No new items, skipping report.",
  noData: "No data available, skipping report.",
} as const;

// Daily, two pages: Data Platforms (the vendors and their repos) and Data Stack (the open-source
// data stack). Fixed section headings, in report order; config.yml's section titles are README's
// (and the agents report's headings).
export const DATA_REPORT = {
  headings: {
    databricks: "Databricks",
    snowflake: "Snowflake",
    cloud: "Azure / Fabric, AWS & GCP",
    data_stack: "Open-source stack",
  },
  /** The table rows, and apart the links of the `alsoNew` lines: on 2026-11-10 "15" stood above 20 linked notes. */
  vendorCount: (count: number, alsoNew = 0) =>
    `Vendor items: ${count}${alsoNew ? ` | Also new: ${alsoNew}` : ""}`,
  vendorTableHeader: "| Date | Item | Source | Summary |\n| :--- | :--- | :--- | :--- |",
  /** A section whose rows all share one source: the Source column would repeat it in every row. */
  vendorTableHeaderOneSource: "| Date | Item | Summary |\n| :--- | :--- | :--- |",
  /** Leads the line of links under a vendor table: today's kept items over the cap. */
  alsoNew: "Also new:",
  /** Marks a deprecation, retirement, breaking or behavior change in the Item cell. */
  deprecationMarker: "⚠️",
  /** Code-rendered after the sections: the community feed posts (blogs, newsletters) Jev kept that named no tracked project. */
  communityHeading: "News & discussion",
  communityTableHeader: "| Date | Post | Source | Summary |\n| :--- | :--- | :--- | :--- |",
  /** Code-rendered after Open-source stack: the data repos' stable releases no earlier report showed. */
  releasesHeading: "Releases this week",
  releasesTableHeader: "| Date | Project | Version | Summary |\n| :--- | :--- | :--- | :--- |",
  /** Code-rendered after Highlights: the open end dates of reported deprecations. */
  actionHeading: "Action required",
  actionTableHeader: "| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |",
  /** Before the link of an Action required row that the page shows for the first time. */
  newMarker: "🆕",
  /** Under the new rows, or alone without one, in the page's issue. */
  openActions: (count: number, url: string) =>
    `Dates reported earlier are on the page: [all ${count} open dates](${url}).`,
  /** Code-rendered after Action required: new advisories for the packages of config.yml `data.advisories`. */
  advisoryHeading: "Security advisories",
  advisoryTableHeader: "| Date | Item | Severity | What to do |\n| :--- | :--- | :--- | :--- |",
  /** Marks an AI feature in a data platform (`aiInData`) in the Item cell. */
  aiMarker: "🤖",
  /** The last section, code only: links to today's Data & AI Policy items that are EU data law. */
  dataLawHeading: "EU data law",
  noNewItems: "No vendor items, releases, hot issues or news in the tracked data projects, skipping report.",
  stackNoNewItems: "No releases, hot issues or news in the open-source data stack, skipping report.",
} as const;

// Daily: Anthropic, OpenAI, Google DeepMind and Meta AI posts, models newly listed on OpenRouter, stealth models, Spotted.
export const MODELS_PAGE = {
  labHeading: "Lab announcements",
  labTableHeader: "| Date | Post | Lab | Summary |\n| :--- | :--- | :--- | :--- |",
  /** The Lab column. */
  labs: { anthropic: "Anthropic", openai: "OpenAI", deepmind: "Google DeepMind", meta: "Meta AI" },
  /** Below the table when more new posts came in than it shows. */
  morePosts: (n: number) => `${n} more posts not shown.`,
  /** A lab's line on its first crawl, when every post URL it lists is new. */
  firstCrawl: (lab: string, n: number) =>
    `First crawl of ${lab}: ${n} posts recorded; new posts are listed from the next run.`,
  noPosts: "No new posts today.",
  siteFailed: (lab: string) => `⚠️ ${lab}: post list fetch failed.`,
  modelsHeading: "New on OpenRouter",
  modelsTableHeader: "| Listed | Model | Context | Summary |\n| :--- | :--- | :--- | :--- |",
  /** Before a new model's variants in its Model cell: "also: Pro, batch". */
  variantsLead: "also:",
  noModels: "No new models listed today.",
  catalogUnavailable: "⚠️ OpenRouter model catalog unavailable.",
  /** One line in place of the tracked sections with nothing to show, named by `emptyNames`. */
  emptyNames: {
    // "and": nothingNew joins the names with "or", and a second "or" made the list unreadable (2026-11-01).
    labs: "the labs (Anthropic, OpenAI, Google DeepMind and Meta AI)",
    models: "OpenRouter's new listings",
    stealth: "OpenRouter's stealth models",
  },
  counts: (posts: number, models: number) => `Lab posts: ${posts} | New models: ${models}`,
  noContent: "No lab posts, new models, new stealth models or Spotted stories, skipping report.",
} as const;

// Rendered daily on the models page (buildStealthSection).
export const STEALTH_SECTION = {
  title: "Stealth models on OpenRouter",
  none: "No stealth models listed on OpenRouter today.",
  unavailable: "⚠️ OpenRouter model catalog unavailable — stealth model status unknown.",
  header: "| Listed | Model | Expires | Status |\n| :--- | :--- | :--- | :--- |",
  isNew: "🆕 new",
  expiring: (days: number) => (days <= 0 ? "⏳ expires today" : `⏳ expires in ${days}d`),
  live: "live",
} as const;

// ---------------------------------------------------------------------------
// Footer (used in llm.ts)
// ---------------------------------------------------------------------------

export const FOOTER = {
  autoGen: "This digest is auto-generated by",
} as const;

// ---------------------------------------------------------------------------
// Report labels: RSS item titles, the Telegram message, and published in
// manifest.json (`labels`) for the web UI (site/index.html) and the MCP server
// (mcp/src/index.ts). The live reports' names plus the retired ones.
// ---------------------------------------------------------------------------

export const REPORT_LABELS: Record<string, string> = {
  ...Object.fromEntries(LIVE_REPORT_IDS.map((id) => [id, REPORTS[id].name])),
  // The archive's files under an id from before the 2026-12-13 rename carry their page's name.
  ...Object.fromEntries(Object.entries(OLD_REPORT_IDS).map(([old, id]) => [old, REPORTS[id].name])),
  // No longer generated: listed so archived reports stay reachable from the
  // web UI and RSS feed (REPORT_FILES) with a title. October 2026: ai-hn
  // (the daily Hacker News, Dev.to and Lobste.rs stories) moved to each page's
  // Spotted section and ai-web to ai-models; ai-trending, ai-hf and ai-arxiv
  // became sections of the weekly Trends page; ai-infra (weekly, its older
  // files cover inference engines, hence the label) and ai-cli were folded into
  // ai-agents, ai-community into ai-hn, and ai-ph dropped. The monthly
  // rollup was removed earlier.
  "ai-hn": "AI Discussions",
  "ai-web": "Lab Announcements",
  "ai-trending": "Agent & AI Coding Trends",
  "ai-hf": "AI Models",
  "ai-arxiv": "AI Research",
  "ai-infra": "AI Infrastructure Digest",
  "ai-community": "Tech Community AI Digest",
  "ai-cli": "AI CLI Tools Digest",
  "ai-ph": "Product Hunt AI Products Digest",
  "ai-monthly": "AI Tools Monthly Digest",
};

/** The line code writes under a Signal about a repository the digest covered (`src/trending/context.ts`). */
export const TRENDS_CONTEXT = {
  lead: "Also in the digest:",
  item: (link: string, kind: "release" | "hot-issue", date: string, earlier: boolean) =>
    `${link}, ${kind === "release" ? "released" : "a hot issue shown on"} ${date}${earlier ? TRENDS_CONTEXT.earlier : ""}`,
  earlier: ", before these 7 days",
};

/** The kinds of a news line in the Trends prose prompt (`src/trending/news.ts`); never on the page. */
export const TRENDS_NEWS = {
  kind: (kind: string, source: string) =>
    ({
      "lab-post": `announcement by ${source}`,
      model: "new model",
      "vendor-note": `release note of ${source}`,
      story: `story on ${source}`,
      "hot-issue": `issue reported at ${source}`,
    })[kind] ?? kind,
};

/**
 * Trends' facts block (`trendsFacts`, src/trending/facts.ts): the sentences code fills with the
 * figures it computed. They state changes and shares, never a row's place in a table: the prose
 * quotes their wording, and "row 3" or "across the 5 category tables" came from here.
 */
export const TRENDS_FACTS = {
  /** Opens the prose's paragraph on a quiet part of the page: no bold opening, and code keeps it without a link. */
  quietLead: "Little moved in",
  /** `shared`: the days two 7-day windows have in common, when the previous page is under 7 days older. */
  overlap: (previous: string, shared: number) =>
    `The figures of last week are from the page of ${previous}: its 7 days and this page's share ${shared} days, so name both dates and never write "last week" or "the week before".`,
  window: (date: string) => `in the 7 days to ${date}`,
  gainLeader: (half: string, row: string, window: string) =>
    `${half}: largest star gain: ${row} stars ${window}`,
  against: (figure: string, window: string) => `, against ${figure} ${window}`,
  gainNext: (ratio: string, row: string) => `; ${ratio}× the next largest, ${row}`,
  gainShare: (percent: string) => `; ${percent} of all stars gained by the projects compared there`,
  gainGrowth: (half: string, row: string, window: string) =>
    `${half}: fastest growth of the projects listed ${window}: ${row}`,
  gainScope: (half: string, min: number) =>
    `${half}: the page leaves out the projects compared there that gained fewer than ${min} stars; the share of all stars and the median project count them`,
  gainFaster: (half: string, now: string, before: string, rows: string) =>
    `${half}: gained more stars ${now} than ${before}: ${rows}`,
  gainSlower: (half: string, now: string, before: string, rows: string) =>
    `${half}: gained fewer stars ${now} than ${before}: ${rows}`,
  quietHalf: (median: string, window: string, except: string) =>
    `the median project's stars grew ${median} ${window}; ${except}`,
  quietNoGain: (window: string) => `no project compared there gained stars ${window}`,
  quietLowGain: (min: number, window: string) => `no project compared there gained ${min} stars ${window}`,
  quietExcept: (floor: string, rows: string) =>
    `of the projects listed, only these grew ${floor} or more: ${rows}`,
  quietNone: (floor: string, row: string) =>
    `none of the projects listed grew ${floor} or more; largest gain: ${row}`,
  quiet: (half: string, parts: string) => `QUIET: ${half}: ${parts}`,
  quietTables: (tables: string) =>
    `groups where little moved (other groups gained more, so never "elsewhere"): ${tables}`,
  quietTable: (title: string, row: string) => `${title} (largest gain in this group: ${row})`,
  quietTableNoGain: (title: string) => `${title} (no project gained stars)`,
  quietTableLowGain: (title: string, min: number) => `${title} (no project gained ${min} stars)`,
  apps: (source: string, unit: string, now: string, before: string) =>
    `${source} tools with figures, ${unit} ${before} → ${now}`,
  appsGrew: (rows: string) => ` grew: ${rows};`,
  appsFell: (rows: string) => ` fell: ${rows};`,
  appsFlat: (rows: string) => ` about the same: ${rows};`,
  /** Named, so that "the only one that fell" is not said of tools whose change nobody measured. */
  appsUnknown: (source: string, unit: string, before: string, rows: string) =>
    `${source} tools without a figure for their ${unit} ${before}: ${rows}. Whether they grew or fell is not known, so never write that a tool is "the only one" that grew or fell, or that all the others did`,
  appsScope: (source: string) =>
    `These are some ${source} tools, not all: never call one of them the largest on ${source}. A tool with several ${source} listings counts them together.`,
  /** `now` and `before`: a gap and its window. */
  appsGap: (source: string, first: string, second: string, now: string, before: string) =>
    `Of the ${source} tools with figures, ${first} is ahead of ${second} by ${now}; the same gap was ${before}`,
  appsGapReversed: (source: string, first: string, second: string, now: string, before: string) =>
    `Of the ${source} tools with figures, ${first} is ahead of ${second} by ${now}; ${second} was ahead by ${before}`,
  modelsScope: (now: string, before: string | undefined) =>
    `OpenRouter model usage is one day's snapshot, on ${now}${before ? `; the previous one is of ${before}` : ""}. It lists the top models only.`,
  onDay: (date: string) => `on ${date}`,
  modelFirst: (row: string, tokens: string, day: string) =>
    `OpenRouter models: the most used ${day} is ${row}, ${tokens} tokens`,
  modelRatio: (ratio: string, second: string, tokens: string) => `, ${ratio}× ${second} (${tokens})`,
  modelShare: (provider: string, percent: string, day: string) =>
    `OpenRouter models: ${provider}'s models hold ${percent} of the tokens of the models listed ${day}`,
  /** `days`: "on <previous> → on <now>", as in the facts below. */
  modelTotal: (days: string, change: string) =>
    `OpenRouter models: all listed models together, tokens ${days}: ${change}`,
  modelOthers: (provider: string, change: string) => `; without ${provider}'s models: ${change}`,
  /** Both lists hold the top models only, so these tokens left or joined the list, not the market. */
  modelsLeftList: (tokens: string) =>
    `; ${tokens} of the earlier figure is of models no longer listed, which are not necessarily less used`,
  modelsJoinedList: (tokens: string) => `; ${tokens} of the later figure is of models not listed before`,
  modelChanges: (days: string) => `OpenRouter models listed both times, tokens ${days}`,
  modelReplaced: (provider: string, days: string, fresh: string, before: string, now: string) =>
    `OpenRouter models: ${provider}, ${days}: newly listed: ${fresh}; all its listed models together: ${before} → ${now}`,
  modelRise: (days: string, rows: string) => `OpenRouter models: up five places or more, ${days}: ${rows}`,
  modelFall: (days: string, rows: string) => `OpenRouter models: down five places or more, ${days}: ${rows}`,
  modelNew: (now: string, before: string, rows: string) =>
    `OpenRouter models: listed ${now}, not ${before} (other dates are not known, so never "for the first time"): ${rows}`,
  modelLeft: (now: string, before: string, rows: string) =>
    `OpenRouter models: listed ${before}, no longer ${now}: ${rows}`,
  /** A slug with no provider prefix (no "/"). */
  noProvider: "no provider prefix",
  hfOrder:
    "Hugging Face models are in the Hub's order by likes gained in the last 7 days, a figure the page does not show. " +
    `Likes are totals and downloads cover 30 days: neither is a gain, so no model "gained" likes or downloads.`,
  hfNew: (now: string, before: string, rows: string) =>
    `Hugging Face trending: on the page of ${now}, not on the page of ${before}: ${rows}`,
  hfStayed: (now: string, before: string, rows: string) =>
    `Hugging Face trending: on the pages of ${before} and ${now}: ${rows}`,
};
