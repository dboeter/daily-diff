/**
 * Notifications — reads manifest.json and sends a Telegram message with links
 * to the latest reports, and a Teams card with the two data pages' highlights. Both carry the
 * day's security banner lines (`highlights.json`'s banner key), Teams only those its readers use.
 * Each channel skips silently if its secrets are not set.
 *
 * Env vars:
 *   TELEGRAM_BOT_TOKEN  — bot token from @BotFather
 *   TELEGRAM_CHAT_ID    — channel/group/user chat ID
 *   TEAMS_WEBHOOK_URL   — Teams Workflows "When a Teams webhook request is received" URL
 *   PAGES_URL           — GitHub Pages base URL (defaults to the public deployment)
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  COMING_UP,
  GOING_AWAY,
  SECURITY,
  isReportId,
  REPORT_LABELS,
  REPORTS,
  reportFileIds,
  WORDMARK,
  type ReportId,
} from "../core/strings.ts";
import { sleep } from "../core/date.ts";
import { FETCH_TIMEOUT_MS } from "../core/http.ts";
import type { ComingUpEntry } from "../reports/coming-up.ts";
import type { ReportHighlights } from "../reports/prompts-pages.ts";
import type { BannerLine } from "../security/banner.ts";
import type { About } from "../security/stories.ts";
import { MANIFEST_FILE } from "./manifest.ts";

const PAGES_URL_DEFAULT = "https://dboeter.github.io/daily-diff";

export function resolvePagesUrl(override?: string): string {
  if (override) return override.replace(/\/$/, "");
  const envUrl = process.env["PAGES_URL"];
  if (envUrl) return envUrl.replace(/\/$/, "");
  const ghaRepo = process.env["GITHUB_REPOSITORY"];
  if (ghaRepo) {
    const [owner, repo] = ghaRepo.split("/");
    if (owner && repo) return `https://${owner}.github.io/${repo}`;
  }
  return PAGES_URL_DEFAULT;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A highlight behind its gutter sign. An unsigned one is an addition: the model signs only what goes away. */
function gutterLine(h: string, format: (s: string) => string = (s) => s): string {
  const gone = h.startsWith(`${GOING_AWAY} `);
  return `${gone ? GOING_AWAY : "+"} ${format(gone ? h.slice(GOING_AWAY.length + 1) : h)}`;
}

const COMING_UP_MAX = 5;

const isText = (v: unknown): v is string => typeof v === "string";

/** `highlights.json`'s banner lines (`SECURITY.bannerKey`); none when absent, a malformed line left out. */
export function bannerOf(file: unknown): BannerLine[] {
  const lines = (file as Record<string, unknown> | null)?.[SECURITY.bannerKey];
  if (!Array.isArray(lines)) return [];
  return lines.filter((l): l is BannerLine => {
    const b = l as Partial<BannerLine> | null;
    return !!b && [b.id, b.title, b.url, b.source, b.date, b.about].every(isText);
  });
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

export function buildMessage(
  date: string,
  reports: string[],
  pagesUrl?: string,
  highlights?: ReportHighlights | null,
  comingUp?: ComingUpEntry[] | null,
  banner: BannerLine[] = [],
): string {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const lines: string[] = [`<b>${WORDMARK}</b> · ${date}`];
  // Every banner line, once, above the reports: it is on every page.
  if (banner.length) lines.push("");
  for (const b of banner) {
    lines.push(
      `${SECURITY.bannerMarker}<a href="${escapeHtml(b.url)}">${escapeHtml(b.title)}</a> · ${escapeHtml(b.source)} · ${b.date}`,
    );
  }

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
 * first with RichTextBlock. The banner lines it carries (`teamsBanner`) come first, each title a
 * link (a TextRun's `selectAction`). Each data page with Highlights gets its name, its Highlights and
 * an action that opens it; a page without Highlights (skipped, or none) is left out. A card with no
 * page opens the Overview instead: a banner does not publish a skipped page.
 */
export function buildTeamsCard(
  date: string,
  highlights: ReportHighlights,
  pagesUrl?: string,
  banner: BannerLine[] = [],
) {
  const PAGES_URL = resolvePagesUrl(pagesUrl);
  const pages = TEAMS_REPORT_IDS.filter((id) => highlightsOf(highlights, id));
  const shown = teamsBanner(banner);
  const pageActions = pages.map((id) => ({
    type: "Action.OpenUrl",
    title: `Open ${REPORTS[id].name}`,
    url: `${PAGES_URL}/#${date}/${id}`,
  }));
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
            ...shown.map((b, i) => ({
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
            })),
            ...pages.flatMap((id) => [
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
              ...highlightsOf(highlights, id)!.map((h) => ({
                type: "RichTextBlock",
                inlines: [{ type: "TextRun", text: gutterLine(h) }],
              })),
            ]),
          ],
          actions: pageActions.length
            ? pageActions
            : [{ type: "Action.OpenUrl", title: "Open the Overview", url: `${PAGES_URL}/#${date}` }],
        },
      },
    ],
  };
}

/**
 * Posts the data pages' card, on a day without data highlights too when it has a banner line to
 * carry: reaching the colleagues is the banner's reason (spec, decided 2026-11-13). Never throws:
 * the reports are already published, so a Teams failure is logged and noted in the step summary,
 * not a failed run.
 */
export async function sendTeams(
  date: string,
  highlights: ReportHighlights | null,
  banner: BannerLine[] = [],
): Promise<void> {
  const webhookUrl = process.env["TEAMS_WEBHOOK_URL"] ?? "";
  if (!webhookUrl) return;
  if (!TEAMS_REPORT_IDS.some((id) => highlightsOf(highlights, id)) && !teamsBanner(banner).length) {
    console.log(`[notify] No data page highlights or banner for ${date} — skipping Teams.`);
    return;
  }
  let error: string | null = null;
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildTeamsCard(date, highlights ?? {}, undefined, banner)),
    });
    // Microsoft documents no success status for the Workflows trigger, so any 2xx
    // counts. The body is cut: an error page can be kilobytes of HTML.
    if (!res.ok) error = `HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`;
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  if (!error) {
    console.log(`[notify] Teams card sent for ${date}.`);
    return;
  }
  console.error(`[notify] Teams webhook failed — ${error}`);
  const summaryPath = process.env["GITHUB_STEP_SUMMARY"];
  if (summaryPath) {
    fs.appendFileSync(summaryPath, `⚠️ **Teams notification failed** — ${error}\n`, "utf-8");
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

  let comingUp: ComingUpEntry[] | null = null;
  const comingUpPath = path.join("digests", date, "coming-up.json");
  if (fs.existsSync(comingUpPath)) {
    try {
      comingUp = JSON.parse(fs.readFileSync(comingUpPath, "utf-8")) as ComingUpEntry[];
    } catch {
      console.log("[notify] Failed to parse coming-up.json — sending without Coming up.");
    }
  }

  // Teams first: it never throws, so a Telegram failure cannot skip it.
  await sendTeams(date, highlights, banner);

  if (!process.env["TELEGRAM_BOT_TOKEN"]) {
    console.log("[notify] TELEGRAM_BOT_TOKEN not set — skipping.");
    return;
  }
  if (!process.env["TELEGRAM_CHAT_ID"]) {
    console.log("[notify] TELEGRAM_CHAT_ID not set — skipping.");
    return;
  }

  const text = buildMessage(date, reports, undefined, highlights, comingUp, banner);

  console.log(`[notify] Sending Telegram message for ${date} (${reports.length} reports)…`);
  await sendTelegram(text);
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
