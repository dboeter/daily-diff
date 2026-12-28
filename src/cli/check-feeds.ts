/**
 * Fetches every RSS feed the digest reads, from config.yml (`data.feeds`,
 * `data.community`, `policy.feeds`) and from code, and prints, per feed, the
 * HTTP outcome and the item count, so a source that answers 403 to GitHub
 * Actions (Substack did, for Policy Watch) is found before the digest builds
 * on it. Run from Actions by the "Check feeds" workflow (`workflow_dispatch`);
 * locally: `pnpm feeds:check`.
 *
 * Exit 1 when any feed failed or returned no item, so the Actions run shows
 * red; the per-feed lines (and `$GITHUB_STEP_SUMMARY`, when set) say which.
 * Writes nothing under `digests/`.
 */

import fs from "node:fs";
import { loadConfig } from "../core/config.ts";
import { fetchOk } from "../core/http.ts";
import { fetchRssFeed } from "../core/rss.ts";
import { CURIA_FEED } from "../policy/curia.ts";
import { CHANGELOG_FEED } from "../sources/claude-changelog.ts";
import { OPENAI_FEED } from "../sources/labs.ts";

interface Check {
  list: string;
  name: string;
  url: string;
  status: string;
  items: number | null;
}

/** `feed` false: a vendor page with its own parser (Snowflake), of which only a non-empty body can be checked. */
async function check(list: string, name: string, url: string, feed = true): Promise<Check> {
  try {
    const items = feed
      ? (await fetchRssFeed(url)).length
      : Number(!!(await (await fetchOk(url)).text()).trim());
    return { list, name, url, status: "ok", items };
  } catch (err) {
    return { list, name, url, status: err instanceof Error ? err.message : String(err), items: null };
  }
}

const config = loadConfig();
const checks = await Promise.all([
  ...config.data.feeds.map((f) => check("data.feeds", f.name, f.url, !f.parser.startsWith("snowflake"))),
  ...config.data.community.map((f) => check("data.community", f.name, f.url)),
  ...config.policy.feeds.map((f) => check("policy.feeds", f.name, f.url)),
  check("in code", "Court of Justice of the EU", CURIA_FEED),
  check("in code", "Claude changelog", CHANGELOG_FEED),
  check("in code", "OpenAI news", OPENAI_FEED),
]);

const rows = checks.map((c) => `| ${c.list} | ${c.name} | ${c.status} | ${c.items ?? "—"} |`);
const table = `| List | Feed | Status | Items |\n| :--- | :--- | :--- | ---: |\n${rows.join("\n")}`;
console.log(table);
const summary = process.env["GITHUB_STEP_SUMMARY"];
if (summary) fs.appendFileSync(summary, `## Feed check\n\n${table}\n`);

const bad = checks.filter((c) => c.items === null || c.items === 0);
if (bad.length) {
  console.error(`\n${bad.length} feed(s) failed or returned nothing: ${bad.map((c) => c.name).join(", ")}`);
  process.exit(1);
}
