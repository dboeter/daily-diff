/**
 * The data report's vendor release-notes feeds (config.yml `data.feeds`):
 * RSS 2.0 through src/core/rss.ts, Snowflake and BigQuery through their own
 * modules. A failing feed is logged and skipped.
 */

import type { DataConfig, DataFeed, Vendor } from "../core/config.ts";
import { fetchRssFeed, vendorText } from "../core/rss.ts";
import { fetchBehaviorChangeBundles, fetchSnowflakeReleases } from "./snowflake.ts";
import { fetchBigQueryNotes, STAGE_MARKER } from "./bigquery.ts";
import path from "node:path";
import {
  loadReportedState,
  markStaleOnFirstSight,
  nextDeadlines,
  type Deadline,
  type ReportedState,
  type StateItem,
  newItems,
} from "../core/report-state.ts";
import { collectNewItems, type NewItems } from "../core/new-items.ts";
import type { Numbered } from "../reports/summarized-table.ts";
import { loadDataVerdicts, selectVendorItems, type DataVerdicts, type KeptVendorItem } from "./relevance.ts";
import type { AskJev } from "../core/jev.ts";
import type { RepoConfig } from "../core/github.ts";
import { agentMatcher } from "../reports/project-news.ts";
import { daysBefore, toUtcDateStr } from "../core/date.ts";
import type { AlsoLink, SameItem } from "../core/lines.ts";

export interface VendorItem {
  /** Stable per note: the guid, or the parser's own key. */
  id: string;
  vendor: Vendor;
  /** The feed's display name (config `name`). */
  source: string;
  title: string;
  link: string;
  /**
   * YYYY-MM-DD; may lie ahead of the run (Databricks dates a note by its
   * release). "" for a behavior-change bundle whose status gives no full date.
   */
  date: string;
  /** Plain text (vendorText): its section headings first, truncated to VENDOR_DESCRIPTION_MAX_CHARS. */
  description: string;
  /** A behavior-change bundle's status. */
  stage?: string;
  categories?: string[];
  /** A bundle first seen at an old stage: its stage is recorded, not reported (staleOnFirstSight). */
  recordOnly?: boolean;
  /** A behavior-change bundle's planned next status change, when its window has a full date (ISO). */
  endDate?: string;
  /** From a feed with `stable_id`: the state keys it on `id`. */
  stableId?: true;
  /** Earlier titles the state may key the note under (title + date): a BigQuery note's before 2026-10-28. */
  formerTitles?: string[];
  /** Lines the same-event check dropped as repeats of this one, linked after it (`alsoText`). */
  also?: AlsoLink[];
}

/** An item as a parser returns it, before the feed's vendor and name are added. */
export type VendorNote = Omit<VendorItem, "vendor" | "source" | "stableId">;

async function fetchRssNotes(feed: DataFeed): Promise<VendorNote[]> {
  const items = await fetchRssFeed(feed.url, vendorText);
  const wanted = feed.categories;
  return items
    .filter((i) => !wanted || i.categories?.some((c) => wanted.includes(c)))
    .map((i) => ({
      id: i.id,
      title: i.title,
      link: i.link,
      // pubDate is a UTC date (Databricks: 00:00:00 GMT), so the ISO date part is the day.
      date: i.published.slice(0, 10),
      description: i.description,
      ...(i.categories ? { categories: i.categories } : {}),
    }));
}

const PARSERS: Record<DataFeed["parser"], (feed: DataFeed) => Promise<VendorNote[]>> = {
  rss: fetchRssNotes,
  snowflake: (f) => fetchSnowflakeReleases(f.url),
  "snowflake-bcr": (f) => fetchBehaviorChangeBundles(f.url),
  bigquery: (f) => fetchBigQueryNotes(f.url),
};

/** Lowercased, whitespace-collapsed title + date. */
const dedupeKey = (i: VendorItem): string => `${i.title.toLowerCase().replace(/\s+/g, " ").trim()}|${i.date}`;

/**
 * Every configured feed's items, fetched in parallel. Deduped within the run on
 * title + date: Databricks lists a note on its topic page and on the monthly
 * product page, under two guids; the first one listed is kept. `now` is unused:
 * the age limit is applied by fetchVendorData (`recentVendorItems`), on the UTC date.
 */
export async function fetchVendorFeeds(
  config: DataConfig,
  _now: Date,
): Promise<{ items: VendorItem[]; fetchSuccess: boolean; counts: Record<string, number | null> }> {
  const results = await Promise.allSettled(config.feeds.map((f) => PARSERS[f.parser](f)));
  const seen = new Set<string>();
  const items = results.flatMap((r, i) => {
    const feed = config.feeds[i]!;
    if (r.status === "rejected") {
      console.log(`  [data] ${feed.name} failed: ${r.reason instanceof Error ? r.reason.message : r.reason}`);
      return [];
    }
    console.log(`  [data] ${feed.name}: ${r.value.length} items`);
    return r.value
      .map((n): VendorItem => ({
        ...n,
        vendor: feed.vendor,
        source: feed.name,
        ...(feed.stableId ? { stableId: true as const } : {}),
      }))
      .filter((item) => {
        const key = dedupeKey(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });
  const counts = Object.fromEntries(
    results.map((r, i) => [config.feeds[i]!.name, r.status === "fulfilled" ? r.value.length : null]),
  );
  return { items, fetchSuccess: results.some((r) => r.status === "fulfilled"), counts };
}

// ---------------------------------------------------------------------------
// State: which vendor items a run reported (report-state.ts, shared with AI Policy)
// ---------------------------------------------------------------------------

/** An open end date of a reported deprecation: the Action required table's row. */
export interface VendorAction extends Deadline {
  /** The row summary of the day it was reported ("what to do"); set by buildDataReport. */
  summary?: string;
  /** UTC date of the published report that first named it to the Highlights call as urgent (`urgentActions`). */
  urgentNamed?: string;
}

/**
 * `next` with `urgentNamed` dropped from each action whose end date moved since `saved`: the naming
 * was for the old date, so a deadline pushed out past URGENT_ACTION_DAYS is named again when the new
 * date comes within them.
 */
export function withMovedUnnamed(
  saved: Record<string, VendorAction> | undefined,
  next: Record<string, VendorAction>,
): Record<string, VendorAction> {
  return Object.fromEntries(
    Object.entries(next).map(([id, a]) => {
      const before = saved?.[id];
      if (!before || before.date === a.date || a.urgentNamed === undefined) return [id, a];
      const { urgentNamed: _named, ...rest } = a;
      return [id, rest];
    }),
  );
}

/**
 * Note key (`stateId`) or bundle id → UTC date first reported; `stages`: behavior-change bundle id → its last reported stageKey;
 * `actions`: item id → the open end date of a reported deprecation, until it passes.
 */
export interface DataState extends ReportedState {
  actions?: Record<string, VendorAction>;
}

export const DATA_STATE_FILE = path.join("digests", "data-state.json");

/**
 * Applied on every run, not only the first: the Azure Databricks feed carries
 * ~1,300 items of history, and an id the state pruned after 30 days would
 * otherwise come back.
 */
const VENDOR_MAX_AGE_DAYS = 7;

/** Missing or malformed → null, a first run. */
export const loadDataState = (file = DATA_STATE_FILE): DataState | null => loadReportedState(file);

/**
 * The state's StateItem: it dates an item by `published`. A note is keyed
 * on dedupeKey, not its id: Databricks lists a note under two guids and the run
 * keeps whichever comes first. A `stable_id` feed's note (Fabric, Azure
 * updates) and a bundle keep their id: an edited date or title, or a bundle's
 * stage, is what moves. Such a note's title + date key, saved before
 * 2026-10-22, is its alias, as is the title + date key of each `formerTitles`.
 */
const stateId = (i: VendorItem): string => (i.stage === undefined && !i.stableId ? dedupeKey(i) : i.id);
export const asStateItem = (i: VendorItem): StateItem => {
  const aliases = [
    ...(i.stableId && i.stage === undefined ? [dedupeKey(i)] : []),
    ...(i.formerTitles ?? []).map((title) => dedupeKey({ ...i, title })),
  ];
  return { id: stateId(i), published: i.date, stage: i.stage, ...(aliases.length ? { aliases } : {}) };
};

/** A note announcing a change ahead: Databricks' "What's coming" page. */
const COMING_SOON_RE = /\b(?:will soon be|coming soon)\b/i;
/** A title's status phrase and what follows it, so a coming-soon note and its GA note share a stem. */
const STATUS_RE = new RegExp(
  String.raw`\s+(?:will soon be|will be|is now|are now|is generally|are generally|is available|are available|now available|(?:is|are) in (?:public )?preview)\b.*$|\s*${STAGE_MARKER}\s*$`,
  "i",
);
/**
 * A scope after the status words ("for workspaces with …", "in Azure Government", "on AWS"), kept in
 * the stem: "X will soon be available by default for workspaces with the compliance security
 * profile" must not match every later note on X. A stage ("in Public Preview") is no scope.
 */
const SCOPE_RE = /\s(?:for|in|on)\s(?!(?:public |private )?preview\b|beta\b)\S.*$/i;
const titleStem = (title: string): string => {
  const t = title.toLowerCase().replace(/\s+/g, " ").trim();
  const status = STATUS_RE.exec(t)?.[0] ?? "";
  // Only a scope the status strip cut off: one before the status words is still in the stem.
  const scope = (SCOPE_RE.exec(status)?.[0] ?? "").replace(/[\s.…]+$/, "");
  return `${t.replace(STATUS_RE, "").trim()}${scope}`;
};

/**
 * Notes that ship what a coming-soon note, reported on an earlier day, announced
 * ("… will soon be available by default …" → "… are generally available"):
 * the reader already has it. Matched on the title stem, read from the state's
 * title + date keys; a note dated before its coming-soon note is not its shipping. Same-day pairs
 * stay, for the prose call to mention once.
 * Checked on the 2026-10-12..21 state: it pairs only the Databricks Apps
 * package repositories, Genie file upload and feature views notes.
 */
export function shippedComingSoon(
  items: VendorItem[],
  state: DataState | null,
  dateStr: string,
): Set<VendorItem> {
  // Stem → the earliest date of a coming-soon note with it.
  const announced = new Map<string, string>();
  for (const [key, day] of Object.entries(state?.reported ?? {})) {
    if (day >= dateStr || !COMING_SOON_RE.test(key)) continue;
    const cut = key.lastIndexOf("|");
    const stem = titleStem(key.slice(0, cut));
    const date = key.slice(cut + 1);
    const prev = announced.get(stem);
    if (prev === undefined || date < prev) announced.set(stem, date);
  }
  return new Set(
    items.filter((i) => {
      if (i.stage !== undefined || COMING_SOON_RE.test(i.title)) return false;
      const since = announced.get(titleStem(i.title));
      return since !== undefined && i.date >= since;
    }),
  );
}

/**
 * The age limit. A date ahead of the run is valid (Databricks dates a note by
 * its release); bundles skip the limit (their date may be "").
 */
export function recentVendorItems(items: VendorItem[], dateStr: string): VendorItem[] {
  const cutoff = daysBefore(dateStr, VENDOR_MAX_AGE_DAYS);
  return items.filter((i) => i.stage !== undefined || i.date >= cutoff);
}

/** Words a title share is counted on: lowercased, letters, digits and dots, no filler word. */
const TITLE_FILLER = new Set([
  "a",
  "an",
  "the",
  "of",
  "is",
  "are",
  "and",
  "as",
  "for",
  "by",
  "to",
  "in",
  "on",
  "with",
]);
const titleWords = (title: string): Set<string> =>
  new Set(
    (title.toLowerCase().match(/[a-z0-9][a-z0-9.]*/g) ?? [])
      .map((w) => w.replace(/\.+$/, ""))
      .filter((w) => w && !TITLE_FILLER.has(w)),
  );

/** Share of the shorter title's words the other has, at or above which two notes of one date are one note. */
const REWORDED_TITLE_SHARE = 0.8;
/** Shared words a reworded note needs at least: two short titles share a word by chance. */
const REWORDED_MIN_WORDS = 4;
/** A count, version or quantifier, in words or digits: two titles that differ in one say different things. */
const NUMBER_WORD =
  /\d|^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|first|second|third|all|no|new)$/;

/**
 * Notes reworded since an earlier day reported them: a note keyed on title + date (no stage, no
 * stable id) that the state does not hold, dated as a reported note whose title it shares most words
 * with (REWORDED_TITLE_SHARE of the shorter) and no other count or version (`NUMBER_WORD`), gets
 * that title in `formerTitles`, so its state key's alias is the reported one; a reworded note that
 * changes a number is left to the same-event check, which reads both. A coming-soon note and a note without those words are never one note:
 * the GA note that follows is news. The state keys hold no vendor, so the date and the words decide.
 * On 2026-11-26 BigQuery's TabFM note of 11-24 came back as new, "is the default model used by"
 * reworded to "as the default model for".
 */
export function withRewordedTitles(
  items: VendorItem[],
  state: DataState | null,
  dateStr: string,
): { items: VendorItem[]; sameItems: SameItem[] } {
  const reported = Object.entries(state?.reported ?? {}).flatMap(([key, day]) => {
    const cut = key.lastIndexOf("|");
    return day !== dateStr && cut > 0 ? [{ title: key.slice(0, cut), date: key.slice(cut + 1), day }] : [];
  });
  const sameItems: SameItem[] = [];
  const out = items.map((i) => {
    if (i.stage !== undefined || i.stableId || !newItems([asStateItem(i)], state, dateStr).length) return i;
    const own = titleWords(i.title);
    const match = reported.find((r) => {
      if (r.date !== i.date || COMING_SOON_RE.test(r.title) !== COMING_SOON_RE.test(i.title)) return false;
      const other = titleWords(r.title);
      const shared = [...own].filter((w) => other.has(w)).length;
      // "four additional regions" then "five additional regions" (Lakebase, 11-23 and 11-26) is an update.
      const changed = [...own, ...other].filter((w) => !(own.has(w) && other.has(w)));
      return (
        shared >= REWORDED_MIN_WORDS &&
        shared >= REWORDED_TITLE_SHARE * Math.min(own.size, other.size) &&
        !changed.some((w) => NUMBER_WORD.test(w))
      );
    });
    if (!match) return i;
    sameItems.push({
      id: i.id,
      kind: "vendor_note",
      title: i.title,
      reason: `reworded note "${match.title}", reported on ${match.day}`,
    });
    return { ...i, formerTitles: [...(i.formerTitles ?? []), match.title] };
  });
  return { items: out, sameItems };
}

/** The kept items in report order, and the over-cap ones by relevance (selectVendorItems). */
export type VendorData = NewItems<
  Numbered<KeptVendorItem>,
  DataState,
  DataVerdicts,
  KeptVendorItem,
  VendorItem
> & {
  /** The notes left out as rewordings of a reported note (`withRewordedTitles`). */
  sameItems?: SameItem[];
};

/** Fetch every feed, keep the new items, and let Jev (or the keyword rules) select them. Never throws. */
export async function fetchVendorData(
  config: DataConfig,
  now: Date,
  {
    state = loadDataState(),
    jev = { apiKey: process.env["TYPESAFE_API_KEY"], cache: loadDataVerdicts() },
    trackedProjects = [],
    dateStr = toUtcDateStr(now),
  }: {
    /** null: a first run. Default: `digests/data-state.json`. */
    state?: DataState | null;
    jev?: { apiKey?: string; cache: DataVerdicts | null; ask?: AskJev };
    /** The Tracked data projects: an item naming one is kept on a weaker real-change answer. */
    trackedProjects?: RepoConfig[];
    /** The run's date; on a replay the recording's, which can differ from `now`'s UTC date. */
    dateStr?: string;
  } = {},
): Promise<VendorData> {
  const matchers = trackedProjects.map(agentMatcher);
  const tracked = (i: VendorItem) => matchers.some((re) => re.test(`${i.title} ${i.description}`));
  let counts: Record<string, number | null> = {};
  let sameItems: SameItem[] = [];
  const data: VendorData = await collectNewItems({
    tag: "data",
    state,
    dateStr,
    fetch: async () => {
      const fetched = await fetchVendorFeeds(config, now);
      const { items, fetchSuccess } = fetched;
      counts = fetched.counts;
      const shipped = shippedComingSoon(items, state, dateStr);
      // Counted after the age and reported filters: only notes that would otherwise have shown.
      const skipped = newItems(
        recentVendorItems([...shipped], dateStr).map(asStateItem),
        state,
        dateStr,
      ).length;
      if (skipped) console.log(`  [data] ${skipped} notes ship a reported coming-soon note, skipped`);
      const reworded = withRewordedTitles(
        recentVendorItems(
          items.filter((i) => !shipped.has(i)),
          dateStr,
        ),
        state,
        dateStr,
      );
      sameItems = reworded.sameItems;
      for (const s of sameItems) console.log(`  [data] ${s.title}: ${s.reason}, left out`);
      return {
        // A bundle first seen at a stage over 30 days old (or with no full date) is recorded without
        // reporting, as AI Policy does: a first run must not open with months-old bundles.
        items: reworded.items.map((i) =>
          i.stage !== undefined ? markStaleOnFirstSight({ state, dateStr }, i, i.date) : i,
        ),
        fetchSuccess,
      };
    },
    stateItem: asStateItem,
    // Only bundles as `fetched`: a note's end date is Jev's (set on kept items), so a refetched note
    // would wipe its saved date; a bundle's is parsed from the page, so each fetch is current.
    // A bundle the state knows is not new while its stage holds, so its date (a plan that gained a
    // day, a reschedule) comes from the fetch.
    extend: (kept, fetched) => {
      const bundles = fetched.filter((i) => i.stage !== undefined);
      const known = bundles.filter((i) => i.endDate && state?.stages?.[i.id] !== undefined);
      return {
        actions: withMovedUnnamed(
          state?.actions,
          nextDeadlines(
            state?.actions,
            [...known, ...kept.filter((i) => i.endDate)].map((i) => ({ ...i, deadline: i.endDate })),
            bundles.map((i) => ({ ...i, deadline: i.endDate })),
            dateStr,
          ) as Record<string, VendorAction>,
        ),
      };
    },
    select: async (candidates) => {
      console.log(`  [data] ${candidates.length} new vendor items`);
      const selection = await selectVendorItems(candidates, { ...jev, dateStr, fetched: counts, tracked });
      // An over-cap coming-soon note stays unreported: marked reported, it would make
      // shippedComingSoon skip its GA note, which the reader would then never see.
      return { ...selection, alsoNew: selection.alsoNew?.filter((i) => !COMING_SOON_RE.test(i.title)) };
    },
  });
  return { ...data, sameItems };
}
