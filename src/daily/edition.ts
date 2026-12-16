import fs from "node:fs";
import path from "node:path";
import { saveFile } from "../core/llm.ts";
import { WEEKLY_REPORT_IDS, type ReportId } from "../core/strings.ts";
import { buildDaily } from "./digest.ts";
import type { ComingUpEntry } from "../reports/coming-up.ts";

// Match the two published days checked for event repeats.
const HISTORY_DAYS = 2;

/** Read the last published editions, using page highlights when an article is missing. */
export function recentCoverage(date: string, dir = "digests"): string[] {
  return fs
    .readdirSync(dir)
    .filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && day < date)
    .sort()
    .slice(-HISTORY_DAYS)
    .flatMap((day) => {
      for (const name of ["daily.md", "highlights.json"]) {
        const file = path.join(dir, day, name);
        if (!fs.existsSync(file)) continue;
        try {
          const article = fs.readFileSync(file, "utf8").trim();
          if (article) return [day + "\n" + article];
        } catch {
          console.warn(`  [daily] Could not read ${file}`);
        }
      }
      return [];
    });
}

/** Replace all edition files on a rerun so the overview never shows a stale article. */
export async function publishDaily(
  date: string,
  reports: { id: ReportId; content: string }[],
  comingUp: ComingUpEntry[],
  banner: string,
): Promise<void> {
  for (const name of ["daily.md", "daily.json", "editorial-plan.json"])
    fs.rmSync(path.join("digests", date, name), { force: true });
  const pages = Object.fromEntries(
    reports.filter((r) => !WEEKLY_REPORT_IDS.includes(r.id)).map((r) => [r.id, r.content]),
  );
  const edition = await buildDaily({ date, pages, previous: recentCoverage(date), comingUp });
  if (!edition) {
    console.warn("  [daily] Using page highlights for today's overview");
    return;
  }
  saveFile(JSON.stringify(edition.plan, null, 2), date, "editorial-plan.json");
  saveFile(JSON.stringify(edition.trace, null, 2), date, "daily.json");
  // RSS and Markdown readers get the same alert as the site. Notifications
  // replace this block with the alerts for their audience.
  const markdown = banner
    ? edition.markdown.replace(/^# .+/, (title) => title + "\n\n" + banner)
    : edition.markdown;
  console.log(`  Saved ${saveFile(markdown, date, "daily.md")}`);
}
