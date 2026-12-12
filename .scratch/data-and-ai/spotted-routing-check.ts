/**
 * Spotted routing check (M-26, T-224): route every story of the saved Spotted verdicts
 * (`digests/spotted-verdicts.json`) again with the production topic question as it is checked out,
 * with live Jev and an empty cache, and print the share per topic. Run it once before the question
 * changes and once after, each with its own label: the two caches under `.scratch/data-and-ai/`
 * hold every answer, so the two runs can be compared story by story (`--compare`). A story's
 * description and link come from the Spotted log when it still has them; the rest are titles only,
 * the same in both runs. Nothing is written under `digests/`.
 *
 *   node --env-file=.env --import tsx .scratch/data-and-ai/spotted-routing-check.ts before|after
 *   node --import tsx .scratch/data-and-ai/spotted-routing-check.ts --compare
 */

import fs from "node:fs";
import path from "node:path";
import {
  loadSpottedVerdicts,
  routeStories,
  saveSpottedVerdicts,
  PAGE_OF_TOPIC,
  type Topic,
} from "../../src/spotted/topics.ts";
import type { Story } from "../../src/spotted/pool.ts";

const DIR = path.join(".scratch", "data-and-ai");
const cacheOf = (label: string) => path.join(DIR, `spotted-routing-${label}.json`);
const DATE = "2026-12-12";

interface LogEntry {
  source: Story["source"];
  title: string;
  url: string;
  discussionUrl: string;
  points: number;
  comments: number;
  description?: string;
}

function archivedStories(): Story[] {
  const verdicts = loadSpottedVerdicts();
  if (!verdicts) throw new Error("digests/spotted-verdicts.json is missing or malformed");
  const log = (
    JSON.parse(fs.readFileSync(path.join("digests", "spotted-log.json"), "utf-8")) as {
      items: Record<string, LogEntry>;
    }
  ).items;
  return Object.entries(verdicts.items).map(([id, v]): Story => {
    const l = log[id];
    return {
      id,
      source: l?.source ?? (id.split(":")[0] as Story["source"]),
      title: l?.title ?? v.title ?? id,
      url: l?.url ?? `https://news.ycombinator.com/item?id=${id.split(":")[1]}`,
      discussionUrl: l?.discussionUrl ?? "",
      points: l?.points ?? 0,
      comments: l?.comments ?? 0,
      published: `${DATE}T00:00:00Z`,
      ...(l?.description ? { description: l.description } : {}),
    };
  });
}

const topicsOf = (label: string): Map<string, Topic> => {
  const cache = loadSpottedVerdicts(cacheOf(label));
  if (!cache) throw new Error(`no ${cacheOf(label)}: run the ${label} pass first`);
  return new Map(Object.entries(cache.items).map(([id, v]) => [id, v.answers.topic.choice as Topic]));
};

function shares(topics: Map<string, Topic>, total: number): Map<Topic, number> {
  const counts = new Map<Topic, number>();
  for (const t of topics.values()) counts.set(t, (counts.get(t) ?? 0) + 1);
  console.log(`  ${topics.size} of ${total} stories answered`);
  return counts;
}

async function route(label: string): Promise<void> {
  const stories = archivedStories();
  const routing = await routeStories(stories, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadSpottedVerdicts(cacheOf(label)),
    dateStr: DATE,
  });
  if (routing.judgment.rankedBy !== "jev") throw new Error("Jev did not route: no result saved");
  if (routing.judgment.nextCache) saveSpottedVerdicts(routing.judgment.nextCache, cacheOf(label));
  const counts = shares(topicsOf(label), stories.length);
  for (const [topic, n] of [...counts].sort((a, b) => b[1] - a[1]))
    console.log(`  ${topic.padEnd(15)} ${String(n).padStart(4)}  ${((100 * n) / stories.length).toFixed(1).padStart(5)}%`);
}

function compare(): void {
  const before = topicsOf("before");
  const after = topicsOf("after");
  const ids = [...before.keys()].filter((id) => after.has(id));
  const all = Object.keys(PAGE_OF_TOPIC) as Topic[];
  const count = (m: Map<string, Topic>, t: Topic) => ids.filter((id) => m.get(id) === t).length;
  const pct = (n: number) => `${((100 * n) / ids.length).toFixed(1)}%`;
  console.log(`${ids.length} stories answered in both runs\n`);
  console.log("| Topic | Page | Before | After |\n| --- | --- | ---: | ---: |");
  for (const t of all) {
    const b = count(before, t);
    const a = count(after, t);
    console.log(`| ${t} | ${PAGE_OF_TOPIC[t] ?? "none"} | ${b} (${pct(b)}) | ${a} (${pct(a)}) |`);
  }
  const moves = new Map<string, string[]>();
  for (const id of ids) {
    const b = before.get(id)!;
    const a = after.get(id)!;
    if (a === b) continue;
    const key = `${b} → ${a}`;
    moves.set(key, [...(moves.get(key) ?? []), id]);
  }
  const titles = loadSpottedVerdicts()!.items;
  console.log(`\nMoved: ${[...moves.values()].flat().length}`);
  for (const [key, list] of [...moves].sort((x, y) => y[1].length - x[1].length)) {
    console.log(`\n${key}: ${list.length}`);
    for (const id of list) console.log(`  - ${titles[id]?.title ?? id}`);
  }
}

const arg = process.argv[2];
if (arg === "--compare") compare();
else if (arg === "before" || arg === "after")
  route(arg).catch((err) => {
    console.error(err);
    process.exit(1);
  });
else {
  console.error("usage: spotted-routing-check.ts before|after|--compare");
  process.exit(1);
}
