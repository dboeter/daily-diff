/**
 * Pilot of the fifth security question, `about` (Roadbook T-151): asks it alone of every story flagged
 * from 2026-11-14 to 12-06 and of the test fixture's stories. State as in a run: title, description
 * when the Spotted log still has it, site. A story the log pruned is read from its source's API for
 * its link only, so it goes without a description.
 *
 * Usage: node --env-file=.env --import tsx .scratch/security-section/pilot-about.ts
 * Writes .scratch/security-section/pilot-about.json.
 */
import fs from "node:fs";
import { askJev, type ChoiceAnswer } from "../../src/core/jev.ts";
import { siteOf } from "../../src/spotted/pool.ts";
import { SECURITY_QUESTIONS } from "../../src/security/stories.ts";

const OUT = ".scratch/security-section/pilot-about.json";
const apiKey = process.env.TYPESAFE_API_KEY;
if (!apiKey) throw new Error("TYPESAFE_API_KEY is not set");

const log = JSON.parse(fs.readFileSync("digests/spotted-log.json", "utf8")).items as Record<
  string,
  { title: string; url: string; description?: string }
>;
const flagged = new Map<string, { day: string; title: string; banner: boolean; severity: number }>();
for (const day of fs.readdirSync("digests").filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()) {
  const f = `digests/${day}/security-trace.json`;
  if (!fs.existsSync(f)) continue;
  for (const i of JSON.parse(fs.readFileSync(f, "utf8")).items) {
    if (i.flagged && !flagged.has(i.id))
      flagged.set(i.id, { day, title: i.title, banner: i.banner, severity: i.severity?.score });
  }
}

async function linkOf(id: string): Promise<string> {
  const [src, key] = id.split(":") as [string, string];
  const url =
    src === "hn"
      ? `https://hacker-news.firebaseio.com/v0/item/${key}.json`
      : src === "devto"
        ? `https://dev.to/api/articles/${key}`
        : `https://lobste.rs/s/${key}.json`;
  const j = (await (await fetch(url)).json()) as { url?: string };
  return j.url || (src === "hn" ? `https://news.ycombinator.com/item?id=${key}` : url);
}

const fixture = JSON.parse(fs.readFileSync("src/__tests__/fixtures/security-stories.json", "utf8")).stories as Record<
  string,
  { title: string; url: string; description?: string }
>;
const questions = { about: SECURITY_QUESTIONS.about };
const rows: object[] = [];
const jobs: [string, { title: string; url: string; description?: string }, object][] = [];
for (const [id, t] of flagged) {
  const l = log[id];
  jobs.push([id, l ?? { title: t.title, url: await linkOf(id) }, t]);
}
for (const [k, s] of Object.entries(fixture)) jobs.push([`fixture:${k}`, s, {}]);
for (const [id, s, meta] of jobs) {
  const state = { title: s.title, ...(s.description ? { description: s.description } : {}), site: siteOf(s.url) };
  const { model, answers } = await askJev<{ about: ChoiceAnswer }>(state, questions, apiKey);
  rows.push({ id, ...meta, state, model, about: answers.about });
  console.log(id, answers.about.choice, answers.about.confidence, s.title.slice(0, 70));
}
fs.writeFileSync(OUT, JSON.stringify(rows, null, 1) + "\n");
