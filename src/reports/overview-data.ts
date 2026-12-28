/**
 * Build-time cross-page metadata (`overview.json`): per-page new-item counts, strict near-term
 * urgency metadata (confirmed security markers and imminent deadlines), and unambiguous Morning
 * Briefing URL-to-entry links. Pure: accepts already-read file contents and performs no I/O.
 */

import { daysBetween } from "../core/date.ts";
import { dropInvisible } from "../core/regex.ts";
import {
  DATA_REPORT,
  FOOTER,
  POLICY_REPORT,
  SECTIONS,
  SECURITY,
  STEALTH_SECTION,
  WEEKLY_REPORT_IDS,
  currentReportId,
  isReportId,
  type ReportId,
} from "../core/strings.ts";
import { addEntry, lineLinks, type EntryIndex } from "./entries.ts";

/** Action required deadlines within 0..7 days count as urgent. */
export const URGENT_ACTION_DAYS = 7;
/** Policy Coming up deadlines within 0..2 days count as urgent (avoids week-long consultation noise). */
export const URGENT_POLICY_DAYS = 2;

export interface OverviewPageMeta {
  id: ReportId;
  itemCount: number;
  securityCount: number;
  /** ISO dates of imminent deadlines (filtered client-side against today so archive dots expire). */
  deadlines: string[];
}

export interface OverviewEditionLink {
  coverage: string;
  page: ReportId;
}

export interface OverviewData {
  version: 1;
  date: string;
  pages: OverviewPageMeta[];
  editionLinks: Record<string, OverviewEditionLink[]>;
}

export interface OverviewReportInput {
  /** File id on disk (may be pre-2026-12-13 `ai-*`). */
  file: string;
  /** Raw Markdown of the report. */
  markdown: string;
}

export interface OverviewBuildInput {
  date: string;
  reports: readonly OverviewReportInput[];
  comingUp?: unknown;
  daily?: unknown;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ENTRY_ID_RE = /^e[0-9a-z]+$/;
const HTTP_URL_RE = /^https?:\/\//i;
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const QUIET_LINE_RE = /^\*\*(?:Quiet|Unavailable) [^:*]+:\*\*/;
const NOTHING_NEW_RE = /^Nothing new from /;
const NO_CONTENT_NOTE_RE =
  /^(?:No new posts |No new models |No stealth models |First crawl of |\d+ more posts not shown\.)/;
const ALSO_NEW_LINE_RE = /^\*?Also new:\*?\s/i;
const PROJECT_ALSO_ON_RE = /^Also on\s+\[/;
const SKIPPED_SECTIONS = new Set<string>([SECTIONS.highlights, POLICY_REPORT.deadlinesHeading]);
const TITLE_COLUMNS = ["Item", "Story", "Post", "Paper", "Model", "Tool", "Project", "Title"];
const SECURITY_MARKER = SECURITY.marker.trim();
const UNCONFIRMED_TEXT = SECURITY.unconfirmed.replaceAll("*", "").trim().toLowerCase();

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function isIgnorableLine(trimmed: string): boolean {
  if (!trimmed) return true;
  if (QUIET_LINE_RE.test(trimmed)) return true;
  if (NOTHING_NEW_RE.test(trimmed)) return true;
  if (NO_CONTENT_NOTE_RE.test(trimmed)) return true;
  if (ALSO_NEW_LINE_RE.test(trimmed)) return true;
  if (PROJECT_ALSO_ON_RE.test(trimmed)) return true;
  if (trimmed.includes(FOOTER.autoGen)) return true;
  if (trimmed.startsWith(`> ${SECURITY.bannerMarker}`)) return true;
  if (trimmed.startsWith("⚠️ ") && !trimmed.startsWith("|")) return true;
  return false;
}

/** True only when a confirmed security marker opens the designated title/lead slot. */
function isConfirmedSecurityLead(leadText: string, fullLine: string): boolean {
  const lead = dropInvisible(leadText)
    .replace(/^\*\*[^*\n]+?:?\*\*\s*/, "")
    .trimStart();
  if (!lead.startsWith(SECURITY_MARKER)) return false;
  return !fullLine.replaceAll("*", "").toLowerCase().includes(UNCONFIRMED_TEXT);
}

function isWithinDays(digestDate: string, iso: string, maxDays: number): boolean {
  if (!ISO_DATE_RE.test(iso)) return false;
  const days = daysBetween(digestDate, iso);
  return days >= 0 && days <= maxDays;
}

interface ParsedPage {
  itemCount: number;
  securityCount: number;
  deadlines: string[];
  deadlineUrls: Set<string>;
  entryLinks: { url: string; coverage: string; isDataLaw: boolean }[];
}

function parseDailyPage(markdown: string, digestDate: string, page: ReportId): ParsedPage {
  const lines = markdown.split("\n");
  const entryIndex: EntryIndex = new Map();
  const deadlines: string[] = [];
  const deadlineUrls = new Set<string>();
  const entryLinks: { url: string; coverage: string; isDataLaw: boolean }[] = [];

  let itemCount = 0;
  let securityCount = 0;
  let section = "";
  let subsection = "";
  let inFence = false;
  let tableHeaders: string[] | null = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i] ?? "";
    const trimmed = raw.trim();
    if (/^\s*```/.test(raw)) {
      inFence = !inFence;
      tableHeaders = null;
      continue;
    }
    if (inFence) continue;
    if (trimmed.startsWith("## ")) {
      section = trimmed.slice(3).trim();
      subsection = "";
      tableHeaders = null;
      continue;
    }
    if (trimmed.startsWith("### ")) {
      subsection = trimmed.slice(4).trim();
      tableHeaders = null;
      continue;
    }
    if (trimmed.startsWith("# ") || /^---+$/.test(trimmed) || !section || SKIPPED_SECTIONS.has(section)) {
      tableHeaders = null;
      continue;
    }
    if (isIgnorableLine(trimmed)) {
      tableHeaders = null;
      continue;
    }

    if (trimmed.startsWith("|")) {
      if (TABLE_SEPARATOR_RE.test(raw)) continue;
      const next = lines[i + 1] ?? "";
      if (!tableHeaders && TABLE_SEPARATOR_RE.test(next)) {
        tableHeaders = splitTableCells(raw);
        continue;
      }
      if (!tableHeaders) continue;

      const links = lineLinks(dropInvisible(raw));
      const anchor = links.length ? (entryIndex.get(addEntry(entryIndex, links)) ?? null) : null;
      const isAction = section === DATA_REPORT.actionHeading;
      const cells = splitTableCells(raw);

      // Action required and the stealth table are standing tables of carried rows: only a 🆕 stealth row
      // counts, as a 🆕 action has a row in its vendor's table too.
      const isStealth = section === STEALTH_SECTION.title;
      const statusIdx = tableHeaders.indexOf("Status");
      const isNewStealth = isStealth && (cells[statusIdx] ?? "").trim() === STEALTH_SECTION.isNew;
      if (isStealth ? isNewStealth : !isAction) itemCount++;

      const titleIdx = tableHeaders.findIndex((h) => TITLE_COLUMNS.includes(h));
      const titleCell = titleIdx !== -1 ? (cells[titleIdx] ?? "") : (cells[0] ?? "");
      if (!isAction && isConfirmedSecurityLead(titleCell, raw)) {
        securityCount++;
      }

      if (isAction) {
        const dateIdx = tableHeaders.findIndex((h) => h === "Date");
        const rawDate = dateIdx !== -1 ? (cells[dateIdx] ?? "") : "";
        if (isWithinDays(digestDate, rawDate, URGENT_ACTION_DAYS)) {
          deadlines.push(rawDate);
          if (links[0]?.url) deadlineUrls.add(links[0].url);
        }
      }

      if (anchor) {
        const coverage = `#${digestDate}/${page}/${anchor}`;
        for (const link of links) {
          if (HTTP_URL_RE.test(link.url)) entryLinks.push({ url: link.url, coverage, isDataLaw: false });
        }
      }
      continue;
    }

    tableHeaders = null;
    if (/^\s*[-*]\s+/.test(raw)) {
      const isDataLaw = section === DATA_REPORT.dataLawHeading;
      if (!isDataLaw && !subsection) continue;
      const links = lineLinks(dropInvisible(raw));
      const anchor = links.length ? (entryIndex.get(addEntry(entryIndex, links)) ?? null) : null;
      // EU data law bullets are cross-links to Data & AI Policy, not new Data Platforms updates.
      if (!isDataLaw) {
        itemCount++;
        const bulletBody = raw.replace(/^\s*[-*]\s+/, "");
        if (isConfirmedSecurityLead(bulletBody, raw)) {
          securityCount++;
        }
      }
      if (anchor && links[0] && HTTP_URL_RE.test(links[0].url)) {
        entryLinks.push({
          url: links[0].url,
          coverage: `#${digestDate}/${page}/${anchor}`,
          isDataLaw,
        });
      }
    }
  }

  return { itemCount, securityCount, deadlines, deadlineUrls, entryLinks };
}

function addPolicyComingUpUrgency(
  comingUpRaw: unknown,
  digestDate: string,
  pageMap: Map<ReportId, { meta: OverviewPageMeta; deadlineUrls: Set<string> }>,
): void {
  if (!Array.isArray(comingUpRaw)) return;
  for (const item of comingUpRaw) {
    if (
      !isRecord(item) ||
      typeof item.date !== "string" ||
      typeof item.page !== "string" ||
      !isWithinDays(digestDate, item.date, URGENT_POLICY_DAYS)
    ) {
      continue;
    }
    const pageId = currentReportId(item.page);
    // Only policy Coming up deadlines qualify here; platform Action required is handled above,
    // and stealth-model expiry dates on ai-models are not urgent alerts.
    if (pageId !== "policy") continue;
    const target = pageMap.get(pageId);
    if (!target) continue;
    const link = typeof item.link === "string" ? item.link : "";
    if (link && target.deadlineUrls.has(link)) continue;
    if (link) target.deadlineUrls.add(link);
    target.meta.deadlines.push(item.date);
  }
}

/**
 * Records a URL -> (page, coverage) mapping. If the same URL points to multiple distinct entry
 * anchors on one page (e.g. BigQuery release notes sharing a day URL), degrades to a page-level
 * route so the link never jumps to the wrong story.
 */
function recordEditionCandidate(
  bucket: Map<string, Map<ReportId, string | null>>,
  url: string,
  page: ReportId,
  entryId: string | null,
): void {
  if (!HTTP_URL_RE.test(url)) return;
  let byPage = bucket.get(url);
  if (!byPage) {
    byPage = new Map();
    bucket.set(url, byPage);
  }
  if (!byPage.has(page)) {
    byPage.set(page, entryId);
    return;
  }
  const prev = byPage.get(page);
  if (prev !== entryId) {
    // Ambiguous on this page: fall back to the page root instead of jumping to the wrong entry.
    byPage.set(page, null);
  }
}

function buildEditionLinks(
  dailyRaw: unknown,
  date: string,
  fallbackLinks: readonly { url: string; coverage: string; page: ReportId }[],
): Record<string, OverviewEditionLink[]> {
  const renderedBucket = new Map<string, Map<ReportId, string | null>>();
  const allDailyBucket = new Map<string, Map<ReportId, string | null>>();

  if (isRecord(dailyRaw) && Array.isArray(dailyRaw.entries)) {
    for (const rawEntry of dailyRaw.entries) {
      if (
        !isRecord(rawEntry) ||
        typeof rawEntry.url !== "string" ||
        typeof rawEntry.coverage !== "string" ||
        typeof rawEntry.page !== "string"
      ) {
        continue;
      }
      const page = currentReportId(rawEntry.page);
      if (!isReportId(page)) continue;
      const part = rawEntry.coverage.split("/")[2];
      const entryId = part && ENTRY_ID_RE.test(part) ? part : null;
      if (rawEntry.rendered === true) recordEditionCandidate(renderedBucket, rawEntry.url, page, entryId);
      recordEditionCandidate(allDailyBucket, rawEntry.url, page, entryId);
    }
  }

  const fallbackBucket = new Map<string, Map<ReportId, string | null>>();
  for (const entry of fallbackLinks) {
    const part = entry.coverage.split("/")[2];
    const entryId = part && ENTRY_ID_RE.test(part) ? part : null;
    recordEditionCandidate(fallbackBucket, entry.url, entry.page, entryId);
  }

  const urls = new Set<string>([
    ...renderedBucket.keys(),
    ...allDailyBucket.keys(),
    ...fallbackBucket.keys(),
  ]);
  const out: Record<string, OverviewEditionLink[]> = {};
  for (const url of urls) {
    // Prefer rendered daily.json stories first so an unrendered story sharing a URL cannot win.
    const chosen = renderedBucket.get(url) ?? allDailyBucket.get(url) ?? fallbackBucket.get(url);
    if (!chosen || !chosen.size) continue;
    out[url] = [...chosen.entries()].map(([page, entryId]) => ({
      coverage: entryId ? `#${date}/${page}/${entryId}` : `#${date}/${page}`,
      page,
    }));
  }
  return out;
}

/**
 * Builds the `overview.json` metadata file (schema v1) for one digest date: per-page new-item
 * counts, confirmed security counts, imminent deadline dates, and unambiguous Morning Briefing
 * URL-to-entry links.
 */
export function buildOverviewData(input: OverviewBuildInput): OverviewData {
  const pages: OverviewPageMeta[] = [];
  const pageMap = new Map<ReportId, { meta: OverviewPageMeta; deadlineUrls: Set<string> }>();
  const fallbackLinks: { url: string; coverage: string; page: ReportId }[] = [];

  for (const report of input.reports) {
    const canonical = currentReportId(report.file);
    if (!isReportId(canonical) || WEEKLY_REPORT_IDS.includes(canonical)) continue;
    const parsed = parseDailyPage(report.markdown, input.date, canonical);
    const meta: OverviewPageMeta = {
      id: canonical,
      itemCount: parsed.itemCount,
      securityCount: parsed.securityCount,
      deadlines: parsed.deadlines,
    };
    pages.push(meta);
    pageMap.set(canonical, { meta, deadlineUrls: parsed.deadlineUrls });
    for (const link of parsed.entryLinks) {
      if (!link.isDataLaw) fallbackLinks.push({ url: link.url, coverage: link.coverage, page: canonical });
    }
  }

  addPolicyComingUpUrgency(input.comingUp, input.date, pageMap);
  const editionLinks = buildEditionLinks(input.daily, input.date, fallbackLinks);

  return {
    version: 1,
    date: input.date,
    pages,
    editionLinks,
  };
}
