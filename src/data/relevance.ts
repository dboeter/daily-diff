/**
 * The data report's vendor relevance: Jev answers four questions per new
 * vendor item, code weighs them into keep/drop and an order (the Data & AI Policy
 * pattern, `policy/relevance.ts`), and the answers are cached per item id in
 * `digests/data-verdicts.json` so an item is asked once. Without Jev, keyword
 * rules decide. Behavior-change bundles skip Jev: always kept, as deprecations.
 */

import { inDayWindow } from "../core/date.ts";
import path from "node:path";
import {
  droppedFor,
  judgeItems,
  LOW_CONFIDENCE,
  loadItemsFile,
  renderedAt,
  sourceCounts,
  type AskJev,
  type VerdictCache,
} from "../core/jev.ts";
import type { VendorItem } from "./vendors.ts";
import { numberRows, type Numbered } from "../reports/summarized-table.ts";
import { VENDOR_SECTIONS, vendorSection, type VendorSection } from "../core/config.ts";
import type { Selection } from "../core/new-items.ts";

/** `state` is `{ title, description, source }`. */
const QUESTIONS = {
  real_change: {
    type: "noul",
    instructions:
      "Does the item from `source`, described by `title` and `description`, announce a change to a data platform or service?",
    criteria: {
      true: {
        what: "A product change: a release, general availability, a preview, a deprecation or retirement, a behavior change",
        examples: [
          "a feature now generally available",
          "a new runtime version",
          "a feature in public preview",
          "a service scheduled for retirement",
        ],
      },
      false: {
        what: "Marketing, an event recap, a customer story, a community post or an opinion piece",
        examples: ["a conference roundup", "a customer success story", "a community spotlight", "a webinar"],
      },
    },
  },
  deprecation: {
    type: "noul",
    instructions: "Does the item in `title` and `description` announce something going away or breaking?",
    criteria: {
      true: {
        what: "A deprecation, retirement, end of support or a breaking change",
        examples: [
          "a model scheduled for retirement",
          "an API version reaching end of support",
          "a default behavior that changes",
        ],
      },
      false: {
        what: "A new feature, an improvement, a fix or anything else",
        examples: [
          "a new connector",
          "a performance improvement",
          "a region rollout",
          "a product rename or documentation move without a change in behavior or a required migration",
        ],
      },
    },
  },
  ai_in_data: {
    type: "noul",
    instructions: "Is the item in `title` and `description` about AI in data work?",
    criteria: {
      true: {
        what: "AI or LLM features in a data platform, or AI tooling for data work",
        examples: [
          "an LLM function in SQL",
          "a text-to-SQL assistant",
          "an agent framework on the warehouse",
        ],
      },
      false: {
        what: "Data platform changes without an AI angle",
        examples: ["a storage format change", "a new SQL function", "a networking feature"],
      },
    },
  },
  significance: {
    type: "score",
    instructions:
      "How significant is the item in `title` and `description` for a data engineer at a consultancy whose clients use Databricks, Snowflake, Azure, AWS and GCP?",
    criteria: [
      {
        what: "Minor: niche, or little changes for client projects",
        examples: ["a region rollout", "a new model on a model gateway", "a documentation update"],
      },
      {
        what: "Notable: data engineers should know about it",
        examples: ["a new feature in preview", "a connector update", "a new SQL capability"],
      },
      {
        what: "Major: changes how client platforms are built or run",
        examples: [
          "a core feature generally available",
          "a retirement that forces a migration",
          "a pricing or default change",
        ],
      },
    ],
  },
};

export interface DataAnswers {
  real_change: { noul: number };
  /** Asked only when the text has dates (`dateCandidates`): an ISO candidate, or "none". */
  end_date?: { choice: string };
  deprecation: { noul: number };
  /** Not weighed: flags an item as AI in data work (`aiInData`, the 🤖 marker). */
  ai_in_data: { noul: number };
  /** Probability-weighted level, 0–2, and how sure Jev is of it. */
  significance: { score: number; confidence?: number };
}

// ---------------------------------------------------------------------------
// End dates (the Action required table)
// ---------------------------------------------------------------------------

const MONTH_NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?`;
/**
 * The date formats on the vendor feeds: "November 19, 2026" and "Nov. 19, 2026"
 * (Databricks, Snowflake), "6 December 2026", ISO, and "11/6/2026", which the
 * Fabric blog writes month first.
 */
const DATE_RE = new RegExp(
  String.raw`\b(${MONTH}) (\d{1,2}),? (\d{4})\b|\b(\d{1,2}) (${MONTH}) (\d{4})\b|\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})/(\d{1,2})/(\d{4})\b`,
  "g",
);

/**
 * Every date in `text`, once per day (the first spelling wins), in text order.
 * A regex over-finds (a release date, a preview date); Jev picks which one, if
 * any, is the end date: the pattern of TypeSafe's pre-parsed value extraction.
 */
export function dateCandidates(text: string): { iso: string; text: string }[] {
  const pad = (n: string | number) => String(n).padStart(2, "0");
  const month = (name: string) => MONTH_NAMES.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  const seen = new Map<string, string>();
  for (const m of text.matchAll(DATE_RE)) {
    const [y, mo, d] = m[1]
      ? [m[3]!, month(m[1]), m[2]!]
      : m[5]
        ? [m[6]!, month(m[5]), m[4]!]
        : m[7]
          ? [m[7], m[8]!, m[9]!]
          : [m[12]!, m[10]!, m[11]!];
    const iso = `${y}-${pad(mo)}-${pad(d)}`;
    if (Number(mo) >= 1 && Number(mo) <= 12 && Number(d) >= 1 && Number(d) <= 31 && !seen.has(iso)) {
      seen.set(iso, m[0]);
    }
  }
  return [...seen].map(([iso, t]) => ({ iso, text: t }));
}

/** The end-date question over the text's dates; the options are the ISO dates, as Jev returns the key. */
function endDateQuestion(dates: { iso: string; text: string }[]): object {
  return {
    type: "choice",
    instructions:
      "Which date in `title` and `description` is the deadline of something going away or breaking: when it is retired, stops being supported or changes, so users must act before it?",
    criteria: {
      ...Object.fromEntries(dates.map((d) => [d.iso, `The date written "${d.text}"`])),
      none: "None of these dates is such a deadline (a release, preview or publication date), or nothing is going away",
    },
  };
}

/** Summing to 1. A real change and significance carry the order; a deprecation adds a little on top. */
const DATA_WEIGHTS = { real_change: 0.4, significance: 0.4, deprecation: 0.2 };
const MAX_LEVEL = 2;
/** Keep: a real change at this noul or more (the gate that drops marketing and event recaps). */
const REAL_CHANGE_MIN = 0.5;
/** A sure real change (0.4) needs some significance or a deprecation on top: a niche note drops. */
const KEEP_MIN_RELEVANCE = 0.5;
/** A deprecation at this noul or more, if a real change, is always kept: consultants warn clients early. */
const DEPRECATION_MIN = 0.5;
/** How far under KEEP_MIN_RELEVANCE a section's best item may be when the section has no kept item. */
const NEAR_CUT_MARGIN = 0.05;
/**
 * A significance score this high counts as "Notable" (level 1): a kept item under it, or not confidently
 * at it, is `minor`. Under 1, since a score is an expectation: on 2026-11-01 a Snowflake note at 0.99
 * (confidence 0.96) counted as minor.
 */
const NOTABLE_MIN = 0.9;

/** The level an unknown significance (under LOW_CONFIDENCE) counts as in relevance: "Notable", the middle. */
const UNKNOWN_LEVEL = 1;
/**
 * A real change this likely is enough for an item that is about a Tracked project or confidently
 * "Notable": on 2026-10-26 Snowflake's "Recompact Iceberg table data" (real change 0.46) was dropped.
 */
const REAL_CHANGE_EXEMPT_MIN = 0.4;

const unsure = (a: Pick<DataAnswers, "significance">): boolean =>
  a.significance.confidence !== undefined && a.significance.confidence < LOW_CONFIDENCE;

/**
 * The significance level relevance uses: Jev's score, or UNKNOWN_LEVEL when Jev is unsure.
 * On 2026-10-26 the Fabric FNTK item (0.53 at confidence 0.30) fell 0.01 under the cut on it.
 */
export function significanceLevel(a: Pick<DataAnswers, "significance">): number {
  return unsure(a) ? UNKNOWN_LEVEL : a.significance.score;
}

/**
 * Significance known to be "Notable" or more. An unknown one does not count: it neither exempts an
 * item from the relevance bar nor makes it a Highlight (on 2026-10-26, "Custom error messages for
 * feature policy rules", 0.52 at confidence 0.25).
 */
const confidentlyNotable = (a: Pick<DataAnswers, "significance">): boolean =>
  !unsure(a) && a.significance.score >= NOTABLE_MIN;

/**
 * Weighted relevance in 0–1, the keep decision and the deprecation flag. An item about a Tracked
 * data project (`tracked`) or confidently "Notable" is kept on a real change of REAL_CHANGE_EXEMPT_MIN.
 * Throws on an unexpected answer shape.
 */
export function dataRelevance(
  a: DataAnswers,
  tracked = false,
): { relevance: number; keep: boolean; deprecation: boolean } {
  const level = significanceLevel(a);
  const relevance =
    DATA_WEIGHTS.real_change * a.real_change?.noul +
    (DATA_WEIGHTS.significance * level) / MAX_LEVEL +
    DATA_WEIGHTS.deprecation * a.deprecation?.noul;
  // A NaN would sort arbitrarily yet count as a success (see relevanceOf in arxiv.ts).
  if (!Number.isFinite(relevance)) throw new Error(`Unexpected Jev answers: ${JSON.stringify(a)}`);
  const real = a.real_change.noul >= REAL_CHANGE_MIN;
  const deprecation = real && a.deprecation.noul >= DEPRECATION_MIN;
  const exempt = (tracked || confidentlyNotable(a)) && a.real_change.noul >= REAL_CHANGE_EXEMPT_MIN;
  return { relevance, keep: deprecation || (real && relevance >= KEEP_MIN_RELEVANCE) || exempt, deprecation };
}

// "X is now Y" can be a new name. Limit this exception to proper names with
// a repeated noun so "X is now unavailable" cannot suppress a retirement.
function renameOnly(item: VendorItem): boolean {
  const match = /^(.+) is now (.+)$/.exec(item.title);
  const oldName = match?.[1],
    newName = match?.[2];
  const sharedName =
    oldName &&
    newName &&
    oldName.split(" ").some((word) => /^[A-Z][a-z]+$/.test(word) && newName.split(" ").includes(word));
  if (!sharedName && !/\brenamed? (?:to|as)\b/i.test(item.title)) return false;
  const text = item.title + " " + item.description;
  return (
    !item.endDate &&
    !item.categories?.includes(RETIREMENTS_CATEGORY) &&
    !DEPRECATION_RE.test(text) &&
    !/\b(?:migrat\w*|must|remov\w*|replac\w*|no longer|stop\w*|will|require\w*|disabled|unavailable|unsupported|default)\b/i.test(
      text,
    )
  );
}

/**
 * Keyword fallback. GA and AI are matched case-sensitively as whole words,
 * so "ga" and "ai" inside other words do not count.
 */
const DEPRECATION_RE = /deprecat|retir|breaking|end of support|end-of-life|sunset|behaviou?r change/i;
// "now support(s)": AWS What's New's usual phrasing for a feature.
const FEATURE_RE = /generally available|preview|now available|now supports?\b|introduc|release/i;
const GA_RE = /\bGA\b/;
const AI_ACRONYM_RE = /\bAI\b/;
const AI_RE = /\bLLM|\bagent|cortex|genie|copilot|\bmodel/i;
/** AI in data work (🤖): Jev's `ai_in_data` at this noul or more. */
const AI_IN_DATA_MIN = 0.5;
/** Without a Jev answer, an item is AI in data work when it names an AI term (bundles included). */
const aiKeywordHit = (text: string): boolean => AI_ACRONYM_RE.test(text) || AI_RE.test(text);
/** Azure updates' status category for retirements. */
const RETIREMENTS_CATEGORY = "Retirements";

/** The fallback's verdict: kept or not, and as a deprecation. */
export function keywordVerdict(i: Pick<VendorItem, "title" | "description" | "categories">): {
  keep: boolean;
  deprecation: boolean;
} {
  const text = `${i.title} ${i.description}`;
  if (DEPRECATION_RE.test(text) || i.categories?.includes(RETIREMENTS_CATEGORY)) {
    return { keep: true, deprecation: true };
  }
  return { keep: FEATURE_RE.test(text) || GA_RE.test(text) || aiKeywordHit(text), deprecation: false };
}

/**
 * Vendor items in the report at most. The 2026-10-17 spike counted ~11 raw
 * items on a typical day and ~45 on a busy one: 12 covers a typical day in
 * full, and Jev's order trims a busy one.
 */
export const MAX_VENDOR_ITEMS = 12;

// ---------------------------------------------------------------------------
// Verdict cache
// ---------------------------------------------------------------------------

/** `digests/data-verdicts.json`: Jev's raw answers per item id. Hand-editable. */
export type DataVerdicts = VerdictCache<DataAnswers>;

export const DATA_VERDICTS_FILE = path.join("digests", "data-verdicts.json");
/** Items leave the 7-day age limit, so an id unseen this long will not return; the data state's span. */
const VERDICT_UNSEEN_DAYS = 30;

/** Missing → empty. Malformed → null: every item is asked and nothing is saved, so a hand edit survives. */
export function loadDataVerdicts(file = DATA_VERDICTS_FILE): DataVerdicts | null {
  return loadItemsFile(file, "data");
}

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

/** A kept vendor item; deprecations are rendered with ⚠️ and listed first. */
export interface KeptVendorItem extends VendorItem {
  deprecation: boolean;
  /**
   * A deprecation's deadline (ISO): Jev's `end_date` pick among the text's dates,
   * or a behavior-change bundle's planned window. For the Action required table.
   */
  endDate?: string;
  /** The 🤖 marker: Jev's `ai_in_data`, else an AI keyword in title or description. */
  aiInData: boolean;
  /** No deprecation and significance under "Notable" or unknown: shown in its table, never a Highlight. */
  minor?: boolean;
}

/**
 * Items by section, deprecations first, then by relevance (no verdict: feed order);
 * numbered in that order. The tables show each section newest first (renderVendorTables).
 * Trace: `data-trace.json`.
 */
export type VendorSelection = Selection<Numbered<KeptVendorItem>, DataVerdicts, KeptVendorItem>;

/**
 * Non-deprecations each section gets first. Without floors the cloud block got
 * 0 of 12 on the 2026-10-17 first-run pool: Databricks and Snowflake filled the cap.
 */
const SECTION_FLOORS: Record<VendorSection, number> = { databricks: 6, snowflake: 3, cloud: 3 };

/**
 * Every deprecation, plus up to SECTION_FLOORS non-deprecations per section, ranked Notable before
 * `minor`, then those in the day's window (`inDayWindow`) before older ones, then by relevance; slots
 * still left under MAX_VENDOR_ITEMS go Databricks, Snowflake, then Azure/GCP. Returned in report order.
 * Fresh after Notable: an over-cap item goes to the "Also new" line and is reported, so it never gets
 * a row later, and a strict fresh-first rule (as Spotted's) gave a Notable row's slot to a minor one
 * on 2026-12-04 (ticket 06 replay).
 */
function orderAndCap(
  kept: KeptVendorItem[],
  score: (i: VendorItem) => number,
  dateStr: string,
): KeptVendorItem[] {
  const rank = (i: VendorItem) => VENDOR_SECTIONS.indexOf(vendorSection(i.vendor));
  const stale = (i: KeptVendorItem) => Number(!inDayWindow(i.date, dateStr));
  // Stable: items without a verdict (score -1) keep feed order.
  const byRelevance = [...kept].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      Number(a.minor === true) - Number(b.minor === true) ||
      stale(a) - stale(b) ||
      score(b) - score(a),
  );
  const rest = byRelevance.filter((i) => !i.deprecation);
  const picked = new Set([
    ...byRelevance.filter((i) => i.deprecation),
    ...VENDOR_SECTIONS.flatMap((sec) =>
      rest.filter((i) => vendorSection(i.vendor) === sec).slice(0, SECTION_FLOORS[sec]),
    ),
  ]);
  // `rest` is in section order, so the leftover slots fill Databricks first.
  for (const i of rest) if (picked.size < MAX_VENDOR_ITEMS) picked.add(i);
  return byRelevance
    .filter((i) => picked.has(i))
    .sort((a, b) => rank(a) - rank(b) || Number(b.deprecation) - Number(a.deprecation));
}

const datesOf = (i: VendorItem) => dateCandidates(`${i.title} ${i.description}`);

export async function selectVendorItems(
  items: VendorItem[],
  opts: {
    apiKey?: string;
    cache: DataVerdicts | null;
    dateStr: string;
    ask?: AskJev;
    /** Items per feed (null: failed), for the trace's `sources` header. */
    fetched?: Record<string, number | null>;
    /** Whether an item is about a Tracked data project (its title or description names one). */
    tracked?: (item: VendorItem) => boolean;
  },
): Promise<VendorSelection> {
  const { fetched, tracked = () => false, ...jev } = opts;
  // Behavior-change bundles are deprecations by definition: no question to ask.
  const judgment = await judgeItems(
    items.filter((i) => i.stage === undefined),
    {
      ...jev,
      tag: "data",
      request: (item) => {
        const dates = datesOf(item);
        return {
          state: { title: item.title, description: item.description, source: item.source },
          questions: dates.length ? { ...QUESTIONS, end_date: endDateQuestion(dates) } : QUESTIONS,
        };
      },
      decide: (a: DataAnswers, item) =>
        dataRelevance(renameOnly(item) ? { ...a, deprecation: { noul: 0 } } : a, tracked(item)),
      // A verdict saved before the end-date question (or over other dates) is asked again.
      fingerprint: (item) => {
        const dates = datesOf(item);
        return dates.length ? `dates:${dates.map((d) => d.iso).join(",")}` : undefined;
      },
      unseenDays: VERDICT_UNSEEN_DAYS,
    },
  );
  const { verdicts, rankedBy } = judgment;

  const decide = (i: VendorItem): { keep: boolean; deprecation: boolean } =>
    i.stage !== undefined ? { keep: true, deprecation: true } : (verdicts.get(i.id) ?? keywordVerdict(i));
  // A section with no kept item takes its best item within NEAR_CUT_MARGIN of the keep bar.
  const nearCut = new Set(
    VENDOR_SECTIONS.flatMap((sec) => {
      const inSection = items.filter((i) => vendorSection(i.vendor) === sec);
      if (inSection.some((i) => decide(i).keep)) return [];
      const best = inSection
        .flatMap((i) => {
          const v = verdicts.get(i.id);
          return v &&
            v.answers.real_change.noul >= REAL_CHANGE_MIN &&
            v.relevance >= KEEP_MIN_RELEVANCE - NEAR_CUT_MARGIN
            ? [{ id: i.id, relevance: v.relevance }]
            : [];
        })
        .sort((a, b) => b.relevance - a.relevance)[0];
      return best ? [best.id] : [];
    }),
  );
  const kept = items.flatMap((i): KeptVendorItem[] => {
    const d = nearCut.has(i.id) ? { ...decide(i), keep: true } : decide(i);
    // `?.`: dataRelevance does not check this answer, and a hand-added entry may lack it.
    const ai = verdicts.get(i.id)?.answers.ai_in_data?.noul;
    const aiInData = ai === undefined ? aiKeywordHit(`${i.title} ${i.description}`) : ai >= AI_IN_DATA_MIN;
    const picked = verdicts.get(i.id)?.answers.end_date?.choice;
    // Only a candidate counts: "none", or a date Jev made up, is no end date.
    const jevEnd = datesOf(i).some((c) => c.iso === picked) ? picked : undefined;
    const endDate = d.deprecation ? (i.endDate ?? jevEnd) : undefined;
    const answers = verdicts.get(i.id)?.answers;
    const minor = !d.deprecation && answers?.significance !== undefined && !confidentlyNotable(answers);
    return d.keep
      ? [
          {
            ...i,
            deprecation: d.deprecation,
            aiInData,
            ...(endDate ? { endDate } : {}),
            ...(minor ? { minor } : {}),
          },
        ]
      : [];
  });
  const selected = orderAndCap(kept, (i) => verdicts.get(i.id)?.relevance ?? -1, opts.dateStr);
  console.log(
    `  [data] Kept ${selected.length}/${items.length} vendor items` +
      `${kept.length > selected.length ? ` (${kept.length - selected.length} over the cap)` : ""}` +
      `${rankedBy === "keywords" ? " (no Jev: keyword rules)" : ""}`,
  );

  const keptById = new Map(kept.map((i) => [i.id, i]));
  const selectedIds = new Set(selected.map((i) => i.id));
  const numbered = numberRows(selected);
  const rowOf = new Map(numbered.map((i) => [i.id, i.n]));
  const rows = items.map((i) => {
    const keptItem = keptById.get(i.id);
    return {
      id: i.id,
      title: i.title,
      source: i.source,
      kept: selectedIds.has(i.id),
      ...(keptById.has(i.id) && !selectedIds.has(i.id) ? { overCap: true } : {}),
      ...(rowOf.has(i.id)
        ? renderedAt(rowOf.get(i.id)!)
        : droppedFor(keptById.has(i.id) ? "cap" : "threshold")),
      deprecation: decide(i).deprecation,
      ...(keptItem ? { minor: keptItem.minor === true } : {}),
      // The text the summaries call sees, so a shown row's summary can be checked from the trace.
      ...(selectedIds.has(i.id) ? { text: i.description } : {}),
      ...(keptItem?.endDate ? { endDate: keptItem.endDate } : {}),
      ...judgment.traceFields(i),
      ...(i.stage !== undefined ? { stage: i.stage } : { keyword: keywordVerdict(i) }),
    };
  });
  const traceFile = judgment.traceFile(rows, {
    ...(fetched
      ? {
          sources: sourceCounts(
            fetched,
            items.map((i) => i.source),
          ),
        }
      : {}),
    weights: DATA_WEIGHTS,
  });

  // By relevance; `kept` is in feed order.
  const alsoNew = [...kept]
    .filter((i) => !selectedIds.has(i.id))
    .sort((a, b) => (verdicts.get(b.id)?.relevance ?? -1) - (verdicts.get(a.id)?.relevance ?? -1));
  return { items: numbered, alsoNew, rankedBy, nextVerdicts: judgment.nextCache, traceFile };
}
