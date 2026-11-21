/**
 * Rebuild a recorded digest day with the current code (`.scratch/replay/spec.md`).
 *
 * Usage:
 *   pnpm tsx scripts/replay.ts <YYYY-MM-DD> [--recording <file>] [--live-jev] [--publish [--notify]]
 *
 * - Takes the day's network recording (`--recording`, else the daily workflow's artifact
 *   `digest-recording-<date>-<run id>`, downloaded with `gh`; kept 90 days).
 * - Runs the pipeline in a temporary git worktree of HEAD whose `digests/` is the recorded run's
 *   commit's, so it starts from the state that day's run started from. Every data request is served
 *   from the recording; a request it lacks fails as a network error (listed at the end of the log).
 *   LLM calls go live, with the run's LLM_PROVIDER settings. Jev is served too, and with
 *   `--live-jev` asked live instead (spends TypeSafe credits: check the balance first).
 * - Writes the day folder, the log and a diff against the published day to `.scratch/replay/<date>/`.
 *   Nothing else changes, no issue is opened and no message is sent.
 * - `--publish` (the latest digest day only: later days' states were built from the original pages)
 *   replaces `digests/<date>/` with the replayed folder, regenerates the manifest and edits the
 *   bodies of that day's existing issues (DIGEST_REPO, GITHUB_TOKEN). It commits nothing.
 *   `--notify` then sends Telegram and Teams again (`pnpm notify`).
 */

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { type Recording, readRecording, SOURCE_KEYS } from "../src/core/recording.ts";
import { editGitHubIssue } from "../src/core/github.ts";
import { LIVE_REPORT_IDS, REPORTS, reportIssueTitle } from "../src/core/strings.ts";

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Never sent: the replay serves these sources from the recording; set so the code still asks them. */
const PLACEHOLDER_KEY = "replay-placeholder";

interface Args {
  date: string;
  recording?: string;
  liveJev: boolean;
  publish: boolean;
  notify: boolean;
}

function parseArgs(argv: string[]): Args {
  const date = argv[0];
  if (!date || !DAY_RE.test(date))
    throw new Error("usage: replay.ts <YYYY-MM-DD> [--recording <file>] [--live-jev] [--publish [--notify]]");
  const at = argv.indexOf("--recording");
  const args: Args = {
    date,
    recording: at >= 0 ? argv[at + 1] : undefined,
    liveJev: argv.includes("--live-jev"),
    publish: argv.includes("--publish"),
    notify: argv.includes("--notify"),
  };
  if (at >= 0 && !args.recording) throw new Error("--recording needs a file");
  if (args.notify && !args.publish) throw new Error("--notify needs --publish: it sends the published day");
  return args;
}

const git = (cwd: string, ...a: string[]): string => execFileSync("git", a, { cwd, encoding: "utf8" }).trim();

function repoName(): string {
  return (
    process.env["GITHUB_REPOSITORY"] ??
    process.env["DIGEST_REPO"] ??
    execFileSync("gh", ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"], {
      encoding: "utf8",
    }).trim()
  );
}

/** The newest unexpired recording artifact of `date`, downloaded into `dir`. */
function downloadRecording(date: string, dir: string): string {
  const prefix = `digest-recording-${date}-`;
  const lines = execFileSync(
    "gh",
    [
      "api",
      "--paginate",
      `repos/${repoName()}/actions/artifacts?per_page=100`,
      "--jq",
      `.artifacts[] | select(.name | startswith("${prefix}")) | select(.expired | not) | "\\(.created_at) \\(.workflow_run.id) \\(.name)"`,
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\n")
    .filter(Boolean)
    .sort();
  const newest = lines.at(-1);
  if (!newest)
    throw new Error(
      `No recording of ${date}: none uploaded (before the recorder shipped) or expired (90 days)`,
    );
  const [, runId, name] = newest.split(" ");
  console.log(`[replay] Downloading ${name} (run ${runId})`);
  fs.rmSync(dir, { recursive: true, force: true });
  execFileSync("gh", ["run", "download", runId!, "-R", repoName(), "-n", name!, "-D", dir], {
    stdio: "inherit",
  });
  return path.join(dir, "digest-recording.json.gz");
}

function latestDay(root: string): string | undefined {
  return fs
    .readdirSync(path.join(root, "digests"))
    .filter((d) => DAY_RE.test(d))
    .sort()
    .at(-1);
}

/**
 * The pipeline's environment: the recorded run's source keys, as placeholders (never sent: the
 * recording answers), so the replay asks the sources that run asked and no other.
 */
function childEnv(file: string, rec: Recording, liveJev: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, DIGEST_REPLAY: file };
  // No issue, no new recording, no capture into the worktree.
  for (const k of [
    "DIGEST_REPO",
    "DIGEST_RECORD",
    "DIGEST_REPLAY_LIVE_JEV",
    "LLM_CAPTURE_DIR",
    "DIGEST_FORCE_WEEKLY",
  ])
    delete env[k];
  if (rec.forceWeekly) env["DIGEST_FORCE_WEEKLY"] = "1";
  const liveKey = env["TYPESAFE_API_KEY"];
  for (const k of SOURCE_KEYS) {
    if (rec.keys.includes(k)) env[k] = PLACEHOLDER_KEY;
    else delete env[k];
  }
  env["GITHUB_TOKEN"] ||= PLACEHOLDER_KEY;
  if (liveJev) {
    if (!liveKey) throw new Error("--live-jev needs TYPESAFE_API_KEY");
    env["TYPESAFE_API_KEY"] = liveKey;
    env["DIGEST_REPLAY_LIVE_JEV"] = "1";
  }
  return env;
}

/** Run the pipeline in `cwd`, its output to the console and `logFile`. Resolves to the exit code. */
function runPipeline(cwd: string, env: NodeJS.ProcessEnv, logFile: string): Promise<number> {
  const log = fs.createWriteStream(logFile);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], { cwd, env });
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (chunk: Buffer) => {
        process.stdout.write(chunk);
        log.write(chunk);
      });
    }
    child.on("error", reject);
    child.on("close", (code) => log.end(() => resolve(code ?? 1)));
  });
}

async function publish(root: string, date: string, day: string): Promise<void> {
  const target = path.join(root, "digests", date);
  // A replay cannot rebuild everything (the Commission mail is not recorded): never drop a published page.
  const lost = fs.existsSync(target)
    ? fs.readdirSync(target).filter((f) => f.endsWith(".md") && !fs.existsSync(path.join(day, f)))
    : [];
  if (lost.length)
    throw new Error(`the replay lacks published page(s) ${lost.join(", ")}: nothing published`);
  fs.rmSync(target, { recursive: true, force: true });
  fs.cpSync(day, target, { recursive: true });
  console.log(`[replay] Replaced ${path.relative(root, target)}`);
  execFileSync("pnpm", ["manifest"], { cwd: root, stdio: "inherit" });
  if (!process.env["DIGEST_REPO"]) {
    console.log("[replay] DIGEST_REPO not set: no issue edited");
    return;
  }
  for (const id of LIVE_REPORT_IDS) {
    const file = path.join(target, `${id}.md`);
    if (!fs.existsSync(file)) continue;
    const url = await editGitHubIssue(
      reportIssueTitle(id, date),
      fs.readFileSync(file, "utf8"),
      REPORTS[id].label,
    );
    console.log(
      url ? `[replay] Edited ${id} issue: ${url}` : `[replay] No ${id} issue of ${date}: none opened`,
    );
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const root = git(process.cwd(), "rev-parse", "--show-toplevel");
  const out = path.join(root, ".scratch", "replay", args.date);
  fs.mkdirSync(out, { recursive: true });

  if (args.publish && latestDay(root) !== args.date) {
    throw new Error(
      `--publish replays the latest digest day only (${latestDay(root)}): later states were built from ${args.date}'s pages`,
    );
  }

  const file = path.resolve(args.recording ?? downloadRecording(args.date, path.join(out, "recording")));
  const rec = readRecording(file);
  if (rec.date !== args.date) throw new Error(`${file} records ${rec.date}, not ${args.date}`);
  if (!rec.sha) throw new Error(`${file} names no commit: its starting state is unknown`);
  console.log(`[replay] Source keys of the recorded run: ${rec.keys.join(", ") || "none"}`);

  const wt = fs.mkdtempSync(path.join(os.tmpdir(), `replay-${args.date}-`));
  git(root, "worktree", "add", "--detach", "--quiet", wt, "HEAD");
  let code = 1;
  try {
    try {
      git(root, "cat-file", "-e", `${rec.sha}^{commit}`);
    } catch {
      git(root, "fetch", "--quiet", "origin", rec.sha);
    }
    // The whole tree, not only the states: later day folders (and the day itself) must not exist yet.
    fs.rmSync(path.join(wt, "digests"), { recursive: true, force: true });
    git(wt, "checkout", rec.sha, "--", "digests");
    fs.symlinkSync(path.join(root, "node_modules"), path.join(wt, "node_modules"));

    console.log(
      `[replay] ${args.date}: code ${git(root, "rev-parse", "--short", "HEAD")}, state of ${rec.sha.slice(0, 7)}`,
    );
    code = await runPipeline(wt, childEnv(file, rec, args.liveJev), path.join(out, "replay.log"));

    const day = path.join(out, "day");
    fs.rmSync(day, { recursive: true, force: true });
    const built = path.join(wt, "digests", args.date);
    if (fs.existsSync(built)) fs.cpSync(built, day, { recursive: true });
    else fs.mkdirSync(day);

    const published = path.join(root, "digests", args.date);
    const diff = (...a: string[]) => {
      try {
        return execFileSync("git", ["diff", "--no-index", ...a, published, day], {
          encoding: "utf8",
          maxBuffer: 64 * 1024 * 1024,
        });
      } catch (err) {
        // exit 1 = the folders differ
        return (err as { stdout?: string }).stdout ?? "";
      }
    };
    fs.writeFileSync(path.join(out, "diff.patch"), diff());
    const stat = diff("--stat=200");
    fs.writeFileSync(path.join(out, "diff.stat"), stat);
    console.log(`\n[replay] Against the published day:\n${stat || "  no difference"}`);
    console.log(`[replay] Output in ${path.relative(root, out)}/ (day/, replay.log, diff.patch)`);
    if (code !== 0) throw new Error(`the pipeline exited ${code}: nothing published`);

    if (args.publish) await publish(root, args.date, day);
  } finally {
    git(root, "worktree", "remove", "--force", wt);
  }
  if (args.notify) execFileSync("pnpm", ["notify"], { cwd: root, stdio: "inherit" });
}

main().catch((err: unknown) => {
  console.error(`[replay] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
