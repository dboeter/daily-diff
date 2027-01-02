/** Validate the editor's decisions before any entry is sent to the writer. */
import { DAILY_EDITION, DATA_REPORT } from "../core/strings.ts";
import { isUserPost } from "../spotted/pool.ts";
import { PLACE_SEPARATOR, type DailyEntry, type DailySection } from "./entries.ts";
import {
  MAX_ALERTS,
  MAX_OTHER_STORIES,
  MAX_STORIES_PER_VENDOR,
  THEME_MAX_TITLES,
  THEME_MIN_TITLES,
} from "./prompt.ts";

export interface Assignment {
  ids: number[];
  section: DailySection;
  subject: string;
  audience: string;
  reason: string;
  connection?: string;
  action?: string;
  consequence?: string;
}

export interface EditorialPlan {
  /** The first-ranked story; null only when there is no story. */
  lead: Assignment | null;
  stories: Assignment[];
  excluded: { id: number; reason: string }[];
}

const record = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const field = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Both calls see E3 in the prompt and can return 3, "3" or "E3". */
function entryId(value: unknown): number | null {
  const id = typeof value === "string" && /^E?\d+$/i.test(value) ? Number(value.replace(/^E/i, "")) : value;
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Callers check the length so one malformed ID invalidates the entire group. */
export function entryIds(values: unknown[]): number[] {
  return values.map(entryId).filter((id) => id !== null);
}

/** Read a single JSON object, allowing a Markdown fence. */
export function replyObject(answer: string) {
  try {
    const raw: unknown = JSON.parse(answer.slice(answer.indexOf("{"), answer.lastIndexOf("}") + 1));
    return record(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Whether an entry is one of the past week's stories, known by its title alone. */
export const isWeekTitle = (e: DailyEntry): boolean => e.place === DAILY_EDITION.weekPlace;

/** Whether a group is only old titles, too few or of one day to show a theme. */
function isOldNews(sources: DailyEntry[]): boolean {
  if (!sources.every(isWeekTitle)) return false;
  return sources.length < THEME_MIN_TITLES || new Set(sources.map((e) => e.date)).size < 2;
}

/** Whether an entry is the word of whoever made the change: a notice or the maker's own page. */
const isMakers = (e: DailyEntry): boolean =>
  e.basis === "official notice" || e.basis === "company announcement";

/**
 * Whether a group tells the week's posts without the change they respond to, in its maker's words. The
 * editions of 2026-12-30 and 2027-01-01 each strung three complaints about Anthropic together, and no change
 * was behind either. A report of today backs none: code cannot tell one from an opinion piece, and on
 * 2026-12-30 "Why Anthropic is a bad company" was one of them.
 */
const isTalkAlone = (sources: DailyEntry[]): boolean => sources.some(isWeekTitle) && !sources.some(isMakers);

/** Whether a story rests on nothing but posts: the week's alone, or a page or issue that is one person's word. */
export const restsOnPosts = (sources: DailyEntry[]): boolean =>
  isTalkAlone(sources) || sources.every((e) => e.basis === "user's open issue" || isUserPost(e.url));

/**
 * A group's ids with at most THEME_MAX_TITLES of the week's titles: the editor's first, with the one that
 * backs the theme, and one of another day when those are all of one, so the posts told still show a theme.
 */
function withinThemeLimit(ids: number[], sources: DailyEntry[]): number[] {
  const titles = ids.flatMap((id) => sources.find((e) => e.id === id && isWeekTitle(e)) ?? []);
  const kept = titles.slice(0, THEME_MAX_TITLES);
  const backing = sources.some((e) => !isWeekTitle(e) && isMakers(e)) ? undefined : titles.find(isMakers);
  if (backing && !kept.includes(backing)) kept.splice(-1, 1, backing);
  const day = kept[0]?.date;
  const other = titles.find((e) => !kept.includes(e) && e.date !== day);
  if (other && kept.every((e) => e.date === day)) kept.splice(kept.at(-1) === backing ? -2 : -1, 1, other);
  const over = new Set(titles.filter((e) => !kept.includes(e)).map((e) => e.id));
  return ids.filter((id) => !over.has(id));
}

/** The data pages' sections in which a row's source is its platform. In any other it is who reported. */
const PLATFORM_SECTIONS = new Set<string>([
  DATA_REPORT.actionHeading,
  ...Object.values(DATA_REPORT.headings),
]);

/**
 * The platform a data entry is about: one of the two vendors with a section of their own, else the project
 * it stands under or its row's source. Null for a story, a post and a package's release or advisory.
 */
function vendorOf({ place, source, title }: DailyEntry): string | null {
  const name = `${place} ${source} ${title}`;
  if (/databricks/i.test(name)) return "databricks";
  if (/snowflake/i.test(name)) return "snowflake";
  const [section = "", project] = place.split(PLACE_SEPARATOR);
  return project ?? (PLATFORM_SECTIONS.has(section) ? source : null);
}

function assignment(raw: unknown, entries: DailyEntry[], used: Set<number>): Assignment | string {
  if (!record(raw) || !Array.isArray(raw.ids)) return "missing sources";
  const ids = entryIds(raw.ids);
  const sources = entries.filter((e) => ids.includes(e.id));
  const first = sources[0];
  if (
    !first ||
    ids.length !== raw.ids.length ||
    sources.length !== ids.length ||
    ids.some((id) => used.has(id))
  )
    return "unknown or repeated source";
  const subject = field(raw.subject);
  const audience = field(raw.audience);
  const reason = field(raw.reason);
  const connection = field(raw.connection);
  if (!subject || !audience || !reason) return "missing subject, audience or reason";
  if (ids.length > 1 && !connection) return "missing connection";
  if (isOldNews(sources)) return "titles of an earlier day alone";
  if (isTalkAlone(sources)) return "posts without a source that backs them";
  const decision = {
    ids: withinThemeLimit(ids, sources),
    subject,
    audience,
    reason,
    ...(ids.length > 1 ? { connection } : {}),
  };
  // Both quotes must come from the same eligible source. A warning on an unrelated
  // entry in a group cannot turn the whole story into an alert.
  if (raw.section === "attention") {
    const action = field(raw.action);
    const consequence = field(raw.consequence);
    if (
      !action ||
      !consequence ||
      action === consequence ||
      !sources.some((e) => e.attention && e.text.includes(action) && e.text.includes(consequence))
    )
      return "unsupported alert";
    return { ...decision, section: "attention", action, consequence };
  }
  const section = sources.find((e) => e.section === raw.section)?.section ?? first.section;
  return section === "attention" ? "missing alert evidence" : { ...decision, section };
}

/** Keep valid, disjoint groups in editorial order. Omitted entries remain auditable. */
export function readPlan(answer: string, entries: DailyEntry[]): EditorialPlan | null {
  const raw = replyObject(answer);
  if (!raw || !Array.isArray(raw.stories)) return null;
  const used = new Set<number>();
  const reasons = new Map<number, string>();
  const perVendor = new Map<string, number>();
  const vendorsOf = ({ section, ids }: Assignment): string[] =>
    section === "data"
      ? entries.filter((e) => e.section === "data" && ids.includes(e.id)).flatMap((e) => vendorOf(e) ?? [])
      : [];
  // A story on two platforms is not about the full one alone. A package or another's story is no second one.
  function isOverVendorLimit(story: Assignment): boolean {
    const vendors = vendorsOf(story);
    return vendors.length > 0 && vendors.every((v) => (perVendor.get(v) ?? 0) >= MAX_STORIES_PER_VENDOR);
  }
  function take(story: Assignment): void {
    for (const id of story.ids) used.add(id);
    for (const v of new Set(vendorsOf(story))) perVendor.set(v, (perVendor.get(v) ?? 0) + 1);
  }
  function review(candidate: unknown) {
    const checked = assignment(candidate, entries, used);
    const decision =
      typeof checked !== "string" && isOverVendorLimit(checked) ? "over vendor limit" : checked;
    const ids = record(candidate) && Array.isArray(candidate.ids) ? entryIds(candidate.ids) : [];
    if (typeof decision === "string") {
      for (const id of ids) reasons.set(id, decision);
      return null;
    }
    // Their theme is told: no later story takes them.
    for (const id of ids.filter((id) => !decision.ids.includes(id))) {
      reasons.set(id, "over theme limit");
      used.add(id);
    }
    return decision;
  }
  let lead = review(raw.lead);
  if (lead) take(lead);
  const stories: Assignment[] = [];
  let alerts = 0,
    others = 0;
  for (const candidate of raw.stories) {
    const story = review(candidate);
    if (!story) continue;
    // The writer gives a headline to the lead only, and a reader sees that story first.
    if (!lead) {
      lead = story;
      take(story);
      continue;
    }
    if (story.section === "attention" ? ++alerts > MAX_ALERTS : ++others > MAX_OTHER_STORIES) {
      story.ids.forEach((id) => reasons.set(id, "over story limit"));
      continue;
    }
    stories.push(story);
    take(story);
  }

  if (Array.isArray(raw.excluded))
    for (const item of raw.excluded) {
      if (!record(item)) continue;
      const id = entryId(item.id);
      if (id !== null && !reasons.has(id) && field(item.reason)) reasons.set(id, field(item.reason));
    }
  const told = new Set([...(lead ? [lead] : []), ...stories].flatMap((s) => s.ids));
  const excluded = entries
    .filter((e) => !told.has(e.id))
    .map(({ id }) => ({ id, reason: reasons.get(id) ?? "not selected" }));
  return { lead, stories, excluded };
}
