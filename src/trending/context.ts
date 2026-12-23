/**
 * What the digest showed about a repository in the last two weeks: a release or a hot issue that
 * stands beside a mover in Trends' Signals. Code writes the line, with dates and no other claim,
 * and only for what the prose does not link itself (it gets the week's news from `news.ts`). No model
 * reads this line, so the repository must be the same one; a like name is no match.
 */

import { TRENDS_CONTEXT, SECTIONS } from "../core/strings.ts";
import { daysBefore } from "../core/date.ts";
import { STAR_GAIN_DAYS } from "../core/github.ts";
import { shownItems, type WeekDay } from "../weekly/source.ts";
import { continuesSignal } from "./prose.ts";
import { cell } from "../reports/markdown.ts";

/** How far back an item is still worth naming: the page's 7 days and the 7 before them. */
export const CONTEXT_DAYS = 2 * STAR_GAIN_DAYS;
/** Items on one line: the newest one of each repository first, in the order the Signal links them. */
const MAX_ITEMS = 2;

interface RepoItem {
  kind: "release" | "hot-issue";
  title: string;
  url: string;
  /** A release: its publication date. A hot issue: the day the digest showed it, as it may be years old. */
  date: string;
}

/** By lowercased `owner/repo`, newest first. */
export type RepoContext = Map<string, RepoItem[]>;

/** The releases and hot issues the pages of `days` showed, of `CONTEXT_DAYS` before `dateStr` at most. */
export function repoContext(days: WeekDay[], dateStr: string): RepoContext {
  const from = daysBefore(dateStr, CONTEXT_DAYS);
  const context: RepoContext = new Map();
  for (const { day, c } of shownItems(days)) {
    if (c.kind !== "release" && c.kind !== "hot-issue") continue;
    const date = c.kind === "release" ? c.published.slice(0, 10) : day;
    if (date < from) continue;
    const repo = c.source.toLowerCase();
    context.set(repo, [...(context.get(repo) ?? []), { kind: c.kind, title: c.title, url: c.url, date }]);
  }
  for (const items of context.values()) items.sort((a, b) => b.date.localeCompare(a.date));
  return context;
}

/** `owner/repo` in lower case when `url` is a repository's own page. */
export const repoOf = (url: string): string | undefined =>
  /^https:\/\/github\.com\/([^/\s]+\/[^/\s#?]+)\/?$/.exec(url)?.[1]?.toLowerCase();

/** The line under a Signal: items of the repositories it links, each `told` once; "" when there are none. */
function contextLine(signal: string, context: RepoContext, dateStr: string, told: Set<string>): string {
  const repos = new Set([...signal.matchAll(/\]\(([^)\s]+)\)/g)].flatMap((m) => repoOf(m[1]!) ?? []));
  const weekStart = daysBefore(dateStr, STAR_GAIN_DAYS);
  const untold = [...repos].map((repo) => (context.get(repo) ?? []).filter((i) => !told.has(i.url)));
  const newest = untold.flatMap((items) => items.slice(0, 1));
  const older = untold.flatMap((items) => items.slice(1));
  const items = [...newest, ...older].slice(0, MAX_ITEMS);
  for (const i of items) told.add(i.url);
  const texts = items.map((i) =>
    TRENDS_CONTEXT.item(`[${cell(i.title)}](${cell(i.url)})`, i.kind, i.date, i.date < weekStart),
  );
  return texts.length ? `${TRENDS_CONTEXT.lead} ${texts.join("; ")}.` : "";
}

/** The prose with a context line under each Signal whose linked repositories have one. */
export function withRepoContext(prose: string, context: RepoContext, dateStr: string): string {
  const heading = `## ${SECTIONS.signals}`;
  const at = prose.lastIndexOf(heading);
  if (at === -1 || context.size === 0) return prose;
  const start = at + heading.length;
  const told = new Set([...prose.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]!));
  const whole: string[] = [];
  for (const p of prose
    .slice(start)
    .trim()
    .split(/\n{2,}/)) {
    if (whole.length && continuesSignal(whole.at(-1)!, p)) whole.push(`${whole.pop()!}\n\n${p}`);
    else whole.push(p);
  }
  const signals = whole.map((p) => {
    const line = p.startsWith("#") ? "" : contextLine(p, context, dateStr, told);
    return line ? `${p}\n\n${line}` : p;
  });
  return `${prose.slice(0, start)}\n\n${signals.join("\n\n")}\n`;
}
