/**
 * A local weekly run of the Trends ranking (M-25, T-217/T-218): `fetchTrendingData("weekly")`,
 * so the live topic search, Jev's classification (with TYPESAFE_API_KEY), the history-API gains
 * and the selection, then both halves rendered with description fallbacks (no LLM summaries) and
 * Candidates to track. Saves nothing under digests/: the page, the trace and a summary go to
 * .scratch/data-and-ai/trends-data-run.{md,trace.json}.
 *
 *   set -a; source .env; set +a; GITHUB_TOKEN=$(gh auth token) pnpm tsx .scratch/data-and-ai/trends-data-run.ts
 */

import fs from "node:fs";
import { fetchTrendingData } from "../../src/trending/compose.ts";
import { renderCandidates, renderTrendingTables } from "../../src/reports/markdown.ts";
import { isDataCategory } from "../../src/trending/rank.ts";
import { loadConfig } from "../../src/core/config.ts";
import { TRENDS_REPORT } from "../../src/core/strings.ts";

const today = new Date().toISOString().slice(0, 10);
const data = await fetchTrendingData("weekly", today);
const report = data.report;
if (!report) throw new Error("no report: the ranking failed");

const config = loadConfig();
const tracked = [...config.agents.repos, ...config.infra.repos, ...config.databricks.repos, ...config.snowflake.repos, ...config.data_stack.repos];
const page = [
  `## ${TRENDS_REPORT.agentsHeading}\n\n${renderTrendingTables(report, new Map())}`,
  `## ${TRENDS_REPORT.dataHeading}\n\n${renderTrendingTables(report, new Map(), "data")}`,
  renderCandidates(report.onFire, tracked),
].join("\n\n---\n\n");
fs.writeFileSync(".scratch/data-and-ai/trends-data-run.md", `# Trends ranking, local run ${today}\n\n${page}\n`);
if (report.traceFile) fs.writeFileSync(".scratch/data-and-ai/trends-data-run.trace.json", report.traceFile);

const dataRows = report.categories.filter((c) => isDataCategory(c.category));
console.log(`\nclassifiedBy: ${report.classifiedBy}`);
console.log(`data tables: ${dataRows.map((c) => `${c.category} ${c.rows.length}`).join(", ")}`);
console.log(`onFire: ${report.onFire.length} (${report.onFire.filter((f) => isDataCategory(f.category)).length} data)`);
