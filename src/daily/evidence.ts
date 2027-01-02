/**
 * What an edition shows about its evidence without looking for a phrase: read from `daily.json`, where code
 * recorded the sources of every story. Each finding asks for a look at the article; it is no verdict.
 */

import { type ActionTerms, actionTerms, lostLimits } from "./action.ts";
import { isWeekTitle, restsOnPosts } from "./editor.ts";
import { type DailyEntry, type DiscussedStory, linkTarget, linkedUrls } from "./entries.ts";

/** What a check on an edition is about. A score over all of them would hide the two that matter most. */
export const CATEGORIES = [
  "unsupported claim",
  "lost exception",
  "duplicate",
  "missed change",
  "selection",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Finding {
  category: Category;
  text: string;
}

interface Story {
  text: string;
  ids: number[];
  limits?: string[];
  dropped_reason?: string;
}

interface Calendar extends Partial<ActionTerms> {
  title: string;
  link: string;
  action?: string;
}

/** The parts of `daily.json` read here. Code wrote the file, so its lists are checked and their items are not. */
interface EditionRecord {
  stories: Story[];
  calendar: Calendar[];
  entries: (DailyEntry & { rendered: boolean })[];
}

function isEdition(raw: unknown): raw is EditionRecord {
  if (!raw || typeof raw !== "object") return false;
  return ["stories", "calendar", "entries"].every((k) => Array.isArray((raw as Record<string, unknown>)[k]));
}

/** The week's discussed stories an edition's editor saw; the log they came from is not kept per day. */
export const discussedIn = (raw: unknown): DiscussedStory[] =>
  isEdition(raw) ? raw.entries.filter(isWeekTitle) : [];

/** An action of `coming-up.json`, as the calendar of an edition takes it. */
interface Dated {
  title?: unknown;
  link?: unknown;
  action?: unknown;
}

const asText = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * The limits the calendar dropped from an action it prints. A link alone leaves the whole action to its page.
 * A due action that `coming-up.json` does not hold is among the entries.
 */
function calendarLosses({ calendar, entries }: EditionRecord, comingUp: Dated[]): string[] {
  return calendar.flatMap((item) => {
    if (!item.action) return [];
    const row = comingUp.find((c) => c.link === item.link && c.title === item.title);
    const entry = entries.find((e) => e.url === linkTarget(item.link));
    const printed = [item.action, ...(item.limits ?? [])].join(" ");
    const { limits } = actionTerms(asText(row?.action) || (entry?.text ?? ""));
    return limits.flatMap((l) => lostLimits(printed, l)).map((l) => `${item.title}: ${l}`);
  });
}

/**
 * The findings on one edition, or null when its `daily.json` cannot be read. `earlier` holds the editions
 * before it, `markdown` the article with its security banner.
 */
export function evidenceFindings(
  raw: unknown,
  day: { markdown: string; comingUp: Dated[]; earlier: string[] },
): Finding[] | null {
  if (!isEdition(raw)) return null;
  const shown = raw.stories.filter((s) => !s.dropped_reason);
  const sourcesOf = (s: Story) => raw.entries.filter((e) => s.ids.includes(e.id));
  const findings: Finding[] = [];
  const add = (category: Category, texts: string[]) =>
    findings.push(...texts.map((text) => ({ category, text })));

  add(
    "unsupported claim",
    shown.flatMap((s) => {
      const sources = sourcesOf(s);
      if (!sources.length || !restsOnPosts(sources)) return [];
      return `Rests on a post or a user's open issue: ${sources.map((e) => e.title).join(" / ")}`;
    }),
  );
  add("lost exception", [
    ...shown.flatMap((s) =>
      sourcesOf(s)
        .filter((e) => e.attention || e.due)
        .flatMap((e) =>
          lostLimits([s.text, ...(s.limits ?? [])].join(" "), e.text).map((l) => `${e.title}: ${l}`),
        ),
    ),
    ...calendarLosses(raw, day.comingUp),
  ]);
  const told = linkedUrls(day.earlier);
  const links = shown.flatMap((s) => sourcesOf(s).filter((e) => e.url.startsWith("http")));
  add(
    "duplicate",
    links.flatMap((e, i) => {
      if (links.findIndex((l) => l.url === e.url) < i) return `Told twice: ${e.title}`;
      return told.has(linkTarget(e.url)) && !e.reminder ? `Told by an earlier edition: ${e.title}` : [];
    }),
  );
  const linked = linkedUrls([day.markdown]);
  add(
    "missed change",
    raw.entries
      .filter((e) => e.attention && !e.covered && !e.rendered && !linked.has(linkTarget(e.url)))
      .map((e) => `Code found a reason to act, the edition leaves it out: ${e.title}`),
  );
  return findings;
}
