/**
 * Trends prose lab: writes a published page's Highlights and Signals again with today's prompt and
 * facts, so a prompt change can be read beside what was published. The published page is never
 * changed. The page's own tables are the input: their figures and the previous page's are read back
 * from the Markdown, in the current column layout and the one used up to 2026-12-14.
 *
 * Usage:
 *   node --env-file=.env --import tsx scripts/trends-prose.ts <YYYY-MM-DD>... [--facts] [--out <folder>]
 *   pnpm tsx scripts/trends-prose.ts <YYYY-MM-DD>... --fill-state
 *
 * --facts prints the facts and news blocks and calls no model. --fill-state adds the pages' star gains and
 * model tokens to digests/trending-state.json where a date has none. The days run at the same time.
 */

import fs from "node:fs";
import path from "node:path";
import { daysBefore } from "../src/core/date.ts";
import { FOOTER, reportFileIds, SECTIONS, TRENDS_REPORT } from "../src/core/strings.ts";
import { writeTrendsProse } from "../src/reports/pages.ts";
import type { NoHighlightRow } from "../src/reports/prompts-pages.ts";
import { CONTEXT_DAYS } from "../src/trending/context.ts";
import { trendsFacts, type FactsAppRow, type TrendsFactsInput } from "../src/trending/facts.ts";
import { trendsNews } from "../src/trending/news.ts";
import { trendsProseIssues } from "../src/trending/prose.ts";
import { loadStarHistory, previousRunDate, saveStarHistory } from "../src/trending/rank.ts";
import { loadWeek } from "../src/weekly/week.ts";
import { weeklyWriter } from "../src/weekly/writer.ts";

const DIGESTS = "digests";
const TOKEN_UNIT: Record<string, number> = { T: 1e12, B: 1e9, M: 1e6 };

interface SavedPage {
  markdown: string;
  /** Between Highlights and Signals, without the rules and the retired Candidates section. */
  page: string;
  repos: {
    fullName: string;
    url: string;
    gain: number | null;
    relative: number | null;
    table: string;
    data: boolean;
  }[];
  /** `listings`: how many of the source's figures the row shows; `now` is their sum. */
  apps: (Omit<FactsAppRow, "before"> & { listings: number })[];
  usage: { date: string; models: { slug: string; tokens: number }[] };
  hf: { id: string; url: string; returning: boolean }[];
  noHighlight: NoHighlightRow[];
}

const num = (text: string) => Number(text.replace(/,/g, ""));

function pageFile(date: string): string {
  const file = reportFileIds("trends")
    .map((id) => path.join(DIGESTS, date, `${id}.md`))
    .find((f) => fs.existsSync(f));
  if (!file) throw new Error(`No Trends page on ${date}`);
  return file;
}

function readPage(date: string): SavedPage {
  const markdown = fs.readFileSync(pageFile(date), "utf-8");
  const sections = markdown.split(/\n(?=## )/).slice(1);
  const kept = sections.filter(
    (s) =>
      ![SECTIONS.highlights, SECTIONS.signals, TRENDS_REPORT.candidatesHeading].some((h) =>
        s.startsWith(`## ${h}`),
      ),
  );
  const page = kept
    .map((s) =>
      s
        .split(`\n*${FOOTER.autoGen}`)[0]!
        .replace(/\n+---\s*$/, "")
        .trim(),
    )
    .join("\n\n---\n\n");

  const saved: SavedPage = {
    markdown,
    page,
    repos: [],
    apps: [],
    usage: { date: /OpenRouter on (\d{4}-\d{2}-\d{2})/.exec(page)?.[1] ?? "", models: [] },
    hf: [],
    noHighlight: [],
  };
  let [h2, h3] = ["", ""];
  for (const line of page.split("\n")) {
    if (line.startsWith("## ")) [h2, h3] = [line.slice(3).trim(), ""];
    else if (line.startsWith("### ")) h3 = line.slice(4).trim();
    if (!line.startsWith("| ")) continue;
    const cells = line.split(" | ").map((c) => c.replace(/^\| | \|$/g, "").trim());
    const linked = /\[([^\]]+)\]\(([^)]+)\)/;
    if (h3 === TRENDS_REPORT.openRouterHeading) {
      const tokens = /^([\d.]+)([TBM])$/.exec(cells[2] ?? "");
      const slug = linked.exec(cells[1] ?? "")?.[1];
      if (slug && tokens)
        saved.usage.models.push({ slug, tokens: Number(tokens[1]) * TOKEN_UNIT[tokens[2]!]! });
      continue;
    }
    const isHf = h3 === TRENDS_REPORT.hfHeading;
    const [, name, url] = linked.exec(cells[isHf ? 1 : 0] ?? "") ?? [];
    if (!name || !url || !h3) continue;
    if (cells.at(-1) === "—") saved.noHighlight.push({ name, url });
    if (isHf) saved.hf.push({ id: name, url, returning: cells[1]!.includes("🔥") });
    else if (h3 === TRENDS_REPORT.radarHeading) {
      // Without the last cell: a summary can name a figure too.
      const signals = cells.slice(0, -1).join(" | ");
      const tokens = [...signals.matchAll(/([\d.]+)([TBM])(?:\*\*)? tokens/g)].map(
        (m) => Number(m[1]) * TOKEN_UNIT[m[2]!]!,
      );
      const downloads = [...signals.matchAll(/([\d,]+)(?:\*\*)? downloads/g)].map((m) => num(m[1]!));
      for (const [source, figures] of [
        ["OpenRouter", tokens],
        ["npm", downloads],
      ] as const) {
        if (!figures.length) continue;
        const now = figures.reduce((a, b) => a + b, 0);
        saved.apps.push({ name, url, source, now, listings: figures.length });
      }
    } else {
      // "| **+722** | +20% | 4,328 |", up to 2026-12-14 "| Java | 3,606 (+7, +0.2%) |".
      const now = /\| \*\*([+-][\d,]+)\*\* \| ([+-]?[\d.]+%|—) \|/.exec(line);
      const old = /\| [\d,]+ \(([+-][\d,]+)(?:, ([+-]?[\d.]+%))?\) \|/.exec(line);
      const [, gain, growth] = now ?? old ?? [];
      saved.repos.push({
        fullName: name,
        url,
        gain: gain ? num(gain) : null,
        relative: growth && growth !== "—" ? parseFloat(growth) / 100 : null,
        table: h3,
        data: h2 === TRENDS_REPORT.dataHeading,
      });
    }
  }
  return saved;
}

function factsOf(date: string, now: SavedPage): TrendsFactsInput {
  const dates = fs
    .readdirSync(DIGESTS)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .filter((d) => reportFileIds("trends").some((id) => fs.existsSync(path.join(DIGESTS, d, `${id}.md`))));
  const previousDate = previousRunDate(dates, date);
  const old = previousDate ? readPage(previousDate) : undefined;
  const gains = new Map(old?.repos.map((r) => [r.fullName.toLowerCase(), r.gain]));
  // A tool that shows more or fewer listings than before has no comparable earlier figure.
  const app = (a: SavedPage["apps"][number]) => `${a.source} ${a.url} ${a.listings}`;
  const figures = new Map(old?.apps.map((a) => [app(a), a.now]));
  return {
    date,
    ...(previousDate && { previousDate }),
    apps: now.apps.map((a) => ({ ...a, before: figures.get(app(a)) ?? null })),
    tables: [...new Set(now.repos.map((r) => r.table))].map((title) => {
      const rows = now.repos.filter((r) => r.table === title);
      return {
        title,
        rows: rows.map((r) => ({ ...r, before: gains.get(r.fullName.toLowerCase()) ?? null })),
        ...(rows[0]?.data && { data: true }),
      };
    }),
    openrouter: { ...now.usage, ...(old?.usage.models.length && { previous: old.usage }) },
    hf: now.hf,
  };
}

const proseOf = (markdown: string) =>
  [SECTIONS.highlights, SECTIONS.signals]
    .map((h) => markdown.split(/\n(?=## )/).find((s) => s.startsWith(`## ${h}`)) ?? "")
    .map((s) =>
      s
        .split(`\n*${FOOTER.autoGen}`)[0]!
        .replace(/\n+---\s*$/, "")
        .trim(),
    )
    .join("\n\n");

function fillState(dates: string[]): void {
  const state = loadStarHistory();
  for (const date of dates) {
    const { repos, usage } = readPage(date);
    const gains = repos.flatMap((r): [string, number][] =>
      r.gain === null ? [] : [[r.fullName.toLowerCase(), r.gain]],
    );
    state.gains = { [date]: Object.fromEntries(gains), ...state.gains };
    state.modelUsage = {
      [date]: { date: usage.date, tokens: Object.fromEntries(usage.models.map((m) => [m.slug, m.tokens])) },
      ...state.modelUsage,
    };
    console.log(`${date}: ${gains.length} star gains, ${usage.models.length} models`);
  }
  saveStarHistory(state);
}

const daysOf = (date: string) =>
  loadWeek({ date, candidates: [], pages: {} }, undefined, daysBefore(date, CONTEXT_DAYS)).days;

async function rewrite(date: string, out: string): Promise<void> {
  const saved = readPage(date);
  const body = await writeTrendsProse({
    page: saved.page,
    dateStr: date,
    facts: factsOf(date, saved),
    noHighlight: saved.noHighlight,
    days: daysOf(date),
    writer: weeklyWriter(),
  });
  const [before, after] = [proseOf(saved.markdown), proseOf(`\n${body}`)];
  const nested = (prose: string) => prose.replace(/^## /gm, "### ");
  const facts = trendsFacts(factsOf(date, saved));
  const issues = (prose: string) =>
    trendsProseIssues(prose, facts)
      .map((i) => `- ${i}`)
      .join("\n") || "- none";
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, `${date}.md`);
  fs.writeFileSync(
    file,
    `# Trends prose of ${date}\n\n## New\n\n${nested(after)}\n\n## Published\n\n${nested(before)}\n\n` +
      `## Checks (\`trendsProseIssues\`)\n\nNew:\n\n${issues(after)}\n\nPublished:\n\n${issues(before)}\n`,
  );
  console.log(`Saved ${file}`);
}

const args = process.argv.slice(2);
const outAt = args.indexOf("--out");
const out = outAt === -1 ? "dist/trends-prose" : args[outAt + 1]!;
const dates = args.filter((a) => /^\d{4}-\d{2}-\d{2}$/.test(a));
if (!dates.length) throw new Error("Give one or more dates (YYYY-MM-DD)");
if (args.includes("--facts"))
  for (const d of dates) {
    const facts = trendsFacts(factsOf(d, readPage(d)));
    console.log(`== ${d}\n${facts}\n\nNews:\n${trendsNews(daysOf(d), d, facts)}\n`);
  }
else if (args.includes("--fill-state")) fillState(dates);
else await Promise.all(dates.map((d) => rewrite(d, out)));
