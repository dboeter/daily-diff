import fs from "node:fs";
import path from "node:path";
import { saveFile } from "../core/llm.ts";
import { WEEKLY_REPORT_IDS, type ReportId } from "../core/strings.ts";
import { buildDaily } from "./digest.ts";
import { type DiscussedStory, linkTarget, linkedUrls } from "./entries.ts";
import { weeklyOpening } from "./opening.ts";
import type { ComingUpEntry } from "../reports/coming-up.ts";
import { type Coverage, isCoverageLine, withCoverage } from "../reports/coverage.ts";
import type { WeekStory } from "../spotted/pool.ts";

// Match the two published days checked for event repeats.
const HISTORY_DAYS = 2;
/** The days a story of the past week can have been told on (`weekTalk`). */
const WEEK_DAYS = 7;

/** An edition without its coverage line, which tells an editor nothing about what was covered. */
const withoutCoverage = (article: string): string =>
  article
    .split("\n")
    .filter((line) => !isCoverageLine(line))
    .join("\n");

/** Read the last published editions, using page highlights when an article is missing. */
export function recentCoverage(date: string, dir = "digests", days = HISTORY_DAYS): string[] {
  return fs
    .readdirSync(dir)
    .filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && day < date)
    .sort()
    .slice(-days)
    .flatMap((day) => {
      for (const name of ["daily.md", "highlights.json"]) {
        const file = path.join(dir, day, name);
        if (!fs.existsSync(file)) continue;
        try {
          const article = withoutCoverage(fs.readFileSync(file, "utf8")).trim();
          if (article) return [day + "\n" + article];
        } catch {
          console.warn(`  [daily] Could not read ${file}`);
        }
      }
      return [];
    });
}

/** The week's stories no edition of that week linked, each in the section of its topic. */
function untoldStories(discussed: WeekStory[], date: string): DiscussedStory[] {
  const told = linkedUrls(recentCoverage(date, undefined, WEEK_DAYS));
  return discussed
    .filter((s) => !told.has(linkTarget(s.url)))
    .map(({ topic = "", ...s }) => ({
      ...s,
      section: topic === "policy" ? "policy" : topic.startsWith("data") ? "data" : "ai",
    }));
}

/** Replace all edition files on a rerun so the overview never shows a stale article. */
export async function publishDaily(
  date: string,
  day: {
    reports: { id: ReportId; content: string }[];
    comingUp: ComingUpEntry[];
    /** The security banner as Markdown, "" without one. */
    banner: string;
    /** The Weekly Diff's page on the day it is written. */
    weekly: string | null;
    /** The past week's most voted stories (`weekTalk`). */
    discussed: WeekStory[];
    reader: string;
    coverage: Coverage;
  },
): Promise<void> {
  const { reports, comingUp, banner, weekly } = day;
  for (const name of ["daily.md", "daily.json", "editorial-plan.json"])
    fs.rmSync(path.join("digests", date, name), { force: true });
  const pages = Object.fromEntries(
    reports.filter((r) => !WEEKLY_REPORT_IDS.includes(r.id)).map((r) => [r.id, r.content]),
  );
  const opening = weekly ? weeklyOpening(weekly, date) : undefined;
  const edition = await buildDaily({
    date,
    pages,
    previous: recentCoverage(date),
    comingUp,
    discussed: untoldStories(day.discussed, date),
    reader: day.reader,
    ...(opening ? { opening } : {}),
  });
  if (!edition) {
    console.warn("  [daily] Using page highlights for today's overview");
    return;
  }
  saveFile(JSON.stringify(edition.plan, null, 2), date, "editorial-plan.json");
  saveFile(JSON.stringify(edition.trace, null, 2), date, "daily.json");
  // RSS and Markdown readers get the same alert as the site. Notifications
  // replace this block with the alerts for their audience.
  const article = banner
    ? edition.markdown.replace(/^# .+/, (title) => title + "\n\n" + banner)
    : edition.markdown;
  const markdown = withCoverage(article, day.coverage);
  console.log(`  Saved ${saveFile(markdown, date, "daily.md")}`);
}
