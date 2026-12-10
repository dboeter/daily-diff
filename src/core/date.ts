/**
 * Date and timing utilities used across the pipeline.
 */

/**
 * The run's date, which names the digest folder: the UTC date, like "2026-03-11". It was the CST (UTC+8)
 * date until 2026-12-06, when a run 21 hours late on 12-02 wrote the 12-03 folder; both dates agree for
 * a run from 00:00 to 16:00 UTC, so the folders before and after the switch line up.
 */
export function toUtcDateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The "YYYY-MM-DD" date `days` before a "YYYY-MM-DD" date; a negative `days` counts forward. */
export function daysBefore(dateStr: string, days: number): string {
  return new Date(Date.parse(dateStr) - days * DAY_MS).toISOString().slice(0, 10);
}

/** The whole days from one "YYYY-MM-DD" date to a later one. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

/** The day's window (`inDayWindow`) opens at 00:00 UTC on the day before the run's date. */
const DAY_WINDOW_DAYS = 1;
const DAY_WINDOW_START_UTC = "00:00:00";

/**
 * Whether `published` is in the day's window of the run's date `dateStr`: since 00:00 UTC the day
 * before, 24 hours before the scheduled run (00:07 UTC), which starts hours late, anchored to the date so a re-run hours
 * later ranks the same. A date without a time (a vendor note's) counts from the day before, and a
 * later date (a note dated by its coming release) is in it; "" or an unparsable date is not.
 */
export function inDayWindow(published: string, dateStr: string): boolean {
  const since = daysBefore(dateStr, DAY_WINDOW_DAYS);
  if (/^\d{4}-\d{2}-\d{2}$/.test(published)) return published >= since;
  return Date.parse(published) >= Date.parse(`${since}T${DAY_WINDOW_START_UTC}Z`);
}

/** Format a Date as a compact UTC string like "2026-03-11 00:00". */
export function toUtcStr(date: Date): string {
  return date.toISOString().slice(0, 16).replace("T", " ");
}

/** Promise-based delay. */
export function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/** Day of week for a "YYYY-MM-DD" date string, 0 = Sunday. */
export function weekdayOf(dateStr: string): number {
  return new Date(`${dateStr}T00:00:00Z`).getUTCDay();
}

/**
 * The Trends page (WEEKLY_REPORT_IDS, strings.ts) runs weekly, not daily — both
 * the fetch and the report, except that Trending is still fetched daily for
 * news matching. Its Research and Most discussed sections read what the daily
 * runs saved (the research state, the Spotted log). Sampled over September
 * 2026, the daily reports mostly repeated themselves: 54% of trending links
 * and 45% of community links were in the previous day's report, and the HF
 * list (ranked by cumulative downloads) carried over 90.5% of its models.
 * Infra was weekly too (on a given day 5 of 6 projects shipped no release)
 * until October 2026, when it became a section of the daily agents report: a
 * quiet project there costs one name in the quiet line.
 * 1 = Monday, against the UTC date the digest folder is named for.
 */
export const WEEKLY_REPORT_WEEKDAY = 1;

/** The days a weekly report covers, the run's own day included. */
export const WEEK_DAYS = 7;

/** The most days a weekly report reads back after missed Mondays (`weekSince`). */
export const MAX_WEEK_DAYS = 14;

/**
 * The previous weekly run's date, from which the weekly reports read their week: the run's own day's
 * papers and stories are saved after its page is built, so each day counts in one week. It is
 * `lastWeekly`, the newest earlier Trends page, when a missed Monday left it more than WEEK_DAYS back
 * (GitHub never created the 2026-12-07 run), else WEEK_DAYS back: a forced mid-week page does not
 * shorten the next week. Never more than MAX_WEEK_DAYS back.
 */
export function weekSince(dateStr: string, lastWeekly?: string): string {
  const usual = daysBefore(dateStr, WEEK_DAYS);
  if (!lastWeekly || lastWeekly >= usual) return usual;
  const cap = daysBefore(dateStr, MAX_WEEK_DAYS);
  return lastWeekly > cap ? lastWeekly : cap;
}

/**
 * Set DIGEST_FORCE_WEEKLY=1 to run the weekly reports on any day — for testing
 * the weekly path, or regenerating a missed Monday via workflow_dispatch.
 */
export function isWeeklyRun(dateStr: string, force = false): boolean {
  return force || weekdayOf(dateStr) === WEEKLY_REPORT_WEEKDAY;
}
