/** Validate the editor's decisions before any entry is sent to the writer. */
import { type DailyEntry, type DailySection } from "./entries.ts";
import { MAX_ALERTS, MAX_OTHER_STORIES } from "./prompt.ts";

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
  const decision = { ids, subject, audience, reason, ...(ids.length > 1 ? { connection } : {}) };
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
  function review(candidate: unknown) {
    const decision = assignment(candidate, entries, used);
    if (typeof decision !== "string") return decision;
    if (record(candidate) && Array.isArray(candidate.ids)) {
      for (const id of entryIds(candidate.ids)) reasons.set(id, decision);
    }
    return null;
  }
  const lead = review(raw.lead);
  lead?.ids.forEach((id) => used.add(id));
  const stories: Assignment[] = [];
  let alerts = 0,
    others = 0;
  for (const candidate of raw.stories) {
    const story = review(candidate);
    if (!story) continue;
    if (story.section === "attention" ? ++alerts > MAX_ALERTS : ++others > MAX_OTHER_STORIES) {
      story.ids.forEach((id) => reasons.set(id, "over story limit"));
      continue;
    }
    stories.push(story);
    story.ids.forEach((id) => used.add(id));
  }

  if (Array.isArray(raw.excluded))
    for (const item of raw.excluded) {
      if (!record(item)) continue;
      const id = entryId(item.id);
      if (id !== null && !reasons.has(id) && field(item.reason)) reasons.set(id, field(item.reason));
    }
  const excluded = entries
    .filter((e) => !used.has(e.id))
    .map(({ id }) => ({ id, reason: reasons.get(id) ?? "not selected" }));
  // The writer gives a headline to the lead only, and a reader sees that story first.
  return { lead: lead ?? stories.shift() ?? null, stories, excluded };
}
