/** Build only in the Pages output. The repository and issue publisher keep their Markdown. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildOverviewData, type OverviewReportInput } from "../src/reports/overview-data.ts";
import { siteData } from "../src/reports/site-data.ts";

/** First digest date rendered with the structured daily view and overview index. */
const DAILY_VIEW_SINCE = "2026-11-18";

interface ManifestDate {
  date: string;
  reports: string[];
  daily?: boolean;
}

interface SiteManifest {
  feeds: Record<string, string>;
  aliases?: Record<string, string>;
  weekly: string[];
  dates: ManifestDate[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function readOptionalJson(filePath: string): unknown {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    console.warn(`Skipping ${filePath}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function parseStringMap(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

function parseManifest(raw: unknown): SiteManifest {
  if (!isRecord(raw) || !isRecord(raw.feeds) || !Array.isArray(raw.weekly) || !Array.isArray(raw.dates)) {
    throw new Error("Invalid manifest.json");
  }
  const dates: ManifestDate[] = [];
  for (const d of raw.dates) {
    if (!isRecord(d) || typeof d.date !== "string") continue;
    const reports = Array.isArray(d.reports)
      ? d.reports.filter((r): r is string => typeof r === "string")
      : [];
    dates.push({ date: d.date, reports, ...(d.daily ? { daily: true } : {}) });
  }
  const aliases = isRecord(raw.aliases) ? parseStringMap(raw.aliases) : undefined;
  const feeds = parseStringMap(raw.feeds);
  const weekly = raw.weekly.filter((w): w is string => typeof w === "string");
  return { feeds, ...(aliases ? { aliases } : {}), weekly, dates };
}

const root = process.argv[2];
if (!root) throw new Error("Expected the assembled site directory");
const manifest = parseManifest(JSON.parse(readFileSync(join(root, "manifest.json"), "utf8")));
let count = 0;
let overviewCount = 0;
for (const { date, reports, daily } of manifest.dates) {
  if (date < DAILY_VIEW_SINCE) continue;
  const loadedReports: OverviewReportInput[] = [];
  for (const id of [...reports, ...(daily ? ["daily"] : [])]) {
    const page = manifest.aliases?.[id] ?? id;
    const path = join(root, "digests", date, id);
    let markdown: string;
    try {
      markdown = readFileSync(path + ".md", "utf8");
    } catch (error) {
      console.warn(`Skipping ${date}/${id}.md: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    if (id !== "daily" && (!manifest.feeds[page] || manifest.weekly.includes(page))) {
      if (manifest.weekly.includes(page) && /^#\s+\S/m.test(markdown)) {
        loadedReports.push({ file: id, markdown });
      }
      continue;
    }
    // A bad input affects only this page. Keep output failures visible to the deploy job.
    let data;
    try {
      data = siteData(markdown);
      if (!data.title) throw new Error("Missing page title");
    } catch (error) {
      console.warn(`Skipping ${date}/${id}.md: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    if (id !== "daily") loadedReports.push({ file: id, markdown });
    writeFileSync(path + ".page.json", JSON.stringify(data));
    count++;
  }

  const dayDir = join(root, "digests", date);
  const overview = buildOverviewData({
    date,
    reports: loadedReports,
    highlights: readOptionalJson(join(dayDir, "highlights.json")),
    highlightEntries: readOptionalJson(join(dayDir, "highlight-entries.json")),
    comingUp: readOptionalJson(join(dayDir, "coming-up.json")),
    talkedAbout: readOptionalJson(join(dayDir, "talked-about.json")),
    daily: readOptionalJson(join(dayDir, "daily.json")),
  });
  writeFileSync(join(dayDir, "overview.json"), JSON.stringify(overview));
  overviewCount++;
}
console.log(`Built structured data for ${count} pages and ${overviewCount} overviews`);
