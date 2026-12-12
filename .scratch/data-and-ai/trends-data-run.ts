/**
 * A local weekly run of the Trends ranking (M-25, T-217, T-218, T-220): `fetchTrendingData("weekly")`,
 * so the live topic search, Jev's classification (with TYPESAFE_API_KEY), the history-API gains
 * and the selection, then both halves rendered with description fallbacks (no summaries call).
 *
 * Candidates to track needs a second week: a 🔥 row was also on last week's page, and no page
 * has shown a data table yet. So the ranking is composed again over the same fetch, with the
 * first pass's verdicts (no new Jev call), its shown rows as last week's page, and their gains
 * as star-history points (other rows gain 0, so no history-API call).
 *
 * Then the one prose call (Highlights and Signals) by the writer (ANTHROPIC_API_KEY), over the
 * page and its facts as `buildTrendsReport` builds them, without Models (Hugging Face), Research
 * and Most discussed, which this milestone leaves as they were.
 *
 * Saves nothing under digests/: the page, the trace and the prose go to .scratch/data-and-ai/.
 *
 *   set -a; source .env; set +a; GITHUB_TOKEN=$(gh auth token) pnpm tsx .scratch/data-and-ai/trends-data-run.ts
 */

import fs from "node:fs";
import { composeTrendingReport, fetchTrendingData } from "../../src/trending/compose.ts";
import { nestHeadings, renderCandidates, renderOpenRouterUsage, renderTrendingTables } from "../../src/reports/markdown.ts";
import { isDataCategory, reportedKeys } from "../../src/trending/rank.ts";
import { trendsFacts } from "../../src/trending/facts.ts";
import { buildTrendsProsePrompt } from "../../src/reports/prompts-pages.ts";
import { generateBody } from "../../src/core/llm.ts";
import { LLM_TOKENS_WRITER, weeklyWriter } from "../../src/weekly/writer.ts";
import { loadConfig, SECTION_KEYS } from "../../src/core/config.ts";
import { TRENDS_REPORT as T } from "../../src/core/strings.ts";
import { daysBefore } from "../../src/core/date.ts";

const OUT = ".scratch/data-and-ai/trends-data-run";
const today = new Date().toISOString().slice(0, 10);
const data = await fetchTrendingData("weekly", today);
const report = data.report;
if (!report) throw new Error("no report: the ranking failed");
if (report.traceFile) fs.writeFileSync(`${OUT}.trace.json`, report.traceFile);

console.log("\nSecond pass: the first pass's rows as last week's page");
const lastWeek = daysBefore(today, 7);
const shownRows = report.categories.flatMap((c) => c.rows).filter((r) => r.gain !== null && r.totalStars > 0);
const second = await composeTrendingReport({ ...data, report: undefined }, today, {
  history: {
    repos: Object.fromEntries(shownRows.map((r) => [r.fullName.toLowerCase(), [[lastWeek, r.totalStars - r.gain!]]])),
    reported: { [lastWeek]: reportedKeys(report) },
  },
  trendingVerdicts: report.nextTrendingVerdicts ?? null,
  matchState: null,
  fetchGain: async () => 0,
});

const config = loadConfig();
const tracked = SECTION_KEYS.flatMap((key) => config[key].repos);
const agents = renderTrendingTables(report, new Map());
const dataTables = renderTrendingTables(report, new Map(), "data");
const page = [
  `## ${T.agentsHeading}\n\n${nestHeadings(agents, 3)}`,
  `## ${T.dataHeading}\n\n${nestHeadings(dataTables, 3)}`,
  renderCandidates(second.onFire, tracked),
  data.openrouter.topModels.length > 0 &&
    `## ${T.modelsHeading}\n\n${nestHeadings(renderOpenRouterUsage(data.openrouter.topModels, data.openrouter.topModelsDate), 3)}`,
]
  .filter(Boolean)
  .join("\n\n---\n\n");
fs.writeFileSync(`${OUT}.md`, `# Trends ranking, local run ${today}\n\n*Candidates to track: the second pass.*\n\n${page}\n`);

const facts = trendsFacts({
  radar: report.radar,
  tables: report.categories.map((c) => ({
    title: T.categoryTitles[c.category],
    rows: c.rows,
    ...(isDataCategory(c.category) && { data: true }),
  })),
  openrouter: { models: data.openrouter.topModels, date: data.openrouter.topModelsDate },
  hf: [],
});
const writer = weeklyWriter();
if (!writer) throw new Error("ANTHROPIC_API_KEY is not set: no writer");
const prose = await generateBody(buildTrendsProsePrompt(page, today, [], facts), LLM_TOKENS_WRITER, "trends", writer);
fs.writeFileSync(`${OUT}.prose.md`, `# Trends prose, local run ${today}\n\n## Facts given\n\n${facts}\n\n## The writer's answer\n\n${prose}\n`);

const dataRows = report.categories.filter((c) => isDataCategory(c.category));
console.log(`\nclassifiedBy: ${report.classifiedBy}`);
console.log(`data tables: ${dataRows.map((c) => `${c.category} ${c.rows.length}`).join(", ")}`);
const dataFire = second.onFire.filter((f) => isDataCategory(f.category));
const known = new Set(tracked.map((r) => r.repo.toLowerCase()));
console.log(
  `second pass onFire: ${second.onFire.length} (${dataFire.length} data, ` +
    `${dataFire.filter((f) => !known.has(f.fullName.toLowerCase())).length} of them in no config.yml section)`,
);
console.log(`\n${prose}`);
