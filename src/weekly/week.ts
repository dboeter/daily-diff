/**
 * Weekly Diff's input from disk: the six days before the run, and every saved day's vendor
 * notes. Today's pages, candidates and talked-about stories are not all saved yet when the article
 * is written, so the caller passes them.
 */

import fs from "node:fs";
import path from "node:path";
import { daysBefore, daysBetween, WEEK_DAYS } from "../core/date.ts";
import { githubGet } from "../core/github.ts";
import { currentReportId, reportFileIds } from "../core/strings.ts";
import { type Candidate, isCandidate } from "../reports/candidates.ts";
import { WEEK_PAGE_IDS, type GitHubFetch, type TalkedStory, type WeekDay } from "./source.ts";

const DIGESTS_DIR = "digests";
const DAY_FOLDER = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A day's list of entries in a JSON file. A day without the file (`candidates.json` before
 * 2026-11-07, or a day without a run) reads as none, silently. A file that cannot be read or parsed,
 * or is no list, is logged and reads as none; an entry of another shape is left out and counted in the log.
 */
function readList<T>(dir: string, date: string, fileName: string, isEntry: (e: unknown) => e is T): T[] {
  const file = path.join(dir, date, fileName);
  if (!fs.existsSync(file)) return [];
  const name = `${date}/${fileName}`;
  let entries: unknown;
  try {
    entries = JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (err) {
    console.error(`  [weekly] ${name}: ${String(err).split("\n")[0]}`);
    return [];
  }
  if (!Array.isArray(entries)) {
    console.error(`  [weekly] ${name}: not a list`);
    return [];
  }
  const known = entries.filter(isEntry);
  const other = entries.length - known.length;
  if (other) console.error(`  [weekly] ${name}: ${other} entries of another shape left out`);
  return known;
}

/** A day before the page-id rename names its pages by their old ids. */
const readCandidates = (dir: string, date: string): Candidate[] =>
  readList(dir, date, "candidates.json", isCandidate).map((c) => ({
    ...c,
    page: currentReportId(c.page) as Candidate["page"],
  }));

const isTalkedStory = (e: unknown): e is TalkedStory => {
  if (typeof e !== "object" || e === null) return false;
  const { title, url, discussionUrl, topic, points, counts } = e as Record<string, unknown>;
  return (
    [title, url, discussionUrl, topic, counts].every((v) => typeof v === "string") &&
    typeof points === "number"
  );
};

/** A day's saved pages, by report id; a day before the page-id rename has them under the old file names. */
function readPages(dir: string, date: string): Record<string, string> {
  const pages: Record<string, string> = {};
  for (const id of WEEK_PAGE_IDS) {
    const file = reportFileIds(id)
      .map((name) => path.join(dir, date, `${name}.md`))
      .find((f) => fs.existsSync(f));
    if (file) pages[id] = fs.readFileSync(file, "utf-8");
  }
  return pages;
}

const hasTrends = (dir: string, date: string) =>
  reportFileIds("trends").some((name) => fs.existsSync(path.join(dir, date, `${name}.md`)));

/** The newest day before `dateStr` with a Trends page (`weekSince`); undefined without one. */
export function lastTrendsDate(dateStr: string, dir = DIGESTS_DIR): string | undefined {
  if (!fs.existsSync(dir)) return undefined;
  return fs
    .readdirSync(dir)
    .filter((name) => DAY_FOLDER.test(name) && name < dateStr && hasTrends(dir, name))
    .sort()
    .at(-1);
}

/**
 * The week that ends on `today.date`, from the day after `since` (`weekSince`), oldest day first,
 * and the vendor notes of every saved day, oldest first: an Action required row an earlier week
 * opened takes its text from its note.
 */
export function loadWeek(
  today: WeekDay,
  dir = DIGESTS_DIR,
  since = daysBefore(today.date, WEEK_DAYS),
): { days: WeekDay[]; vendorNotes: Candidate[] } {
  const saved = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((name) => DAY_FOLDER.test(name) && name < today.date)
        .sort()
    : [];
  // Each saved day is read once: the week's days are among them.
  const candidates = new Map(saved.map((date) => [date, readCandidates(dir, date)]));
  const count = daysBetween(since, today.date) - 1;
  const earlier = Array.from({ length: count }, (_, i): WeekDay => {
    const date = daysBefore(today.date, count - i);
    const talked = readList(dir, date, "talked-about.json", isTalkedStory);
    return {
      date,
      candidates: candidates.get(date) ?? [],
      pages: readPages(dir, date),
      ...(talked.length ? { talked } : {}),
    };
  });
  const isNote = (c: Candidate) => c.kind === "vendor-note";
  return {
    days: [...earlier, today],
    vendorNotes: [...[...candidates.values()].flat().filter(isNote), ...today.candidates.filter(isNote)],
  };
}

/** A release or an issue from the GitHub API; a failed call is logged, and the item keeps its saved text. */
export const fetchGitHubObject: GitHubFetch = (apiPath) =>
  githubGet<unknown>(`https://api.github.com/${apiPath}`).catch((err: unknown) => {
    console.error(`  [weekly] ${apiPath}: ${String(err).split("\n")[0]}`);
    return undefined;
  });
