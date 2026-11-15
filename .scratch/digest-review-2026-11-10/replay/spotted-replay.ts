/**
 * Throwaway replay of Spotted selection (tickets 02 and 06) over the published days 2026-11-04 … 11-10.
 * No LLM or Jev call. Run from the repo root: `node --import tsx .scratch/digest-review-2026-11-10/replay/spotted-replay.ts`.
 *
 * Input per day: the routed stories of `spotted-trace.json` (topic, page, probability), their points,
 * comments, url and description from `spotted-log.json` as committed by that day's run (the counts the
 * run fetched), their publish time from `candidates.json` (a carried story has none there: the log's
 * first-seen date, as `carriedStories` does), the run time from the agents page's `Generated:` line.
 * Stories the trace marks `repeat` are left out (earlier-day and same-day repeats; see the report for
 * what that cannot replay). No day of the range has a security trace, so no story is flagged.
 *
 * Variants: `baseline` (every story given a description, no run time: the selection before 02 and 06),
 * checked against the trace's rendered rows; `02` (real descriptions); `02+06` (plus the run time).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import { selectSpotted, type SpottedPage, type Story, type StorySource } from "../../../src/spotted/pool.ts";

const DAYS = ["04", "05", "06", "07", "08", "09", "10"].map((d) => `2026-11-${d}`);

interface TraceItem {
  id: string;
  title: string;
  source: StorySource;
  topic?: { choice: string; probabilities?: Record<string, number> } | null;
  page?: SpottedPage | null;
  rendered?: boolean;
  rank?: number;
  dropped_reason?: string;
}
interface LogEntry {
  source: StorySource;
  title: string;
  url: string;
  discussionUrl: string;
  points: number;
  comments: number;
  description?: string;
  firstSeen: string;
}

for (const day of DAYS) {
  const commit = execSync(`git log --format=%h -1 -- digests/${day}/spotted-trace.json`).toString().trim();
  const log = JSON.parse(execSync(`git show ${commit}:digests/spotted-log.json`).toString()) as {
    items: Record<string, LogEntry>;
  };
  const trace = JSON.parse(fs.readFileSync(`digests/${day}/spotted-trace.json`, "utf-8")) as {
    items: TraceItem[];
  };
  const candidatesFile = `digests/${day}/candidates.json`;
  const hasCandidates = fs.existsSync(candidatesFile);
  // Written from 2026-11-07 on: before, no publish time is saved, so ticket 06 cannot be replayed.
  const candidates = (hasCandidates ? JSON.parse(fs.readFileSync(candidatesFile, "utf-8")) : []) as {
    kind: string;
    discussion?: string;
    url?: string;
    published?: string;
  }[];
  const publishedOf = new Map(
    candidates.filter((c) => c.kind === "story" && c.discussion).map((c) => [c.discussion!, c.published]),
  );
  const publishedByUrl = new Map(
    candidates.filter((c) => c.kind === "story" && c.url).map((c) => [c.url!, c.published]),
  );
  const generated = /Generated: (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) UTC/.exec(
    fs.readFileSync(`digests/${day}/ai-agents.md`, "utf-8"),
  )!;
  const now = new Date(`${generated[1]}T${generated[2]}:00Z`);

  const missing: string[] = [];
  const stories: (Story & { page: SpottedPage | null; p?: number; carried: boolean })[] = [];
  for (const t of trace.items.filter((i) => i.dropped_reason !== "repeat")) {
    const e = log.items[t.id];
    if (!e) {
      missing.push(t.id);
      continue;
    }
    // 2026-11-07's candidates have no discussion link: the article link stands in.
    const published = publishedOf.get(e.discussionUrl) ?? publishedByUrl.get(e.url);
    stories.push({
      id: t.id,
      source: e.source,
      title: e.title,
      url: e.url,
      discussionUrl: e.discussionUrl,
      points: e.points,
      comments: e.comments,
      ...(e.description ? { description: e.description } : {}),
      published: published ?? `${e.firstSeen}T00:00:00Z`,
      page: t.page ?? null,
      p: t.topic?.probabilities?.[t.topic.choice],
      // candidates.json lists a carried story with its stand-in date, first seen at 00:00 UTC.
      carried: !published || published.endsWith("T00:00:00Z") || published.endsWith("T00:00:00.000Z"),
    });
  }
  const pageOf = (s: Story) => (s as (typeof stories)[number]).page;
  const probabilityOf = (s: Story) => (s as (typeof stories)[number]).p;
  const run = (pool: Story[], withNow: boolean) =>
    selectSpotted(pool, pageOf, undefined, {
      dateStr: day,
      probabilityOf,
      ...(withNow ? { now } : {}),
    }).map((r) => r.id);

  const published = trace.items
    .filter((i) => i.rendered)
    .sort((a, b) => a.rank! - b.rank!)
    .map((i) => i.id);
  const baseline = run(
    stories.map((s) => ({ ...s, description: s.description ?? "x" })),
    false,
  );
  const faithful = JSON.stringify(baseline) === JSON.stringify(published);
  const titleOf = (id: string) => {
    const s = stories.find((x) => x.id === id)!;
    const age = ((now.getTime() - Date.parse(s.published)) / 3_600_000).toFixed(0);
    return `${s.page} ${id} (${s.points} pts, ${s.carried ? "no publish time: first seen, " : ""}${age}h${s.description ? "" : ", no description"}) ${s.title}`;
  };
  const recent = stories.filter((s) => !s.carried && now.getTime() - Date.parse(s.published) <= 86_400_000);
  console.log(
    `\n## ${day} (run ${now.toISOString()}, ${stories.length} stories, ${stories.filter((s) => s.carried).length} without a publish time, ${recent.length} from the last 24h)`,
  );
  if (missing.length) console.log(`  not in the log: ${missing.join(", ")}`);
  if (!faithful) {
    console.log("  baseline does NOT reproduce the published rows: skipped");
    console.log(`  published: ${published.join(", ")}\n  baseline:  ${baseline.join(", ")}`);
    continue;
  }
  const variants: [string, string[], string[]][] = [];
  const v02 = run(stories, false);
  variants.push(["02 (vs published)", published, v02]);
  if (!hasCandidates) console.log("  no candidates.json: no publish times, 06 not replayed");
  else if (process.argv.includes("--with-06")) variants.push(["06 (vs 02)", v02, run(stories, true)]);
  for (const [name, before, after] of variants) {
    const out = before.filter((id) => !after.includes(id));
    const inn = after.filter((id) => !before.includes(id));
    const reordered = !out.length && !inn.length && JSON.stringify(before) !== JSON.stringify(after);
    console.log(
      `  ${name}: ${out.length || inn.length ? "" : reordered ? "same rows, order changed" : "no change"}`,
    );
    for (const id of out) console.log(`    - ${titleOf(id)}`);
    for (const id of inn) console.log(`    + ${titleOf(id)}`);
  }
}
