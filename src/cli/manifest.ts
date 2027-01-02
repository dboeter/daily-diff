import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { marked } from "marked";
import {
  COMING_UP,
  DAILY_EDITION,
  TALKED_ABOUT,
  LIVE_REPORT_IDS,
  NO_HIGHLIGHT_NOTE,
  OLD_REPORT_IDS,
  OVERVIEW,
  PROSE_COLUMNS,
  REPORT_ABOUT,
  REPORT_LABELS,
  REPORTS,
  SECTIONS,
  WEEKLY_REPORT_IDS,
  currentReportId,
  reportFileIds,
  type ReportId,
} from "../core/strings.ts";

const DIGESTS_DIR = "digests";
// The web UI's folder. scripts/build-site.sh publishes its content at the site
// root, so the paths below are also the files' URLs under SITE_URL.
const SITE_DIR = "site";
const MANIFEST_PATH = "manifest.json";
/** Where `pnpm manifest` writes the manifest (`pnpm notify` reads it). */
export const MANIFEST_FILE = path.join(SITE_DIR, MANIFEST_PATH);
const FEED_PATH = "feed.xml";
// One feed per live report next to feed.xml, so a reader can follow one page.
const FEEDS_DIR = "feeds";
const SITE_URL = "https://dboeter.github.io/daily-diff";
const MCP_URL = "https://daily-diff-mcp.dboeter.workers.dev";
// An agent's map of the site (llmstxt.org). It sits under /daily-diff/, not at the domain root,
// so a crawler that looks only at the root does not find it.
const LLMS_TXT_PATH = "llms.txt";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Live reports in REPORTS (reading) order, each with its id from before the 2026-12-13 rename, then
// the retired reports: a day's `reports` list in the manifest keeps this order.
const REPORT_FILES = [...new Set([...LIVE_REPORT_IDS.flatMap(reportFileIds), ...Object.keys(REPORT_LABELS)])];
const MAX_FEED_ITEMS = 30;
const DAILY_ID = "daily";
/** The day's edition, one short article over all pages. A day without it is shown by its separate reports. */
export const DAILY_FILE = `${DAILY_ID}.md`;
/** Every feed's channel description. */
export const FEED_DESCRIPTION = "What changed overnight in data & AI, every morning";

interface DateEntry {
  date: string;
  reports: string[];
  /** The day has an edition (DAILY_FILE). Not one of `reports`: it has no page id or feed of its own. */
  daily?: true;
}

interface FeedItem {
  date: string;
  /** A report's file name without `.md`, or DAILY_ID for the day's edition. */
  report: string;
}

interface Manifest {
  generated: string;
  /** Report id → label, so the web UI and the MCP server need no copy of REPORT_LABELS. */
  labels: Record<string, string>;
  /** The weekly report ids, for the web UI's week group. */
  weekly: string[];
  /** Report id → its own feed's path, for the web UI's per-page feed link. */
  feeds: Record<string, string>;
  /**
   * A page id from before the 2026-12-13 rename → its id now (OLD_REPORT_IDS). A day's `reports`
   * name its files, so a day before the rename lists the old ids; the web UI, the MCP server and
   * `latest/` (scripts/build-site.sh) read both as the same page.
   */
  aliases: Record<string, string>;
  /** Live report id → its color; a retired report has none. The web UI no longer reads it. */
  colors: Record<string, string>;
  /** The page-list label of a day's overview (the report bar's first link). */
  overview: string;
  /** The heading of the overview's Coming up list (coming-up.json). */
  comingUp: string;
  /** The heading of the overview's Also talked about list (talked-about.json). */
  talkedAbout: string;
  /** The heading for policy stories (talked-about.json rows with `topic: "policy"`). The web UI no longer reads it: it tags them "Policy" in one list. */
  policyTalk: string;
  /** The Highlights heading (SECTIONS), whose list the web UI renders as a diff hunk. */
  highlights: string;
  /** The one bullet of a Highlights section with nothing to highlight (NO_HIGHLIGHT_NOTE): the web UI neither signs nor counts it. */
  noHighlight: string;
  /** The table headers of prose columns (PROSE_COLUMNS): the web UI shows such a table as items. */
  proseColumns: string[];
  dates: DateEntry[];
}

interface ReportContent {
  summary: string;
  fullHtml: string;
}

/** `llms.txt`: what the site is and where its Markdown, data, feeds and MCP server are. No dates, so it changes only with the reports. */
export function buildLlmsTxt(): string {
  const cadence = (id: ReportId) => (WEEKLY_REPORT_IDS.includes(id) ? "Mondays" : "daily");
  const pages = LIVE_REPORT_IDS.map(
    (id) => `- [${REPORT_LABELS[id]}](${SITE_URL}/latest/${id}.md): ${REPORT_ABOUT[id]} (${cadence(id)})`,
  );
  const feeds = LIVE_REPORT_IDS.map(
    (id) => `- [${REPORT_LABELS[id]} feed](${SITE_URL}/${FEEDS_DIR}/${id}.xml)`,
  );
  return `# Daily Diff

> What changed overnight in data & AI, in two equal halves: the data platforms and the open-source data stack, AI agents and AI models and labs, with data & AI policy (EU, the Netherlands, the US), as plain Markdown. The daily pages appear by about 05:00 Amsterdam time, the weekly ones on Mondays.

Every page is a Markdown file. A day's pages are at \`${SITE_URL}/digests/YYYY-MM-DD/<id>.md\`, with the day in UTC. Some pages skip a day with nothing new; manifest.json lists the pages each day has. Code renders the tables, dates, statuses and counts; a model writes the prose.

## Latest pages

When the newest day has a morning edition (daily: true in the manifest), [daily.md](${SITE_URL}/latest/daily.md) groups the main developments and [daily.json](${SITE_URL}/latest/daily.json) records the source entries. Each topic link serves its newest edition.

${pages.join("\n")}

## Data

The manifest lists every day; the other files are the newest day's, and an earlier day's are at \`${SITE_URL}/digests/YYYY-MM-DD/<file>\`.

- [manifest.json](${SITE_URL}/${MANIFEST_PATH}): every day and the pages it has, each page's label and feed
- [highlights.json](${SITE_URL}/latest/highlights.json): each page's first two Highlights, and under \`banner\` the day's security banner lines (objects: id, title, url, source, date, about, advice)
- [talked-about.json](${SITE_URL}/latest/talked-about.json): the day's most discussed stories that no page showed
- [coming-up.json](${SITE_URL}/latest/coming-up.json): dated items of the next 30 days (deadlines, end dates)

## Feeds and tools

- [Morning editions and weekly reports](${SITE_URL}/${FEED_PATH}): RSS, the newest 30 items
${feeds.join("\n")}
- [MCP server](${MCP_URL}): reads the same pages; add it as an HTTP MCP server
- [Source and docs](https://github.com/dboeter/daily-diff)
`;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function toRfc822(date: Date): string {
  return (
    `${DAYS[date.getUTCDay()]}, ${String(date.getUTCDate()).padStart(2, "0")} ` +
    `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()} ` +
    `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}:${String(date.getUTCSeconds()).padStart(2, "0")} +0000`
  );
}

export function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Each invisible format character (Unicode Cf: the emoji joiner U+200D, bidi controls, U+FEFF) as a
 * character reference. A reader decodes it to the same text: the XML parser outside CDATA, the HTML
 * renderer inside it. The committed feed then holds no raw invisible character, which Gate 0 refuses.
 */
export function escapeFormatChars(s: string): string {
  return s.replace(/\p{Cf}/gu, (c) => `&#x${c.codePointAt(0)!.toString(16).toUpperCase()};`);
}

/** An edition's link as an absolute http(s) URL on the site at `siteUrl`; null for any other scheme or a malformed link. */
export function absoluteUrl(href: string, siteUrl: string): string | null {
  const base = `${siteUrl}/`;
  if (!URL.canParse(href, base)) return null;
  const url = new URL(href, base);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}

function feedContent(html: string): ReportContent {
  const textOnly = html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const summary = textOnly.length > 500 ? textOnly.slice(0, 500) + "..." : textOnly;

  // Escape CDATA end marker to prevent injection
  const safeHtml = html.replace(/]]>/g, "]]]]><![CDATA[");

  return {
    summary: escapeXml(summary), // Plain text, XML-escaped, no CDATA
    fullHtml: `<![CDATA[${safeHtml}]]>`, // HTML in CDATA, no escaping needed
  };
}

/**
 * The edition's feed item: titled by its H1, which the body then leaves out, and linked to the day's
 * overview. Its links are absolute, since a feed reader has no page to resolve them against.
 */
export function dailyFeedItem(
  date: string,
  markdown: string,
): ReportContent & { title: string; link: string } {
  const tokens = marked.lexer(markdown);
  const heading = tokens.find((t) => t.type === "heading" && t["depth"] === 1);
  marked.walkTokens(tokens, (token) => {
    if (token.type === "link") token["href"] = absoluteUrl(String(token["href"]), SITE_URL) ?? SITE_URL;
  });
  const body = tokens.filter((t) => t !== heading);
  const title = heading
    ? marked
        .parser([heading])
        .replace(/<[^>]+>/g, "")
        .trim()
    : "";
  return {
    // Marked preserves named HTML entities. XML only defines these five.
    title:
      title.replace(/&(?!(?:amp|lt|gt|quot|apos);)/g, "&amp;") ||
      escapeXml(DAILY_EDITION.fallbackTitle(date)),
    link: `${SITE_URL}/#${date}`,
    ...feedContent(marked.parser(body)),
  };
}

async function getReportContent(date: string, report: string): Promise<ReportContent> {
  const filePath = path.join(DIGESTS_DIR, date, `${report}.md`);

  try {
    const markdown = fs.readFileSync(filePath, "utf-8");
    const html = await marked.parse(markdown, { async: false });
    return feedContent(html);
  } catch {
    // Fallback to title-only content on any error
    const label = REPORT_LABELS[report] ?? report;
    const title = `${label} ${date}`;
    return {
      summary: escapeXml(title),
      fullHtml: `<![CDATA[${escapeXml(title)}]]>`,
    };
  }
}

/**
 * The newest MAX_FEED_ITEMS reports of the entries (newest first), of one report or, without one, of
 * all. A report's feed also has its days from before the page-id rename, under the old id. In the
 * feed of all reports, a day with an edition is that one item in place of its daily reports; its
 * weekly reports, which the edition does not cover, keep their own items.
 */
export function selectFeedItems(entries: DateEntry[], report?: string): FeedItem[] {
  const items: FeedItem[] = [];
  const isWeekly = (r: string) => WEEKLY_REPORT_IDS.some((id) => id === currentReportId(r));
  for (const entry of entries) {
    const reports = !report && entry.daily ? [DAILY_ID, ...entry.reports.filter(isWeekly)] : entry.reports;
    for (const r of reports) {
      if (report && currentReportId(r) !== report) continue;
      items.push({ date: entry.date, report: r });
      if (items.length >= MAX_FEED_ITEMS) return items;
    }
  }
  return items;
}

/** One feed item's content, its title already XML-escaped. */
async function readFeedItem(
  date: string,
  report: string,
): Promise<ReportContent & { title: string; link: string }> {
  if (report === DAILY_ID) {
    return dailyFeedItem(date, fs.readFileSync(path.join(DIGESTS_DIR, date, DAILY_FILE), "utf-8"));
  }
  return {
    title: escapeXml(`${REPORT_LABELS[report] ?? report} ${date}`),
    link: `${SITE_URL}/#${date}/${report}`,
    ...(await getReportContent(date, report)),
  };
}

async function buildFeedXml(items: FeedItem[], title: string, feedPath: string): Promise<string> {
  const buildDate = toRfc822(new Date());

  const itemXmlChunks: string[] = [];
  for (const { date, report } of items) {
    const parts = date.split("-").map(Number);
    const pubDate = toRfc822(new Date(Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!)));
    const content = await readFeedItem(date, report);
    itemXmlChunks.push(
      [
        "    <item>",
        `      <title>${content.title}</title>`,
        `      <link>${escapeXml(content.link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(content.link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${content.summary}</description>`,
        `      <content:encoded>${content.fullHtml}</content:encoded>`,
        "    </item>",
      ].join("\n"),
    );
  }
  const itemsXml = itemXmlChunks.join("\n");

  return escapeFormatChars(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">\n` +
      `  <channel>\n` +
      `    <title>${escapeXml(title)}</title>\n` +
      `    <link>${SITE_URL}</link>\n` +
      `    <description>${escapeXml(FEED_DESCRIPTION)}</description>\n` +
      `    <language>en</language>\n` +
      // RSS 2.0 caps a channel image at 144 px wide and takes no SVG: feed-icon.png is favicon.svg rendered at 144.
      `    <image>\n` +
      `      <url>${SITE_URL}/feed-icon.png</url>\n` +
      `      <title>${escapeXml(title)}</title>\n` +
      `      <link>${SITE_URL}</link>\n` +
      `      <width>144</width>\n` +
      `      <height>144</height>\n` +
      `    </image>\n` +
      `    <atom:link href="${SITE_URL}/${feedPath}" rel="self" type="application/rss+xml"/>\n` +
      `    <lastBuildDate>${buildDate}</lastBuildDate>\n` +
      itemsXml +
      `\n  </channel>\n` +
      `</rss>\n`,
  );
}

/** A day's edition, or null when the day has none or one without text under its headings. */
export function readDaily(date: string, digestsDir = DIGESTS_DIR): string | null {
  const file = path.join(digestsDir, date, DAILY_FILE);
  if (!fs.existsSync(file)) return null;
  const markdown = fs.readFileSync(file, "utf-8");
  const tokens = marked.lexer(markdown);
  // The security banner stands above the title (`withBanner`).
  const title = tokens.find((t) => t.type !== "blockquote" && t.type !== "space");
  return title?.type === "heading" && title.depth === 1 && tokens.some((t) => t.type === "paragraph")
    ? markdown
    : null;
}

/** Every day with a report, newest first. */
export function readDateEntries(digestsDir = DIGESTS_DIR): DateEntry[] {
  return fs
    .readdirSync(digestsDir)
    .filter((name) => DATE_RE.test(name) && fs.statSync(path.join(digestsDir, name)).isDirectory())
    .sort()
    .reverse()
    .map((date): DateEntry => {
      const reports = REPORT_FILES.filter((r) => fs.existsSync(path.join(digestsDir, date, `${r}.md`)));
      return { date, reports, ...(readDaily(date, digestsDir) ? { daily: true } : {}) };
    })
    .filter((e) => e.reports.length > 0);
}

async function main(): Promise<void> {
  const entries = readDateEntries();

  const manifest: Manifest = {
    generated: new Date().toISOString(),
    labels: REPORT_LABELS,
    weekly: WEEKLY_REPORT_IDS,
    feeds: Object.fromEntries(LIVE_REPORT_IDS.map((id) => [id, `${FEEDS_DIR}/${id}.xml`])),
    aliases: OLD_REPORT_IDS,
    colors: Object.fromEntries(LIVE_REPORT_IDS.map((id) => [id, REPORTS[id].color])),
    overview: OVERVIEW.name,
    comingUp: COMING_UP.heading,
    talkedAbout: TALKED_ABOUT.heading,
    policyTalk: TALKED_ABOUT.policyHeading,
    highlights: SECTIONS.highlights,
    noHighlight: NO_HIGHLIGHT_NOTE,
    proseColumns: PROSE_COLUMNS,
    dates: entries,
  };

  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + "\n");
  console.log(`manifest.json updated: ${entries.length} dates`);
  fs.writeFileSync(path.join(SITE_DIR, LLMS_TXT_PATH), buildLlmsTxt());

  // ── RSS Feed ──────────────────────────────────────────────────────────────────

  const feedItems = selectFeedItems(entries);
  fs.writeFileSync(path.join(SITE_DIR, FEED_PATH), await buildFeedXml(feedItems, "Daily Diff", FEED_PATH));
  console.log(`feed.xml updated: ${feedItems.length} items`);

  fs.mkdirSync(path.join(SITE_DIR, FEEDS_DIR), { recursive: true });
  for (const id of LIVE_REPORT_IDS) {
    const items = selectFeedItems(entries, id);
    // A page renamed on 2026-12-13 keeps a feed under its old id too: readers subscribed to it.
    for (const name of reportFileIds(id)) {
      const feedPath = `${FEEDS_DIR}/${name}.xml`;
      fs.writeFileSync(
        path.join(SITE_DIR, feedPath),
        await buildFeedXml(items, `Daily Diff: ${REPORT_LABELS[id]}`, feedPath),
      );
      console.log(`${feedPath} updated: ${items.length} items`);
    }
  }
}

// Run only when executed directly (not imported for testing)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
