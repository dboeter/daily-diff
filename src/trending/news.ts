/**
 * The week's news for Trends' prose: what the digest showed in the last two weeks about the projects
 * and models of the facts block, each as one dated line. The writer reports an item beside a figure
 * ("DeepSeek released X on <date>"); the date order is no cause, which the prompt and its check say.
 *
 * An item belongs to a repository by its exact `owner/repo` (a release only so), or to a subject
 * named whole in the item's title. A like name can slip in there (a story about a goose), which the writer sees in the
 * title; the lines code adds under a Signal unread (`context.ts`) take the exact repository only.
 */

import { TRENDS_CONTEXT, TRENDS_NEWS } from "../core/strings.ts";
import { daysBefore } from "../core/date.ts";
import { STAR_GAIN_DAYS } from "../core/github.ts";
import { shownItems, type ShownItem, type WeekDay } from "../weekly/source.ts";
import { CONTEXT_DAYS, repoOf } from "./context.ts";

/** What a line may be about, the makers' own news first: they fill a name's lines before others' stories do. */
const KINDS = ["release", "lab-post", "model", "vendor-note", "story", "hot-issue"];
const FIRST_PARTY = 4;
/** Lines for one project or model, its newest first: some tools release daily. */
const MAX_PER_NAME = 3;
/** The makers' text on a line: enough to say what a release is about. */
const TEXT_CHARS = 300;
/** A one-word name shorter than this ("pi", "omp") is also a word or a part of one. */
const MIN_NAME_CHARS = 5;

/** Lower case, words parted by one space, with a space at both ends: "DeepSeek-V4.1" is " deepseek v4.1 ". */
const words = (text: string): string =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9.]+|\.(?!\d)/g, " ")
    .trim()} `;

interface Subject {
  repo?: string;
  name: string;
}

/** The projects, tools and models `facts` links, a dated model slug by its name: "deepseek/deepseek-v4.1-flash-20261214". */
function subjects(facts: string): Subject[] {
  const found = new Map<string, Subject>();
  for (const [, label, url] of facts.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const repo = repoOf(url!);
    // A scoped npm package keeps its scope: "@maiaos/agent" is not every title with "agent" in it.
    const own = label!.startsWith("@") ? label! : label!.split("/").at(-1)!;
    const name = words(own.replace(/-20\d{6}$/, ""));
    found.set(repo ?? name, { ...(repo && { repo }), name });
  }
  return [...found.values()];
}

function isAbout({ c }: ShownItem, { repo, name }: Subject): boolean {
  if (repo !== undefined && c.source.toLowerCase() === repo) return true;
  // An issue's title names the tools it mentions, not the one it is about.
  if (c.kind === "hot-issue") return false;
  const title = words(c.title);
  // A fork releases under the same name.
  if (c.kind === "release") return repo === undefined && title.startsWith(name);
  return name.trim().length >= MIN_NAME_CHARS && title.includes(name);
}

/** An issue may be years old: it is dated by the day the digest showed it. */
const dateOf = ({ day, c }: ShownItem): string =>
  c.kind === "hot-issue" ? day : c.published?.slice(0, 10) || day;

/** One line for each item, newest first; "" when the days showed nothing on the facts' subjects. */
export function trendsNews(days: WeekDay[], dateStr: string, facts: string): string {
  const from = daysBefore(dateStr, CONTEXT_DAYS);
  const weekStart = daysBefore(dateStr, STAR_GAIN_DAYS);
  const rank = (i: ShownItem) => KINDS.indexOf(i.c.kind);
  const items = shownItems(days)
    .filter((i) => rank(i) !== -1 && dateOf(i) >= from)
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  const byMaker = [...items].sort((a, b) => Number(rank(a) >= FIRST_PARTY) - Number(rank(b) >= FIRST_PARTY));
  const kept = new Set(
    subjects(facts).flatMap((s) => byMaker.filter((i) => isAbout(i, s)).slice(0, MAX_PER_NAME)),
  );
  return items
    .filter((i) => kept.has(i))
    .map((i) => {
      const { c } = i;
      const date = dateOf(i);
      const link = `[${c.title.replace(/[[\]\s]+/g, " ").trim()}](${c.url})`;
      const own = rank(i) < FIRST_PARTY ? c.text.replace(/\s+/g, " ").trim() : "";
      const text = own.length > TEXT_CHARS ? `${own.slice(0, TEXT_CHARS)} […cut]` : own;
      const when = `${date}${date < weekStart ? TRENDS_CONTEXT.earlier : ""}`;
      return `- ${when} · ${TRENDS_NEWS.kind(c.kind, c.source)}: ${link}${text ? ` — ${text}` : ""}`;
    })
    .join("\n");
}
