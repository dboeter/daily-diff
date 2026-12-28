/**
 * The entries the morning edition is written from: each row and bullet of the day's full pages that
 * says something about its subject, with the one link code gives it. Pure: pages in, entries out.
 */

import { actionable, alreadyHappened, isForReader, isReminderDay } from "./policy.ts";
import { daysBetween } from "../core/date.ts";
import {
  COMING_UP,
  DAILY_EDITION,
  DATA_REPORT,
  MODELS_PAGE,
  POLICY_REPORT,
  SAME_EVENT,
  SECTIONS,
  SECURITY,
  SPOTTED,
} from "../core/strings.ts";
import { type EntryIndex, addEntry, lineLinks } from "../reports/entries.ts";
import { isMakerPage } from "../sources/labs.ts";
import { siteOf } from "../spotted/pool.ts";

/** The edition's sections a story can stand in, in the order they show. */
export const DAILY_SECTIONS = ["attention", "data", "ai", "policy"] as const;
export type DailySection = (typeof DAILY_SECTIONS)[number];

/** What an entry rests on: the prompt words a report as a report. */
export type Basis = "official notice" | "company announcement" | "user's open issue" | "published report";

/** Between the headings of an entry's `place`. */
export const PLACE_SEPARATOR = " › ";

export interface DailyEntry {
  id: number;
  page: string;
  /** The section it belongs to: its page's, or `attention` for a security banner line without a row. */
  section: DailySection;
  /** The headings it stands under, e.g. "Coding agents & assistants › Claude Code". */
  place: string;
  title: string;
  /** Its text as the model sees it, and the only text a story's figures are checked against. */
  text: string;
  /** The source's URL, or the page's route when the line has no link. */
  url: string;
  /** Its route on the full page, relative to the site. */
  coverage: string;
  source: string;
  date: string;
  basis: Basis;
  /** The end date of its Action required row. */
  due?: string;
  /** An earlier day opened the action, and its date is near enough to tell it again (`isReminderDay`). */
  reminder?: true;
  /** Code found a reason a reader may have to act: only such an entry can lead to Needs attention. */
  attention: boolean;
  /** An earlier edition linked it. */
  covered: boolean;
}

/** Read in this order, whatever the order of the input, so the same pages give the same numbers. */
const PAGE_SECTIONS: readonly (readonly [string, DailySection])[] = [
  ["data-platforms", "data"],
  ["data-stack", "data"],
  ["ai-agents", "ai"],
  ["ai-models", "ai"],
  ["policy", "policy"],
];

/** Bounds the prompt: the busiest pages of December 2026 had about 40 rows. The cut is logged. */
const MAX_ENTRIES_PER_PAGE = 60;
/** Two or three sentences: the pages' own row summaries rarely run longer. */
const ENTRY_MAX_CHARS = 600;
/** Sections that restate other rows, or that the edition renders itself. */
const SKIPPED_SECTIONS = new Set<string>([
  SECTIONS.highlights,
  POLICY_REPORT.deadlinesHeading,
  DATA_REPORT.dataLawHeading,
]);
const REPORT_SECTIONS = new Set<string>([
  SPOTTED.heading,
  DATA_REPORT.communityHeading,
  POLICY_REPORT.newsHeading,
]);
const ANNOUNCEMENT_SECTIONS = new Set<string>([MODELS_PAGE.labHeading, MODELS_PAGE.modelsHeading]);

const NO_TEXT = "—";
const ITEM_COLUMNS = ["Item", "Post", "Story", "Model", "Version"];
const PROSE = ["Summary", "What to do"];
const SOURCE_COLUMNS = ["Source", "Platform", "Lab"];
const DATE_COLUMNS = ["Date", "Listed"];
const ALSO_TAIL = new RegExp(` · ${SAME_EVENT.alsoOn} \\[.*$`);
const SEPARATOR_ROW = /^\|[\s:|-]+\|$/;

/**
 * Code and an escaped character, which stay, or emphasis, which goes: every `**`, and a pair of `*` around
 * words. A `*` without a partner is text, such as the one in "*.surge.sh" or "TLS_RSA_*".
 */
const CODE_OR_EMPHASIS = /(`[^`]*`)|\\([!-/:-@[-`{-~])|\*{2,3}|(?<![\w*])\*(?=\S)([^*\n]*[^*\s])\*(?![\w*])/g;

/** Markdown as text: links as their labels, no emphasis or bare URL; `code` stays. */
export const plainText = (md: string): string =>
  md
    .replace(/(?<!\\)!?\[((?:[^[\]]|\[[^[\]]*\])*)\]\((?:[^()\s]|\([^()\s]*\))*\)/g, "$1")
    .replace(
      CODE_OR_EMPHASIS,
      // A table escapes the pipes in its code too.
      (_, code?: string, escaped?: string, words?: string) =>
        escaped ?? (code ?? words ?? "").replaceAll("\\|", "|"),
    )
    .replace(/<https?:\/\/[^\s<>]+>|https?:\/\/[^\s)>]+>?/g, "")
    .replace(/\s+/g, " ")
    .trim();

const cut = (text: string): string =>
  text.length > ENTRY_MAX_CHARS ? `${text.slice(0, ENTRY_MAX_CHARS)}…` : text;

const isUnconfirmed = (line: string): boolean =>
  line.includes(SECURITY.unconfirmed.trim()) || line.includes(SECURITY.unconfirmedTitle.trim());

/** A link as code writes it: the parentheses and pipes that would break the Markdown are encoded. */
export const linkTarget = (url: string): string =>
  url.replace(/\\?\|/g, "%7C").replace(/\(/g, "%28").replace(/\)/g, "%29");

const pageRoute = (date: string, page: string): string => `#${date}/${page}`;

function entryRoute(date: string, page: string, line: string): string {
  const links = lineLinks(line);
  if (!links.length) return pageRoute(date, page);
  const index: EntryIndex = new Map();
  return `${pageRoute(date, page)}/${index.get(addEntry(index, links)) ?? ""}`;
}

type Draft = Omit<DailyEntry, "id" | "covered"> & {
  carried?: boolean;
  /** A banner line's quotes from its source: kept whole, so an alert can name the step. */
  advice?: string;
};

interface Place {
  date: string;
  page: string;
  section: DailySection;
  h2: string;
  h3: string;
}

function basisOf(h2: string, url: string, label = ""): Basis {
  if (/^Hot issue/i.test(label)) return "user's open issue";
  if (/^News/i.test(label) || REPORT_SECTIONS.has(h2))
    return isMakerPage(url) ? "company announcement" : "published report";
  return ANNOUNCEMENT_SECTIONS.has(h2) ? "company announcement" : "official notice";
}

/** The sites a community story is found on: one linked there is a text post, with no page of its own. */
const FORUMS: Readonly<Record<string, string>> = {
  "news.ycombinator.com": SPOTTED.sources.hn,
  "lobste.rs": SPOTTED.sources.lobsters,
};
export const isForum = (source: string): boolean => Object.values(FORUMS).includes(source);

/** Sites that host other people's pages, each under its account: the site itself reports nothing. */
const HOSTS = new Set(["github.com", "huggingface.co", "twitter.com", "x.com", "dev.to"]);

/** Who a report is credited to: the site or account it links, not the forum that listed it. */
function reporterOf(url: string): string {
  const site = siteOf(url);
  const account = HOSTS.has(site) ? new URL(url).pathname.split("/")[1] : "";
  return FORUMS[site] ?? (account ? `${account} on ${site}` : site);
}

function needsAttention(line: string, basis: Basis, text: string, changed = "", date = ""): boolean {
  if (line.includes(SECURITY.marker.trim())) return true;
  return (
    basis === "official notice" &&
    actionable(text) &&
    isForReader(text) &&
    !alreadyHappened(text, changed, date)
  );
}

const firstUrl = (md: string, fallback: string): string => {
  const url = lineLinks(md)[0]?.url;
  return url && /^https?:\/\//.test(url) && URL.canParse(url) ? linkTarget(url) : fallback;
};

/** A table row's entry, or null for a table without prose and a row without a summary. */
function rowDraft(line: string, header: string[], at: Place): Draft | null {
  const cells = rowCells(line);
  const column = (names: string[]): string => cells[header.findIndex((h) => names.includes(h))]?.trim() ?? "";
  const text = plainText(column(PROSE));
  const item = column(ITEM_COLUMNS).replace(ALSO_TAIL, "");
  if (!item || !text || text === NO_TEXT) return null;
  const markers = [
    DATA_REPORT.newMarker,
    DATA_REPORT.deprecationMarker,
    DATA_REPORT.aiMarker,
    SECURITY.marker.trim(),
  ];
  const name = markers.reduce((t, m) => t.replace(m, ""), plainText(item)).trim();
  const stage = column(["Stage"]);
  const url = firstUrl(item, pageRoute(at.date, at.page));
  const basis = basisOf(at.h2, url);
  const isAction = at.h2 === DATA_REPORT.actionHeading;
  const listed = plainText(column(SOURCE_COLUMNS));
  const isCommunity = Object.values<string>(SPOTTED.sources).includes(listed);
  const title = `${plainText(column(["Project"]))} ${name}`.trim();
  const dated = plainText(column(DATE_COLUMNS)).replace(NO_TEXT, "");
  return {
    page: at.page,
    section: at.section,
    place: at.h2,
    title: cut(title),
    text: cut(stage && stage !== NO_TEXT ? `Stage: ${stage}. ${text}` : text),
    url,
    coverage: entryRoute(at.date, at.page, line),
    source: (isCommunity ? reporterOf(url) : listed) || at.h2,
    date: dated,
    basis,
    attention: isAction
      ? actionable(text, true) && isForReader(`${title} ${text}`)
      : needsAttention(line, basis, `${title}. ${text}`, dated, at.date),
    ...(isAction ? { due: column(DATE_COLUMNS), carried: true } : {}),
  };
}

/** A project bullet's entry. */
function bulletDraft(line: string, at: Place): Draft | null {
  const body = line.replace(/^[-*]\s+/, "");
  const label = /\*\*([^*]+?):?\*\*/.exec(body)?.[1] ?? "";
  const text = plainText(body);
  if (!text) return null;
  const url = firstUrl(body, pageRoute(at.date, at.page));
  const basis = basisOf(at.h2, url, label);
  const isNews = /^News/i.test(label) && !url.startsWith("#");
  return {
    page: at.page,
    section: at.section,
    place: [at.h2, at.h3].filter(Boolean).join(PLACE_SEPARATOR),
    title: [at.h3, plainText(lineLinks(body)[0]?.label ?? "")].filter(Boolean).join(" "),
    text: cut(text),
    url,
    coverage: entryRoute(at.date, at.page, line),
    source: (isNews ? reporterOf(url) : at.h3) || at.h2,
    date: "",
    basis,
    attention: needsAttention(line, basis, text),
  };
}

/** Where the advice begins. An escaped break is a "<br>" the source writes about (`renderBanner`). */
const ADVICE_BREAK = new RegExp(`(?<!\\\\)${SECURITY.adviceBreak}`);

/** A security banner line's entry; its text is its title and the source's advice. */
function bannerDraft(line: string, at: Place): Draft | null {
  const [facts = "", quotes = ""] = line.split(ADVICE_BREAK);
  const link = lineLinks(facts)[0];
  if (!link) return null;
  const [source = "", date = ""] = facts.split(" · ").slice(-2);
  const title = plainText(link.label);
  const advice = plainText(quotes);
  return {
    page: at.page,
    section: "attention",
    place: SECURITY.bannerHeading,
    title,
    text: advice ? `${title}. ${advice}` : title,
    ...(advice ? { advice } : {}),
    url: firstUrl(facts, pageRoute(at.date, at.page)),
    coverage: pageRoute(at.date, at.page),
    source,
    date,
    basis: "published report",
    attention: true,
  };
}

const rowCells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());

function pageDrafts(date: string, page: string, section: DailySection, markdown: string): Draft[] {
  const drafts: Draft[] = [];
  let at: Place = { date, page, section, h2: "", h3: "" };
  let header: string[] | null = null;
  for (const line of markdown.split("\n")) {
    const heading = /^(##|###) (.+)$/.exec(line);
    const name = heading?.[2]?.trim() ?? "";
    if (heading) at = heading[1] === "##" ? { ...at, h2: name, h3: "" } : { ...at, h3: name };
    if (!line.startsWith("|")) header = null;
    if (heading || SKIPPED_SECTIONS.has(at.h2) || isUnconfirmed(line)) continue;
    let draft: Draft | null = null;
    if (line.startsWith("|")) {
      if (!header) header = rowCells(line);
      else if (!SEPARATOR_ROW.test(line)) draft = rowDraft(line, header, at);
    } else if (line.startsWith(`> ${SECURITY.bannerMarker}`)) {
      draft = bannerDraft(line, at);
    } else if (at.h3 && /^[-*] /.test(line)) {
      draft = bulletDraft(line, at);
    }
    if (draft) drafts.push(draft);
  }
  return drafts;
}

/** The URLs of the security claims no vendor, researcher or outlet backs, on any page. */
function unconfirmedUrls(markdowns: string[]): Set<string> {
  return new Set(
    markdowns
      .flatMap((md) => md.split("\n"))
      .filter(isUnconfirmed)
      .map((line) => firstUrl(line, "")),
  );
}

/** Each item once: an action joins the row it came from, and a banner line the story's row. */
function mergeDrafts(drafts: Draft[], date: string): Draft[] {
  const key = (d: Draft): string => `${d.url} ${d.title.toLowerCase()}`;
  const merged = new Map<string, Draft>();
  for (const d of drafts.filter((x) => !x.carried && x.section !== "attention"))
    if (!merged.has(key(d))) merged.set(key(d), d);
  for (const d of drafts.filter((x) => x.carried)) {
    const row = merged.get(key(d));
    if (row)
      merged.set(key(d), {
        ...row,
        due: d.due,
        attention: row.attention || d.attention,
        text: row.text.includes(d.text) ? row.text : cut(d.text + " " + row.text),
      });
    else if (d.due && isReminderDay(daysBetween(date, d.due))) merged.set(key(d), { ...d, reminder: true });
  }
  // Every page carries the banner: each of its lines counts once.
  const alerts = new Map(drafts.filter((x) => x.section === "attention").map((d) => [key(d), d]));
  for (const d of alerts.values()) {
    const row = [...merged].find(([, m]) => m.url === d.url);
    // The banner's title is checked against the source, the row's is the submitted one: on 2026-12-22
    // the two gave one event two figures.
    if (row)
      merged.set(row[0], {
        ...row[1],
        title: d.title,
        text: [row[1].text, d.advice].filter(Boolean).join(" "),
        attention: true,
      });
    else merged.set(key(d), d);
  }
  return [...merged.values()];
}

/** URLs of earlier editions, including calendar reminders. */
export const linkedUrls = (previous: string[]): Set<string> =>
  new Set(
    previous.flatMap((md) => md.split("\n").flatMap((line) => lineLinks(line).map((l) => linkTarget(l.url)))),
  );

/** A big story of the past week (`weekTalk`), with the section its topic belongs to. */
export interface DiscussedStory {
  title: string;
  url: string;
  date: string;
  section: DailySection;
}

function discussedDraft(s: DiscussedStory, date: string): Draft {
  const url = linkTarget(s.url);
  return {
    page: "",
    section: s.section,
    place: DAILY_EDITION.weekPlace,
    title: plainText(s.title),
    text: DAILY_EDITION.weekText,
    url,
    coverage: `#${date}`,
    source: reporterOf(url),
    date: s.date,
    basis: basisOf(SPOTTED.heading, url),
    attention: false,
  };
}

/**
 * The day's numbered entries, in page order (then the near actions an earlier day opened and the
 * week's most discussed stories no page shows today), without unconfirmed security claims and rows
 * with no summary.
 */
export function dailyEntries(
  date: string,
  pages: Record<string, string>,
  previous: string[],
  discussed: DiscussedStory[] = [],
): DailyEntry[] {
  const present = PAGE_SECTIONS.flatMap(([page, section]) => {
    const markdown = pages[page];
    return markdown ? [{ page, section, markdown }] : [];
  });
  const unconfirmed = unconfirmedUrls(present.map((p) => p.markdown));
  const drafts = present.flatMap(({ page, section, markdown }) =>
    pageDrafts(date, page, section, markdown).filter((d) => !unconfirmed.has(d.url)),
  );
  const today = mergeDrafts(drafts, date);
  const shownToday = new Set(today.map((d) => d.url));
  const merged = [
    ...today,
    ...discussed.map((s) => discussedDraft(s, date)).filter((d) => !shownToday.has(d.url)),
  ];
  // A date an edition only listed in its calendar has not been a story yet.
  const linked = linkedUrls(previous.map((md) => md.split(`\n## ${COMING_UP.heading}\n`)[0] ?? ""));
  // BigQuery's notes of one day share a URL: a link to one says nothing about the others.
  const urlCounts = new Map<string, number>();
  for (const { url } of merged) urlCounts.set(url, (urlCounts.get(url) ?? 0) + 1);

  // Count only eligible entries. Standing actions precede fresh news on the
  // page, but must not take its slots before we merge or discard them.
  const counts = new Map<string, number>();
  const entries: DailyEntry[] = [];
  for (const { carried, advice: _advice, ...entry } of merged) {
    const covered = linked.has(entry.url) && urlCounts.get(entry.url) === 1;
    if (carried && covered) continue;
    const count = (counts.get(entry.page) ?? 0) + 1;
    counts.set(entry.page, count);
    if (count <= MAX_ENTRIES_PER_PAGE) entries.push({ ...entry, id: entries.length + 1, covered });
  }
  for (const [page, count] of counts) {
    if (count > MAX_ENTRIES_PER_PAGE)
      console.warn(`  [daily] ${page}: ${count - MAX_ENTRIES_PER_PAGE} entries over the cap left out`);
  }
  return entries;
}
