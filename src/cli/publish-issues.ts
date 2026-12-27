/**
 * Publishes a digest day's pages as GitHub Issues, from the files in `digests/<date>/`. Apart from the
 * pipeline (`pnpm start`), which only writes files, so a run can be reviewed before it is published.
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
  LIVE_REPORT_IDS,
  REPORTS,
  reportFileIds,
  reportIssueTitle,
  reportIssueTitles,
} from "../core/strings.ts";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Edits the issue of each of the day's pages, and opens the missing ones. Throws on a bad date, a day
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

  for (const id of LIVE_REPORT_IDS) {
    const file = reportFileIds(id)
      .map((name) => path.join(digestsDir, day, `${name}.md`))
      .find((f) => fs.existsSync(f));
    if (!file) continue;
    const page = [fs.readFileSync(file, "utf8"), REPORTS[id].label] as const;
    const edited = await editGitHubIssue(reportIssueTitles(id, day), ...page);
    if (edited) {
      console.log(`[publish-issues] Edited ${id}: ${edited}`);
    } else if (day === newest) {
      console.log(
        `[publish-issues] Opened ${id}: ${await createGitHubIssue(reportIssueTitle(id, day), ...page)}`,
      );
    } else {
      // close-stale keeps the issues created last, so an old day's new issue would close the current ones.
      console.log(`[publish-issues] No ${id} issue of ${day}: none opened for an older day`);
    }
  }
}

// Imported by its test: run only as the script.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  publishIssues(process.argv[2]).catch((e: unknown) => {
    console.error("[publish-issues]", e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
