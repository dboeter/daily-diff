/**
 * The policy report's "Coming up" section, its last, rendered in code: the open
 * deadlines of every item a report has carried (saved in the policy state by
 * `nextDeadlines`, src/core/report-state.ts, so a consultation stays listed until it closes) plus the dated calendar in
 * config.yml `policy.calendar`. It shows only on report days; it never makes
 * one by itself (it would repeat daily).
 */

import type { PolicyCalendarEntry } from "../core/config.ts";
import { POLICY_REPORT } from "../core/strings.ts";
import { cell, policyTitleLabel } from "../reports/markdown.ts";
import { daysBefore } from "../core/date.ts";
import type { Deadline } from "../core/report-state.ts";

// POLICY_REPORT.deadlinesWindow states it under the heading.
const WINDOW_DAYS = 30;

/**
 * A title as Coming up shows it: one that opens with a listed name and a dash
 * gets its own part first and the name's abbreviation last. Two consultations
 * on the European Health Data Space closing on 2026-12-21 read as one item
 * listed twice. The item tables keep the official title.
 */
function comingUpTitle(title: string): string {
  for (const [name, short] of Object.entries(POLICY_REPORT.deadlinesShortNames)) {
    if (!title.startsWith(name)) continue;
    const rest = /^\s+[-–—]\s+(\S.*)$/.exec(title.slice(name.length))?.[1];
    if (rest) return `${rest.charAt(0).toUpperCase()}${rest.slice(1)} (${short})`;
  }
  return title;
}

/** Deadlines from today through the next 30 days, soonest first. */
export function upcomingDeadlines<D extends Deadline>(
  open: Record<string, D>,
  calendar: PolicyCalendarEntry[],
  dateStr: string,
): (D | Deadline)[] {
  const last = daysBefore(dateStr, -WINDOW_DAYS);
  return (
    [
      ...Object.values(open),
      ...calendar.map((c) => ({
        date: c.date,
        title: c.label,
        link: c.link,
        source: POLICY_REPORT.calendarSource,
      })),
    ]
      .filter((d) => d.date >= dateStr && d.date <= last)
      // Here, not at render: the prose prompt numbers these rows by their label, which must be the page's.
      .map((d) => ({ ...d, title: comingUpTitle(d.title) }))
      .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
  );
}

const NEAR_DAYS = 7;

/**
 * The deadlines the prose call may mention: closing within a week, of items
 * reported on earlier days (not today's table, which it sees; not the
 * calendar, which is no item).
 */
export function nearPolicyDeadlines(
  deadlines: Deadline[],
  today: { link: string }[],
  dateStr: string,
): Deadline[] {
  const last = daysBefore(dateStr, -NEAR_DAYS);
  const links = new Set(today.map((i) => i.link));
  return deadlines.filter(
    (d) =>
      d.source !== POLICY_REPORT.calendarSource && d.date >= dateStr && d.date <= last && !links.has(d.link),
  );
}

/**
 * The sources whose date ends a round of comments, which changes nothing in the reader's work: the editions of
 * 2026-12-16 to 12-21 listed health-data consultations as coming up, and the Weekly Diff replayed for 12-28
 * gave two a section. The policy page and the overview keep them.
 */
export const CONSULTATION_SOURCES = new Set(["Have your say", "Internetconsultatie", "Federal Register"]);

/** The section; empty when nothing is due. */
export function renderDeadlines(deadlines: Deadline[]): string {
  if (deadlines.length === 0) return "";
  const rows = deadlines.map(
    (d) => `| ${d.date} | [${policyTitleLabel(d.title)}](${cell(d.link)}) | ${cell(d.source)} |`,
  );
  return `## ${POLICY_REPORT.deadlinesHeading}\n\n${POLICY_REPORT.deadlinesWindow}\n\n${POLICY_REPORT.deadlinesHeader}\n${rows.join("\n")}`;
}
