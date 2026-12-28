/**
 * Spotted topic routing: one Jev choice per community story, through
 * `judgeItems`, cached in `digests/spotted-verdicts.json` (hand-editable, like
 * `trending-verdicts.json`). Without a key, or when more than half the
 * new calls fail, `fallbackTopic` decides by keywords.
 */

import path from "node:path";
import {
  droppedFor,
  judgeItems,
  loadItemsFile,
  renderedAt,
  saveItemsFile,
  type AskJev,
  type DroppedReason,
  type SourceCounts,
  type ChoiceAnswer,
  type Judgment,
  type VerdictCache,
} from "../core/jev.ts";
import { DATA_KEYWORD_PATTERNS } from "../sources/hn.ts";
import {
  siteOf,
  SPOTTED_MIN_TOPIC_PROBABILITY,
  type SpottedPage,
  type SpottedRow,
  type Story,
} from "./pool.ts";
import type { SameEventCheck } from "./same-event.ts";

const TOPIC_QUESTIONS = {
  topic: {
    type: "choice",
    instructions:
      "What is the community story described by `title` (and `description` when present), linked from `site`, about?",
    criteria: {
      agents: {
        what: "AI agents and AI developer tools",
        examples: [
          "a coding agent",
          "an agent framework or SDK",
          "an MCP server or agent tooling",
          "building software with AI agents",
        ],
      },
      models: {
        what: "AI models and the labs and companies that make them",
        examples: [
          "a model release",
          "a benchmark or model comparison",
          "a lab's product, pricing or business news",
          "an open-weight model",
          "inference and serving",
        ],
      },
      research: {
        what: "AI research results",
        examples: [
          "a paper",
          "an interpretability or training finding",
          "a technical explanation of how models work",
        ],
      },
      // The data topic is two since 2026-12 (M-23): one per data page. A verdict saved before
      // chose `data`, and `topicOf` splits it by keywords.
      data_platforms: {
        what: "A data platform or its vendor, with or without AI",
        examples: [
          "Databricks or Snowflake",
          "BigQuery, Redshift or Microsoft Fabric",
          "a cloud data warehouse or lakehouse service",
          "a data vendor's product, pricing or business news",
        ],
      },
      data_stack: {
        what: "Open-source data engineering and databases, with or without AI",
        examples: [
          "a database or query engine",
          "a table format or open lakehouse",
          "pipelines and orchestration",
          "a dataframe library",
        ],
      },
      // Data and AI law since 2026-12 (M-26), the scope of the Data & AI Policy page.
      policy: {
        what: "Data and AI law, regulation, government action and court cases",
        examples: [
          "an AI or data protection bill or regulation",
          "a privacy fine or ruling",
          "a government ban or order",
          "a court case on AI or data",
        ],
      },
      // The no-match outcome the Jev docs recommend. Until 2026-12 (M-26) its examples assumed a
      // story about AI; data and AI have equal standing now.
      other: {
        what: "None of the above",
        examples: [
          "an opinion essay on AI or on data work",
          "the effect of AI or data on jobs or culture",
          "AI-generated content",
          "a story only loosely about data or AI",
        ],
      },
    },
  },
};

export type Topic = keyof typeof TOPIC_QUESTIONS.topic.criteria;

export interface TopicAnswers {
  topic: ChoiceAnswer;
}

/**
 * The page each topic lands on. Research stays a topic of its own so later
 * work can tell it from model news. Policy and other have no page: Data & AI Policy
 * has its own sources (the HN-to-policy routing was reverted on 2026-10-20), so
 * their best stories go on the Overview's "Policy talk" and "Also talked about" lists (`selectTalkedAbout`).
 */
export const PAGE_OF_TOPIC: Record<Topic, SpottedPage | null> = {
  agents: "agents",
  models: "models",
  research: "models",
  data_platforms: "data",
  data_stack: "stack",
  policy: null,
  other: null,
};

/** The one data topic of the verdicts saved before the split: `topicOf` reads it as one of the two. */
const FORMER_DATA_TOPIC = "data";

/**
 * The topic chosen; throws on a key outside the list, so the call counts as failed. A saved
 * verdict's former `data` goes to Data Platforms or Data Stack by the keyword split
 * (`dataTopicOf`), so it routes without being asked again.
 */
export function topicOf(answers: TopicAnswers, story?: Pick<Story, "title" | "description">): Topic {
  const choice = answers?.topic?.choice;
  if (choice === FORMER_DATA_TOPIC && story) return dataTopicOf(story);
  if (typeof choice !== "string" || !Object.hasOwn(TOPIC_QUESTIONS.topic.criteria, choice)) {
    throw new Error(`Unexpected Jev answers: ${JSON.stringify(answers)}`);
  }
  return choice as Topic;
}

/**
 * The probability Jev gave a story's topic, plus that of every other topic on the same page: the
 * topic bar asks whether a story belongs on its page, and on 2026-12-13 a 120-point story split
 * research 0.56, models 0.04 fell under it. A former `data` verdict's is its `data` probability.
 */
export function topicProbability(answers: TopicAnswers, topic: Topic): number | undefined {
  const p = answers.topic.probabilities;
  const own = p?.[topic] ?? (answers.topic.choice === FORMER_DATA_TOPIC ? p?.[FORMER_DATA_TOPIC] : undefined);
  const page = PAGE_OF_TOPIC[topic];
  if (own === undefined || page === null) return own;
  const siblings = (Object.keys(PAGE_OF_TOPIC) as Topic[]).filter(
    (t) => t !== topic && PAGE_OF_TOPIC[t] === page,
  );
  return siblings.reduce((sum, t) => sum + (p?.[t] ?? 0), own);
}

function topicState(story: Story): object {
  return {
    title: story.title,
    ...(story.description ? { description: story.description } : {}),
    site: siteOf(story.url),
  };
}

// ---------------------------------------------------------------------------
// Keyword fallback
// ---------------------------------------------------------------------------

/**
 * Names a data platform or its vendor: such a data story is Data Platforms', the rest Data Stack's.
 * "Fabric" and "Glue" alone are ordinary words, so they need their vendor's name.
 */
const PLATFORM_KEYWORD_PATTERNS = [
  /\bdatabricks\b/i,
  /\bsnowflake\b/i,
  /\bbigquery\b/i,
  /\bredshift\b/i,
  /\bmicrosoft fabric\b/i,
  /\bazure (synapse|data factory|data lake|databricks)\b/i,
  /\baws (glue|athena|lake formation)\b/i,
  /\bamazon (redshift|athena|emr|s3 tables)\b/i,
  /\bgoogle cloud (dataproc|dataflow|spanner|alloydb)\b/i,
];

/**
 * Tried in this order. Policy goes first: "DeepSeek banned from U.S. federal
 * civilian agencies" names a model company but is a policy story.
 */
const FALLBACK_KEYWORDS: [Topic, RegExp[]][] = [
  [
    "policy",
    [
      /\bregulat/i,
      /\blaws?\b/i,
      /\blegislat/i,
      /\bbann?(ed|s)?\b/i,
      /\bcourt\b/i,
      /\blawsuit/i,
      /\bsue[sd]?\b/i,
      /\bcongress\b/i,
      /\bsenate\b/i,
      /\bfederal\b/i,
      /\bgovernment\b/i,
      /\bAI Act\b/i,
      /\bFTC\b/,
      /\bEU\b/,
    ],
  ],
  ["data_stack", [...DATA_KEYWORD_PATTERNS, ...PLATFORM_KEYWORD_PATTERNS]],
  [
    "agents",
    [
      /\bagent(s|ic)?\b/i,
      /\bmcp\b/i,
      /\bclaude code\b/i,
      /\bcodex\b/i,
      /\bcursor\b/i,
      /\bcopilot\b/i,
      /\bvibe[ -]?cod/i,
      /\bcoding (assistant|tool)s?\b/i,
    ],
  ],
  [
    "research",
    [
      /\bpaper\b/i,
      /\barxiv\b/i,
      /\bresearch(ers)?\b/i,
      /\binterpretability\b/i,
      /\btraining\b/i,
      /\bneural\b/i,
      /\btransformers?\b/i,
    ],
  ],
  [
    "models",
    [
      /\bmodels?\b/i,
      /\bllms?\b/i,
      /\bgpt[-\s]?\d/i,
      /\bclaude\b/i,
      /\bgemini\b/i,
      /\bllama\b/i,
      /\bqwen\b/i,
      /\bdeepseek\b/i,
      /\bmistral\b/i,
      /\bopenai\b/i,
      /\banthropic\b/i,
      /\bbenchmark/i,
      /\binference\b/i,
      /\bopen[- ]weights?\b/i,
    ],
  ],
];

/** Keyword lists over the title and description, in FALLBACK_KEYWORDS order, else `other`; a data story is split by `dataTopicOf`. */
export function fallbackTopic(story: Pick<Story, "title" | "description">): Topic {
  const text = `${story.title} ${story.description ?? ""}`;
  const topic = FALLBACK_KEYWORDS.find(([, patterns]) => patterns.some((p) => p.test(text)))?.[0] ?? "other";
  return topic === "data_stack" ? dataTopicOf(story) : topic;
}

/** A data story's page topic, by keywords: one naming a data platform or vendor is Data Platforms'. */
export function dataTopicOf(story: Pick<Story, "title" | "description">): Topic {
  const text = `${story.title} ${story.description ?? ""}`;
  return PLATFORM_KEYWORD_PATTERNS.some((p) => p.test(text)) ? "data_platforms" : "data_stack";
}

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

export type SpottedVerdicts = VerdictCache<TopicAnswers>;

export const SPOTTED_VERDICTS_FILE = path.join("digests", "spotted-verdicts.json");
const TOPICS_UNSEEN_DAYS = 30;

/** Missing file → empty cache. Unreadable or malformed → null: every story is asked and nothing is saved. */
export function loadSpottedVerdicts(file = SPOTTED_VERDICTS_FILE): SpottedVerdicts | null {
  return loadItemsFile(file, "spotted");
}

export function saveSpottedVerdicts(cache: SpottedVerdicts, file = SPOTTED_VERDICTS_FILE): void {
  saveItemsFile(cache, file);
}

export interface Routing {
  /** Each story's topic, by story id: Jev's, else the keyword fallback's. */
  topics: Map<string, Topic>;
  judgment: Judgment<Story, TopicAnswers, { topic: Topic }>;
}

/**
 * One Jev choice per story not in the cache. No fingerprint: a story's topic
 * does not change. A story whose call failed gets the fallback topic.
 */
export async function routeStories(
  stories: Story[],
  opts: { apiKey?: string; cache: SpottedVerdicts | null; dateStr: string; ask?: AskJev },
): Promise<Routing> {
  const judgment = await judgeItems(stories, {
    ...opts,
    tag: "spotted",
    request: (story) => ({ state: topicState(story), questions: TOPIC_QUESTIONS }),
    decide: (a: TopicAnswers, story) => ({ topic: topicOf(a, story) }),
    unseenDays: TOPICS_UNSEEN_DAYS,
  });
  const topics = new Map(
    stories.map((s): [string, Topic] => [s.id, judgment.verdicts.get(s.id)?.topic ?? fallbackTopic(s)]),
  );
  console.log(
    `  [spotted] Routed ${stories.length} stories ` +
      (judgment.rankedBy === "jev"
        ? "by Jev"
        : `by keywords (fallback: ${opts.apiKey ? "too many Jev failures" : "no TYPESAFE_API_KEY"})`),
  );
  return { topics, judgment };
}

export interface PopularStories {
  /** On a page's topic or policy: they join the day's stories. */
  kept: Story[];
  offTopic: Story[];
  routing: Routing;
}

/**
 * The popular stories whose title names neither AI nor data (`HnData.popular`), split by whether
 * they are about them after all. Asked before anything else and kept only at
 * SPOTTED_MIN_TOPIC_PROBABILITY or more, so a story on another subject costs one question and takes no
 * place in "Also talked about", the log or Trends.
 */
export async function popularOnTopic(
  stories: Story[],
  opts: Parameters<typeof routeStories>[1],
): Promise<PopularStories> {
  const routing = await routeStories(stories, opts);
  const isOnTopic = (s: Story): boolean => {
    const topic = routing.topics.get(s.id);
    if (!topic || topic === "other") return false;
    const answers = routing.judgment.verdicts.get(s.id)?.answers;
    return !answers || (topicProbability(answers, topic) ?? 1) >= SPOTTED_MIN_TOPIC_PROBABILITY;
  };
  return {
    kept: stories.filter(isOnTopic),
    offTopic: stories.filter((s) => !isOnTopic(s)),
    routing,
  };
}

/**
 * `digests/YYYY-MM-DD/spotted-trace.json`: every routed story with its
 * topic, page, whether a page showed it (`rendered`, `rank`: its row number), why
 * not (`selectSpotted`'s `dropped`, or its page went unpublished), and its answers.
 * A story the Overview's "Policy talk" or "Also talked about" showed gets `talked_about: true` and no drop reason.
 * A row the same-day check removed (`dropSameDayRepeats`, `repeat` in `dropped`) also gets its same-event answers.
 * A story dropped before routing (`dropShownRepeats`) follows, `repeat`, with its same-event answers;
 * then the popular stories on another subject (`popularOnTopic`), `routing`.
 */
export function spottedTraceFile(
  stories: Story[],
  routing: Routing,
  shownIds: Set<string>,
  selection: {
    rows: Pick<SpottedRow, "id" | "n">[];
    dropped: Map<string, DroppedReason>;
    /** The ids `selectTalkedAbout` took. */
    talkedAbout?: Set<string>;
    /** The fresh stories the same-event check dropped before routing: `repeat` rows with its answers. */
    shownRepeats?: Pick<SameEventCheck, "repeats" | "traceFields">;
    /** The routed stories the same-day check removed: their rows get its answers. */
    sameDayRepeats?: Pick<SameEventCheck, "repeats" | "traceFields">;
    popular?: PopularStories;
    sources: SourceCounts;
  },
): string {
  const rowOf = new Map(selection.rows.map((r) => [r.id, r.n]));
  const { sameDayRepeats, shownRepeats } = selection;
  const sameDay = new Set(sameDayRepeats?.repeats.map((s) => s.id));
  const rows = stories.map((s) => {
    const topic = routing.topics.get(s.id) ?? null;
    const n = rowOf.get(s.id);
    return {
      id: s.id,
      title: s.title,
      source: s.source,
      topic,
      page: topic ? PAGE_OF_TOPIC[topic] : null,
      shown: shownIds.has(s.id),
      ...(n !== undefined && shownIds.has(s.id)
        ? renderedAt(n)
        : selection.talkedAbout?.has(s.id)
          ? { rendered: false, rank: null, talked_about: true }
          : droppedFor(selection.dropped.get(s.id) ?? "unpublished")),
      ...routing.judgment.traceFields(s),
      // Its answer only: `decided` is the topic verdict's.
      ...(sameDayRepeats && sameDay.has(s.id)
        ? { same_event: sameDayRepeats.traceFields(s)["same_event"] }
        : {}),
    };
  });
  const repeats = (shownRepeats?.repeats ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    source: s.source,
    topic: null,
    page: null,
    shown: false,
    ...droppedFor("repeat"),
    ...shownRepeats?.traceFields(s),
  }));
  const { popular } = selection;
  const offTopic = (popular?.offTopic ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    source: s.source,
    topic: popular?.routing.topics.get(s.id) ?? null,
    page: null,
    shown: false,
    ...droppedFor("routing"),
    ...popular?.routing.judgment.traceFields(s),
  }));
  return routing.judgment.traceFile([...rows, ...repeats, ...offTopic], { sources: selection.sources });
}
