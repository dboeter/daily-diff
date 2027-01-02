/**
 * Notifications — reads manifest.json and sends the latest day's edition (daily.md) as a Telegram
 * message and a Teams card. On a day without an edition, Telegram gets links to the reports with
 * their highlights, and Teams the two data pages' highlights. Both carry the day's security banner lines (`highlights.json`'s banner key), Teams only those its readers use.
 * Each channel skips silently if its secrets are not set, and a day it already got (`delivery.ts`) unless
 * run with `--again`. One channel's failure does not keep the message from the other, and fails the run. An edition ends with the question whether it
 * was useful, linked to its GitHub issue (`publish-issues.ts` opens it first), where a reader can react.
 *
 * Env vars:
 *   TELEGRAM_BOT_TOKEN  — bot token from @BotFather
 *   TELEGRAM_CHAT_ID    — channel/group/user chat ID
 *   TEAMS_WEBHOOK_URL   — Teams Workflows "When a Teams webhook request is received" URL
 *   PAGES_URL           — GitHub Pages base URL (defaults to the public deployment)
 *   DIGEST_REPO         — owner/repo of the edition's issue; without it the question is left out
 *   GITHUB_TOKEN        — token to find that issue
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { marked, type Token } from "marked";
import {
  COMING_UP,
  DAILY_EDITION,
  GOING_AWAY,
  SECURITY,
  isReportId,
  REPORT_LABELS,
  REPORTS,
  WEEKLY_REPORT_IDS,
  currentReportId,
  reportFileIds,
  WORDMARK,
  type ReportId,
} from "../core/strings.ts";
import { sleep } from "../core/date.ts";
import { findIssueUrl } from "../core/github.ts";
import { FETCH_TIMEOUT_MS } from "../core/http.ts";
import type { ComingUpEntry } from "../reports/coming-up.ts";
import { coverageLineOf } from "../reports/coverage.ts";
import type { ReportHighlights } from "../reports/prompts-pages.ts";
import { bannerOf, type BannerLine } from "../security/banner.ts";
import type { About } from "../security/stories.ts";
import { deliverOnce, type Outcome } from "./delivery.ts";
import { MANIFEST_FILE, absoluteUrl, readDaily } from "./manifest.ts";
import { resolvePagesUrl } from "./pages-url.ts";

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const overviewLabel = (cut: boolean): string =>
  cut ? "Read the rest and all pages" : "All pages of the day";

/** A highlight behind its gutter sign. An unsigned one is an addition: the model signs only what goes away. */
function gutterLine(h: string, format: (s: string) => string = (s) => s): string {
  const gone = h.startsWith(`${GOING_AWAY} `);
  return `${gone ? GOING_AWAY : "+"} ${format(gone ? h.slice(GOING_AWAY.length + 1) : h)}`;
}

const COMING_UP_MAX = 5;

/** A stretch of an edition's text in one style. */
interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  url?: string;
}

/** A heading, a paragraph or a list item of an edition. */
interface Block {
  heading: boolean;
  runs: Run[];
}

/** Telegram counts 4096 characters after parsing, so a link's URL is free; the rest is a margin. */
const TELEGRAM_MAX_CHARS = 4000;
/** Teams refuses a webhook message over about 28 KB; the rest is a margin. */
const TEAMS_MAX_BYTES = 24_000;

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};
const decodeEntities = (s: string): string =>
  s.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => HTML_ENTITIES[entity] ?? entity);

const childTokens = (token: Token): Token[] => ("tokens" in token && token.tokens) || [];

function inlineRuns(tokens: Token[], pagesUrl: string, style: Omit<Run, "text"> = {}): Run[] {
  return tokens.flatMap((token): Run[] => {
    const children = childTokens(token);
    if (token.type === "link") {
      const url = absoluteUrl(String(token["href"]), pagesUrl);
      return inlineRuns(children, pagesUrl, url ? { ...style, url } : style);
    }
    if (token.type === "strong") return inlineRuns(children, pagesUrl, { ...style, bold: true });
    if (token.type === "em") return inlineRuns(children, pagesUrl, { ...style, italic: true });
    if (token.type === "br") return [{ ...style, text: "\n" }];
    if (children.length) return inlineRuns(children, pagesUrl, style);
    const text = "text" in token ? String(token["text"]) : token.raw;
    // A line break inside a paragraph is a space in Markdown, but a new line in both channels.
    return [{ ...style, text: decodeEntities(text).replace(/\s*\n\s*/g, " ") }];
  });
}

/**
 * An edition's blocks, without its H1 (the message has its own title line), rules and any security
 * banner, which each channel adds itself from `highlights.json`.
 */
function dailyBlocks(markdown: string, pagesUrl: string): Block[] {
  const toBlocks = (tokens: Token[]): Block[] =>
    tokens.flatMap((token): Block[] => {
      if (token.type === "space" || token.type === "hr") return [];
      if (token.type === "heading") {
        return token["depth"] === 1
          ? []
          : [{ heading: true, runs: inlineRuns(childTokens(token), pagesUrl) }];
      }
      if (token.type === "blockquote") {
        return token.raw.includes(SECURITY.bannerMarker.trim()) ? [] : toBlocks(childTokens(token));
      }
      if (token.type === "list") {
        const items: Token[] = token["items"];
        return items.map((item) => ({
          heading: false,
          runs: [{ text: "• " }, ...inlineRuns(childTokens(item), pagesUrl)],
        }));
      }
      return [{ heading: false, runs: inlineRuns([token], pagesUrl) }];
    });
  return toBlocks(marked.lexer(markdown)).filter((b) => b.runs.some((r) => r.text.trim()));
}

/** The longest opening of the blocks that fits, cut between blocks and never after a heading. */
function fitBlocks(blocks: Block[], fits: (shown: Block[]) => boolean): Block[] {
  let shown = blocks;
  while (shown.length && (shown.at(-1)?.heading || !fits(shown))) shown = shown.slice(0, -1);
  return shown;
}

/** An edition's H1 as plain text, if it has one. */
function dailyTitle(markdown: string, pagesUrl: string): string | undefined {
  const heading = marked.lexer(markdown).find((t) => t.type === "heading" && t["depth"] === 1);
  return (
    heading &&
    inlineRuns(childTokens(heading), pagesUrl)
      .map((r) => r.text)
      .join("")
  );
}

/**
 * The banner lines the Teams post carries: about an AI lab (a lab's own product included) or a data
 * platform or tool (maintainer, 2026-11-13 and 11-14). Its colleagues use those; another AI tool's
 * incident reaches them only through the pages.
 */
const TEAMS_BANNER_ABOUT: ReadonlySet<About> = new Set(["ai_lab", "data_tool"]);
const teamsBanner = (banner: BannerLine[]): BannerLine[] =>
  banner.filter((b) => TEAMS_BANNER_ABOUT.has(b.about));

/**
 * Waits before each retry of the Telegram call. On 2026-12-15 one dropped connection lost the day's
 * message: the send was tried once.
 */
const TELEGRAM_RETRY_DELAYS_MS = [5_000, 15_000, 45_000];

/** `fetch failed` hides its reason in `cause`; only the code is logged, since the URL holds the bot token. */
function networkReason(err: unknown): string {
  const { message, cause } = err as { message?: string; cause?: { code?: string } };
  return [message ?? String(err), cause?.code].filter(Boolean).join(", ");
}

/**
 * Sends the message, trying again after a network failure, a 429 or a 5xx; another answer (a bad
 * token, a malformed message) fails at once. A connection lost after Telegram took the message can
 * send it twice, which is better than not at all.
 */
export async function sendTelegram(text: string, delaysMs = TELEGRAM_RETRY_DELAYS_MS): Promise<void> {
  for (let attempt = 0; ; attempt++) {
    let error: string;
    let retryable = true;
    try {
      const res = await postTelegram(text);
      if (res.ok) return;
      error = `Telegram API ${res.status}: ${await res.text()}`;
      retryable = res.status === 429 || res.status >= 500;
    } catch (err) {
      error = networkReason(err);
    }
    const wait = delaysMs[attempt];
    if (!retryable || wait === undefined) throw new Error(error);
    console.error(`[notify] Telegram: ${error}; retry ${attempt + 1}/${delaysMs.length} in ${wait / 1000}s`);
    await sleep(wait);
  }
}

function postTelegram(text: string): Promise<Response> {
  const BOT_TOKEN = process.env["TELEGRAM_BOT_TOKEN"] ?? "";
  const CHAT_ID = process.env["TELEGRAM_CHAT_ID"] ?? "";
  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
  return fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
}

const telegramBannerLine = (b: BannerLine): string =>
  `${SECURITY.bannerMarker}<a href="${escapeHtml(b.url)}">${escapeHtml(b.title)}</a> · ${escapeHtml(b.source)} · ${b.date}` +
  (b.advice ? `\n${escapeHtml(b.advice)}` : "");

function telegramRun({ text, bold, italic, url }: Run): string {
  let html = escapeHtml(text);
  if (italic) html = `<i>${html}</i>`;
  if (bold) html = `<b>${html}</b>`;
  return url ? `<a href="${escapeHtml(url)}">${html}</a>` : html;
}

const telegramBlock = ({ heading, runs }: Block): string =>
  runs.map((r) => telegramRun(heading ? { ...r, bold: true } : r)).join("");

/** The message's length as Telegram counts it: without tags, an entity as one character. */
const telegramLength = (html: string): number => decodeEntities(html.replace(/<[^>]+>/g, "")).length;

/**
 * The day's edition as a Telegram message: every banner line, the edition, then links to the
 * overview and the day's weekly reports, which the edition does not cover, and the question whether it
 * was useful with a link to `issueUrl`. An edition too long for
 * one message is cut after a whole paragraph and says so in its overview link. Null when no
 * paragraph can be shown: the caller sends `buildMessage` instead.
 */
export function buildDailyMessage(
  date: string,
  daily: string,
  reports: string[],
  pagesUrl?: string,
  banner: BannerLine[] = [],
  issueUrl: string | null = null,
): string | null {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const blocks = dailyBlocks(daily, PAGES_URL);
  const headline = dailyTitle(daily, PAGES_URL);
  const title = headline === DAILY_EDITION.fallbackTitle(date) ? undefined : headline;
  const weekly = reports
    .filter((r) => WEEKLY_REPORT_IDS.some((id) => id === currentReportId(r)))
    .map((r) => `<a href="${PAGES_URL}/#${date}/${r}">${escapeHtml(REPORT_LABELS[r] ?? r)}</a>`);
  const render = (shown: Block[]): string =>
    [
      [`<b>${WORDMARK}</b> · ${date}`, ...(title ? [`<b>${escapeHtml(title)}</b>`] : [])].join("\n"),
      ...(banner.length ? [banner.map(telegramBannerLine).join("\n")] : []),
      ...shown.map(telegramBlock),
      [
        `<a href="${PAGES_URL}/#${date}">${overviewLabel(shown.length < blocks.length)}</a>`,
        ...weekly,
        `<a href="${PAGES_URL}/feed.xml">RSS</a>`,
      ].join("  ·  "),
      ...(issueUrl
        ? [
            `${DAILY_EDITION.feedback.question} <a href="${escapeHtml(issueUrl)}">${DAILY_EDITION.feedback.link}</a>`,
          ]
        : []),
    ].join("\n\n");
  const shown = fitBlocks(blocks, (b) => telegramLength(render(b)) <= TELEGRAM_MAX_CHARS);
  return shown.length ? render(shown) : null;
}

export function buildMessage(
  date: string,
  reports: string[],
  pagesUrl?: string,
  highlights?: ReportHighlights | null,
  comingUp?: ComingUpEntry[] | null,
  banner: BannerLine[] = [],
  /** What the run could not check (`coverage.json`); an edition has it in its own text. */
  coverage: string | null = null,
): string {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const lines: string[] = [`<b>${WORDMARK}</b> · ${date}`];
  // Every banner line, once, above the reports: it is on every page.
  if (banner.length) lines.push("");
  lines.push(...banner.map(telegramBannerLine));

  for (const r of reports) {
    const label = REPORT_LABELS[r] ?? r;
    const mark = isReportId(r) ? REPORTS[r].emoji : "•";
    lines.push(""); // blank line before each report section
    lines.push(`${mark} <a href="${PAGES_URL}/#${date}/${r}">${escapeHtml(label)}</a>`);

    // Add highlights as indented sub-items.
    const items = highlights?.[r];
    if (items?.length) {
      for (const h of items) {
        lines.push(`  ${gutterLine(h, escapeHtml)}`);
      }
    }
  }

  if (comingUp?.length) {
    lines.push("", `<b>${COMING_UP.heading}</b>`);
    for (const c of comingUp.slice(0, COMING_UP_MAX)) {
      const page = REPORT_LABELS[c.page] ?? c.page;
      lines.push(
        `• ${c.date} · <a href="${escapeHtml(c.link)}">${escapeHtml(c.title)}</a> (${escapeHtml(page)})`,
      );
    }
  }

  if (coverage) lines.push("", `<i>${escapeHtml(coverage)}</i>`);

  lines.push(`\n<a href="${PAGES_URL}">Web UI</a>  ·  <a href="${PAGES_URL}/feed.xml">RSS</a>`);
  return lines.join("\n");
}

/** The Teams post's pages: both data pages, Data Platforms first (`.scratch/data-and-ai/spec.md`). */
const TEAMS_REPORT_IDS = ["data-platforms", "data-stack"] as const satisfies ReportId[];

/** A page's highlights; a day before the page-id rename keys them by the old id (a notify run by hand). */
const highlightsOf = (highlights: ReportHighlights | null, id: ReportId) =>
  reportFileIds(id)
    .map((name) => highlights?.[name])
    .find((h) => h?.length);

/**
 * The webhook body for a Teams Workflows trigger: a `message` envelope around
 * one Adaptive Card (connectors/teams, "Microsoft Teams - Webhook": contentUrl
 * must be null). Version 1.2 matches Microsoft's webhook samples and is the
 * first with RichTextBlock. It opens with the banner lines Teams carries (`teamsBanner`), each title
 * a link (a TextRun's `selectAction`), each with its advice in a block below it.
 */
function teamsMessage<Content, Action>(
  date: string,
  banner: BannerLine[],
  content: Content[],
  actions: Action[],
) {
  return {
    type: "message",
    attachments: [
      {
        contentType: "application/vnd.microsoft.card.adaptive",
        contentUrl: null,
        content: {
          $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
          type: "AdaptiveCard",
          version: "1.2",
          body: [
            { type: "TextBlock", text: WORDMARK, isSubtle: true, size: "Small", wrap: true },
            { type: "TextBlock", text: date, isSubtle: true, spacing: "None", wrap: true },
            ...teamsBanner(banner).flatMap((b, i) => [
              {
                type: "RichTextBlock",
                ...(i === 0 ? { spacing: "Medium" } : {}),
                inlines: [
                  { type: "TextRun", text: SECURITY.bannerMarker, weight: "Bolder" },
                  {
                    type: "TextRun",
                    text: b.title,
                    weight: "Bolder",
                    selectAction: { type: "Action.OpenUrl", url: b.url },
                  },
                  { type: "TextRun", text: ` · ${b.source} · ${b.date}`, isSubtle: true },
                ],
              },
              ...(b.advice
                ? [
                    {
                      type: "RichTextBlock",
                      spacing: "None",
                      inlines: [{ type: "TextRun", text: b.advice }],
                    },
                  ]
                : []),
            ]),
            ...content,
          ],
          actions,
        },
      },
    ],
  };
}

/** A block in plain-text runs: a TextBlock would parse the text as Markdown again. */
const teamsBlock = ({ heading, runs }: Block) => ({
  type: "RichTextBlock",
  spacing: "Medium",
  inlines: runs.map(({ text, bold, italic, url }) => ({
    type: "TextRun",
    text,
    ...(heading ? { size: "Medium" } : {}),
    ...(heading || bold ? { weight: "Bolder" } : {}),
    ...(italic ? { italic } : {}),
    ...(url ? { color: "Accent", selectAction: { type: "Action.OpenUrl", url } } : {}),
  })),
});

/**
 * The day's edition as a Teams card that opens the overview, with a button that asks at `issueUrl`
 * whether it was useful, cut after a whole paragraph when it is too large for the webhook. Null when no
 * paragraph can be shown: the caller sends `buildTeamsCard`.
 */
export function buildDailyCard(
  date: string,
  daily: string,
  pagesUrl?: string,
  banner: BannerLine[] = [],
  issueUrl: string | null = null,
) {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const blocks = dailyBlocks(daily, PAGES_URL);
  const headline = dailyTitle(daily, PAGES_URL);
  const title = headline === DAILY_EDITION.fallbackTitle(date) ? undefined : headline;
  const titleBlocks: Block[] = title ? [{ heading: true, runs: [{ text: title }] }] : [];
  const render = (shown: Block[]) =>
    teamsMessage(date, banner, [...titleBlocks, ...shown].map(teamsBlock), [
      {
        type: "Action.OpenUrl",
        title: overviewLabel(shown.length < blocks.length),
        url: `${PAGES_URL}/#${date}`,
      },
      ...(issueUrl
        ? [
            {
              type: "Action.OpenUrl",
              title: `${DAILY_EDITION.feedback.question} ${DAILY_EDITION.feedback.link}`,
              url: issueUrl,
            },
          ]
        : []),
    ]);
  const shown = fitBlocks(blocks, (b) => Buffer.byteLength(JSON.stringify(render(b))) <= TEAMS_MAX_BYTES);
  return shown.length ? render(shown) : null;
}

/**
 * The card of a day without an edition. Each data page with Highlights gets its name, its Highlights
 * and an action that opens it; a page without Highlights (skipped, or none) is left out. A card with
 * no page opens the Overview instead: a banner does not publish a skipped page.
 */
export function buildTeamsCard(
  date: string,
  highlights: ReportHighlights,
  pagesUrl?: string,
  banner: BannerLine[] = [],
) {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const pages = TEAMS_REPORT_IDS.filter((id) => highlightsOf(highlights, id));
  const pageActions = pages.map((id) => ({
    type: "Action.OpenUrl",
    title: `Open ${REPORTS[id].name}`,
    url: `${PAGES_URL}/#${date}/${id}`,
  }));
  const content = pages.flatMap((id) => [
    {
      type: "TextBlock",
      text: `${REPORTS[id].emoji} ${REPORTS[id].name}`,
      weight: "Bolder",
      size: "Medium",
      spacing: "Medium",
      wrap: true,
    },
    // A TextBlock parses Markdown (`*`, `_`, `[x](y)`, a leading `- `), which
    // LLM-written highlights can contain by accident; a TextRun is plain
    // text, so the highlight needs no escaping.
    ...(highlightsOf(highlights, id) ?? []).map((h) => ({
      type: "RichTextBlock",
      inlines: [{ type: "TextRun", text: gutterLine(h) }],
    })),
  ]);
  return teamsMessage(
    date,
    banner,
    content,
    pageActions.length
      ? pageActions
      : [{ type: "Action.OpenUrl", title: "Open the Overview", url: `${PAGES_URL}/#${date}` }],
  );
}

/**
 * Posts the day's edition, or without one the data pages' card, on a day without data highlights too when it has a banner line to
 * carry: reaching the colleagues is the banner's reason (spec, decided 2026-11-13). Never throws: a
 * failure is logged, noted in the step summary and returned, so Telegram still gets its message.
 */
export async function sendTeams(
  date: string,
  highlights: ReportHighlights | null,
  banner: BannerLine[] = [],
  daily: string | null = null,
  issueUrl: string | null = null,
): Promise<Outcome> {
  const webhookUrl = process.env["TEAMS_WEBHOOK_URL"] ?? "";
  if (!webhookUrl) return "off";
  const dailyCard = daily ? buildDailyCard(date, daily, undefined, banner, issueUrl) : null;
  if (
    !dailyCard &&
    !TEAMS_REPORT_IDS.some((id) => highlightsOf(highlights, id)) &&
    !teamsBanner(banner).length
  ) {
    console.log(`[notify] No data page highlights or banner for ${date} — skipping Teams.`);
    return "off";
  }
  let error: string | null = null;
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dailyCard ?? buildTeamsCard(date, highlights ?? {}, undefined, banner)),
    });
    // Microsoft documents no success status for the Workflows trigger, so any 2xx
    // counts. The body is cut: an error page can be kilobytes of HTML.
    if (!res.ok) error = `HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  if (!error) {
    console.log(`[notify] Teams card sent for ${date}.`);
    return "sent";
  }
  console.error(`[notify] Teams webhook failed — ${error}`);
  const summaryPath = process.env["GITHUB_STEP_SUMMARY"];
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `⚠️ **Teams notification failed** — ${error}\n`, "utf-8");
  }
  return "failed";
}

/** The issue of the day's edition; null, and logged, when it cannot be found: the message matters more. */
export async function feedbackUrl(date: string): Promise<string | null> {
  try {
    return await findIssueUrl([DAILY_EDITION.issueTitle(date)], DAILY_EDITION.issueLabel);
  } catch (err) {
    console.error(`[notify] No feedback link: ${err instanceof Error ? err.message : err}`);
    return null;
  }
}

async function main(): Promise<void> {
  if (!fs.existsSync(MANIFEST_FILE)) {
    console.log("[notify] manifest.json not found — skipping.");
    return;
  }

  const { dates } = JSON.parse(fs.readFileSync(MANIFEST_FILE, "utf-8")) as {
    dates: { date: string; reports: string[] }[];
  };

  const latest = dates?.[0];
  if (!latest) {
    console.log("[notify] manifest is empty — skipping.");
    return;
  }
  const { date, reports } = latest;

  // Load highlights if available
  // The banner key holds objects, not highlights: read apart (`bannerOf`), never under a page id.
  let highlights: ReportHighlights | null = null;
  let banner: BannerLine[] = [];
  const highlightsPath = path.join("digests", date, "highlights.json");
  if (fs.existsSync(highlightsPath)) {
    try {
      highlights = JSON.parse(fs.readFileSync(highlightsPath, "utf-8")) as ReportHighlights;
      banner = bannerOf(highlights);
    } catch {
      console.log("[notify] Failed to parse highlights.json — sending without highlights.");
    }
  }

  const coveragePath = path.join("digests", date, "coverage.json");
  let coverage: string | null = null;
  if (fs.existsSync(coveragePath)) {
    try {
      coverage = coverageLineOf(JSON.parse(fs.readFileSync(coveragePath, "utf-8")));
    } catch {
      console.log("[notify] Failed to parse coverage.json — sending without what was checked.");
    }
  }

  let comingUp: ComingUpEntry[] | null = null;
  const comingUpPath = path.join("digests", date, "coming-up.json");
  if (fs.existsSync(comingUpPath)) {
    try {
      comingUp = JSON.parse(fs.readFileSync(comingUpPath, "utf-8")) as ComingUpEntry[];
    } catch {
      console.log("[notify] Failed to parse coming-up.json — sending without Coming up.");
    }
  }

  const daily = readDaily(date);
  const issueUrl = daily ? await feedbackUrl(date) : null;

  const again = process.argv.includes("--again");
  const teams = await deliverOnce(date, "teams", () => sendTeams(date, highlights, banner, daily, issueUrl), {
    again,
  });
  const telegram = await deliverOnce(
    date,
    "telegram",
    async () => {
      const unset = ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"].find((name) => !process.env[name]);
      if (unset) {
        console.log(`[notify] ${unset} not set — skipping.`);
        return "off";
      }
      const text =
        (daily && buildDailyMessage(date, daily, reports, undefined, banner, issueUrl)) ||
        buildMessage(date, reports, undefined, highlights, comingUp, banner, coverage);
      console.log(`[notify] Sending Telegram message for ${date} (${reports.length} reports)…`);
      await sendTelegram(text);
      return "sent";
    },
    { again },
  );
  const failed = Object.entries({ teams, telegram }).flatMap(([to, o]) => (o === "failed" ? [to] : []));
  // A failed run is the only one GitHub offers to repeat.
  if (failed.length)
    throw new Error(`not delivered to ${failed.join(" and ")}; run again to repeat only that`);
  console.log("[notify] Done!");
}

// Only auto-send when run directly (`tsx src/cli/notify.ts`). Guard prevents an
// accidental send when another module imports `buildMessage` from here.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e: unknown) => {
    console.error("[notify]", e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
