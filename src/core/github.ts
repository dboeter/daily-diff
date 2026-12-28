/**
 * GitHub API types and fetch helpers.
 * Reads GITHUB_TOKEN and DIGEST_REPO from environment at call time.
 */

import { nowMs } from "./clock.ts";
import { DAILY_EDITION, LIVE_REPORT_IDS, REPORTS, WEEKLY_REPORT_IDS } from "./strings.ts";
import { toUtcDateStr, sleep } from "./date.ts";
import { FETCH_TIMEOUT_MS } from "./http.ts";
import type { AlsoLink } from "./lines.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RepoConfig {
  /** Short identifier used for filenames */
  id: string;
  /** GitHub owner/repo slug */
  repo: string;
  /** Human-readable display name */
  name: string;
  /**
   * Terms matchProjectNews looks for in news items. Defaults to the display name
   * and repo name; set this when the name is a common word (e.g. "Pi").
   */
  keywords?: string[];
  /** `tags`: the repo publishes no GitHub releases; its stable tags stand in (`src/core/tag-releases.ts`). */
  releases?: "tags";
}

export interface GitHubUser {
  login: string;
}

export interface GitHubLabel {
  name: string;
}

export interface GitHubReactions {
  "+1": number;
}

export interface GitHubItem {
  number: number;
  title: string;
  state: string;
  user: GitHubUser;
  labels: GitHubLabel[];
  created_at: string;
  updated_at: string;
  closed_at?: string | null;
  /** Set by the pulls endpoint: null on a PR closed without merging (and an open one). */
  merged_at?: string | null;
  comments: number;
  reactions?: GitHubReactions;
  body?: string | null;
  html_url: string;
  pull_request?: unknown;
}

export interface GitHubRelease {
  tag_name: string;
  name: string;
  body?: string | null;
  published_at: string;
  prerelease: boolean;
  /** A major release's announcement post description (index.ts `withAnnouncement`). */
  announcement?: string;
  /** A Releases this week row's (`renderReleaseTable`); a repo section's are its project's (`ProjectActivity.also`). */
  also?: AlsoLink[];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${process.env["GITHUB_TOKEN"] ?? ""}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

/** An HTTP error status from the API; `status` lets callers tell a rate limit from a missing repo. */
export class GitHubApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * The rate-limit headers of a 403 or 429, for the log. On 2026-10-19 a hot-issue
 * search failed with "API rate limit exceeded for installation", which the
 * search and core limits both say; `x-ratelimit-resource` tells them apart.
 */
function rateLimitNote(resp: Response): string {
  if (resp.status !== 403 && resp.status !== 429) return "";
  const h = (name: string) => resp.headers?.get(name) ?? "?";
  const reset = Number(resp.headers?.get("x-ratelimit-reset"));
  const resetStr = reset ? new Date(reset * 1000).toISOString() : "?";
  return ` [rate limit: resource ${h("x-ratelimit-resource")}, remaining ${h("x-ratelimit-remaining")}, reset ${resetStr}, retry-after ${h("retry-after")}]`;
}

/** Retries after a dropped connection or a gateway error; waits GET_RETRY_MS, then twice that. */
const GET_RETRIES = 2;
const GET_RETRY_MS = 2000;

/** Gateway errors: GitHub answers 504 when a response takes over ~10 s to build, and 502/503 in passing. */
const RETRY_STATUSES = new Set([502, 503, 504]);

/**
 * A failure worth another try: a dropped connection or failed connect (undici's TypeError; on
 * 2026-10-06 one mid-body lost a Codex stable release), a gateway timeout sent as a 200 with
 * truncated JSON (SyntaxError), or our own timeout (TimeoutError); other statuses fail again.
 */
function isRetryableGet(err: unknown): boolean {
  if (err instanceof GitHubApiError) return RETRY_STATUSES.has(err.status);
  return (
    err instanceof TypeError ||
    err instanceof SyntaxError ||
    (err instanceof Error && err.name === "TimeoutError")
  );
}

/**
 * GET with retries on network failures, gateway errors and truncated bodies
 * (`isRetryableGet`), each attempt aborted after FETCH_TIMEOUT_MS.
 *
 * `slot` runs before every attempt: search calls pass searchSlot, so a retry
 * keeps to the search rate limit too.
 */
export async function githubGet<T>(
  url: string,
  params: Record<string, string> = {},
  slot?: () => Promise<void>,
): Promise<T> {
  const u = new URL(url);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  for (let attempt = 0; ; attempt++) {
    await slot?.();
    try {
      // The signal also covers reading the body in resp.json().
      const resp = await fetch(u.toString(), {
        headers: headers(),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!resp.ok) {
        throw new GitHubApiError(
          resp.status,
          `GitHub API error ${resp.status} (${url}): ${await resp.text()}${rateLimitNote(resp)}`,
        );
      }
      return (await resp.json()) as T;
    } catch (err) {
      if (!isRetryableGet(err) || attempt >= GET_RETRIES) throw err;
      console.error(`  [github] ${err} — retry ${attempt + 1}/${GET_RETRIES} (${url})`);
      await sleep(GET_RETRY_MS * 2 ** attempt);
    }
  }
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

/**
 * The search API allows 30 requests a minute, used by the trending topic
 * queries. Spacing every search call SEARCH_INTERVAL_MS apart keeps any 60 s
 * window under 30, however many repos and topics there are, at the cost of
 * ~2 s of fetch-phase time per request.
 */
const SEARCH_INTERVAL_MS = 2100;
let nextSearchAt = 0;

/** Wait for this caller's turn at the search API. Call right before each search request. */
export async function searchSlot(): Promise<void> {
  const now = Date.now();
  const at = Math.max(now, nextSearchAt);
  nextSearchAt = at + SEARCH_INTERVAL_MS;
  if (at > now) await sleep(at - now);
}

/**
 * GitHub builds a release page with every asset, ~130 per Codex release: on
 * 2026-10-28 a page of 100 failed at ~11 s (504, or a 200 with truncated JSON)
 * and a page of 10 answered in 4.9 s, so a page of 20 or 30 would near the limit again.
 */
const RELEASES_PAGE = 10;
/** 50 releases: past the window, paging goes on only to find a stable release (`noStableYet`). */
const RELEASES_MAX_PAGES = 5;

export interface RecentReleases {
  /** Published since `since`, newest first. */
  recent: GitHubRelease[];
  /**
   * The repo has never published a stable release: its whole history was read
   * and none of it was stable. A prerelease-only read that stopped at
   * RELEASES_MAX_PAGES cannot tell, so it reads as false.
   */
  noStableYet: boolean;
}

/**
 * Pages until a page ends before `since` and a stable release has been seen,
 * or the history ends. The list is newest first by creation date, which tracks
 * `published_at` closely enough for the stop.
 */
export async function fetchRecentReleases(repo: string, since: Date): Promise<RecentReleases> {
  const releases: GitHubRelease[] = [];
  let historyRead = false;
  for (let page = 1; page <= RELEASES_MAX_PAGES; page++) {
    const batch = await githubGet<GitHubRelease[]>(`https://api.github.com/repos/${repo}/releases`, {
      per_page: String(RELEASES_PAGE),
      page: String(page),
    });
    releases.push(...batch);
    if (batch.length < RELEASES_PAGE) {
      historyRead = true;
      break;
    }
    const pastWindow = new Date(batch[batch.length - 1]!.published_at) < since;
    if (pastWindow && !releases.every(isPrerelease)) break;
    if (page === RELEASES_MAX_PAGES) {
      console.error(`  [github] ${repo} releases: stopped at ${RELEASES_MAX_PAGES} pages`);
    }
  }
  return {
    recent: releases.filter((r) => new Date(r.published_at) >= since),
    noStableYet: historyRead && releases.every(isPrerelease),
  };
}

/**
 * Tags that mark a preview build. Several projects publish nightlies and alphas
 * as ordinary releases (Qwen Code and Gemini CLI nightlies, Codex
 * `rust-v…-alpha.N`), so the API's `prerelease` flag alone misses them.
 */
// "rc" and "dev" may follow a digit with no separator (PEP 440: v0.11.0rc1,
// v0.5.0.dev3), but never a letter, so "src" or "arc" in a tag is not a match.
const PRERELEASE_TAG = /nightly|alpha|beta|preview|canary|(?<=[-.\d])rc\.?\d*\b|[-.]dev\d*\b/i;

export function isPrerelease(r: GitHubRelease): boolean {
  return r.prerelease || PRERELEASE_TAG.test(r.tag_name);
}

/** One `stargazers/history` bucket: a calendar week from Sunday, newest bucket first. */
export interface StarHistoryWeek {
  /** Week start, epoch seconds. */
  week: number;
  total: number;
  /** Stars per day, Sunday first. */
  days: number[];
}

/** The gain window in days, the trending page's "this week". */
export const STAR_GAIN_DAYS = 7;

export const DAY_S = 24 * 60 * 60;

/**
 * Stars from the bucket dated STAR_GAIN_DAYS days before `now`'s UTC date
 * through every later bucket, the running one included. The caller subtracts
 * this gain from the live total to get the base of the relative gain, so it
 * must count every star after its window start. The buckets are labelled at
 * UTC midnight but end near 08:00 UTC (Pacific days, inferred from
 * Tencent/LoopForge on 2026-11-16), so the window is about 6.9 days at the
 * run's hour and a little over 7 after 08:00 UTC.
 * The series starts at the repo's creation week, and missing days count 0.
 */
export function gainFromHistory(weeks: StarHistoryWeek[], now: Date): number {
  const firstDay = Math.floor(now.getTime() / 1000 / DAY_S) - STAR_GAIN_DAYS;
  let gain = 0;
  for (const w of weeks) {
    // Rounded, not floored: the docs say week starts need not be UTC midnight.
    const start = Math.round(w.week / DAY_S);
    w.days.forEach((stars, i) => {
      if (start + i >= firstDay) gain += stars;
    });
  }
  return gain;
}

/**
 * Stars `repo` gained in the last week, from one core-API request: the two
 * newest buckets cover STAR_GAIN_DAYS from any weekday. The bucket totals sum
 * to `stargazers_count` (cli/cli on 2026-10-08), so the live total minus this
 * gain is the stars before the window. The endpoint answers 422 when
 * "spammed": callers make these calls one at a time.
 */
export async function fetchWeeklyStarGain(repo: string, now = new Date(nowMs())): Promise<number> {
  const weeks = await githubGet<StarHistoryWeek[]>(
    `https://api.github.com/repos/${repo}/stargazers/history`,
    {
      per_page: "2",
    },
  );
  return gainFromHistory(weeks, now);
}

export async function ensureLabel(name: string, color: string): Promise<void> {
  const digestRepo = process.env["DIGEST_REPO"] ?? "";
  const resp = await fetch(`https://api.github.com/repos/${digestRepo}/labels`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ name, color }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!resp.ok && resp.status !== 422) {
    throw new Error(`Failed to create label "${name}": ${await resp.text()}`);
  }
}

const GITHUB_ISSUE_BODY_LIMIT = 65536;
const TRUNCATION_NOTICE =
  "\n\n---\n> ⚠️ Content exceeds the GitHub Issue size limit; see the committed Markdown file for the full report.";

/** GitHub label colors by label name. Default: "0075ca". */
const LABEL_COLORS: Record<string, string> = {
  agents: "e11d48",
  models: "7c3aed",
  policy: "1d4ed8",
  data: "0d9488",
  "data-stack": "14b8a6",
  trends: "f9a825",
  weekly: "6b7280",
  [DAILY_EDITION.issueLabel]: "171717",
};

/**
 * Break what GitHub's auto-linker would turn into a reference in an issue body: github.com URLs
 * and `owner/repo#N` ("mentioned this issue" on other repos), @mentions (notifications) and a
 * bare #N (a link to this repo's issue N). A zero-width space goes inside each, also in code
 * spans, where it is invisible but copied with the text.
 */
function neutralizeGitHubRefs(text: string): string {
  return (
    text
      // Prevent "mentioned this issue" cross-references
      .replace(/https:\/\/github\.com\//g, "https://github\u200B.com/")
      // Prevent @mention notifications — insert zero-width space after @
      .replace(/@([a-zA-Z\d](?:[a-zA-Z\d]|-(?=[a-zA-Z\d])){0,38})/g, "@\u200B$1")
      // A rank ("at #11", "month #3") would link this repo's issue of that number. Not a URL
      // anchor, an in-page link target ("](#12)") or an HTML entity ("&#35;").
      .replace(/(^|[^\w/&#])(?<!\]\()#(\d+)\b/gm, "$1#\u200B$2")
      // owner/repo#N outside a URL (after a space, a bracket or the line's start).
      .replace(/(^|[\s([])([\w.-]+\/[\w.-]+)#(\d+)\b/gm, "$1$2#\u200B$3")
  );
}

/**
 * Every label the digest pipeline attaches, plus the discontinued rollup
 * labels that older archived issues still carry. Only issues bearing one of
 * these are eligible for auto-closing, so an issue a person opened is never
 * touched.
 */
const DIGEST_ISSUE_LABELS = new Set<string>([
  DAILY_EDITION.issueLabel,
  ...LIVE_REPORT_IDS.map((id) => REPORTS[id].label),
  // Issues from the former bilingual pipeline carried "-en" labels; keep them closable.
  ...LIVE_REPORT_IDS.map((id) => `${REPORTS[id].label}-en`),
  // Discontinued in October 2026: CLI and OpenClaw were merged into the agents
  // report, Product Hunt was dropped.
  "digest",
  "digest-en",
  "openclaw",
  "openclaw-en",
  "ph",
  "ph-en",
  // Folded into the agents and discussions reports in October 2026. Not weekly
  // any more, so an open issue falls in the daily group and is closed by the
  // next run.
  "infra",
  "infra-en",
  "community",
  "community-en",
  // Retired in October 2026: Hacker News, Dev.to and Lobste.rs went to each
  // page's Spotted section, the lab posts to the models page. Daily, like infra.
  "hn",
  "hn-en",
  "web",
  "web-en",
  // Retired in October 2026: trending and the weekly models report became the
  // weekly Trends page, the daily arXiv report its Research section. Their
  // labels fall in the daily group, so the next run closes their last issues.
  "trending",
  "trending-en",
  "hf",
  "hf-en",
  "arxiv",
  "arxiv-en",
  "monthly",
  "monthly-en",
]);

interface OpenIssue {
  number: number;
  created_at: string;
  /** Present only on pull requests — the /issues endpoint returns both. */
  pull_request?: unknown;
  labels: { name: string }[];
}

function isDigestIssue(i: OpenIssue): boolean {
  return i.pull_request === undefined && i.labels.some((l) => DIGEST_ISSUE_LABELS.has(l.name));
}

/** Labels of the weekly reports. */
const WEEKLY_ISSUE_LABELS = new Set<string>(WEEKLY_REPORT_IDS.map((id) => REPORTS[id].label));

/**
 * Daily issues are retained as one group; each weekly report is its own group,
 * so Monday's weekly issues stay open through the week instead of being closed
 * by Tuesday's daily run.
 */
function retentionGroup(i: OpenIssue): string {
  return i.labels.find((l) => WEEKLY_ISSUE_LABELS.has(l.name))?.name ?? "daily";
}

/** Stop paginating well before a runaway loop could exhaust the rate limit. */
const MAX_ISSUE_PAGES = 50;
/** Closes are spaced out: GitHub throttles bursts of mutating requests. */
const CLOSE_BATCH = 10;

/**
 * Close every digest issue except those from the most recent digest day — per
 * retention group: all daily reports together, each weekly report on its own.
 *
 * The retained day is derived from the newest digest issue that is actually
 * open, not from today's date: when a run fails, yesterday's reports stay up
 * rather than the repo being left with nothing open. Dates are compared as UTC
 * days so that one run's issues group together the way the digests/YYYY-MM-DD
 * folders do; a run, which starts hours after the 00:07 UTC cron, rarely straddles midnight.
 *
 * The full open list is collected before anything is closed. Closing shifts
 * pagination, so interleaving the two skips items.
 */
export async function closeSupersededIssues(): Promise<number> {
  const digestRepo = process.env["DIGEST_REPO"] ?? "";
  if (!digestRepo) return 0;

  const open: OpenIssue[] = [];
  for (let page = 1; page <= MAX_ISSUE_PAGES; page++) {
    const batch = await githubGet<OpenIssue[]>(`https://api.github.com/repos/${digestRepo}/issues`, {
      state: "open",
      sort: "created",
      direction: "asc",
      per_page: "100",
      page: String(page),
    });
    open.push(...batch);
    if (batch.length < 100) break;
  }

  const digestIssues = open.filter(isDigestIssue);
  if (digestIssues.length === 0) return 0;

  const keepDate = new Map<string, string>();
  for (const i of digestIssues) {
    const group = retentionGroup(i);
    const day = toUtcDateStr(new Date(i.created_at));
    if (day > (keepDate.get(group) ?? "")) keepDate.set(group, day);
  }
  const toClose = digestIssues.filter(
    (i) => toUtcDateStr(new Date(i.created_at)) !== keepDate.get(retentionGroup(i)),
  );
  if (toClose.length === 0) return 0;

  const kept = [...keepDate].map(([group, day]) => `${group} ${day}`).join(", ");
  console.log(`[github] Keeping ${digestIssues.length - toClose.length} issue(s): ${kept}.`);

  let closed = 0;
  for (let i = 0; i < toClose.length; i += CLOSE_BATCH) {
    if (i > 0) await sleep(1_000);
    await Promise.all(
      toClose.slice(i, i + CLOSE_BATCH).map(async (issue) => {
        const resp = await fetch(`https://api.github.com/repos/${digestRepo}/issues/${issue.number}`, {
          method: "PATCH",
          headers: { ...headers(), "Content-Type": "application/json" },
          body: JSON.stringify({ state: "closed" }),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (resp.ok) closed++;
        else console.error(`[github] Failed to close #${issue.number}: ${resp.status}`);
      }),
    );
  }
  return closed;
}

/** A report as an issue body: GitHub links neutralized, cut at the issue size limit. */
function issueBody(body: string): string {
  body = neutralizeGitHubRefs(body);
  if (body.length > GITHUB_ISSUE_BODY_LIMIT) {
    body = body.slice(0, GITHUB_ISSUE_BODY_LIMIT - TRUNCATION_NOTICE.length) + TRUNCATION_NOTICE;
  }
  return body;
}

interface TitledIssue {
  number: number;
  title: string;
  html_url: string;
  /** Present only on pull requests, as in `OpenIssue`. */
  pull_request?: unknown;
}

/** The newest issue with label `label` and one of `titles`; null when there is none or DIGEST_REPO is unset. */
async function findIssue(titles: string[], label: string): Promise<TitledIssue | null> {
  const digestRepo = process.env["DIGEST_REPO"] ?? "";
  if (!digestRepo) return null;
  for (let page = 1; page <= MAX_ISSUE_PAGES; page++) {
    const batch = await githubGet<TitledIssue[]>(`https://api.github.com/repos/${digestRepo}/issues`, {
      state: "all",
      labels: label,
      sort: "created",
      direction: "desc",
      per_page: "100",
      page: String(page),
    });
    const issue = batch.find((i) => titles.includes(i.title) && !i.pull_request);
    if (issue) return issue;
    if (batch.length < 100) break;
  }
  return null;
}

/** The URL of the issue `editGitHubIssue` would edit, or null when there is none. */
export async function findIssueUrl(titles: string[], label: string): Promise<string | null> {
  return (await findIssue(titles, label))?.html_url ?? null;
}

/**
 * Replace the body of the issue with label `label` and one of `titles` (`reportIssueTitles`: an archived
 * issue keeps its report's old name). Returns its URL, or null when no such issue exists or DIGEST_REPO is unset:
 * none is opened. Throws when the edit fails.
 */
export async function editGitHubIssue(titles: string[], body: string, label: string): Promise<string | null> {
  const issue = await findIssue(titles, label);
  if (!issue) return null;
  const digestRepo = process.env["DIGEST_REPO"] ?? "";
  const resp = await fetch(`https://api.github.com/repos/${digestRepo}/issues/${issue.number}`, {
    method: "PATCH",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ body: issueBody(body) }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!resp.ok) throw new Error(`Failed to edit #${issue.number}: ${resp.status} ${await resp.text()}`);
  return issue.html_url;
}

export async function createGitHubIssue(title: string, body: string, label: string): Promise<string> {
  const digestRepo = process.env["DIGEST_REPO"] ?? "";
  body = issueBody(body);
  await ensureLabel(label, LABEL_COLORS[label] ?? "0075ca");
  const resp = await fetch(`https://api.github.com/repos/${digestRepo}/issues`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ title, body, labels: [label] }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!resp.ok) throw new Error(`Failed to create issue: ${await resp.text()}`);
  const data = (await resp.json()) as { html_url: string };
  return data.html_url;
}
