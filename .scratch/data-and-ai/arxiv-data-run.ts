/**
 * A local run of the daily arXiv ranking with cs.DB (M-25, T-219): `fetchArxivData` over the
 * submissions of the 24 hours before the newest one, ranked by live Jev (TYPESAFE_API_KEY).
 * Prints the top 15 (the research state's day) with categories, and where the cs.DB papers rank.
 * Saves nothing; the trace goes to .scratch/data-and-ai/arxiv-data-run.trace.json.
 *
 *   set -a; source .env; set +a; pnpm tsx .scratch/data-and-ai/arxiv-data-run.ts
 */
import fs from "node:fs";
import { fetchArxivData } from "../../src/sources/arxiv.ts";

const today = new Date().toISOString().slice(0, 10);
const since = new Date(Date.now() - 48 * 3600_000).toISOString();
const data = await fetchArxivData(today, { date: "2000-01-01", cutoff: since, newest: since });
if (data.traceFile) fs.writeFileSync(".scratch/data-and-ai/arxiv-data-run.trace.json", data.traceFile);
const isDb = (c: string[]) => c.includes("cs.DB");
console.log(`rankedBy ${data.rankedBy}; kept ${data.papers.length}`);
data.papers.forEach((p, i) => {
  if (i < 15 || isDb(p.categories))
    console.log(`${String(i + 1).padStart(2)} ${p.relevance?.toFixed(3)} ${isDb(p.categories) ? "DB" : "  "} [${p.categories.join(",")}] ${p.title.slice(0, 90)}`);
});
