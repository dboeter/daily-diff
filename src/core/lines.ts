/**
 * A page line as the same-event check sees it (`src/spotted/same-event.ts`), whatever its kind:
 * a release, a hot issue, a lab post, a vendor note, a Data & AI Policy item, a New on OpenRouter row or
 * a community story. Also the prefilter that picks the earlier lines worth asking Jev about, and the
 * log of the lines the pages showed (`digests/shown-lines.json`), which the next runs compare with.
 * Spec: `.scratch/same-event-all/spec.md`.
 */

import path from "node:path";
import { daysBefore } from "./date.ts";
import { loadItemsFile, saveItemsFile, type ItemsFile } from "./jev.ts";
import { currentReportId } from "./strings.ts";

export type LineKind =
  | "release"
  | "lab_post"
  | "vendor_note"
  | "policy_item"
  | "policy_news"
  | "openrouter_model"
  | "hot_issue"
  | "project_news"
  | "spotted_story"
  | "talked_about"
  | "feed_post";

/**
 * Which line of a same-event pair stays: the primary source (0) over a hot issue (1), and a hot
 * issue over a policy news article, community story or feed post (2). Within a rank, the page order decides.
 */
export const KIND_RANK: Record<LineKind, number> = {
  release: 0,
  lab_post: 0,
  vendor_note: 0,
  policy_item: 0,
  openrouter_model: 0,
  hot_issue: 1,
  policy_news: 2,
  project_news: 2,
  spotted_story: 2,
  talked_about: 2,
  feed_post: 2,
};

/** The kind as Jev reads it in the question's state. */
export const KIND_LABEL: Record<LineKind, string> = {
  release: "release",
  lab_post: "AI lab blog post",
  vendor_note: "vendor release note",
  policy_item: "official policy notice",
  policy_news: "policy news article",
  openrouter_model: "new model listing",
  hot_issue: "GitHub issue",
  project_news: "community story",
  spotted_story: "community story",
  talked_about: "community story",
  feed_post: "blog or newsletter post",
};

/** The link a kept line carries to the line dropped as its repeat: "also on [Hacker News](…)". */
export interface AlsoLink {
  label: string;
  url: string;
}

export interface Line {
  /** Unique over the day's lines: `release:<repo>@<tag>`, `issue:<repo>#<n>`, a story's id, … */
  id: string;
  kind: LineKind;
  /** The report it shows on (`ai-agents`, …). */
  page: string;
  title: string;
  url: string;
  description?: string;
  /** What a kept line's "also on" link calls this line when it is dropped. */
  label: string;
}

/**
 * An item the code layer dropped as the same item as one shown before, before any Jev call: a
 * release an earlier day showed, or a mailed Commission item under another id.
 */
export interface SameItem {
  id: string;
  kind: LineKind;
  title: string;
  /** What it is the same as, in words, for the trace. */
  reason: string;
}

/** Earlier lines asked about per line: the spec's recall check kept 26 of 28 matched pairs at 10. */
export const SAME_EVENT_MAX_EARLIER = 10;

/** Prefilter words: common in every kind of line, so they say nothing about the event. */
const STOP_WORDS = new Set(
  (
    "this that with from have been were will into their about which after over more than also when your " +
    "they them what only such through using used uses based adds added fixes fixed issue reports report " +
    "release releases prerelease model models open source news story stories page user users code data " +
    "says said support supports github https http www com org html"
  ).split(" "),
);

/**
 * What is used and kept of a line's description. For the prefilter: a longer one would outweigh the title.
 * In the committed logs: enough for a summary, without growing them much. Two lines set side by side are
 * cut to the same, or today's would show more than an earlier day's.
 */
export const LINE_TEXT_CHARS = 300;

const DATE_WORD = /^20\d\d-\d\d-\d\d$/;
/** A word worth comparing: 4+ characters, or a short one mixing letters and digits ("m4", "35b"). */
const isDistinctive = (w: string) =>
  !STOP_WORDS.has(w) && (w.length >= 4 || (w.length >= 2 && /\d/.test(w) && /[a-z]/.test(w)));

/**
 * The prefilter's words: dots kept ("v1.1.7", "ai.predict"), a hyphenated name also split into its
 * parts ("qwen4-35b-a3b" matches "Qwen4 35B A3B"), no stop word, no date.
 */
export function distinctiveWords(text: string): Set<string> {
  const tokens =
    text
      .slice(0, LINE_TEXT_CHARS)
      .toLowerCase()
      .match(/[a-z0-9][a-z0-9.-]*/g) ?? [];
  const words = tokens
    .map((t) => t.replace(/[.-]+$/, ""))
    .filter((t) => !DATE_WORD.test(t))
    .flatMap((t) => (t.includes("-") ? [t, ...t.split("-")] : [t]));
  return new Set(words.filter(isDistinctive));
}

export const prefilterText = (l: { title: string; description?: string }): string =>
  `${l.title} ${l.description ?? ""}`;

/**
 * The `max` candidates sharing the most distinctive words with `text`, each shared word weighted
 * by its rarity over `corpus` (log N/df); a candidate sharing none is left out. Ties keep the
 * candidates' order. Returns each kept candidate with its score.
 */
export function mostSimilar<T>(
  text: string,
  candidates: T[],
  textOf: (c: T) => string,
  corpus: string[],
  max = SAME_EVENT_MAX_EARLIER,
): { item: T; score: number }[] {
  const df = new Map<string, number>();
  for (const t of corpus) for (const w of distinctiveWords(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const n = Math.max(corpus.length, 1);
  const own = distinctiveWords(text);
  return candidates
    .map((item, i) => {
      let score = 0;
      for (const w of distinctiveWords(textOf(item))) {
        // A word missing from the corpus is as rare as one seen once.
        if (own.has(w)) score += Math.log((n + 1) / Math.min(df.get(w) ?? 1, n));
      }
      return { item, score, i };
    })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .map(({ item, score }) => ({ item, score }));
}

// ---------------------------------------------------------------------------
// The shown-lines log
// ---------------------------------------------------------------------------

/** A line a published page showed, as the next runs compare with it. */
export interface ShownLine {
  kind: LineKind;
  page: string;
  title: string;
  url: string;
  /** Cut at LINE_TEXT_CHARS: the prefilter reads it, and Jev when a line is set beside this one alone. */
  description?: string;
  /** UTC date of the page. */
  shown: string;
}

export type ShownLinesLog = ItemsFile<ShownLine>;

export const SHOWN_LINES_FILE = path.join("digests", "shown-lines.json");

/** Earlier published days a line is compared with: every pair the spec counted was at most 2 apart. */
export const SAME_EVENT_EARLIER_DAYS = 2;

/** Days a log entry is kept: enough to span two published days across a gap of missed runs. */
const SHOWN_LINES_KEEP_DAYS = 14;

/**
 * Missing → empty. Unreadable → null: no earlier line is compared, and the log is not saved. A line
 * saved before the page-id rename gets its page's id now, so the next save writes only new ids.
 */
export function loadShownLines(file = SHOWN_LINES_FILE): ShownLinesLog | null {
  const log = loadItemsFile<ShownLine>(file, "same-event", "no earlier line is compared");
  if (!log) return null;
  const items = Object.entries(log.items).map(([id, l]) => [id, { ...l, page: currentReportId(l.page) }]);
  return { items: Object.fromEntries(items) as Record<string, ShownLine> };
}

export function saveShownLines(log: ShownLinesLog, file = SHOWN_LINES_FILE): void {
  saveItemsFile(log, file);
}

/**
 * The lines of the last SAME_EVENT_EARLIER_DAYS published days before `dateStr` (the days the log
 * has lines of, so a missed run is no day), each with its id. Today's are left out: a same-day
 * re-run shows them again.
 */
export function earlierDayLines(
  log: ShownLinesLog | null,
  dateStr: string,
  days = SAME_EVENT_EARLIER_DAYS,
): (ShownLine & { id: string })[] {
  const entries = Object.entries(log?.items ?? {}).map(([id, l]) => ({ ...l, id }));
  const dates = [...new Set(entries.map((l) => l.shown).filter((d) => d < dateStr))]
    .sort()
    .reverse()
    .slice(0, days);
  return entries
    .filter((l) => dates.includes(l.shown))
    .sort((a, b) => b.shown.localeCompare(a.shown) || a.id.localeCompare(b.id));
}

/** The lines shown from `since` to the day before `dateStr`: Trends' week. */
export function linesSince(
  log: ShownLinesLog | null,
  since: string,
  dateStr: string,
): (ShownLine & { id: string })[] {
  return Object.entries(log?.items ?? {})
    .filter(([, l]) => l.shown >= since && l.shown < dateStr)
    .map(([id, l]) => ({ ...l, id }));
}

/**
 * The log after `dateStr` showed `lines`: today's entries are replaced (a same-day re-run may show
 * other lines), older ones kept SHOWN_LINES_KEEP_DAYS.
 */
export function nextShownLines(log: ShownLinesLog | null, lines: Line[], dateStr: string): ShownLinesLog {
  const from = daysBefore(dateStr, SHOWN_LINES_KEEP_DAYS);
  const items: Record<string, ShownLine> = Object.fromEntries(
    Object.entries(log?.items ?? {}).filter(([, l]) => l.shown >= from && l.shown < dateStr),
  );
  const today = new Set<string>();
  for (const l of lines) {
    // Today's record replaces an earlier day's (a Data & AI Policy item reported again at a new stage).
    if (today.has(l.id)) continue;
    today.add(l.id);
    items[l.id] = {
      kind: l.kind,
      page: l.page,
      title: l.title,
      url: l.url,
      ...(l.description ? { description: l.description.slice(0, LINE_TEXT_CHARS) } : {}),
      shown: dateStr,
    };
  }
  return { items };
}
