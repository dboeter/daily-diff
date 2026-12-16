/**
 * The model's answer as the edition: parsed, checked against the entries, and rendered with links
 * code writes. Pure, so every rule on the answer is tested without a model.
 */

import { marked } from "marked";
import { daysBetween } from "../core/date.ts";
import { COMING_UP, DAILY_EDITION } from "../core/strings.ts";
import { checkCodeTokens } from "../reports/summarized-table.ts";
import { type Assignment, type EditorialPlan, replyObject } from "./editor.ts";
import {
  DAILY_SECTIONS,
  type DailyEntry,
  type DailySection,
  linkTarget,
  linkedUrls,
  plainText,
} from "./entries.ts";
import { MAX_ALERTS, MAX_OTHER_STORIES, HEADLINE_MAX_WORDS, MAX_WORDS, STORY_MAX_WORDS } from "./prompt.ts";

/** Further dates are on the overview's own Coming up list. */
const CALENDAR_DAYS = 7;
const CALENDAR_MAX_ITEMS = 3;

interface ModelStory {
  missing?: boolean;
  section: string;
  headline: string;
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
}

export interface CalendarItem {
  date: string;
  title: string;
  link: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const asText = (v: unknown): string => (typeof v === "string" ? v : "");

function modelStory(raw: unknown): ModelStory | null {
  if (!isRecord(raw)) return null;
  const ids = Array.isArray(raw["ids"]) ? raw["ids"] : [];
  if (ids.some((id) => typeof id !== "number" && (typeof id !== "string" || !/^E?\d+$/i.test(id))))
    return null;
  return {
    section: asText(raw["section"]),
    headline: asText(raw["headline"]),
    text: asText(raw["text"]),
    ids: ids.map((id) => Number(String(id).replace(/^E/i, ""))),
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
      text: draft?.text ?? "",
      missing: !draft,
    };
  }
  return {
    lead: plan.lead ? match(plan.lead, answer.lead ? [answer.lead] : []) : null,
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
  const prose = cleanProse(raw.text);
  const named = [...raw.ids, ...[...prose.matchAll(ENTRY_LINK)].map((m) => Number(m[2]))];
  const entries = [...new Set(named)].flatMap((id) => byId.get(id) ?? []);

  const headline = role === "lead" ? plainText(cleanProse(raw.headline)).replace(/\.$/, "") : "";
  const words = plainText(prose.replace(ENTRY_LINK, "$1"));
  const trace: StoryTrace = {
    role,
    section: null,
    ...(headline ? { headline } : {}),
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
  if (figures(`${headline} ${words}`).some((n) => !known.has(n))) return dropped("unsupported_figure");

  const section = sectionOf(raw.section, entries);
  const checked = checkCodeTokens(new Map([[0, prose]]), new Map([[0, source]]), "daily").get(0) ?? prose;
  const markdown = withLinks(checked, entries);
  // Only the links created above may reach Markdown, RSS or notifications.
  if (
    !safeMarkdown(
      headline + "\n\n" + markdown,
      entries.map((e) => e.url),
    )
  )
    return dropped("invalid_markup");
  return { ...trace, section, markdown };
}

const isShown = (s: Story | StoryTrace): s is Story => "markdown" in s;

/** The dates of the next CALENDAR_DAYS that no story links, from the raw `coming-up.json` rows. */
function calendarItems(
  comingUp: unknown[],
  date: string,
  shown: ReadonlySet<string>,
  previous: ReadonlySet<string>,
): CalendarItem[] {
  return comingUp
    .flatMap((raw): CalendarItem[] => {
      if (!isRecord(raw)) return [];
      const item = {
        date: asText(raw["date"]),
        title: plainText(asText(raw["title"])).replace(/[[\]]/g, ""),
        link: linkTarget(asText(raw["link"])),
      };
      if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.title || !/^https?:\/\/\S+$/.test(item.link))
        return [];
      if (item.date !== date && previous.has(item.link)) return [];
      if (!safeMarkdown(item.title, []) || !URL.canParse(item.link)) return [];
      return item.date >= date && daysBetween(date, item.date) <= CALENDAR_DAYS && !shown.has(item.link)
        ? [item]
        : [];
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
      .map((i) => `[${i.title}](${i.link})`)
      .join("; ");
  return days.length
    ? [`## ${COMING_UP.heading}`, ...days.map((d) => `**${dayName(d)}:** ${links(d)}.`)]
    : [];
}

function renderEdition(date: string, stories: Story[], calendar: CalendarItem[]): string {
  const lead = stories.find((s) => s.role === "lead" && s.headline);
  const sections = DAILY_SECTIONS.flatMap((section) => {
    const own = stories.filter((s) => s !== lead && s.section === section);
    return own.length ? [`## ${DAILY_EDITION.headings[section]}`, ...own.map((s) => s.markdown)] : [];
  });
  return `${[
    `# ${lead?.headline || DAILY_EDITION.fallbackTitle(date)}`,
    ...(lead ? [lead.markdown] : []),
    ...sections,
    ...renderCalendar(calendar),
  ].join("\n\n")}\n`;
}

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
    const headlineFits = countWords(raw.headline) <= HEADLINE_MAX_WORDS;
    const story = checkStory(headlineFits ? raw : { ...raw, headline: "" }, role, byId, used, date);
    if (isShown(story)) {
      if (role !== "lead" || !story.headline) {
        const over = story.section === "attention" ? ++alerts > MAX_ALERTS : ++others > MAX_OTHER_STORIES;
        if (over) {
          const { markdown: _markdown, ...trace } = story;
          return { ...trace, dropped_reason: "over_story_limit" as const };
        }
      }
      for (const id of story.ids) used.add(id);
    }
    return story;
  });

  let shown = checked.filter(isShown);
  const render = (stories: Story[]) => {
    const urls = new Set(stories.flatMap((s) => s.ids.flatMap((id) => byId.get(id)?.url ?? [])));
    const calendar = calendarItems(comingUp, date, urls, earlier);
    let markdown = renderEdition(date, stories, calendar);
    while (countWords(markdown) > MAX_WORDS && calendar.length) {
      calendar.pop();
      markdown = renderEdition(date, stories, calendar);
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
    const { markdown: _markdown, ...trace } = s;
    return shown.includes(s) ? trace : { ...trace, dropped_reason: "over_word_limit" };
  });
  return { ...edition, stories };
}
