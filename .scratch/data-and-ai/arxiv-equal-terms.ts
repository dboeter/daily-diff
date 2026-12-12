/**
 * cs.DB papers beside AI papers under the new relevance (M-25, T-219), without the arXiv API
 * (it answered 429 to this machine on 2026-12-12): one pool of the 15 AI papers the research
 * state saved for its latest day (the daily ranking's top, abstracts cut at 600 characters,
 * cut here too for both) and the cs.DB papers submitted 2026-12-07..12-10 from a saved cs.DB
 * listing, each scored by live Jev (`scorePaper`) and ranked. Prints the ranking. Saves nothing.
 *
 *   set -a; source .env; set +a; pnpm tsx .scratch/data-and-ai/arxiv-equal-terms.ts /tmp/arxiv-in/csdb.xml
 */
import fs from "node:fs";
import { parseArxivEntries, rankByRelevance, type ArxivPaper } from "../../src/sources/arxiv.ts";
import { loadResearchState } from "../../src/trending/research.ts";

const items = Object.entries(loadResearchState().items);
const day = items.map(([, e]) => e.date).sort().at(-1)!;
const ai: ArxivPaper[] = items
  .filter(([, e]) => e.date === day)
  .map(([id, e]) => ({ id, title: e.title, summary: e.abstract, authors: [], published: e.published, updated: "", categories: ["ai-top-15"], url: e.url, pdfUrl: "" }));
const db = parseArxivEntries(fs.readFileSync(process.argv[2]!, "utf-8"))
  .filter((p) => p.published.slice(0, 10) >= "2026-12-07" && p.published.slice(0, 10) <= "2026-12-10")
  .map((p) => ({ ...p, summary: p.summary.slice(0, 600) }));
const ranked = await rankByRelevance([...ai, ...db], process.env["TYPESAFE_API_KEY"]!);
if (!ranked) throw new Error("too many Jev failures");
console.log(`AI top 15 of ${day} + ${db.length} cs.DB papers of 2026-12-07..10`);
ranked.forEach((r, i) => {
  const isDb = r.paper.categories.includes("cs.DB");
  const a = r.jev?.answers;
  console.log(
    `${String(i + 1).padStart(2)} ${r.jev?.relevance.toFixed(3)} ${isDb ? "DB" : "AI"} ` +
      `llm ${a?.about_llms.score.toFixed(2)} data ${a?.about_data_systems?.score.toFixed(2)} ${r.paper.title.slice(0, 80)}`,
  );
});
