/**
 * ArXiv AI and data papers fetched via the ArXiv API (Atom feed).
 *
 * Strategy: query cs.AI + cs.CL + cs.LG + cs.DB categories for the newest papers,
 * sorted by submission date, keep those submitted after the newest paper the
 * previous run saw (`digests/arxiv-state.json`), then rank by relevance with
 * TypeSafe's Jev decision model when `TYPESAFE_API_KEY` is set (recency
 * otherwise).
 */

import { nowMs } from "../core/clock.ts";
import fs from "node:fs";
import path from "node:path";
import { sleep } from "../core/date.ts";
import { askJev, droppedFor, jevFailedTooOften, mapJev, renderedAt, type SourceCounts } from "../core/jev.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ArxivPaper {
  id: string;
  title: string;
  summary: string;
  authors: string[];
  published: string;
  updated: string;
  categories: string[];
  url: string;
  pdfUrl: string;
}

export interface ArxivData {
  /** Most relevant first, `relevance` set on a Jev run (absent for a paper whose scoring call failed). */
  papers: (ArxivPaper & { relevance?: number })[];
  fetchSuccess: boolean;
  /** How `papers` was cut down from the 48h pool. */
  rankedBy: "jev" | "recency";
  /** `buildTraceFile` output when ranked by Jev, saved next to the report. */
  traceFile?: string;
  /** State to save after the run's health gate; absent when there were no new papers. */
  nextState?: ArxivState;
}

/** `digests/arxiv-state.json`: where the previous run's pool ended. */
export interface ArxivState {
  /** UTC date of the run that wrote this. */
  date: string;
  /** Submission-time lower bound that run used (ISO). */
  cutoff: string;
  /** Newest submission time in that run's pool (ISO). */
  newest: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * Papers per API request. The three categories see several hundred
 * submissions a day; at the old 50 the pool covered a few hours, so the report
 * was an arbitrary recency slice whatever the ranking.
 */
const ARXIV_PAGE_SIZE = 300;
/**
 * Pages per category. One page reaches back about a day in cs.AI and cs.LG, and
 * the Monday batch holds three days of submissions (Friday afternoon to Monday).
 * Measured 2026-10-05: four pages reach back 77–82 h across three weekdays, so
 * they cover the lighter weekend span; the cap only bounds a run after a gap.
 */
const ARXIV_MAX_PAGES = 4;
/** Papers kept from the ranked pool; the research state takes its top 15. */
export const ARXIV_KEPT_PAPERS = 40;
export const API_URL = "https://export.arxiv.org/api/query";

/**
 * ArXiv categories to search. cs.DB (databases) is the data half's: from
 * 2026-11-10 to 12-09 it had 222 papers, 7.4 a day (8.8 on weekdays, 14 at
 * most), 5.0 a day of them not cross-listed in the other three, so it adds about
 * five papers a day to a pool of several hundred, all in its first page.
 */
const CATEGORIES = ["cs.AI", "cs.CL", "cs.LG", "cs.DB"];

/** Delay between requests (ArXiv asks for 3s). */
const REQUEST_DELAY_MS = 3000;

// ---------------------------------------------------------------------------
// XML helpers (lightweight, no dependency)
// ---------------------------------------------------------------------------

export function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
  const m = xml.match(re);
  return m ? m[1]!.trim() : "";
}

export function extractAllTags(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g");
  const results: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    results.push(m[1]!.trim());
  }
  return results;
}

export function extractAttr(xml: string, tag: string, attr: string): string[] {
  const re = new RegExp(`<${tag}[^>]*${attr}="([^"]*)"[^>]*/?>`, "g");
  const results: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    results.push(m[1]!);
  }
  return results;
}

export function extractLinkHref(xml: string, rel: string): string {
  const re = new RegExp(`<link[^>]*rel="${rel}"[^>]*href="([^"]*)"[^>]*/?>`, "g");
  const m = re.exec(xml);
  return m ? m[1]! : "";
}

// ---------------------------------------------------------------------------
// Parse
// ---------------------------------------------------------------------------

export function parseEntry(entryXml: string): ArxivPaper | null {
  const id = extractTag(entryXml, "id");
  if (!id) return null;

  const title = extractTag(entryXml, "title").replace(/\s+/g, " ");
  const summary = extractTag(entryXml, "summary").replace(/\s+/g, " ");
  const authors = extractAllTags(entryXml, "name");
  const published = extractTag(entryXml, "published");
  const updated = extractTag(entryXml, "updated");
  const categories = extractAttr(entryXml, "category", "term");

  const url = id; // ArXiv id IS the URL (e.g. http://arxiv.org/abs/...)
  const pdfUrl = extractLinkHref(entryXml, "related") || id.replace("/abs/", "/pdf/");

  return { id, title, summary, authors, published, updated, categories, url, pdfUrl };
}

export function parseArxivEntries(xml: string): ArxivPaper[] {
  const entryBlocks = xml.split("<entry>").slice(1);
  const papers: ArxivPaper[] = [];
  for (const block of entryBlocks) {
    const paper = parseEntry("<entry>" + block);
    if (paper) papers.push(paper);
  }
  return papers;
}

// ---------------------------------------------------------------------------
// Relevance ranking (Jev) — the client is in core/jev.ts
// ---------------------------------------------------------------------------

/**
 * Composite scoring: each question judges one property of the paper and
 * `relevanceOf` weighs them in code. One broad "how relevant is this?" question
 * hid several judgments and asked Jev to guess what an audience cares about —
 * an indirection the Jev 1.13 docs list as a failure mode. All questions run in
 * one request, in parallel.
 *
 * `about_llms` and `about_agents_or_code` sort topic. On their own they leave
 * roughly one paper in six near the top score, more than the 40 the prompt
 * takes, so the others separate papers within that group by what a
 * practitioner can use. The data half has its own three, each the counterpart
 * of an AI one (`about_data_systems`, `about_data_engineering`,
 * `widely_used_data_systems`), so a data paper is judged on equal terms
 * (`relevanceOf`).
 */
const RELEVANCE_QUESTIONS = {
  // A Score, not a noul: a paper can be partly about LLMs, and a noul near 0.5
  // means "unsure", not "partly". On 100 papers the old noul put such papers at
  // 0.4–0.65; the Score puts them on level 1 with high confidence.
  about_llms: {
    type: "score",
    instructions: "How central are large language models to the paper described by `title` and `abstract`?",
    criteria: [
      {
        what: "No language model is involved",
        examples: ["image classification", "reinforcement learning for robot control", "optimization theory"],
      },
      {
        what: "A language model is one component or tool, not the subject of the paper",
        examples: [
          "a vision-language model study focused on the visual encoder",
          "an LLM used to label data for a non-language task",
          "a method shown on LLMs among other model types",
        ],
      },
      {
        what: "Large language models or LLM-based agents are the subject of the paper",
        examples: [
          "fine-tuning an LLM",
          "evaluating LLM reasoning",
          "an LLM agent framework",
          "serving or compressing LLMs",
        ],
      },
    ],
  },
  about_agents_or_code: {
    type: "noul",
    instructions:
      "Is the paper described by `title` and `abstract` about AI agents, tool use, or code generation?",
    criteria: {
      true: "The paper studies systems that act in multiple steps, call tools or APIs, or write, repair, or review code",
      false: "The paper studies models that answer in a single step without tools, and not code",
    },
  },
  // The data half's counterparts of about_llms and about_agents_or_code.
  about_data_systems: {
    type: "score",
    instructions:
      "How central are databases and data management systems to the paper described by `title` and `abstract`?",
    criteria: [
      {
        what: "No database or data management system is involved",
        examples: ["an LLM reasoning benchmark", "image classification", "optimization theory"],
      },
      {
        what: "A database or data system is one component or tool, not the subject of the paper",
        examples: [
          "an agent that stores its memory in a vector database",
          "a machine learning model trained on a public dataset",
          "a web application with a database backend",
        ],
      },
      {
        what: "Databases, data management or data processing systems are the subject of the paper",
        examples: [
          "a query optimizer",
          "a storage engine or table format",
          "a stream processing system",
          "data cleaning or integration",
        ],
      },
    ],
  },
  about_data_engineering: {
    type: "noul",
    instructions:
      "Is the paper described by `title` and `abstract` about the systems data engineers build and run: query engines, storage, pipelines, streaming or data quality?",
    criteria: {
      true: "The paper studies systems that store, move, transform, query or check data in practice",
      false:
        "The paper studies theory, data mining or machine learning models, not the systems that run data",
    },
  },
  // Weighed as DOMAIN_APPLICATION_PENALTY: on 2026-10-26 four of ten Research
  // papers were agents for one field (3D image annotation, investing), and
  // about_agents_or_code scored them 0.96-0.98, as high as the coding-agent papers.
  domain_application: {
    type: "noul",
    instructions:
      "Does the paper described by `title` and `abstract` apply language models or agents to one field outside software and data engineering?",
    criteria: {
      true: {
        what: "The contribution serves one specific field",
        examples: [
          "medical imaging",
          "finance or investing",
          "chemistry",
          "optimization modeling",
          "formal mathematics",
        ],
      },
      false: {
        what: "The contribution is general, or about code, software or data work",
        examples: [
          "a coding agent",
          "an agent harness or memory method",
          "a text-to-SQL agent",
          "an LLM evaluation method",
        ],
      },
    },
  },
  proposes_technique: {
    type: "noul",
    instructions: "Does the paper in `abstract` propose a new technique, method, or system?",
    criteria: {
      true: {
        what: "The paper contributes a method, algorithm, system, or tool",
        examples: ["a decoding method", "a fine-tuning recipe", "an agent framework"],
      },
      false: {
        what: "The paper contributes only a benchmark, dataset, survey, or analysis of existing methods",
        examples: ["a new benchmark", "a survey", "a study of why models fail"],
      },
    },
  },
  // Speculative: only meaningful when the paper proposes a technique, so the
  // premise is stated and `relevanceOf` gates the answer on `proposes_technique`.
  // One noul asking both read "no technique" and "needs training" as the same no.
  works_without_training: {
    type: "noul",
    instructions:
      "If the paper in `abstract` proposes a technique, is that technique applied to existing models or systems without training or fine-tuning a model?",
    criteria: {
      true: {
        what: "The technique is applied at inference or integration time",
        examples: [
          "a prompting or decoding method",
          "KV-cache compression",
          "a retrieval pipeline",
          "an agent scaffold or tool",
          "a query optimization or index",
        ],
      },
      false: {
        what: "The technique needs pre-training or fine-tuning",
        examples: ["a fine-tuning recipe", "a new architecture trained from scratch"],
      },
    },
  },
  widely_used_models: {
    type: "noul",
    instructions: "Does `abstract` report results on widely used large language models?",
    criteria: {
      true: {
        what: "Results on a current widely used model family",
        examples: ["GPT-4o", "Claude", "Gemini", "Llama 3", "Qwen", "DeepSeek", "Mistral", "Gemma"],
      },
      false: {
        what: "Results only on small, older, custom, or unnamed models, or no model results",
        examples: ["GPT-2", "BERT", "a 100M-parameter model trained by the authors"],
      },
    },
  },
  widely_used_data_systems: {
    type: "noul",
    instructions: "Does `abstract` report results on widely used data systems?",
    criteria: {
      true: {
        what: "Results on, or built into, a widely used database or data engine",
        examples: [
          "PostgreSQL",
          "DuckDB",
          "Apache Spark",
          "ClickHouse",
          "Snowflake",
          "Apache Kafka",
          "Apache Iceberg",
        ],
      },
      false: {
        what: "Results only on a research prototype, a simulator, or no system results",
        examples: ["a prototype built by the authors", "a cost model evaluated in simulation"],
      },
    },
  },
};

/**
 * Weights for `relevanceOf`, summing to 1 per half. Topic fit (LLMs, or data
 * systems) is half, so an off-topic paper (at most 0.5) never outranks a paper
 * on either half's topic (at least 0.5). The data half reads `about_data_systems`,
 * `about_data_engineering` and `widely_used_data_systems` at the same weights.
 */
const RELEVANCE_WEIGHTS = {
  about_llms: 0.5,
  about_agents_or_code: 0.2,
  /** Applies to proposes_technique × works_without_training: a training-free technique. */
  training_free_technique: 0.1,
  widely_used_models: 0.1,
  code_released: 0.1,
};
/**
 * Share of the relevance a paper loses at `domain_application` 1, scaled by the
 * noul: separate from RELEVANCE_WEIGHTS, which sum to 1. From 0.46 up it drops
 * the 2026-10-26 top paper (nnInteractive Agent, 0.958) below the on-topic ones
 * at 0.87; the cost is that an unsure 0.5 still loses 10%.
 */
export const DOMAIN_APPLICATION_PENALTY = 0.2;
/** Top level of the `about_llms` score, to normalize it to 0–1. */
const ABOUT_LLMS_MAX_LEVEL = RELEVANCE_QUESTIONS.about_llms.criteria.length - 1;

/**
 * A code or model link in the abstract. A regex, not a Jev question: the
 * TypeSafe docs say to keep in code whatever code can decide exactly.
 */
const CODE_LINK_RE = /\b(github\.(com|io)|gitlab\.com|huggingface\.co)\//i;

export function hasCodeLink(abstract: string): boolean {
  return CODE_LINK_RE.test(abstract);
}

export interface JevAnswers {
  /** `score` is the probability-weighted level (Σ level × p), between 0 and the top level. */
  about_llms: { score: number };
  about_agents_or_code: { noul: number };
  /** The data half's (2026-12); absent from traces written before, whose data relevance is then 0. */
  about_data_systems?: { score: number };
  about_data_engineering?: { noul: number };
  widely_used_data_systems?: { noul: number };
  /** Optional: absent from traces written before it was asked, and then no penalty. */
  domain_application?: { noul: number };
  proposes_technique: { noul: number };
  works_without_training: { noul: number };
  widely_used_models: { noul: number };
}

/**
 * Weighted relevance in 0–1: the higher of the AI half's and the data half's,
 * each from its own topic questions and the shared ones, less
 * DOMAIN_APPLICATION_PENALTY for a paper serving one outside field.
 */
export function relevanceOf(answers: JevAnswers, codeReleased: boolean): number {
  const domain = answers.domain_application?.noul ?? 0;
  const W = RELEVANCE_WEIGHTS;
  const shared =
    W.training_free_technique * answers.proposes_technique.noul * answers.works_without_training.noul +
    (codeReleased ? W.code_released : 0);
  const ai =
    (W.about_llms * answers.about_llms.score) / ABOUT_LLMS_MAX_LEVEL +
    W.about_agents_or_code * answers.about_agents_or_code.noul +
    W.widely_used_models * answers.widely_used_models.noul;
  const data =
    (W.about_llms * (answers.about_data_systems?.score ?? 0)) / ABOUT_LLMS_MAX_LEVEL +
    W.about_agents_or_code * (answers.about_data_engineering?.noul ?? 0) +
    W.widely_used_models * (answers.widely_used_data_systems?.noul ?? 0);
  const value = (Math.max(ai, data) + shared) * (1 - DOMAIN_APPLICATION_PENALTY * domain);
  // Throw rather than return NaN: a NaN score would sort arbitrarily yet count as a
  // success, so a changed response shape would never trip the recency fallback.
  if (!Number.isFinite(value)) throw new Error(`Unexpected Jev answers: ${JSON.stringify(answers)}`);
  return value;
}

/** One paper's Jev result: the composite and the raw judgments it came from, kept so the weights can be retuned without rerunning inference. */
export interface JevScore {
  relevance: number;
  answers: JevAnswers;
  codeReleased: boolean;
  /** Versioned model that answered — `jev-latest` is an alias that moves. */
  model: string;
}

export async function scorePaper(paper: ArxivPaper, apiKey: string): Promise<JevScore> {
  // No `categories`: no question reads them, and unused state costs accuracy.
  const { model, answers } = await askJev<JevAnswers>(
    { title: paper.title, abstract: paper.summary },
    RELEVANCE_QUESTIONS,
    apiKey,
  );
  const codeReleased = hasCodeLink(paper.summary);
  return { relevance: relevanceOf(answers, codeReleased), answers, codeReleased, model };
}

export interface RankedPaper {
  paper: ArxivPaper;
  /** null when the scoring call failed. */
  jev: JevScore | null;
}

/**
 * Sort papers by Jev relevance, most relevant first. Input order breaks ties
 * (the sort is stable). Papers whose scoring call failed sort last. Returns
 * null when too many calls failed for the order to mean anything.
 */
export async function rankByRelevance(
  papers: ArxivPaper[],
  apiKey: string,
  score: (paper: ArxivPaper, apiKey: string) => Promise<JevScore> = scorePaper,
): Promise<RankedPaper[] | null> {
  // scorePaper throws on an unexpected answer shape (relevanceOf), which mapJev counts as a failure.
  const { results, failed } = await mapJev(papers, (paper) => score(paper, apiKey), "arxiv");
  if (jevFailedTooOften(failed, papers.length)) return null;
  return papers
    .map((paper, i): RankedPaper => ({ paper, jev: results[i] ?? null }))
    .sort((a, b) => (b.jev?.relevance ?? -1) - (a.jev?.relevance ?? -1));
}

/** Papers kept in the trace — the 40 kept papers plus the next tier, for tuning. */
const TRACE_PAPERS = 100;

/**
 * The trace: per-paper raw judgments for the top of the ranking, one
 * paper per line. Kept so a misranked paper can be traced to an answer or a
 * weight, and so weights can be retuned on past days without rerunning Jev.
 */
export function buildTraceFile(ranked: RankedPaper[], sources?: SourceCounts): string {
  const rows = ranked
    .slice(0, TRACE_PAPERS)
    .flatMap(({ paper, jev }, i) => (jev ? [{ paper, jev, rank: i + 1 }] : []))
    .map(({ paper, jev, rank }) => {
      const a = jev.answers;
      const round = (n: number): number => Math.round(n * 1000) / 1000;
      return JSON.stringify({
        id: paper.id,
        title: paper.title,
        relevance: round(jev.relevance),
        about_llms: round(a.about_llms.score),
        about_agents_or_code: round(a.about_agents_or_code.noul),
        ...(a.about_data_systems ? { about_data_systems: round(a.about_data_systems.score) } : {}),
        ...(a.about_data_engineering ? { about_data_engineering: round(a.about_data_engineering.noul) } : {}),
        ...(a.domain_application ? { domain_application: round(a.domain_application.noul) } : {}),
        proposes_technique: round(a.proposes_technique.noul),
        works_without_training: round(a.works_without_training.noul),
        widely_used_models: round(a.widely_used_models.noul),
        ...(a.widely_used_data_systems
          ? { widely_used_data_systems: round(a.widely_used_data_systems.noul) }
          : {}),
        code_released: jev.codeReleased,
        // Rendered = kept for the research state.
        ...(rank <= ARXIV_KEPT_PAPERS ? renderedAt(rank) : droppedFor("cap")),
      });
    });
  const models = [...new Set(ranked.flatMap((r) => (r.jev ? [r.jev.model] : [])))];
  return (
    `{\n"models": ${JSON.stringify(models)},\n"weights": ${JSON.stringify(RELEVANCE_WEIGHTS)},\n` +
    `"domain_application_penalty": ${DOMAIN_APPLICATION_PENALTY},\n` +
    (sources ? `"sources": ${JSON.stringify(sources)},\n` : "") +
    `"papers": [\n${rows.join(",\n")}\n]\n}\n`
  );
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

const STATE_FILE = path.join("digests", "arxiv-state.json");
/** Pool window when there is no state yet. */
const FIRST_RUN_WINDOW_MS = 48 * 60 * 60 * 1000;

export function loadArxivState(): ArxivState | null {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")) as ArxivState;
  } catch {
    return null;
  }
}

export function saveArxivState(state: ArxivState): void {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + "\n", "utf-8");
}

/**
 * Lower bound on submission time for this run's pool (epoch ms).
 *
 * Not a fixed window from the run time: arXiv announces Sun–Thu at 20:00 ET,
 * each batch holding submissions up to 14:00 ET the day before, so the newest
 * paper the nightly run can see is already more than a day old. The old 48 h window
 * skipped the Tuesday report every week, never showed the Thursday–Friday batch,
 * and clipped every other batch. Taking everything submitted after the newest
 * paper the previous run saw shows each batch exactly once.
 */
export function submissionCutoff(state: ArxivState | null, dateStr: string, now: Date): number {
  // A re-run of the same day (workflow_dispatch) regenerates from the same pool.
  const cutoff = state ? Date.parse(state.date === dateStr ? state.cutoff : state.newest) : NaN;
  return Number.isFinite(cutoff) ? cutoff : now.getTime() - FIRST_RUN_WINDOW_MS;
}

/** State after this run, or undefined when the pool is empty (nothing new to record). */
export function nextArxivState(pool: ArxivPaper[], cutoff: number, dateStr: string): ArxivState | undefined {
  if (pool.length === 0) return undefined;
  const newest = Math.max(...pool.map((p) => Date.parse(p.published)));
  return { date: dateStr, cutoff: new Date(cutoff).toISOString(), newest: new Date(newest).toISOString() };
}

/** Never throws: a failure is an empty result with `fetchSuccess: false`. */
export async function fetchArxivData(dateStr: string, state = loadArxivState()): Promise<ArxivData> {
  try {
    return await fetchArxiv(dateStr, state);
  } catch (err) {
    console.error(`  [arxiv] fetch failed: ${err}`);
    return { papers: [], fetchSuccess: false, rankedBy: "recency" };
  }
}

async function fetchArxiv(dateStr: string, state: ArxivState | null): Promise<ArxivData> {
  const cutoff = submissionCutoff(state, dateStr, new Date(nowMs()));
  const seen = new Map<string, ArxivPaper>();
  let requests = 0;
  // Papers parsed per category over its pages; null when its first page failed.
  const fetched: Record<string, number | null> = {};

  for (const cat of CATEGORIES) {
    fetched[cat] = null;
    for (let page = 0; page < ARXIV_MAX_PAGES; page++) {
      if (requests++ > 0) await sleep(REQUEST_DELAY_MS);
      try {
        const params = new URLSearchParams({
          search_query: `cat:${cat}`,
          sortBy: "submittedDate",
          sortOrder: "descending",
          start: String(page * ARXIV_PAGE_SIZE),
          max_results: String(ARXIV_PAGE_SIZE),
        });

        const resp = await fetch(`${API_URL}?${params}`, {
          headers: { "User-Agent": "daily-diff/1.0" },
        });

        if (!resp.ok) {
          console.error(`  [arxiv] ${cat} page ${page + 1}: HTTP ${resp.status}`);
          break;
        }

        const parsedPapers = parseArxivEntries(await resp.text());
        fetched[cat] = (fetched[cat] ?? 0) + parsedPapers.length;
        for (const paper of parsedPapers) {
          if (!seen.has(paper.id)) seen.set(paper.id, paper);
        }
        console.log(`  [arxiv] ${cat} page ${page + 1}: ${parsedPapers.length} papers`);

        // Sorted newest first: stop once the page reaches the cutoff or runs out.
        const oldest = parsedPapers.at(-1);
        if (parsedPapers.length < ARXIV_PAGE_SIZE || !oldest || Date.parse(oldest.published) <= cutoff) break;
      } catch (err) {
        console.error(`  [arxiv] ${cat} page ${page + 1}: ${err}`);
        break;
      }
    }
  }

  const recent = [...seen.values()]
    .filter((p) => Date.parse(p.published) > cutoff)
    .sort((a, b) => Date.parse(b.published) - Date.parse(a.published));

  const apiKey = process.env["TYPESAFE_API_KEY"];
  const ranked = apiKey ? await rankByRelevance(recent, apiKey) : null;
  // A request Jev rejects (HTTP 400, e.g. a malformed question) fails every paper and lands here too.
  if (apiKey && !ranked)
    console.error(
      "  [arxiv] Too many Jev failures (first error above): ranked by recency, no papers saved to the research state today",
    );
  const papers = (
    ranked ? ranked.map((r) => (r.jev ? { ...r.paper, relevance: r.jev.relevance } : r.paper)) : recent
  ).slice(0, ARXIV_KEPT_PAPERS);
  const rankedBy = ranked ? "jev" : "recency";
  const nextState = nextArxivState(recent, cutoff, dateStr);

  console.log(
    `  [arxiv] ${papers.length} papers by ${rankedBy} ` +
      `(from ${recent.length} submitted after ${new Date(cutoff).toISOString()}, ${seen.size} unique)`,
  );
  return {
    papers,
    fetchSuccess: papers.length > 0,
    rankedBy,
    ...(ranked
      ? {
          traceFile: buildTraceFile(
            ranked,
            Object.fromEntries(Object.entries(fetched).map(([cat, n]) => [cat, { fetched: n }])),
          ),
        }
      : {}),
    ...(nextState ? { nextState } : {}),
  };
}
