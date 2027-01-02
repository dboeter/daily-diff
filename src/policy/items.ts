/**
 * Data & AI Policy fetching and state. Sources: the RSS feeds in config.yml
 * `policy.feeds`, and the registered sources with their own module (`policy/sources.ts`).
 * New items are scored by Jev (`policy/relevance.ts`). The state records which items
 * a run reported, so the daily report shows each item once, and a stage item
 * again when its stage moves. What a run observes (record-only stages, deadline
 * changes) is saved on every successful fetch; what it reports, only once the
 * report exists.
 */

import path from "node:path";
import { fetchRssFeed, recentNewsItems, type FeedItem } from "../core/rss.ts";
import type { Jurisdiction, PolicyConfig, PolicyFeed } from "../core/config.ts";
import { POLICY_SOURCES, type PolicySource } from "./sources.ts";
import { keywordHit, loadPolicyVerdicts, selectPolicyItems, type PolicyVerdicts } from "./relevance.ts";
import { sourceCounts, type AskJev } from "../core/jev.ts";
import { daysBefore } from "../core/date.ts";
import { warnStep } from "../core/llm.ts";
import { upcomingDeadlines } from "./deadlines.ts";
import { loadReportedState, nextDeadlines, type Deadline, type ReportedState } from "../core/report-state.ts";
import { collectNewItems, type NewItems } from "../core/new-items.ts";
import { numberRows, type Numbered } from "../reports/summarized-table.ts";
import { POLICY_REPORT } from "../core/strings.ts";
import type { AlsoLink, SameItem } from "../core/lines.ts";

export interface PolicyItem extends FeedItem {
  /** The feed's display name (config.yml policy.feeds). */
  source: string;
  /** From the feed (config.yml): whose policy the item is, and whether only Jev can judge it. */
  jurisdiction: Jurisdiction;
  jevOnly: boolean;
  /** From a news feed (`kind: news`): rendered in the News & commentary section, after the jurisdictions. */
  news?: boolean;
  /**
   * Where a legislative file stands, display text rendered by code (never the
   * model). Set by stage sources; an item with a stage is reported again when it moves.
   */
  stage?: string;
  /** ISO date of a deadline the item carries (a comment period's end). */
  deadline?: string;
  /**
   * A stage item recorded in the state without being scored or reported: a
   * source sets it for a stage that was already old when first seen, so a
   * newly watchlisted file does not open with stale news.
   */
  recordOnly?: boolean;
  /** Lines the same-event check dropped as repeats of this one, linked after it (`alsoText`). */
  also?: AlsoLink[];
}

/** The reported-items state plus the open deadlines of reported items. */
export interface PolicyState extends ReportedState {
  /** Item id → the open deadline of a reported item; dropped once passed (policy/deadlines.ts). */
  deadlines?: Record<string, Deadline>;
  /** Watched source name → the first day of its run of days with no fetched item (`nextZeroSince`). */
  zeroSince?: Record<string, string>;
  /**
   * A reported Commission item's normalized title (`commissionTitle`) → its id. The mailing gives an
   * item the site's node id only when its redirect resolves, which it never does on CI (the site
   * answers 403), so a mailed copy of a feed item has another id: its title tells it is that item.
   */
  titles?: Record<string, string>;
}

export interface PolicyData extends NewItems<
  Numbered<PolicyItem>,
  PolicyState,
  PolicyVerdicts,
  never,
  PolicyItem
> {
  /** The Coming up section's rows; shown only when there are items. */
  deadlines: Deadline[];
  /** config.yml `policy.reader_profile`, for the report prompts. */
  readerProfile: string;
  /** The Commission items left out as copies of an item reported or fetched under another id. */
  sameItems?: SameItem[];
  /** Per source, the items fetched; null for a source that failed. */
  counts?: Record<string, number | null>;
}

export const POLICY_STATE_FILE = path.join("digests", "policy-state.json");

/** Missing or malformed → null: every item in the age window counts as new, like a first run. */
export const loadPolicyState = (file = POLICY_STATE_FILE): PolicyState | null => loadReportedState(file);

/** The source name of the Commission's site feed and of its mailing's items (`commission-mail.ts`). */
const COMMISSION = "European Commission";

/** A title as the Commission copies are matched on: lowercased, letters and digits only. */
export const commissionTitle = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * The Commission items without a copy under another id: within the run, one item per title, the last
 * fetched kept (the site feed's, which follows the mailing); and each item the state reported under
 * another id by its title (`PolicyState.titles`) gets that id as its alias, so `newItems` sees it as
 * reported. On 2026-12-03 a consultation showed twice, from the feed and the mailing, and the
 * nudification ban, shown from the feed on 12-03, came back from the mailing on 12-04.
 */
export function withoutCommissionCopies(
  items: PolicyItem[],
  state: PolicyState | null,
  dateStr: string,
): { items: (PolicyItem & { aliases?: string[] })[]; sameItems: SameItem[] } {
  const sameItems: SameItem[] = [];
  const lastOfTitle = new Map<string, PolicyItem>();
  for (const i of items) if (i.source === COMMISSION) lastOfTitle.set(commissionTitle(i.title), i);
  const kept = items.filter((i) => {
    const last = i.source === COMMISSION ? lastOfTitle.get(commissionTitle(i.title)) : i;
    if (last === i) return true;
    sameItems.push({ id: i.id, kind: "policy_item", title: i.title, reason: `same title as ${last!.id}` });
    return false;
  });
  return {
    items: kept.map((i) => {
      const alias = i.source === COMMISSION ? state?.titles?.[commissionTitle(i.title)] : undefined;
      if (!alias || alias === i.id) return i;
      const day = state?.reported[alias];
      if (day !== undefined && day !== dateStr)
        sameItems.push({
          id: i.id,
          kind: "policy_item",
          title: i.title,
          reason: `reported as ${alias} on ${day}`,
        });
      return { ...i, aliases: [alias] };
    }),
    sameItems,
  };
}

/** The titles after a run reported `kept`: the earlier ones whose item the state still holds, and today's Commission items. */
function nextTitles(state: PolicyState | null, kept: PolicyItem[]): Record<string, string> {
  const titles = Object.fromEntries(
    Object.entries(state?.titles ?? {}).filter(([, id]) => state?.reported[id] !== undefined),
  );
  for (const i of kept) if (i.source === COMMISSION) titles[commissionTitle(i.title)] = i.id;
  return titles;
}

/** The `titles` field, left out while empty (a state without Commission items). */
const titlesField = (titles: Record<string, string>) => (Object.keys(titles).length ? { titles } : {});

/** A paid advertorial: Politico's link path, Rapporteur's title ("… [Partner Content]"). */
const SPONSORED_LINK_RE = /\/sponsored-content\//;
const SPONSORED_TITLE_RE = /\[(?:Partner|Promoted) Content\]/i;

/** Whether a feed's item goes to Jev: no advertorial, and from a `keywords` feed only what names a subject of the report. */
function worthJudging(item: FeedItem, feed: PolicyFeed): boolean {
  if (SPONSORED_LINK_RE.test(item.link) || SPONSORED_TITLE_RE.test(item.title)) return false;
  const description = [item.description, ...(item.categories ?? [])].join("; ");
  return !feed.keywords || keywordHit({ title: item.title, description });
}

/** Every source and feed in parallel; one entry per source, null when it failed. Also used by `scripts/jev-lab.ts`. */
export async function fetchPolicySources(
  config: PolicyConfig,
  now: Date,
  dateStr: string,
  state: PolicyState | null,
  sources: PolicySource[] = POLICY_SOURCES,
  /** Hears the length of the list a source filtered its items from (`PolicySourceContext.listed`). */
  onListed?: (source: string, count: number) => void,
): Promise<(PolicyItem[] | null)[]> {
  const fromSources = sources.map(async (source) => {
    try {
      const listed = (count: number) => onListed?.(source.name, count);
      const items = await source.fetch({ config, now, dateStr, state, listed });
      console.log(`  [policy] ${source.name}: ${items.length} items`);
      return items;
    } catch (err) {
      console.error(`  [policy] ${source.name} failed: ${err}`);
      return null;
    }
  });
  return Promise.all([
    ...fromSources,
    ...config.feeds.map(async (feed) => {
      try {
        // Politico's feeds carry paid advertorials under /sponsored-content/; on 2026-10-18 Jev kept one
        // ("How can Europe leverage laws to secure cloud sovereignty?") once it read the full text.
        const recent = recentNewsItems(await fetchRssFeed(feed.url), now);
        const items = recent.filter((i) => worthJudging(i, feed));
        console.log(
          `  [policy] ${feed.name}: ${recent.length} items within the news age limit` +
            (items.length < recent.length ? `, ${items.length} worth judging` : ""),
        );
        return items.map((i): PolicyItem => ({
          ...i,
          source: feed.name,
          jurisdiction: feed.jurisdiction,
          jevOnly: feed.jevOnly,
          news: feed.news,
        }));
      } catch (err) {
        console.error(`  [policy] ${feed.name} failed: ${err}`);
        return null;
      }
    }),
  ]);
}

/**
 * Days a primary source may go without a fetched item before the run warns. A week: the official
 * sources publish on weekdays, so a quiet weekend or a slow week alone does not warn.
 */
export const QUIET_SOURCE_WARN_DAYS = 7;

/**
 * Each watched source (a registered source, a feed without `kind: news`, a news feed whose fetch
 * failed) that fetched no item today keeps the first day of its quiet run; a source that fetched one
 * leaves the map, judged or not (a watchlist item already reported at its stage is not judged again).
 * A failed fetch (null) counts as quiet: a broken source is what the warning is for. A source that
 * kept no item of the entries it `listed` reached its site and is not quiet: Internetconsultatie
 * ("32 open consultations", "0 items") and Congress.gov warned daily from 2026-10-28 without being
 * broken. Same-day re-runs keep the date.
 */
export function nextZeroSince(
  prev: Record<string, string> | undefined,
  watched: string[],
  fetched: Record<string, number | null>,
  dateStr: string,
  listed: Record<string, number> = {},
): Record<string, string> {
  const quiet = (n: string) => !fetched[n] && !(fetched[n] === 0 && listed[n]);
  return Object.fromEntries(watched.filter(quiet).map((n) => [n, prev?.[n] ?? dateStr]));
}

/** The sources quiet for QUIET_SOURCE_WARN_DAYS days or more, today included. */
export function quietSources(zeroSince: Record<string, string>, dateStr: string): [string, string][] {
  const from = daysBefore(dateStr, QUIET_SOURCE_WARN_DAYS - 1);
  return Object.entries(zeroSince).filter(([, since]) => since <= from);
}

export async function fetchPolicyData(
  config: PolicyConfig,
  now: Date,
  dateStr: string,
  state = loadPolicyState(),
  jev: { apiKey?: string; cache: PolicyVerdicts | null; ask?: AskJev } = {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadPolicyVerdicts(),
  },
  sources: PolicySource[] = POLICY_SOURCES,
): Promise<PolicyData> {
  // Per source name: items fetched (null: failed), and the source each item came from. Item `source`
  // fields differ from the registry names ("Commission mail" fetches "European Commission" items).
  const names = [...sources.map((s) => s.name), ...config.feeds.map((f) => f.name)];
  const primary = [...sources.map((s) => s.name), ...config.feeds.filter((f) => !f.news).map((f) => f.name)];
  const newsFeeds = config.feeds.filter((f) => f.news).map((f) => f.name);
  let fetched: Record<string, number | null> = {};
  const listed: Record<string, number> = {};
  const originOf = new Map<string, string>();
  let zeroSince = state?.zeroSince;
  let sameItems: SameItem[] = [];
  const data = await collectNewItems({
    tag: "policy",
    state,
    dateStr,
    fetch: async () => {
      const results = await fetchPolicySources(config, now, dateStr, state, sources, (name, count) => {
        listed[name] = count;
      });
      fetched = Object.fromEntries(names.map((n, i) => [n, results[i]?.length ?? null]));
      // Last copy wins, as in byId below.
      results.forEach((r, i) => r?.forEach((item) => originOf.set(item.id, names[i]!)));
      // One row per id: the Commission mailing repeats items of the Commission's RSS feed, under its guid.
      // The last copy wins: feeds come after sources, so the RSS item (its own pubDate) is the one shown.
      const byId = new Map(results.flatMap((r) => r ?? []).map((i) => [i.id, i] as const));
      const unique = withoutCommissionCopies([...byId.values()], state, dateStr);
      sameItems = unique.sameItems;
      for (const s of sameItems) console.log(`  [policy] ${s.title}: ${s.reason}, left out`);
      return { items: unique.items, fetchSuccess: results.some((r) => r !== null) };
    },
    // A source sets `recordOnly` itself (staleOnFirstSight): Have your say, for one, keeps an open
    // initiative whose stage started long ago. A Commission copy carries its reported id as `aliases`.
    stateItem: (i: PolicyItem & { aliases?: string[] }) => i,
    select: async (candidates) => {
      console.log(`  [policy] ${POLICY_REPORT.newItems(candidates.length)}`);
      const judged = candidates.map((c) => originOf.get(c.id) ?? c.source);
      // A news feed may have a quiet week, so it counts only while its fetch fails: Politico Europe answered
      // HTTP 403 from 2026-12-24 on and nothing said so.
      const watched = [...primary, ...newsFeeds.filter((n) => fetched[n] === null)];
      zeroSince = nextZeroSince(state?.zeroSince, watched, fetched, dateStr, listed);
      for (const [name, since] of quietSources(zeroSince, dateStr)) {
        warnStep(`[policy] WARN ${name}: no item fetched since ${since}; check whether the source is broken`);
      }
      const selection = await selectPolicyItems(candidates, {
        readerProfile: config.readerProfile,
        watchlist: config.watchlist,
        sources: sourceCounts(fetched, judged),
        dateStr,
        ...jev,
      });
      // selectPolicyItems returns report order, so the row numbers run on down the page; the table
      // and the summaries prompt both read each row's own number.
      return { ...selection, items: numberRows(selection.items) };
    },
    extend: (kept, fetchedItems): Pick<PolicyState, "deadlines" | "zeroSince" | "titles"> => ({
      deadlines: nextDeadlines(state?.deadlines, kept, fetchedItems, dateStr),
      ...(zeroSince ? { zeroSince } : {}),
      ...titlesField(nextTitles(state, kept)),
    }),
  });
  return {
    ...data,
    deadlines: upcomingDeadlines(data.nextState.deadlines ?? {}, config.calendar, dateStr),
    readerProfile: config.readerProfile,
    sameItems,
    counts: fetched,
  };
}
