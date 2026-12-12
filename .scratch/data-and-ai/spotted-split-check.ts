/**
 * Data topic split check (M-23, T-211): route every story the saved Spotted verdicts
 * (`digests/spotted-verdicts.json`) put on the one data topic again, with the production topic
 * question that has two data topics, and print the share per topic, each story's new topic and the
 * keyword split's (`dataTopicOf`) next to it. A story's description and link come from the Spotted log
 * when it still has them. The cache goes under `.scratch/data-and-ai/`, nothing under `digests/`.
 *
 *   node --env-file=.env --import tsx .scratch/data-and-ai/spotted-split-check.ts
 *
 * Without TYPESAFE_API_KEY the keyword fallback routes every story.
 */

import fs from "node:fs";
import path from "node:path";
import {
  dataTopicOf,
  loadSpottedVerdicts,
  routeStories,
  saveSpottedVerdicts,
  PAGE_OF_TOPIC,
  type Topic,
} from "../../src/spotted/topics.ts";
import type { Story } from "../../src/spotted/pool.ts";

const CACHE = path.join(".scratch", "data-and-ai", "spotted-split-topics.json");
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

function dataStories(): Story[] {
  const verdicts = loadSpottedVerdicts();
  if (!verdicts) throw new Error("digests/spotted-verdicts.json is missing or malformed");
  const log = (
    JSON.parse(fs.readFileSync(path.join("digests", "spotted-log.json"), "utf-8")) as {
      items: Record<string, LogEntry>;
    }
  ).items;
  return Object.entries(verdicts.items)
    .filter(([, v]) => (v.answers.topic.choice as string) === "data")
    .map(([id, v]): Story => {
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

async function main(): Promise<void> {
  const stories = dataStories();
  console.log(`${stories.length} stories saved on the one data topic`);
  const routing = await routeStories(stories, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadSpottedVerdicts(CACHE),
    dateStr: DATE,
  });
  if (routing.judgment.nextCache) saveSpottedVerdicts(routing.judgment.nextCache, CACHE);
  console.log(`Routed by: ${routing.judgment.rankedBy === "jev" ? "Jev" : "keyword fallback (no Jev)"}\n`);

  const counts = new Map<Topic, number>();
  for (const t of routing.topics.values()) counts.set(t, (counts.get(t) ?? 0) + 1);
  console.log("Share per topic:");
  for (const [topic, n] of [...counts].sort((a, b) => b[1] - a[1]))
    console.log(
      `  ${topic.padEnd(15)} ${String(n).padStart(4)}  ${((100 * n) / stories.length).toFixed(1).padStart(5)}%  → ${PAGE_OF_TOPIC[topic] ?? "no page"}`,
    );

  let agree = 0;
  let both = 0;
  console.log("\nEach story: Jev's topic, the keyword split's, the title");
  for (const s of stories) {
    const topic = routing.topics.get(s.id)!;
    const keyword = dataTopicOf(s);
    if (topic === "data_platforms" || topic === "data_stack") {
      both++;
      if (topic === keyword) agree++;
    }
    console.log(`  ${topic.padEnd(15)} ${keyword.padEnd(15)} ${s.title}`);
  }
  console.log(`\nOn the ${both} stories Jev kept on a data topic, the keyword split agrees on ${agree}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
