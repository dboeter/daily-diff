/**
 * Measure the data half of the digest over a date range, from the committed archive
 * (no network, no LLM call): the Data & AI baseline (.scratch/data-and-ai/spec.md).
 *
 * Usage:
 *   pnpm tsx scripts/data-baseline.ts [FROM] [TO]   # YYYY-MM-DD, inclusive; default 2026-11-10 2026-12-10
 *
 * Per week means per 7 digest days: the count over the digest days in range (days with a
 * digest folder, a data page or not), times 7. Rows are table rows under the data page's
 * `## Spotted` and `## News & discussion`. Since the split (M-23, 2026-12) the data half is two pages,
 * Data Platforms (`data-platforms`) and Data Stack (`data-stack`): every measure sums both. A tracked project is "quiet" when the page names it
 * in a "Quiet today" line or in the brackets of a "Nothing new from …" line; it is tracked that
 * day when it is quiet or has its own `###` section, so a day without a data page counts neither.
 */

import fs from "node:fs";
import path from "node:path";
import { reportFileIds, SECURITY, type ReportId } from "../src/core/strings.ts";

const DIGESTS = "digests";
const DATA_PAGES: ReportId[] = ["data-platforms", "data-stack"];
const STACK_HEADING = "Open-source stack";

export interface DayMeasure {
  date: string;
  spotted: number;
  news: number;
  /** Per repo section heading: [quiet, tracked]. */
  quiet: Map<string, [number, number]>;
  dataHighlights: number;
  allHighlights: number;
}

/** The table rows (after the header and its `| :--- |` line) of the `## <heading>` section. */
export function sectionRows(md: string, heading: string): number {
  const section = sectionText(md, heading);
  if (section === null) return 0;
  return section.split("\n").filter((l) => l.startsWith("|") && !/^\|\s*:?-/.test(l)).length - 1;
}

function sectionText(md: string, heading: string): string | null {
  const start = md.indexOf(`\n## ${heading}\n`);
  if (start < 0) return null;
  const rest = md.slice(start + heading.length + 5);
  const end = rest.search(/\n## |\n---/);
  return end < 0 ? rest : rest.slice(0, end);
}

const linkCount = (s: string): number => (s.match(/\]\(https:\/\/github\.com\//g) ?? []).length;

/** Quiet and tracked repo counts per repo section of a data page. */
export function quietCounts(md: string): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  const add = (heading: string, quiet: number, tracked: number) => {
    const [q, t] = out.get(heading) ?? [0, 0];
    out.set(heading, [q + quiet, t + tracked]);
  };
  for (const m of md.matchAll(/\n## ([^\n]+)\n([\s\S]*?)(?=\n## |\n---\n\*This digest)/g)) {
    const [, heading = "", body = ""] = m;
    const quietLine = body.match(/\*\*Quiet today:\*\*([^\n]*)/);
    const active = (body.match(/^### /gm) ?? []).length;
    if (!quietLine && active === 0) continue;
    const quiet = quietLine ? linkCount(quietLine[1] ?? "") : 0;
    add(heading, quiet, quiet + active);
  }
  // A section with nothing to show has no heading: its quiet repos are in one line after the sections.
  // Its URLs are dropped first, so each group's brackets hold only `[Name]` links.
  for (const m of md.matchAll(/Nothing new from ([^\n]*)/g)) {
    const line = (m[1] ?? "").replace(/\]\(https:\/\/github\.com\/[^)]*\)/g, "]");
    for (const part of line.matchAll(/(?:^|, | or | and )([^,()[\]]+?) \(([^)]*)\)/g)) {
      const [, names = "", group = ""] = part;
      const n = (group.match(/\[/g) ?? []).length;
      // "Azure / Fabric & GCP or Open-source stack": a group without repos runs into the next name.
      if (n > 0) add((names.split(/ or | and /).pop() ?? names).trim(), n, n);
    }
  }
  return out;
}

export function measureDay(dir: string, date: string): DayMeasure {
  // A day before the page-id rename has Data Platforms under its old id, its highlights too.
  const pages = DATA_PAGES.flatMap((id) => {
    const pagePath = reportFileIds(id)
      .map((name) => path.join(dir, date, `${name}.md`))
      .find((f) => fs.existsSync(f));
    return pagePath ? [fs.readFileSync(pagePath, "utf8")] : [];
  });
  const hlPath = path.join(dir, date, "highlights.json");
  const hl: Record<string, string[]> = fs.existsSync(hlPath)
    ? JSON.parse(fs.readFileSync(hlPath, "utf8"))
    : {};
  // The security banner's lines are no page's highlights.
  delete hl[SECURITY.bannerKey];
  const quiet = new Map<string, [number, number]>();
  for (const md of pages)
    for (const [h, [q, t]] of quietCounts(md)) {
      const [pq, pt] = quiet.get(h) ?? [0, 0];
      quiet.set(h, [pq + q, pt + t]);
    }
  return {
    date,
    spotted: pages.reduce((n, md) => n + sectionRows(md, "Spotted"), 0),
    news: pages.reduce((n, md) => n + sectionRows(md, "News & discussion"), 0),
    quiet,
    dataHighlights: DATA_PAGES.flatMap(reportFileIds).reduce((n, id) => n + (hl[id]?.length ?? 0), 0),
    allHighlights: Object.values(hl).reduce((n, list) => n + list.length, 0),
  };
}

const pct = (a: number, b: number): string => (b === 0 ? "–" : `${((100 * a) / b).toFixed(0)}% (${a}/${b})`);

function main() {
  const from = process.argv[2] ?? "2026-11-10";
  const to = process.argv[3] ?? "2026-12-10";
  const days = fs
    .readdirSync(DIGESTS)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= from && d <= to)
    .sort();
  const measures = days.map((d) => measureDay(DIGESTS, d));
  const sum = (f: (m: DayMeasure) => number) => measures.reduce((n, m) => n + f(m), 0);
  const perWeek = (n: number) => ((n * 7) / days.length).toFixed(1);
  const dataDays = measures.filter((m) => m.quiet.size > 0 || m.spotted > 0 || m.news > 0).length;

  const spotted = sum((m) => m.spotted);
  const news = sum((m) => m.news);
  const quietBy = new Map<string, [number, number]>();
  for (const m of measures)
    for (const [h, [q, t]] of m.quiet) {
      const [pq, pt] = quietBy.get(h) ?? [0, 0];
      quietBy.set(h, [pq + q, pt + t]);
    }
  const allQuiet = [...quietBy.values()].reduce(([a, b], [q, t]) => [a + q, b + t], [0, 0]);

  console.log(`Data half, ${from}..${to}: ${days.length} digest days, ${dataDays} with a data page`);
  console.log(`| Measure | Value |`);
  console.log(`| :--- | :--- |`);
  console.log(`| Data Spotted rows per week | ${perWeek(spotted)} (${spotted} rows) |`);
  console.log(`| Data News & discussion rows per week | ${perWeek(news)} (${news} rows) |`);
  const stack = quietBy.get(STACK_HEADING) ?? [0, 0];
  console.log(`| Open-source stack projects "Quiet today" (project-days) | ${pct(stack[0], stack[1])} |`);
  console.log(
    `| All tracked data projects "Quiet today" (project-days) | ${pct(allQuiet[0], allQuiet[1])} |`,
  );
  console.log(
    `| Data pages' share of highlights.json entries | ${pct(
      sum((m) => m.dataHighlights),
      sum((m) => m.allHighlights),
    )} |`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) main();
