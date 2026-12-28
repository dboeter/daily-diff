/**
 * Data & AI Policy relevance: Jev scores each new item, code weighs the answers
 * into keep/drop and an order (the ArXiv `relevanceOf` pattern), and the
 * answers are cached per item id in `digests/policy-verdicts.json` so an item
 * is asked once (a stage item once per stage). Without Jev, watchlisted items and keyword hits are kept.
 */

import { inDayWindow } from "../core/date.ts";
import path from "node:path";
import {
  droppedFor,
  judgeItems,
  LOW_CONFIDENCE,
  loadItemsFile,
  renderedAt,
  type AskJev,
  type SourceCounts,
  type VerdictCache,
  type VerdictEntry,
} from "../core/jev.ts";
import { JURISDICTIONS, type Jurisdiction, type PolicyConfig } from "../core/config.ts";
import type { PolicyItem } from "./items.ts";
import type { Selection } from "../core/new-items.ts";

/**
 * The four questions every item gets; `state` is `{ title, description }`, plus
 * `stage` and `stage_date` for a stage item (an enacted bill is not the bill it was).
 * The scope is data & AI policy (`.scratch/data-and-ai/spec.md`, milestone 3): AI; data protection
 * and privacy; data sharing and access; cloud and data sovereignty; the cybersecurity rules that bind
 * data platforms. A court ruling on them counts like a regulator's decision. Until 2026-12 the topic question was `about_ai_policy`, AI only (`fromLegacyVerdicts`).
 */
const BASE_QUESTIONS = {
  about_data_ai_policy: {
    type: "noul",
    instructions: "Is the item described by `title` and `description` about data or AI policy?",
    criteria: {
      true: {
        what: "Legislation, regulation, official guidance, enforcement, a court ruling or government policy on AI, algorithms or automated decision-making; on data protection and privacy; on data sharing and access to data; on cloud and data sovereignty; or the cybersecurity rules that bind data platforms (NIS2, the Cyber Resilience Act)",
        examples: [
          "an AI Act implementing act",
          "a data protection fine for automated decision-making",
          "a court ruling on training AI with copyrighted text, or on a product that collects personal data",
          "a bill on frontier AI models",
          "guidance on the Data Act's cloud switching rules",
          "a GDPR amendment",
          "a European Health Data Space implementing act",
          "a national law transposing NIS2",
        ],
      },
      false: {
        what: "Anything else, including AI or data news without a policy angle, and policy on other subjects",
        examples: [
          "an AI research result",
          "a product launch",
          "a data breach at a company, without a regulator's or a court's decision",
          "a telecoms spectrum auction",
          "a cybersecurity grant",
        ],
      },
    },
  },
  binding: {
    type: "noul",
    instructions:
      "Does the item in `title` and `description` (at `stage`, when given) concern a legally binding measure?",
    criteria: {
      true: {
        what: "A law, regulation, implementing or delegated act, executive order, an enforcement decision or a court ruling",
        examples: [
          "a regulation published in the Official Journal",
          "a fine",
          "a bill passed by a chamber",
          "a judgment of the Court of Justice",
        ],
      },
      false: {
        what: "Guidance, a strategy, a consultation, a report, an event, a funding call or an opinion that advises a court",
        examples: [
          "a code of practice",
          "a call for tenders",
          "a public consultation",
          "a conference",
          "an Advocate General's opinion",
        ],
      },
    },
  },
  new_stage: {
    type: "noul",
    instructions:
      "Does the item in `title` and `description` (at `stage`, when given) report a new step in a policy process, rather than routine activity?",
    criteria: {
      true: {
        what: "Something was adopted, published, voted, signed, decided, entered into force, or opened for comment",
        examples: [
          "a vote in parliament",
          "guidelines published",
          "a consultation launched",
          "a fine imposed",
          "a court ruling",
        ],
      },
      false: {
        what: "Routine activity: a meeting, speech, event, newsletter, recap or announcement of future plans",
        examples: ["a panel meeting", "an innovation month", "a minister's speech", "a weekly roundup"],
      },
    },
  },
  significance: {
    type: "score",
    instructions:
      "How significant is the item in `title` and `description` (at `stage`, when given) for organisations that work with data and AI in the jurisdiction it concerns?",
    criteria: [
      {
        what: "Minor: little changes for organisations working with data and AI",
        examples: ["an event announcement", "a call for experts", "a meeting read-out"],
      },
      {
        what: "Notable: practitioners should know about it",
        examples: [
          "new guidance on an existing law",
          "a consultation on AI or data rules",
          "an enforcement decision",
          "a court ruling on data or AI",
        ],
      },
      {
        what: "Major: a landmark change to the rules on data or AI",
        examples: [
          "a major AI or data law adopted",
          "an obligation taking effect",
          "a record fine for AI use or a data breach",
        ],
      },
    ],
  },
};

/**
 * US items only; `reader` (config.yml `policy.reader_profile`) is in `state`
 * only for them, since unused state costs accuracy. A score of magnitude, not
 * kind: a direct or an indirect impact can be either level. Examples name no
 * sector: the organisations the reader works in span many.
 */
const IMPACT_CRITERIA = [
  {
    what: "Little or no expected effect outside the US",
    examples: [
      "a state rule on AI in its own agencies",
      "a state privacy law for its own residents' data",
      "a federal grant program",
      "a hearing",
    ],
  },
  {
    what: "Some effect: obligations or shifts that reach EU users in part or later",
    examples: [
      "disclosure duties for US AI vendors that their EU customers inherit",
      "a state law that national vendors are likely to apply everywhere",
      "new rules on data that US cloud and data platform vendors process",
    ],
  },
  {
    what: "Significant effect: obligations that reach EU users of US models, clouds, data platforms or tools, or a change to the pace or direction of AI development",
    examples: [
      "export controls on AI chips or model weights",
      "federal rules for frontier models",
      "federal preemption of state AI laws",
      "a change to the EU–US data transfer framework",
    ],
  },
];
const IMPACT_QUESTION = {
  type: "score",
  instructions:
    "How much is the US measure in `title` and `description` expected to affect `reader` and the organisations they work in, directly or indirectly?",
  criteria: IMPACT_CRITERIA,
};
/** A news or commentary piece reports on a development rather than being a measure itself. */
const NEWS_IMPACT_QUESTION = {
  ...IMPACT_QUESTION,
  instructions:
    "How much is the US development reported in `title` and `description` expected to affect `reader` and the organisations they work in, directly or indirectly?",
};

/** The Jev request for one item; also the baseline of `scripts/jev-lab.ts`. */
export function policyRequest(
  item: PolicyItem,
  readerProfile: string,
): { state: Record<string, string>; questions: Record<string, object> } {
  const us = isUs(item.jurisdiction);
  const state = {
    title: item.title,
    description: item.description,
    // A stage item's `published` is its stage's date.
    ...(item.stage ? { stage: item.stage, stage_date: item.published.slice(0, 10) } : {}),
    ...(us ? { reader: readerProfile } : {}),
  };
  const impact = item.news ? NEWS_IMPACT_QUESTION : IMPACT_QUESTION;
  const questions = us ? { ...BASE_QUESTIONS, impact } : BASE_QUESTIONS;
  return { state, questions };
}

export interface PolicyAnswers {
  about_data_ai_policy: { noul: number };
  binding: { noul: number };
  new_stage: { noul: number };
  /** Probability-weighted level, 0–2, and the level probabilities (keys "0"–"2"). */
  significance: ScoreAnswer;
  /** US items only; 0–2. */
  impact?: ScoreAnswer;
}

/** A Jev score answer; `probabilities` and `confidence` may be missing from a hand-edited verdict. */
type ScoreAnswer = { score: number; confidence?: number; probabilities?: Record<string, number> };

/**
 * Weights for the order, summing to 1. Being about data or AI policy is the largest
 * share and also a gate, so an off-topic item never ranks on significance alone.
 */
const POLICY_WEIGHTS = { about_data_ai_policy: 0.4, significance: 0.3, new_stage: 0.2, binding: 0.1 };
/**
 * News items (`kind: news` feeds), summing to 1: topic and significance only.
 * A weekly roundup or an analysis piece is no new stage and binds nothing, yet
 * belongs in the report when it is about data or AI policy and significant. With
 * KEEP_MIN_RELEVANCE, an on-topic piece needs some significance: about 1 and
 * significance 0 is 0.4 and drops.
 */
const NEWS_WEIGHTS = { about_data_ai_policy: 0.4, significance: 0.6 };
const MAX_LEVEL = 2;
/** Keep: about data or AI policy at this noul or more, and a relevance of at least KEEP_MIN_RELEVANCE. */
const ABOUT_MIN = 0.5;
/** An on-topic item (0.4) needs a new stage or some significance on top: a routine event drops. */
const KEEP_MIN_RELEVANCE = 0.5;
/**
 * The level gates below read Jev's probabilities, not the expected score: an
 * answer of mostly level 1 has an expected score just under 1. On 2026-10-19
 * a US law enacted (impact {0: 0.17, 1: 0.82, 2: 0.01}, score 0.84) was dropped
 * by a `score >= 1` gate, and the policy page kept nothing that day.
 */
const GATE_MIN_PROBABILITY = 0.5;
/** US items: "some effect" or more (spec: a US item with little expected impact stays out). */
const US_IMPACT_LEVEL = 1;
/** Elsewhere: only major events (spec). */
const OTHER_SIGNIFICANCE_LEVEL = 2;
/** Significance level 1 ("Notable"): a US item at it keeps an impact Jev is unsure of (`unknownImpact`). */
const NOTABLE_LEVEL = 1;

const isUs = (j: Jurisdiction): boolean => j === "us_federal" || j === "us_states";

/**
 * Whether the answer is at `level` or above with probability ≥ 0.5. Without
 * probabilities (a verdict written by hand without them), by the score's
 * nearest level. Throws on a non-finite probability, like `policyRelevance`.
 */
function reachesLevel(a: ScoreAnswer, level: number): boolean {
  if (!a.probabilities) return Math.round(a.score) >= level;
  let p = 0;
  for (const [key, prob] of Object.entries(a.probabilities)) if (Number(key) >= level) p += prob;
  if (!Number.isFinite(p)) throw new Error(`Unexpected Jev probabilities: ${JSON.stringify(a)}`);
  return p >= GATE_MIN_PROBABILITY;
}

/**
 * Under LOW_CONFIDENCE (the data report's bar too) a US impact score is unknown, not low, and a
 * notable item (significance level 1 or more) passes the impact gate. On 2026-10-26 the DHS order
 * removing DeepSeek from federal systems, relevance 0.85, was dropped on impact 0.48 at confidence 0.28.
 */
const unknownImpact = (a: PolicyAnswers): boolean =>
  a.impact!.confidence !== undefined &&
  a.impact!.confidence < LOW_CONFIDENCE &&
  reachesLevel(a.significance, NOTABLE_LEVEL);

/** Weighted relevance in 0–1 and the keep decision. Throws on an unexpected answer shape. */
export function policyRelevance(
  a: PolicyAnswers,
  jurisdiction: Jurisdiction,
  news = false,
): { relevance: number; keep: boolean } {
  const impact = isUs(jurisdiction) ? a.impact?.score : 0;
  const relevance = news
    ? NEWS_WEIGHTS.about_data_ai_policy * a.about_data_ai_policy?.noul +
      (NEWS_WEIGHTS.significance * a.significance?.score) / MAX_LEVEL
    : POLICY_WEIGHTS.about_data_ai_policy * a.about_data_ai_policy?.noul +
      (POLICY_WEIGHTS.significance * a.significance?.score) / MAX_LEVEL +
      POLICY_WEIGHTS.new_stage * a.new_stage?.noul +
      POLICY_WEIGHTS.binding * a.binding?.noul;
  // A NaN would sort arbitrarily yet count as a success (see relevanceOf in arxiv.ts).
  if (!Number.isFinite(relevance) || !Number.isFinite(impact)) {
    throw new Error(`Unexpected Jev answers: ${JSON.stringify(a)}`);
  }
  const keep =
    a.about_data_ai_policy.noul >= ABOUT_MIN &&
    relevance >= KEEP_MIN_RELEVANCE &&
    (!isUs(jurisdiction) || reachesLevel(a.impact!, US_IMPACT_LEVEL) || unknownImpact(a)) &&
    (jurisdiction !== "other" || reachesLevel(a.significance, OTHER_SIGNIFICANCE_LEVEL));
  return { relevance, keep };
}

/**
 * Names AI. "AI" is matched case-sensitively so the word "ai" in other
 * languages does not count.
 */
const AI_ACRONYM_RE = /\b(?:GP)?AI\b/;
/** The Dutch GDPR (Algemene verordening gegevensbescherming), case-sensitive: "avg" is also "average". */
const AVG_RE = /\bAVG\b/;
const AI_KEYWORD_RE =
  /artificial intelligence|machine learning|\balgorithm|automated decision|generative|foundation model|kunstmatige intelligentie|\balgoritm/i;
/**
 * Names a data subject of the policy scope, in English or Dutch: data protection and privacy, data sharing
 * and access, cloud and data sovereignty, NIS2 and the CRA. Phrases, not bare words: "cloud", "data" and
 * "cybersecurity" alone match weather notices and grant calls, and the Federal Register publishes several
 * "Privacy Act of 1974; System of Records" notices a day, so that phrase never counts.
 */
const DATA_KEYWORD_RE =
  /personal data|personal information|data protection|\bprivacy\b(?! Act of 1974)|\bGDPR\b|e-?Privacy|persoonsgegevens|gegevensbescherming|\bdata (?:sharing|access|broker|space|sovereignty|transfer|retention|localization|localisation)|health data|gezondheidsgegevens|\bEHDS\b|\bData (?:Governance )?Act\b|Data Union Strategy|Dataverordening|datadeling|gegevensdeling|digital sovereignty|digitale soevereiniteit|sovereign cloud|cloud (?:computing|service|provider|sovereignty|switching)|cloudaanbieder|clouddienst|\bNIS ?2\b|Cyber Resilience Act|Cyberbeveiligingswet|cyberweerbaarheid|Digital Omnibus/i;

/** Names a data subject of the policy scope (DATA_KEYWORD_RE, or the Dutch AVG). */
export const dataKeywordHit = (i: Pick<PolicyItem, "title" | "description">): boolean => {
  const text = `${i.title} ${i.description}`;
  return AVG_RE.test(text) || DATA_KEYWORD_RE.test(text);
};

/** Names AI. */
export const aiKeywordHit = (i: Pick<PolicyItem, "title" | "description">): boolean => {
  const text = `${i.title} ${i.description}`;
  return AI_ACRONYM_RE.test(text) || AI_KEYWORD_RE.test(text);
};

/**
 * Names AI or a data subject of the scope: the source-side filter (`federalregister.ts`, `congress.ts`,
 * `tweedekamer.ts`, `internetconsultatie.ts`) and, without Jev, the fallback's keyword step.
 */
export const keywordHit = (i: Pick<PolicyItem, "title" | "description">): boolean =>
  aiKeywordHit(i) || dataKeywordHit(i);

/**
 * Names a watchlist entry as a whole token, case-insensitively: no letter or
 * digit on either side, so dossier 36875 does not match inside 136875, nor
 * 2024/1689 inside 2024/16890.
 */
export const watchlisted = (
  i: Pick<PolicyItem, "title" | "description" | "link">,
  watchlist: string[],
): boolean => {
  const text = `${i.title} ${i.description} ${i.link}`;
  return watchlist.some((w) => {
    const entry = w.trim();
    if (entry === "") return false;
    const escaped = entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu").test(text);
  });
};

/**
 * EU data law, linked from the data report's EU data law section: a policy page item that names a
 * config.yml `policy.data_law` entry, or an EU or Dutch item that names a data subject of the policy scope
 * (`dataKeywordHit`), whether or not it also names AI. Not from a US government source: a US bill can be
 * called "... Data Act". US news feeds count only by a `data_law` entry (Covington on the EU Data Act), not
 * by a keyword: their privacy pieces are mostly US state law.
 */
export const isDataLaw = (
  i: Pick<PolicyItem, "title" | "description" | "link" | "jurisdiction" | "news">,
  tokens: string[],
): boolean => {
  const us = i.jurisdiction.startsWith("us_");
  if (us && !i.news) return false;
  return watchlisted(i, tokens) || (!us && i.jurisdiction !== "other" && dataKeywordHit(i));
};

/** The watchlist of an item's own jurisdiction; Elsewhere has none. */
const WATCHLIST_OF: Record<Jurisdiction, keyof PolicyConfig["watchlist"] | null> = {
  eu: "eu",
  nl: "nl",
  us_federal: "usFederal",
  us_states: "usStates",
  other: null,
};
export const watchlistFor = (watchlist: PolicyConfig["watchlist"], j: Jurisdiction): string[] => {
  const key = WATCHLIST_OF[j];
  return key ? watchlist[key] : [];
};

// ---------------------------------------------------------------------------
// Verdict cache
// ---------------------------------------------------------------------------

/**
 * `digests/policy-verdicts.json`: Jev's raw answers per item id. A stage
 * item's entry holds its `stage`: Congress, Open States and Have your say keep
 * an id across stages, so a different stage is asked again.
 */
export type PolicyVerdicts = VerdictCache<PolicyAnswers>;

export const POLICY_VERDICTS_FILE = path.join("digests", "policy-verdicts.json");
/**
 * News items leave the 7-day age window, so an id unseen this long will not
 * return; the same span as the policy state's REPORTED_KEEP_DAYS.
 */
const VERDICT_UNSEEN_DAYS = 30;

/** Missing → empty. Malformed → null: every item is asked and nothing is saved, so a hand edit survives. */
export function loadPolicyVerdicts(file = POLICY_VERDICTS_FILE): PolicyVerdicts | null {
  const cache = loadItemsFile<VerdictEntry<PolicyAnswers>>(file, "policy");
  return cache && fromLegacyVerdicts(cache);
}

/**
 * Verdicts saved before 2026-12 answered `about_ai_policy` (AI only) where today's answer is
 * `about_data_ai_policy`. AI policy is inside the new scope, so an old answer of on-topic (ABOUT_MIN or
 * more) still holds and is kept under the new name, with the other answers. An old off-topic answer may be
 * data policy now and is dropped from the cache, so the item is asked again. A pinned verdict is a hand
 * fix and is always kept. An entry that is no object is dropped; any other shape is left as it is, and
 * `judgeItems` asks it again.
 */
export function fromLegacyVerdicts(cache: PolicyVerdicts): PolicyVerdicts {
  const items: PolicyVerdicts["items"] = {};
  for (const [id, e] of Object.entries(cache.items)) {
    // Not an object: no verdict to reuse, and the cache's pruning reads every entry's `lastSeen`.
    if (!e || typeof e !== "object") continue;
    const answers = e.answers as PolicyAnswers & { about_ai_policy?: { noul?: unknown } };
    const legacy = answers?.about_ai_policy;
    if (!legacy || answers.about_data_ai_policy) {
      items[id] = e;
      continue;
    }
    const onTopic = typeof legacy.noul === "number" && legacy.noul >= ABOUT_MIN;
    if (!onTopic && !e.pinned) continue;
    const { about_ai_policy, ...rest } = answers;
    items[id] = { ...e, answers: { ...rest, about_data_ai_policy: about_ai_policy } as PolicyAnswers };
  }
  return { ...cache, items };
}

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

/**
 * Items in report order: by section (jurisdiction, then News & commentary), most relevant first
 * within each; items without a verdict after, in feed order. Trace: `policy-trace.json`.
 */
export type PolicySelection = Selection<PolicyItem, PolicyVerdicts>;

export async function selectPolicyItems(
  items: PolicyItem[],
  opts: {
    readerProfile: string;
    /** A non-news item naming an entry of its own jurisdiction's list is always kept. */
    watchlist: PolicyConfig["watchlist"];
    /** The trace's `sources` header (`sourceCounts`); absent when the caller has no fetch counts. */
    sources?: SourceCounts;
    apiKey?: string;
    cache: PolicyVerdicts | null;
    dateStr: string;
    ask?: AskJev;
  },
): Promise<PolicySelection> {
  const { readerProfile, watchlist, sources, ...jev } = opts;
  const judgment = await judgeItems(items, {
    ...jev,
    tag: "policy",
    request: (item) => policyRequest(item, readerProfile),
    decide: (a: PolicyAnswers, item) => policyRelevance(a, item.jurisdiction, item.news),
    fingerprint: (item) => item.stage,
    unseenDays: VERDICT_UNSEEN_DAYS,
  });
  const { verdicts, rankedBy } = judgment;

  const onWatchlist = (i: PolicyItem): boolean => watchlisted(i, watchlistFor(watchlist, i.jurisdiction));
  const kept = (i: PolicyItem): boolean => {
    // News about a watchlisted file is still news: Jev judges it like any other piece.
    if (!i.news && onWatchlist(i)) return true;
    const v = verdicts.get(i.id);
    // A Jev-only feed's items need not name AI, so a keyword match means nothing there.
    return v ? v.keep : !i.jevOnly && keywordHit(i);
  };
  const score = (i: PolicyItem): number => verdicts.get(i.id)?.relevance ?? -1;
  // Report order: one section per jurisdiction in JURISDICTIONS order, then News & commentary; within
  // each the items in the day's window (`inDayWindow`) first, then by relevance, so a trace row's rank
  // is its row number on the page. No cap: the order is all the window changes.
  const section = (i: PolicyItem) => (i.news ? JURISDICTIONS.length : JURISDICTIONS.indexOf(i.jurisdiction));
  const stale = (i: PolicyItem) => Number(!inDayWindow(i.published, opts.dateStr));
  const selected = items
    .filter(kept)
    .sort((a, b) => section(a) - section(b) || stale(a) - stale(b) || score(b) - score(a));
  console.log(
    `  [policy] Kept ${selected.length}/${items.length} items${rankedBy === "keywords" ? " (no Jev: watchlist and keywords only)" : ""}`,
  );

  const rows = items.map((i) => ({
    id: i.id,
    title: i.title,
    source: i.source,
    jurisdiction: i.jurisdiction,
    kept: selected.includes(i),
    // No cap, and the state filters repeats before selection: a dropped item fell below the bar.
    ...(selected.includes(i) ? renderedAt(selected.indexOf(i) + 1) : droppedFor("threshold")),
    ...judgment.traceFields(i),
    watchlisted: onWatchlist(i),
    keyword: keywordHit(i),
  }));
  const traceFile = judgment.traceFile(rows, {
    ...(sources ? { sources } : {}),
    weights: POLICY_WEIGHTS,
    newsWeights: NEWS_WEIGHTS,
  });

  return { items: selected, rankedBy, nextVerdicts: judgment.nextCache, traceFile };
}
