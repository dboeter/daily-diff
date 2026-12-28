/**
 * The model's answer as the edition: parsed, checked against the entries, and rendered with links
 * code writes. Pure, so every rule on the answer is tested without a model.
 */

import { marked } from "marked";
import { daysBetween } from "../core/date.ts";
import { COMING_UP, DAILY_EDITION } from "../core/strings.ts";
import { checkCodeTokens } from "../reports/summarized-table.ts";
import { type Assignment, type EditorialPlan, entryIds, isWeekTitle, replyObject } from "./editor.ts";
import {
  DAILY_SECTIONS,
  type DailyEntry,
  type DailySection,
  isForum,
  linkTarget,
  linkedUrls,
  plainText,
} from "./entries.ts";
import type { Opening } from "./opening.ts";
import { isForReader } from "./policy.ts";
import { MAX_ALERTS, MAX_OTHER_STORIES, HEADLINE_MAX_WORDS, MAX_WORDS, STORY_MAX_WORDS } from "./prompt.ts";

/** Further dates are on the overview's own Coming up list. */
const CALENDAR_DAYS = 7;
const CALENDAR_MAX_ITEMS = 3;
/** Longer than this is an explanation, for the page the date links. */
const CALENDAR_ACTION_MAX_WORDS = 20;
/**
 * Their dates end a round of comments, which changes nothing in the reader's work: the editions of
 * 2026-12-16 to 12-21 listed health-data consultations as coming up. The policy page and the overview keep them.
 */
const CONSULTATION_SOURCES = new Set(["Have your say", "Internetconsultatie", "Federal Register"]);

interface ModelStory {
  missing?: boolean;
  section: string;
  headline: string;
  /** The editor's words for the story: its headline when the writer's cannot be used. */
  subject?: string;
  text: string;
  ids: number[];
}

interface ModelAnswer {
  lead: ModelStory | null;
  stories: ModelStory[];
}

type DropReason =
  | "over_story_limit"
  | "invalid_markup"
  | "unmatched_assignment"
  | "no_entry"
  | "no_text"
  | "repeat"
  | "unsupported_figure"
  | "too_long"
  | "over_word_limit";

/** A story as `daily.json` records it, shown or not. */
export interface StoryTrace {
  role: "lead" | "story";
  section: DailySection | null;
  headline?: string;
  text: string;
  ids: number[];
  dropped_reason?: DropReason;
}

interface Story extends StoryTrace {
  section: DailySection;
  markdown: string;
  /** The first of the writer's headline and the editor's subject that fits; "" when neither does. */
  title: string;
}

export interface CalendarItem {
  date: string;
  title: string;
  link: string;
  /** What a vendor's action asks, when it is short. */
  action?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const asText = (v: unknown): string => (typeof v === "string" ? v : "");

function modelStory(raw: unknown): ModelStory | null {
  if (!isRecord(raw)) return null;
  const values = Array.isArray(raw.ids) ? raw.ids : [];
  const ids = entryIds(values);
  if (ids.length !== values.length) return null;
  return {
    section: asText(raw["section"]),
    headline: asText(raw["headline"]),
    text: asText(raw["text"]),
    ids,
  };
}

/** The answer's JSON object, also from inside a code fence or prose; null when there is none. */
export function parseAnswer(answer: string): ModelAnswer | null {
  const raw = replyObject(answer);
  if (!raw || !Array.isArray(raw.stories)) return null;
  return { lead: modelStory(raw.lead), stories: raw.stories.flatMap((s) => modelStory(s) ?? []) };
}

const ENTRY_LINK = /\[((?:[^[\]]|\[[^[\]]*\])+)\]\(\s*E(\d+)\s*\)/g;

/** Restore the plan's order and sections. Reject extra sources even in inline links. */
export function assignedAnswer(answer: ModelAnswer, plan: EditorialPlan): ModelAnswer {
  function match(group: Assignment, drafts: ModelStory[]) {
    const draft = drafts.find(
      (d) =>
        d.ids.length === group.ids.length &&
        group.ids.every((id) => d.ids.includes(id)) &&
        [...d.text.matchAll(ENTRY_LINK)].every((m) => group.ids.includes(Number(m[2]))),
    );
    return {
      ids: group.ids,
      section: group.section,
      headline: draft?.headline ?? "",
      subject: group.subject,
      text: draft?.text ?? "",
      missing: !draft,
    };
  }
  return {
    lead: plan.lead ? match(plan.lead, [...(answer.lead ? [answer.lead] : []), ...answer.stories]) : null,
    stories: plan.stories.map((group) => match(group, answer.stories)),
  };
}

/** The model's prose on one line: entry links kept, every other link and marker gone. */
function cleanProse(text: string): string {
  const links: string[] = [];
  const held = text.replace(
    ENTRY_LINK,
    (whole) => `\uE000${links.push(whole.replace(/\s+/g, " ")) - 1}\uE001`,
  );
  return plainText(held.replace(/^\s*(?:#{1,6}|[-*>])\s+/gm, ""))
    .replace(/\s*[[(]E\d+(?:\s*,\s*E?\d+)*[\])]/g, "")
    .replace(/\bwww\.\S+/gi, "")
    .replace(/\uE000(\d+)\uE001/g, (_, i: string) => links[Number(i)] ?? "")
    .trim();
}

const FORUM_CREDIT =
  /\b(?:an?|one|the) (\[)?(?:published|Hacker News|Lobste\.rs|Dev\.to) (?:report|post|item|story|article)\b/gi;

/** The prose with "a published report" or "a Hacker News report" as the site that reports it, when there is one. */
function creditSite(prose: string, entries: DailyEntry[]): string {
  const sites = new Set(entries.flatMap((e) => (e.basis === "published report" ? [e.source] : [])));
  const [site = ""] = sites;
  if (sites.size !== 1 || isForum(site)) return prose;
  return prose.replace(FORUM_CREDIT, (_, bracket = "") => `${bracket}${site}`);
}

/** Numbers as compared: no thousands separators or leading zeros, so "1 January" matches 2027-01-01. */
const figures = (text: string): string[] =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, "").replace(/^0+(?=\d)/, ""));

const sourceText = (entries: DailyEntry[]): string =>
  entries
    .map((e) => [e.title, e.text, e.place, e.source, e.date, e.due].filter(Boolean).join(" "))
    .join("\n");

const countWords = (markdown: string): number =>
  plainText(markdown)
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** The prose with code's links: a named entry's own, and at the end one for each entry it did not link. */
function withLinks(prose: string, entries: DailyEntry[]): string {
  const linked = new Set<number>();
  const body = prose.replace(ENTRY_LINK, (_, words: string, id: string) => {
    const entry = entries.find((e) => e.id === Number(id));
    if (!entry || linked.has(entry.id)) return words;
    linked.add(entry.id);
    return `[${words}](${entry.url})`;
  });
  const rest = entries.filter((e) => !linked.has(e.id));
  if (!rest.length) return body;
  return `${body} (${rest.map((e) => `[${e.source.replace(/[[\]]/g, "")}](${e.url})`).join(", ")})`;
}

/** Where a story stands: the model's section when its entries allow it, else its first entry's. */
function sectionOf(wanted: string, entries: DailyEntry[]): DailySection {
  const section = DAILY_SECTIONS.find((s) => s === wanted);
  const allowed =
    section === "attention" ? entries.some((e) => e.attention) : entries.some((e) => e.section === section);
  return section && allowed ? section : (entries[0]?.section ?? "attention");
}

function safeMarkdown(text: string, urls: string[]): boolean {
  let safe = true;
  marked.walkTokens(marked.lexer(text), (token) => {
    if (
      token.type === "html" ||
      token.type === "image" ||
      (token.type === "link" && !urls.includes(token.href))
    )
      safe = false;
  });
  return safe;
}

function checkStory(
  raw: ModelStory,
  role: StoryTrace["role"],
  byId: Map<number, DailyEntry>,
  used: Set<number>,
  date: string,
): Story | StoryTrace {
  const answer = cleanProse(raw.text);
  const named = [...raw.ids, ...[...answer.matchAll(ENTRY_LINK)].map((m) => Number(m[2]))];
  const entries = [...new Set(named)].flatMap((id) => byId.get(id) ?? []);

  const prose = creditSite(answer, entries);
  const words = plainText(prose.replace(ENTRY_LINK, "$1"));
  const trace: StoryTrace = {
    role,
    section: null,
    text: words,
    ids: [...new Set(named)],
  };
  const dropped = (dropped_reason: DropReason): StoryTrace => ({ ...trace, dropped_reason });

  if (raw.missing) return dropped("unmatched_assignment");
  if (!entries.length || entries.length !== trace.ids.length) return dropped("no_entry");
  if (!words) return dropped("no_text");
  if (entries.some((e) => used.has(e.id))) return dropped("repeat");
  if (countWords(words) > STORY_MAX_WORDS) return dropped("too_long");
  const source = sourceText(entries);
  const known = new Set(figures(`${source}\n${date}`));
  if (figures(words).some((n) => !known.has(n))) return dropped("unsupported_figure");

  const section = sectionOf(raw.section, entries);
  const checked = checkCodeTokens(new Map([[0, prose]]), new Map([[0, source]]), "daily").get(0) ?? prose;
  const isOfWeek = entries.filter(isWeekTitle).length > entries.length / 2;
  const markdown = `${isOfWeek ? `${DAILY_EDITION.weekLabel} ` : ""}${withLinks(checked, entries)}`;
  // Only the links created above may reach Markdown, RSS or notifications.
  if (
    !safeMarkdown(
      markdown,
      entries.map((e) => e.url),
    )
  )
    return dropped("invalid_markup");
  const title = [raw.headline, raw.subject ?? ""]
    .map((t) => plainText(cleanProse(t)).replace(/\.$/, ""))
    .find(
      (t) =>
        t &&
        countWords(t) <= HEADLINE_MAX_WORDS &&
        figures(t).every((n) => known.has(n)) &&
        safeMarkdown(t, []),
    );
  return { ...trace, section, markdown, title: title ?? "" };
}

const isShown = (s: Story | StoryTrace): s is Story => "markdown" in s;
const traceOf = ({ markdown: _markdown, title: _title, ...trace }: Story): StoryTrace => trace;

/** The first clause of what an action asks, without its "Recommended:"; "" when it is long or holds markup. */
function actionClause(text: string): string {
  const asked = plainText(text).replace(/^Recommended:\s*(\S)/, (_, first: string) => first.toUpperCase());
  const [clause = ""] = asked.split(/[:;](?=\s)|[.!?](?=\s|$)/);
  return countWords(clause) <= CALENDAR_ACTION_MAX_WORDS && safeMarkdown(clause, []) ? clause.trim() : "";
}

/**
 * The dates of the next CALENDAR_DAYS that no story links and that concern the reader, from the raw
 * `coming-up.json` rows, with the reminders no story took.
 */
function calendarItems(
  comingUp: unknown[],
  reminders: DailyEntry[],
  date: string,
  shown: ReadonlySet<string>,
  previous: ReadonlySet<string>,
): CalendarItem[] {
  const reminded = new Set(reminders.map((e) => e.url));
  const rows = [
    ...comingUp.filter((raw) => !isRecord(raw) || !reminded.has(linkTarget(asText(raw["link"])))),
    ...reminders.map((e) => ({ date: e.due, title: e.title, link: e.url, action: e.text })),
  ];
  return rows
    .flatMap((raw): CalendarItem[] => {
      if (!isRecord(raw) || CONSULTATION_SOURCES.has(asText(raw["source"]))) return [];
      const action = actionClause(asText(raw["action"]));
      const item = {
        date: asText(raw["date"]),
        title: plainText(asText(raw["title"])).replace(/[[\]]/g, ""),
        link: linkTarget(asText(raw["link"])),
        ...(action ? { action } : {}),
      };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.title || !/^https?:\/\/\S+$/.test(item.link))
        return [];
      if (item.date !== date && previous.has(item.link)) return [];
      if (!safeMarkdown(item.title, []) || !URL.canParse(item.link)) return [];
      if (!isForReader(`${item.title} ${action}`)) return [];
      const isNear = daysBetween(date, item.date) <= CALENDAR_DAYS || reminded.has(item.link);
      return item.date >= date && isNear && !shown.has(item.link) ? [item] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, CALENDAR_MAX_ITEMS);
}

const dayName = (date: string): string =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

function renderCalendar(items: CalendarItem[]): string[] {
  const days = [...new Set(items.map((i) => i.date))];
  const links = (day: string): string =>
    items
      .filter((i) => i.date === day)
      .map((i) => `[${i.title}](${i.link})${i.action ? `: ${i.action}` : ""}`)
      .join("; ");
  return days.length
    ? [`## ${COMING_UP.heading}`, ...days.map((d) => `**${dayName(d)}:** ${links(d)}.`)]
    : [];
}

/**
 * The first-ranked story under the headline, then the others in the sections' fixed order. Under an
 * opening every story stands in its section, the first-ranked one's section first.
 */
function renderEdition(date: string, stories: Story[], calendar: CalendarItem[], opening?: Opening): string {
  const [lead, ...others] = stories;
  const first = opening ?? (lead && { headline: lead.title, markdown: lead.markdown });
  const order = opening && lead ? [...new Set([lead.section, ...DAILY_SECTIONS])] : DAILY_SECTIONS;
  const sections = order.flatMap((section) => {
    const own = (opening ? stories : others).filter((s) => s.section === section);
    return own.length ? [`## ${DAILY_EDITION.headings[section]}`, ...own.map((s) => s.markdown)] : [];
  });
  return `${[
    `# ${first?.headline || DAILY_EDITION.fallbackTitle(date)}`,
    ...(first ? [first.markdown] : []),
    ...sections,
    ...renderCalendar(calendar),
  ].join("\n\n")}\n`;
}

/** The edition of a day with nothing to add to its opening. */
export const openingEdition = (date: string, opening: Opening): string =>
  renderEdition(date, [], [], opening);

/**
 * The edition from a parsed answer, or null when no story stands. Stories are cut from the end until
 * it is within MAX_WORDS; `stories` has every story of the answer, with why one was left out.
 */
export function composeEdition(
  answer: ModelAnswer,
  entries: DailyEntry[],
  comingUp: unknown[],
  date: string,
  previous: string[] = [],
  opening?: Opening,
): { markdown: string; words: number; stories: StoryTrace[]; calendar: CalendarItem[] } | null {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const used = new Set<number>();
  const earlier = linkedUrls(previous);
  let alerts = 0;
  let others = 0;
  const checked = [
    ...(answer.lead ? [{ raw: answer.lead, role: "lead" as const }] : []),
    ...answer.stories.map((raw) => ({ raw, role: "story" as const })),
  ].map(({ raw, role }) => {
    const story = checkStory(raw, role, byId, used, date);
    if (isShown(story)) {
      if (role !== "lead") {
        const over = story.section === "attention" ? ++alerts > MAX_ALERTS : ++others > MAX_OTHER_STORIES;
        if (over) return { ...traceOf(story), dropped_reason: "over_story_limit" as const };
      }
      for (const id of story.ids) used.add(id);
    }
    return story;
  });

  let shown = checked.filter(isShown);
  const render = (stories: Story[]) => {
    const urls = new Set(stories.flatMap((s) => s.ids.flatMap((id) => byId.get(id)?.url ?? [])));
    const calendar = calendarItems(
      comingUp,
      entries.filter((e) => e.reminder),
      date,
      urls,
      earlier,
    );
    let markdown = renderEdition(date, stories, calendar, opening);
    while (countWords(markdown) > MAX_WORDS && calendar.length) {
      calendar.pop();
      markdown = renderEdition(date, stories, calendar, opening);
    }
    return { markdown, calendar, words: countWords(markdown) };
  };
  let edition = render(shown);
  while (edition.words > MAX_WORDS && shown.length > 1) {
    shown = shown.slice(0, -1);
    edition = render(shown);
  }
  if (!shown.length || edition.words > MAX_WORDS) return null;

  const stories = checked.map((s): StoryTrace => {
    if (!isShown(s)) return s;
    if (!shown.includes(s)) return { ...traceOf(s), dropped_reason: "over_word_limit" };
    const isHeadline = s === shown[0] && s.title && !opening;
    return { ...traceOf(s), ...(isHeadline ? { headline: s.title } : {}) };
  });
  return { ...edition, stories };
}
