/**
 * Build-time cross-page index (`overview.json`): parses each day's rendered Markdown reports
 * and optional JSON sidecars into a unified, deduplicated, entry-anchored index for the web UI.
 * Pure: accepts already-read file contents and performs no disk or network I/O.
 */

import { daysBetween } from "../core/date.ts";
import { dropInvisible } from "../core/regex.ts";
import {
  DATA_REPORT,
  FOOTER,
  GOING_AWAY,
  MODELS_PAGE,
  POLICY_REPORT,
  PROSE_COLUMNS,
  REPORTS,
  SAME_EVENT,
  SECTIONS,
  SECURITY,
  SPOTTED,
  STEALTH_SECTION,
  WEEKLY_REPORT_IDS,
  currentReportId,
  isReportId,
  type ReportId,
} from "../core/strings.ts";
import { addEntry, lineLinks, type EntryIndex } from "./entries.ts";
import { URGENT_ACTION_DAYS } from "./markdown.ts";

export type OverviewDomain = "data" | "ai" | "policy" | "weekly";
export type OverviewItemKind =
  | "action"
  | "release"
  | "hot-issue"
  | "vendor"
  | "model"
  | "lab"
  | "policy"
  | "community"
  | "spotted"
  | "data-law";

export interface OverviewFlags {
  breaking?: boolean;
  ai?: boolean;
  security?: boolean;
  unconfirmed?: boolean;
  urgent?: boolean;
  highlight?: boolean;
}

export interface OverviewItem {
  id: string;
  page: ReportId;
  domain: Exclude<OverviewDomain, "weekly">;
  section: string;
  subsection: string;
  kind: OverviewItemKind;
  title: string;
  summary: string;
  url: string;
  coverage: string;
  source: string;
  date: string;
  due?: string;
  stage?: string;
  flags: OverviewFlags;
  discussion?: { label: string; url: string };
}

export interface OverviewPageSummary {
  id: ReportId;
  file: string;
  label: string;
  domain: OverviewDomain;
  itemCount: number;
  urgentCount: number;
  quietCount: number;
  highlights: { text: string; entry: string | null; gone: boolean }[];
}

export interface OverviewBannerItem {
  id?: string;
  title: string;
  url: string;
  source?: string;
  date?: string;
  about?: string;
}

export interface OverviewComingUpItem {
  date: string;
  title: string;
  link: string;
  source: string;
  page: string;
  daysAway: number;
}

export interface OverviewTalkedAboutItem {
  id?: string;
  source?: string;
  title: string;
  url: string;
  discussionUrl?: string;
  topic?: string;
  counts?: string;
  also?: { label: string; url: string }[];
}

export interface OverviewEditionLink {
  coverage: string;
  page: string;
  title: string;
  urgent: boolean;
}

export interface OverviewData {
  version: 1;
  date: string;
  pages: OverviewPageSummary[];
  banner: OverviewBannerItem[];
  items: OverviewItem[];
  comingUp: OverviewComingUpItem[];
  talkedAbout: OverviewTalkedAboutItem[];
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
  highlights?: unknown;
  highlightEntries?: unknown;
  comingUp?: unknown;
  talkedAbout?: unknown;
  daily?: unknown;
}

const DOMAIN_BY_REPORT: Record<ReportId, OverviewDomain> = {
  "data-platforms": "data",
  "data-stack": "data",
  "ai-agents": "ai",
  "ai-models": "ai",
  policy: "policy",
  weekly: "weekly",
  trends: "weekly",
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ENTRY_ID_RE = /^e[0-9a-z]+$/;
const HTTP_URL_RE = /^https?:\/\//i;
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const ALSO_ON_TAIL_RE = new RegExp(`\\s*·\\s*${SAME_EVENT.alsoOn}\\b[\\s\\S]*$`, "i");
const ALSO_VARIANTS_TAIL_RE = /\s*·\s*also:\s*[\s\S]*$/i;
const QUIET_LINE_RE = /^\*\*(?:Quiet|Unavailable) [^:*]+:\*\*/;
const NOTHING_NEW_RE = /^Nothing new from /;
const NO_CONTENT_NOTE_RE =
  /^(?:No new posts |No new models |No stealth models |First crawl of |\d+ more posts not shown\.)/;
const ALSO_NEW_LINE_RE = /^\*?Also new:\*?\s/i;
const PROJECT_ALSO_ON_RE = new RegExp(`^${SAME_EVENT.projectAlsoOn}\\s+\\[`);
const GOING_AWAY_PREFIX = `${GOING_AWAY} `;

const ITEM_COLUMNS = ["Item", "Post", "Title", "Story", "Model"];
const DATE_COLUMNS = ["Date", "Listed"];
const SOURCE_COLUMNS = ["Source", "Platform", "Lab", "Project"];

const SKIPPED_SECTIONS = new Set<string>([SECTIONS.highlights, POLICY_REPORT.deadlinesHeading]);
const POLICY_JURISDICTION_HEADINGS = new Set<string>(Object.values(POLICY_REPORT.headings));

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function plainText(md: string): string {
  return dropInvisible(md)
    .replace(/!?\[((?:[^[\]]|\[[^[\]]*\])*)\]\((?:[^()\s]|\([^()\s]*\))*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/(^|[\s(])[*_]([^*_]+)[*_](?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1")
    .replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

function stripItemMarkers(s: string): string {
  return s
    .replaceAll(DATA_REPORT.deprecationMarker, "")
    .replaceAll(DATA_REPORT.aiMarker, "")
    .replaceAll(SECURITY.marker.trim(), "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strips redundant feed padding (e.g. `( GA ) (GA)`, `[Launched] Generally Available`) from display titles. */
function tidyTitle(title: string): string {
  return title
    .replace(/\(\s*([^()]+?)\s*\)\s*(?=\(\1\))/g, "")
    .replace(/^\[Launched\]\s+(?=Generally Available\b)/gi, "")
    .replace(/^\[In preview\]\s+(?=(Public|Private) Preview\b)/gi, "")
    .replace(/^([^:]{2,40}): (?=\1\s)/g, "")
    .replace(/(?<=\()\s+|\s+(?=\))/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function columnValue(cells: readonly string[], headers: readonly string[], names: readonly string[]): string {
  const idx = headers.findIndex((h) => names.includes(h));
  return idx === -1 ? "" : (cells[idx] ?? "");
}

function cleanCellText(raw: string): string {
  const t = plainText(raw);
  return t === "—" ? "" : t;
}

function anchorOf(index: EntryIndex, rawLine: string): string | null {
  const links = lineLinks(dropInvisible(rawLine));
  if (!links.length) return null;
  const n = addEntry(index, links);
  return index.get(n) ?? null;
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

function tableItemKind(section: string): OverviewItemKind {
  if (section === DATA_REPORT.actionHeading) return "action";
  if (section === DATA_REPORT.releasesHeading) return "release";
  if (section === MODELS_PAGE.labHeading) return "lab";
  if (section === MODELS_PAGE.modelsHeading || section === STEALTH_SECTION.title) return "model";
  if (section === SPOTTED.heading) return "spotted";
  if (section === DATA_REPORT.communityHeading || section === POLICY_REPORT.newsHeading) return "community";
  if (POLICY_JURISDICTION_HEADINGS.has(section)) return "policy";
  return "vendor";
}

function isActionUrgent(digestDate: string, due: string): boolean {
  return ISO_DATE_RE.test(due) && daysBetween(digestDate, due) <= URGENT_ACTION_DAYS;
}

function buildFlags(parts: {
  breaking?: boolean;
  ai?: boolean;
  security?: boolean;
  unconfirmed?: boolean;
  urgent?: boolean;
  highlight?: boolean;
}): OverviewFlags {
  const flags: OverviewFlags = {};
  if (parts.breaking) flags.breaking = true;
  if (parts.ai) flags.ai = true;
  if (parts.security) flags.security = true;
  if (parts.unconfirmed) flags.unconfirmed = true;
  if (parts.urgent || parts.breaking || parts.security) flags.urgent = true;
  if (parts.highlight) flags.highlight = true;
  return flags;
}

interface ParsedRow {
  anchor: string | null;
  item: Omit<OverviewItem, "id">;
}

function parseTableRow(
  rawLine: string,
  headers: readonly string[],
  ctx: {
    digestDate: string;
    page: ReportId;
    domain: Exclude<OverviewDomain, "weekly">;
    section: string;
    subsection: string;
    entryIndex: EntryIndex;
  },
): ParsedRow | null {
  const cells = splitTableCells(rawLine);
  const kind = tableItemKind(ctx.section);
  const pageRoute = `#${ctx.digestDate}/${ctx.page}`;
  const anchor = anchorOf(ctx.entryIndex, rawLine);
  const coverage = anchor ? `${pageRoute}/${anchor}` : pageRoute;

  const rawDate = cleanCellText(columnValue(cells, headers, DATE_COLUMNS));
  const isoDate = ISO_DATE_RE.test(rawDate) ? rawDate : "";
  const rawProse = cleanCellText(columnValue(cells, headers, PROSE_COLUMNS));
  const rawStage = cleanCellText(columnValue(cells, headers, ["Stage"]));
  const rawSource = cleanCellText(columnValue(cells, headers, SOURCE_COLUMNS));

  let title = "";
  let url = pageRoute;
  let source = rawSource || ctx.section;
  let summary = rawProse;
  let discussion: { label: string; url: string } | undefined;

  if (kind === "release" && ctx.section === DATA_REPORT.releasesHeading) {
    const projectRaw = columnValue(cells, headers, ["Project"]);
    const versionRaw = columnValue(cells, headers, ["Version"]).replace(ALSO_ON_TAIL_RE, "");
    const projectName = plainText(projectRaw);
    const versionLink = lineLinks(dropInvisible(versionRaw))[0];
    const projectLink = lineLinks(dropInvisible(projectRaw))[0];
    const versionLabel = versionLink ? plainText(versionLink.label) : plainText(versionRaw);
    title = [projectName, versionLabel].filter(Boolean).join(" ");
    url = versionLink?.url ?? projectLink?.url ?? pageRoute;
    source = projectName || ctx.section;
  } else {
    const itemRaw = columnValue(cells, headers, ITEM_COLUMNS);
    if (!itemRaw) return null;
    const itemNoAlso = itemRaw.replace(ALSO_ON_TAIL_RE, "").replace(ALSO_VARIANTS_TAIL_RE, "");
    const itemLinks = lineLinks(dropInvisible(itemNoAlso));
    const firstLink = itemLinks[0];
    if (kind === "model" || kind === "spotted") {
      if (kind === "model" && firstLink) {
        title = stripItemMarkers(plainText(firstLink.label));
      } else {
        title = stripItemMarkers(plainText(itemNoAlso));
      }
    } else {
      title = stripItemMarkers(plainText(itemNoAlso));
    }
    title = tidyTitle(title);
    url = firstLink?.url ?? pageRoute;
    if (kind === "model") source = "OpenRouter";
  }

  if (!title) return null;

  if (ctx.section === SPOTTED.heading) {
    const discRaw = columnValue(cells, headers, ["Discussion"]);
    const discLink = lineLinks(dropInvisible(discRaw))[0];
    if (discLink) {
      discussion = { label: plainText(discLink.label), url: discLink.url };
    }
  }

  if (ctx.section === STEALTH_SECTION.title && !summary) {
    const expires = cleanCellText(columnValue(cells, headers, ["Expires"]));
    const status = cleanCellText(columnValue(cells, headers, ["Status"]));
    const parts = [expires ? `Expires ${expires}` : "", status].filter(Boolean);
    summary = parts.join(" · ");
  }

  const breaking = rawLine.includes(DATA_REPORT.deprecationMarker);
  const ai = rawLine.includes(DATA_REPORT.aiMarker);
  const unconfirmed = rawLine.includes(SECURITY.unconfirmed.trim());
  const security = rawLine.includes(SECURITY.marker.trim()) || unconfirmed;
  const due = kind === "action" && isoDate ? isoDate : undefined;
  const urgent = breaking || security || (due !== undefined && isActionUrgent(ctx.digestDate, due));

  return {
    anchor,
    item: {
      page: ctx.page,
      domain: ctx.domain,
      section: ctx.section,
      subsection: ctx.subsection,
      kind,
      title,
      summary,
      url,
      coverage,
      source,
      date: isoDate,
      ...(due ? { due } : {}),
      ...(rawStage ? { stage: rawStage } : {}),
      flags: buildFlags({ breaking, ai, security, unconfirmed, urgent }),
      ...(discussion ? { discussion } : {}),
    },
  };
}

function bulletKind(label: string, rawLine: string): OverviewItemKind {
  const lower = label.toLowerCase();
  if (lower === "release" || lower === "prerelease") return "release";
  if (lower === "hot issue") return "hot-issue";
  if (lower === "news") return "community";
  const first = lineLinks(dropInvisible(rawLine))[0];
  if (first) {
    if (first.url.includes("/releases/tag/") || /^v?\d+\.\d+/.test(plainText(first.label))) return "release";
    if (/\/issues\/\d+/.test(first.url)) return "hot-issue";
  }
  return "community";
}

function parseBulletItem(
  rawLine: string,
  ctx: {
    digestDate: string;
    page: ReportId;
    domain: Exclude<OverviewDomain, "weekly">;
    section: string;
    subsection: string;
    entryIndex: EntryIndex;
  },
): ParsedRow | null {
  const pageRoute = `#${ctx.digestDate}/${ctx.page}`;
  const anchor = anchorOf(ctx.entryIndex, rawLine);
  const coverage = anchor ? `${pageRoute}/${anchor}` : pageRoute;
  const links = lineLinks(dropInvisible(rawLine));
  const firstLink = links[0];

  if (ctx.section === DATA_REPORT.dataLawHeading) {
    const body = rawLine.replace(/^[-*]\s+/, "");
    const title = firstLink ? plainText(firstLink.label) : plainText(body);
    if (!title) return null;
    const dashAt = body.lastIndexOf(" — ");
    const source = dashAt !== -1 ? plainText(body.slice(dashAt + 3)) : "Data & AI Policy";
    return {
      anchor,
      item: {
        page: ctx.page,
        domain: ctx.domain,
        section: ctx.section,
        subsection: ctx.subsection,
        kind: "data-law",
        title,
        summary: "",
        url: firstLink?.url ?? pageRoute,
        coverage,
        source: source || "Data & AI Policy",
        date: "",
        flags: {},
      },
    };
  }

  if (!ctx.subsection) return null;

  const cleanLine = dropInvisible(rawLine).replace(/^[-*]\s+/, "");
  const unconfirmed = cleanLine.includes(SECURITY.unconfirmed.trim());
  const security = cleanLine.includes(SECURITY.marker.trim()) || unconfirmed;
  const withoutMarker = stripItemMarkers(cleanLine);
  const labelMatch = /^\*\*([^*\n]+?):?\*\*\s*/.exec(withoutMarker);
  const label = labelMatch?.[1]?.replace(/:$/, "").trim() ?? "";
  const restMd = labelMatch ? withoutMarker.slice(labelMatch[0].length) : withoutMarker;
  const kind = bulletKind(label, rawLine);

  const projectName = ctx.subsection.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  const linkLabel = firstLink ? plainText(firstLink.label) : "";
  let title = linkLabel || plainText(restMd);
  if ((kind === "release" || kind === "hot-issue") && projectName && linkLabel) {
    title = linkLabel.toLowerCase().startsWith(projectName.toLowerCase())
      ? linkLabel
      : `${projectName} ${linkLabel}`;
  }
  if (!title) return null;

  const summary = plainText(restMd);
  const breaking = rawLine.includes(DATA_REPORT.deprecationMarker);
  const ai = rawLine.includes(DATA_REPORT.aiMarker);
  const urgent = breaking || security;

  return {
    anchor,
    item: {
      page: ctx.page,
      domain: ctx.domain,
      section: ctx.section,
      subsection: ctx.subsection,
      kind,
      title,
      summary,
      url: firstLink?.url ?? pageRoute,
      coverage,
      source: projectName || ctx.section,
      date: "",
      flags: buildFlags({ breaking, ai, security, unconfirmed, urgent }),
    },
  };
}

function mergeActionWithVendor(action: ParsedRow, vendor: ParsedRow, digestDate: string): ParsedRow {
  const due = action.item.due ?? (ISO_DATE_RE.test(action.item.date) ? action.item.date : undefined);
  const breaking = Boolean(action.item.flags.breaking || vendor.item.flags.breaking);
  const ai = Boolean(action.item.flags.ai || vendor.item.flags.ai);
  const security = Boolean(action.item.flags.security || vendor.item.flags.security);
  const unconfirmed = Boolean(action.item.flags.unconfirmed || vendor.item.flags.unconfirmed);
  const highlight = Boolean(action.item.flags.highlight || vendor.item.flags.highlight);
  const urgent =
    Boolean(action.item.flags.urgent || vendor.item.flags.urgent) ||
    breaking ||
    security ||
    (due !== undefined && isActionUrgent(digestDate, due));
  const summary =
    vendor.item.summary.length > action.item.summary.length ? vendor.item.summary : action.item.summary;
  const date = vendor.item.date || action.item.date;

  return {
    anchor: action.anchor ?? vendor.anchor,
    item: {
      ...action.item,
      date,
      ...(due ? { due } : {}),
      summary,
      flags: buildFlags({ breaking, ai, security, unconfirmed, urgent, highlight }),
    },
  };
}

function parseDailyPageItems(
  markdown: string,
  digestDate: string,
  page: ReportId,
  domain: Exclude<OverviewDomain, "weekly">,
  highlightSet: ReadonlySet<string>,
): { items: OverviewItem[]; quietCount: number } {
  const lines = markdown.split("\n");
  const entryIndex: EntryIndex = new Map();
  const parsed: ParsedRow[] = [];
  let quietCount = 0;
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
    if (trimmed.startsWith("# ") || /^---+$/.test(trimmed)) {
      tableHeaders = null;
      continue;
    }

    if (QUIET_LINE_RE.test(trimmed) || NOTHING_NEW_RE.test(trimmed)) {
      quietCount += lineLinks(dropInvisible(raw)).length;
      tableHeaders = null;
      continue;
    }

    if (SKIPPED_SECTIONS.has(section) || !section) {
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
      if (tableHeaders) {
        const row = parseTableRow(raw, tableHeaders, {
          digestDate,
          page,
          domain,
          section,
          subsection,
          entryIndex,
        });
        if (row) parsed.push(row);
      }
      continue;
    }

    tableHeaders = null;
    if (/^\s*[-*]\s+/.test(raw)) {
      const item = parseBulletItem(raw, {
        digestDate,
        page,
        domain,
        section,
        subsection,
        entryIndex,
      });
      if (item) parsed.push(item);
    }
  }

  // Merge Action required rows with vendor table rows sharing (page, entryAnchor).
  const deduped: ParsedRow[] = [];
  const actionByAnchor = new Map<string, number>();
  for (const row of parsed) {
    if (row.item.kind === "action" && row.anchor && !actionByAnchor.has(row.anchor)) {
      actionByAnchor.set(row.anchor, deduped.length);
      deduped.push(row);
      continue;
    }
    if (row.item.kind === "vendor" && row.anchor) {
      const idx = actionByAnchor.get(row.anchor);
      const existing = idx !== undefined ? deduped[idx] : undefined;
      if (idx !== undefined && existing) {
        deduped[idx] = mergeActionWithVendor(existing, row, digestDate);
        continue;
      }
    }
    deduped.push(row);
  }

  const usedIds = new Set<string>();
  const items: OverviewItem[] = deduped.map((row, idx) => {
    const isHighlight = row.anchor !== null && highlightSet.has(row.anchor);
    const flags = isHighlight ? { ...row.item.flags, highlight: true } : row.item.flags;
    const baseId = row.anchor ? `${page}:${row.anchor}` : `${page}:item:${idx}`;
    const id = usedIds.has(baseId) ? `${baseId}:${idx}` : baseId;
    usedIds.add(id);
    return { id, ...row.item, flags };
  });

  return { items, quietCount };
}

function parseHighlightsMap(raw: unknown): Record<string, string[]> | null {
  if (!isRecord(raw)) return null;
  const out: Record<string, string[]> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (key === SECURITY.bannerKey || !Array.isArray(val)) continue;
    out[key] = val.filter((x): x is string => typeof x === "string");
  }
  return out;
}

function parseBanner(raw: unknown): OverviewBannerItem[] {
  if (!isRecord(raw)) return [];
  const list = raw[SECURITY.bannerKey];
  if (!Array.isArray(list)) return [];
  const out: OverviewBannerItem[] = [];
  for (const entry of list) {
    if (!isRecord(entry) || typeof entry.title !== "string" || typeof entry.url !== "string") continue;
    out.push({
      ...(typeof entry.id === "string" ? { id: entry.id } : {}),
      title: entry.title,
      url: entry.url,
      ...(typeof entry.source === "string" ? { source: entry.source } : {}),
      ...(typeof entry.date === "string" ? { date: entry.date } : {}),
      ...(typeof entry.about === "string" ? { about: entry.about } : {}),
    });
  }
  return out;
}

interface HighlightEntryRef {
  text: string;
  entry: string | null;
}

function parseHighlightEntries(raw: unknown): Record<string, HighlightEntryRef[]> {
  if (!isRecord(raw)) return {};
  const out: Record<string, HighlightEntryRef[]> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!Array.isArray(val)) continue;
    out[key] = val.flatMap((item) => {
      if (!isRecord(item) || typeof item.text !== "string") return [];
      const entry = typeof item.entry === "string" && ENTRY_ID_RE.test(item.entry) ? item.entry : null;
      return [{ text: item.text, entry }];
    });
  }
  return out;
}

function parseComingUp(raw: unknown, digestDate: string): OverviewComingUpItem[] {
  if (!Array.isArray(raw)) return [];
  const out: OverviewComingUpItem[] = [];
  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.date !== "string" ||
      typeof item.title !== "string" ||
      typeof item.link !== "string" ||
      typeof item.source !== "string" ||
      typeof item.page !== "string"
    ) {
      continue;
    }
    const daysAway = ISO_DATE_RE.test(item.date) ? daysBetween(digestDate, item.date) : 0;
    out.push({
      date: item.date,
      title: item.title,
      link: item.link,
      source: item.source,
      page: currentReportId(item.page),
      daysAway,
    });
  }
  return out;
}

function parseTalkedAbout(raw: unknown): OverviewTalkedAboutItem[] {
  if (!Array.isArray(raw)) return [];
  const out: OverviewTalkedAboutItem[] = [];
  for (const item of raw) {
    if (!isRecord(item) || typeof item.title !== "string" || typeof item.url !== "string") continue;
    const also = Array.isArray(item.also)
      ? item.also.flatMap((a) =>
          isRecord(a) && typeof a.label === "string" && typeof a.url === "string"
            ? [{ label: a.label, url: a.url }]
            : [],
        )
      : undefined;
    const counts =
      typeof item.counts === "string"
        ? item.counts
        : typeof item.points === "number" && typeof item.comments === "number"
          ? `${item.points} points, ${item.comments} comments`
          : undefined;
    out.push({
      ...(typeof item.id === "string" ? { id: item.id } : {}),
      ...(typeof item.source === "string" ? { source: item.source } : {}),
      title: item.title,
      url: item.url,
      ...(typeof item.discussionUrl === "string" ? { discussionUrl: item.discussionUrl } : {}),
      ...(typeof item.topic === "string" ? { topic: item.topic } : {}),
      ...(counts ? { counts } : {}),
      ...(also?.length ? { also } : {}),
    });
  }
  return out;
}

function splitGoingAwaySign(text: string): { gone: boolean; text: string } {
  const gone = text.startsWith(GOING_AWAY_PREFIX);
  return { gone, text: gone ? text.slice(GOING_AWAY_PREFIX.length) : text };
}

function pageHighlightList(
  file: string,
  canonicalId: ReportId,
  highlightsMap: Record<string, string[]> | null,
  entriesMap: Record<string, HighlightEntryRef[]>,
): { text: string; entry: string | null; gone: boolean }[] {
  const links = entriesMap[file] ?? entriesMap[canonicalId] ?? [];
  const rawList = highlightsMap ? (highlightsMap[file] ?? highlightsMap[canonicalId] ?? []) : null;
  if (rawList !== null) {
    return rawList.map((raw) => {
      const { gone, text } = splitGoingAwaySign(raw);
      const entry =
        (links.find((l) => l.text === raw) ?? links.find((l) => raw.startsWith(l.text)))?.entry ?? null;
      return { text, entry, gone };
    });
  }
  return links.map((l) => {
    const { gone, text } = splitGoingAwaySign(l.text);
    return { text, entry: l.entry, gone };
  });
}

function addEditionLink(
  map: Record<string, OverviewEditionLink[]>,
  url: string,
  link: OverviewEditionLink,
): void {
  if (!HTTP_URL_RE.test(url)) return;
  const list = (map[url] ??= []);
  const hasExact = list.some((existing) => existing.coverage === link.coverage);
  if (hasExact) {
    if (link.urgent) {
      for (const existing of list) {
        if (existing.coverage === link.coverage) existing.urgent = true;
      }
    }
    return;
  }
  const hasAnchoredOnSamePage =
    !ENTRY_ID_RE.test(link.coverage.split("/")[2] ?? "") &&
    list.some(
      (existing) => existing.page === link.page && ENTRY_ID_RE.test(existing.coverage.split("/")[2] ?? ""),
    );
  if (hasAnchoredOnSamePage) return;
  list.push(link);
}

function buildEditionLinks(
  items: readonly OverviewItem[],
  dailyRaw: unknown,
  date: string,
): Record<string, OverviewEditionLink[]> {
  const map: Record<string, OverviewEditionLink[]> = {};
  const urgentByCoverage = new Map<string, boolean>();

  for (const item of items) {
    const urgent = Boolean(item.flags.urgent);
    urgentByCoverage.set(item.coverage, urgent);
    addEditionLink(map, item.url, { coverage: item.coverage, page: item.page, title: item.title, urgent });
    if (item.discussion?.url && item.discussion.url !== item.url) {
      addEditionLink(map, item.discussion.url, {
        coverage: item.coverage,
        page: item.page,
        title: item.title,
        urgent,
      });
    }
  }

  if (isRecord(dailyRaw) && Array.isArray(dailyRaw.entries)) {
    for (const rawEntry of dailyRaw.entries) {
      if (
        !isRecord(rawEntry) ||
        typeof rawEntry.url !== "string" ||
        typeof rawEntry.coverage !== "string" ||
        typeof rawEntry.page !== "string" ||
        typeof rawEntry.title !== "string"
      ) {
        continue;
      }
      const page = currentReportId(rawEntry.page);
      const parts = rawEntry.coverage.split("/");
      const entryPart = parts[2] && ENTRY_ID_RE.test(parts[2]) ? `/${parts[2]}` : "";
      const coverage = `#${date}/${page}${entryPart}`;
      const urgent = Boolean(rawEntry.attention) || Boolean(urgentByCoverage.get(coverage));
      addEditionLink(map, rawEntry.url, { coverage, page, title: rawEntry.title, urgent });
    }
  }

  return map;
}

/**
 * Builds the cross-page `overview.json` index (schema v1) for one digest date from its reports and
 * optional JSON files. Missing or malformed optional inputs degrade to empty collections.
 */
export function buildOverviewData(input: OverviewBuildInput): OverviewData {
  const highlightsMap = parseHighlightsMap(input.highlights);
  const banner = parseBanner(input.highlights);
  const entriesMap = parseHighlightEntries(input.highlightEntries);
  const comingUp = parseComingUp(input.comingUp, input.date);
  const talkedAbout = parseTalkedAbout(input.talkedAbout);

  const pages: OverviewPageSummary[] = [];
  const items: OverviewItem[] = [];

  for (const report of input.reports) {
    const canonical = currentReportId(report.file);
    if (!isReportId(canonical)) continue;
    const domain = DOMAIN_BY_REPORT[canonical];
    const label = REPORTS[canonical].name;
    const highlights = pageHighlightList(report.file, canonical, highlightsMap, entriesMap);

    if (domain === "weekly" || WEEKLY_REPORT_IDS.includes(canonical)) {
      pages.push({
        id: canonical,
        file: report.file,
        label,
        domain,
        itemCount: highlights.length,
        urgentCount: 0,
        quietCount: 0,
        highlights,
      });
      continue;
    }

    const highlightEntries = new Set<string>(
      (entriesMap[report.file] ?? entriesMap[canonical] ?? [])
        .map((e) => e.entry)
        .filter((e): e is string => e !== null),
    );
    const parsed = parseDailyPageItems(report.markdown, input.date, canonical, domain, highlightEntries);
    const urgentCount = parsed.items.filter((it) => it.flags.urgent === true).length;

    pages.push({
      id: canonical,
      file: report.file,
      label,
      domain,
      itemCount: parsed.items.length,
      urgentCount,
      quietCount: parsed.quietCount,
      highlights,
    });
    items.push(...parsed.items);
  }

  const editionLinks = buildEditionLinks(items, input.daily, input.date);

  return {
    version: 1,
    date: input.date,
    pages,
    banner,
    items,
    comingUp,
    talkedAbout,
    editionLinks,
  };
}
