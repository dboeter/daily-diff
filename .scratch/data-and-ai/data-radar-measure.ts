/**
 * One measured week for the Trends data radar (M-25, T-217): for each candidate data topic,
 * the repos pushed in the last 7 days with 300+ stars and the repos created in the last 14
 * days with 25+ stars, each with its stars gained in the last 7 days (the history API, as
 * `fetchMissingGains` asks it). Prints per-topic counts and the gain spread at each star bar,
 * and writes every repo to data-radar-week.json for the spec. Live GitHub, no LLM.
 *
 *   GITHUB_TOKEN=$(gh auth token) pnpm tsx .scratch/data-and-ai/data-radar-measure.ts
 */

import fs from "node:fs";
import { fetchWeeklyStarGain, githubGet, searchSlot } from "../../src/core/github.ts";

const TOPICS = [
  "data-engineering",
  "etl",
  "elt",
  "data-pipeline",
  "data-orchestration",
  "workflow-orchestration",
  "lakehouse",
  "data-lake",
  "data-warehouse",
  "olap",
  "dataframe",
  "stream-processing",
  "apache-spark",
  "apache-iceberg",
  "duckdb",
  "dbt",
  "change-data-capture",
  "data-integration",
  "data-quality",
  "data-catalog",
  "data-lineage",
  "data-governance",
  "big-data",
];

interface Item {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  created_at: string;
}

const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

async function search(q: string): Promise<Item[]> {
  const out: Item[] = [];
  for (let page = 1; page <= 3; page++) {
    const { items } = await githubGet<{ items: Item[] }>(
      "https://api.github.com/search/repositories",
      { q, sort: "stars", order: "desc", per_page: "100", page: String(page) },
      searchSlot,
    );
    out.push(...items);
    if (items.length < 100) break;
  }
  return out;
}

const repos = new Map<string, { topic: string; stars: number; created: string; description: string; isNew: boolean }>();
const perTopic: Record<string, { established: number; fresh: number; added: number }> = {};
for (const topic of TOPICS) {
  const fresh = await search(`topic:${topic} created:>${day(14)} stars:>=25`);
  const est = await search(`topic:${topic} pushed:>${day(7)} stars:>=300`);
  let added = 0;
  for (const [list, isNew] of [[fresh, true], [est, false]] as const) {
    for (const r of list) {
      if (repos.has(r.full_name.toLowerCase())) continue;
      added++;
      repos.set(r.full_name.toLowerCase(), {
        topic,
        stars: r.stargazers_count,
        created: r.created_at.slice(0, 10),
        description: r.description ?? "",
        isNew,
      });
    }
  }
  perTopic[topic] = { established: est.length, fresh: fresh.length, added };
  console.log(`${topic}: ${est.length} established (300+), ${fresh.length} new (25+), ${added} not found before`);
}

const rows: { name: string; topic: string; stars: number; gain: number | null; isNew: boolean; description: string }[] = [];
for (const [name, r] of repos) {
  let gain: number | null = null;
  try {
    gain = await fetchWeeklyStarGain(name);
  } catch (err) {
    console.error(`gain ${name}: ${err}`);
  }
  rows.push({ name, topic: r.topic, stars: r.stars, gain, isNew: r.isNew, description: r.description.slice(0, 100) });
}
rows.sort((a, b) => (b.gain ?? -1) - (a.gain ?? -1));

const pct = (xs: number[], p: number) => xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * p)] : 0;
for (const bar of [300, 500, 1000]) {
  const est = rows.filter((r) => !r.isNew && r.stars >= bar && r.gain !== null);
  const g = est.map((r) => r.gain!);
  console.log(
    `established ${bar}+: ${est.length} repos; gain median ${pct(g, 0.5)}, p75 ${pct(g, 0.75)}, p90 ${pct(g, 0.9)}; ` +
      `>=50: ${g.filter((x) => x >= 50).length}, >=100: ${g.filter((x) => x >= 100).length}`,
  );
}
for (const bar of [25, 50, 100, 250, 500]) {
  console.log(`new ${bar}+: ${rows.filter((r) => r.isNew && r.stars >= bar).length}`);
}
console.log("\nTop 40 by gain:");
for (const r of rows.slice(0, 40)) console.log(`${r.gain}\t${r.stars}\t${r.isNew ? "new" : ""}\t${r.topic}\t${r.name}\t${r.description}`);
fs.writeFileSync(
  ".scratch/data-and-ai/data-radar-week.json",
  JSON.stringify({ measured: day(0), perTopic, rows }, null, 1) + "\n",
);
