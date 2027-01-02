/**
 * Publishes a digest day's pages and morning edition as GitHub Issues, from the files in `digests/<date>/`.
 * Apart from the pipeline (`pnpm start`), which only writes files, so a run can be reviewed before it is published.
 *
 * Usage: pnpm publish-issues [YYYY-MM-DD]   (default: the newest digest day)
 *
 * Env vars:
 *   GITHUB_TOKEN  — token with write access to the repo's issues
 *   DIGEST_REPO   — owner/repo the issues are on
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createGitHubIssue, editGitHubIssue } from "../core/github.ts";
import {
  DAILY_EDITION,
  DATA_REPORT,
  LIVE_REPORT_IDS,
  REPORTS,
  reportFileIds,
  reportIssueTitles,
} from "../core/strings.ts";
import { DELIVERY_STATE_FILE, recordDelivery } from "./delivery.ts";
import { readDaily } from "./manifest.ts";
import { resolvePagesUrl } from "./pages-url.ts";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** What one issue of a day holds. */
export interface DayIssue {
  /** The page's id, or `daily` for the morning edition. */
  id: string;
  /** The title a new issue gets, then the ones an older issue can carry. */
  titles: [string, ...string[]];
  body: string;
  label: string;
}

/** The morning edition as an issue: its links to the pages work outside the site too. */
function editionIssue(day: string, daily: string): DayIssue {
  const body = daily.replaceAll("](#", `](${resolvePagesUrl()}/#`).trimEnd();
  return {
    id: DAILY_EDITION.issueLabel,
    titles: [DAILY_EDITION.issueTitle(day)],
    body: `${body}\n\n---\n\n${DAILY_EDITION.feedback.issue}\n`,
    label: DAILY_EDITION.issueLabel,
  };
}

/**
 * Data Platforms with only the new rows of its Action required table, and a link to the page for the
 * others: the open rows were 31 to 86% of the words of an issue, on five of the days of 2026-12-14 to
 * 12-27 without a new one.
 */
function withNewActionsOnly(page: string, day: string): string {
  const lines = page.split("\n");
  const heading = lines.indexOf(`## ${DATA_REPORT.actionHeading}`);
  if (heading === -1) return page;
  const separator = lines.findIndex((l, i) => i > heading && /^\| :?-/.test(l));
  const past = lines.findIndex((l, i) => i > separator && !l.startsWith("|"));
  const rows = lines.slice(separator + 1, past);
  const fresh = rows.filter((r) => r.includes(`| ${DATA_REPORT.newMarker} [`));
  if (fresh.length === rows.length) return page;
  const table = fresh.length ? [...lines.slice(heading + 1, separator + 1), ...fresh] : [];
  const all = DATA_REPORT.openActions(rows.length, `${resolvePagesUrl()}/#${day}/data-platforms`);
  return [...lines.slice(0, heading + 1), ...table, "", all, ...lines.slice(past)].join("\n");
}

/** A day's issues: its pages in reading order, then its morning edition, so the newest issue is the edition. */
export function dayIssues(day: string, digestsDir = "digests"): DayIssue[] {
  const pages = LIVE_REPORT_IDS.flatMap((id): DayIssue[] => {
    const file = reportFileIds(id)
      .map((name) => path.join(digestsDir, day, `${name}.md`))
      .find((f) => fs.existsSync(f));
    if (!file) return [];
    const page = fs.readFileSync(file, "utf8");
    const body = id === "data-platforms" ? withNewActionsOnly(page, day) : page;
    return [{ id, titles: reportIssueTitles(id, day), body, label: REPORTS[id].label }];
  });
  const daily = readDaily(day, digestsDir);
  return daily ? [...pages, editionIssue(day, daily)] : pages;
}

/**
 * Edits the issue of each of the day's pages and of its morning edition, and opens the missing ones. Throws on a bad date, a day
 * without a digest, an unset DIGEST_REPO or a failed request; a second run edits what the first opened.
 */
export async function publishIssues(date?: string, digestsDir = "digests"): Promise<void> {
  if (!process.env["DIGEST_REPO"]) throw new Error("DIGEST_REPO is not set: no repository to publish to");
  if (date !== undefined && !DAY_RE.test(date)) throw new Error(`Not a YYYY-MM-DD date: ${date}`);
  const days = fs
    .readdirSync(digestsDir)
    .filter((d) => DAY_RE.test(d))
    .sort();
  const newest = days.at(-1);
  const day = date ?? newest;
  if (!day || !days.includes(day)) throw new Error(`No digest of ${day ?? "any day"} in ${digestsDir}/`);

  for (const { id, titles, body, label } of dayIssues(day, digestsDir)) {
    const edited = await editGitHubIssue(titles, body, label);
    if (edited) {
      console.log(`[publish-issues] Edited ${id}: ${edited}`);
    } else if (day === newest) {
      console.log(`[publish-issues] Opened ${id}: ${await createGitHubIssue(titles[0], body, label)}`);
    } else {
      // close-stale keeps the issues created last, so an old day's new issue would close the current ones.
      console.log(`[publish-issues] No ${id} issue of ${day}: none opened for an older day`);
    }
  }
  recordDelivery(day, "issues", "sent", path.join(digestsDir, path.basename(DELIVERY_STATE_FILE)));
}

// Imported by its test: run only as the script.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  publishIssues(process.argv[2]).catch((e: unknown) => {
    console.error("[publish-issues]", e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
