/**
 * The story security question: whether a fresh community story is a security event,
 * and for a flagged one its kind, severity, who makes the claim and what it concerns, through `judgeItems`,
 * cached in `digests/security-verdicts.json` and traced in `security-trace.json`. A flagged
 * story carries the 🔓 marker on the pages, and a banner-grade one is a banner line (`banner.ts`,
 * `.scratch/security-section/spec.md`).
 *
 * The questions and the bars are the spike's (`spike/results.md`, 2026-11-11):
 * its counts hold only for this wording and this state, so change them together
 * or replay first.
 */

import path from "node:path";
import {
  askJev,
  judgeItems,
  type DroppedReason,
  loadItemsFile,
  saveItemsFile,
  type AskJev,
  type ChoiceAnswer,
  type RankedBy,
  type VerdictCache,
} from "../core/jev.ts";
import { isUserPost, siteOf, type Story } from "../spotted/pool.ts";
import type { AdviceAnswers } from "./advice.ts";

const SCOPE = "an AI tool, an AI model provider or AI service, or a data platform or data tool";

export const SECURITY_QUESTIONS = {
  is_security: {
    type: "noul",
    instructions:
      "Does the story described by `title` (and `description` when present), linked from `site`, " +
      `report a specific security or privacy event that concerns ${SCOPE}?`,
    criteria: {
      true:
        "It reports a breach, hack, leak or exposure of data, secrets or personal data; a malicious " +
        "or compromised package or extension; a concrete vulnerability or exploit in a named product; " +
        "or a patch, postmortem or vendor statement about such an event",
      false:
        "Anything else: a research paper or general essay on a class of attack; a new security tool, " +
        "scanner or sandbox; AI safety, misuse, moderation, policy or law; security news about " +
        "something that is not AI or data tooling; an ordinary bug, outage, release or opinion",
    },
  },
  kind: {
    type: "choice",
    instructions: "What kind of story is described by `title` (and `description` when present)?",
    criteria: {
      incident: {
        what: "A security or privacy incident that happened in a named product or service",
        examples: [
          "a provider was hacked and customer data exposed",
          "a malicious extension was published under a tool's name",
          "a tool sent users' personal data to third parties",
        ],
      },
      vulnerability: {
        what: "A concrete flaw or exploit in a named product, with no breach reported",
        examples: [
          "a prompt injection that makes a named agent leak tokens",
          "a sandbox escape in a named tool",
        ],
      },
      fix: {
        what: "A patch, postmortem, vendor statement or remediation guide for an incident or vulnerability",
        examples: ["a postmortem on a compromised extension", "a release that closes a reported leak"],
      },
      none: {
        what: "Not a specific security or privacy event in a named product",
        examples: [
          "a model release",
          "a research paper on attacks",
          "a new security scanner",
          "an essay on AI safety",
          "a policy story",
        ],
      },
    },
  },
  severity: {
    type: "score",
    instructions:
      "Suppose the story described by `title` and `description` is a security or privacy event. " +
      "How much does it ask of the people who use the product or service it names?",
    criteria: [
      {
        what: "Nothing: not a security or privacy event, or one with no effect on users",
        examples: ["a model release", "a theoretical attack on no named product"],
      },
      {
        what: "Worth knowing: a real flaw or exposure, limited in reach or already closed, no action needed now",
        examples: ["a fixed bug that leaked a setting", "a vulnerability that needs unusual conditions"],
      },
      {
        what: "Act now: users should update, uninstall or rotate credentials, or data of many users was exposed",
        examples: [
          "a backdoored release of a popular extension",
          "a breach that exposed customer data",
          "a tool that sends account details to every site it visits",
        ],
      },
    ],
  },
  claim_by: {
    type: "choice",
    instructions: "Who stands behind the claim in the story described by `title`, `description` and `site`?",
    criteria: {
      vendor_or_researcher: {
        what: "The affected vendor itself or a security firm or researcher publishing its own findings",
        examples: ["a vendor postmortem", "a security firm's write-up of a backdoor it found"],
      },
      press: {
        what: "A news outlet reporting the event",
        examples: ["a Bloomberg or Forbes article on a breach"],
      },
      individual: {
        what: "One user's report, forum post or blog post, not confirmed by anyone else in the text",
        examples: ["a Tell HN post", "a GitHub issue by one user", "a personal blog's allegation"],
      },
      unclear: { what: "The text does not show who makes the claim, or there is no claim" },
    },
  },
  about: {
    type: "choice",
    instructions:
      "Whose product, service or data is hit by the event in the story described by `title`, `description` " +
      "and `site`? Answer for the victim, not for the attacker or the attacker's tools.",
    criteria: {
      ai_lab: {
        what: "Anthropic, OpenAI or Google, or one of their own products",
        examples: ["Claude Code", "ChatGPT", "Codex", "Gemini CLI", "the OpenAI API"],
      },
      ai_tool: {
        what: "Any other AI company, AI tool, model, model hub or AI service",
        examples: [
          "an inference or model-hosting provider",
          "an agent framework on PyPI",
          "models on Hugging Face",
          "an MCP server",
        ],
      },
      data_tool: {
        what: "A data platform or data tool",
        examples: ["PostgreSQL", "Databricks", "Snowflake", "dbt", "Airflow", "a data pipeline library"],
      },
      other: {
        what: "A company, government or app outside AI and data tooling, or no single product",
        examples: [
          "a delivery company's customer database, even when the attacker used AI",
          "a government agency",
          "a trend across many companies",
        ],
      },
    },
  },
};

type ClaimBy = keyof typeof SECURITY_QUESTIONS.claim_by.criteria;
export type About = keyof typeof SECURITY_QUESTIONS.about.criteria;

const { is_security: _flagQuestion, ...detailQuestions } = SECURITY_QUESTIONS;
/** Asked of every story. Alone it costs about 490 tokens a story, the first four about 1,370 (2026-11-14). */
const FLAG_QUESTIONS = { is_security: _flagQuestion };
/**
 * Asked of a flagged story only, about 1,170 tokens before `about` was added. Jev answers each question on its own: asked apart,
 * the flag (0.95/0.94, 0.03/0.03) and these (severity 1.98/1.98, 0.95/0.91, 1.92/1.92, same kind and
 * claim) matched the spike's answers to all four (2026-11-14).
 */
const DETAIL_QUESTIONS = detailQuestions;

export interface FlagAnswers {
  is_security: { noul: number };
}

export interface DetailAnswers {
  kind: ChoiceAnswer;
  /** Probability-weighted level, 0–2. */
  severity: { score: number; confidence?: number };
  claim_by: ChoiceAnswer;
  /** What the event concerns: decides the banner (not `other`) and the Teams post (`ai_lab`, `data_tool`). */
  about: ChoiceAnswer;
}

/** Spike: 15 of 17 true stories found, 5 false hits of 363 (all security news outside the scope). */
export const FLAG_MIN = 0.6;
/**
 * Lowered from the spike's 1.5 (maintainer, 2026-12-06) to take in the prompt leaks at inference providers
 * of 2026-11-22 (1.17 to 1.25); `about` drops the out-of-scope events the lower bar lets in.
 */
export const BANNER_MIN_SEVERITY = 1.15;
/**
 * One person's claim is never a banner, however many points it has (maintainer, 2026-11-13: points
 * say a story is popular, not true). The Claude Code email leak (severity 1.92) was a GitHub issue.
 */
const BACKED_BY: readonly ClaimBy[] = ["vendor_or_researcher", "press"];
/**
 * What Jev gives the vendor, a researcher and the press together, under which a claim counts as one person's,
 * whatever the likeliest single answer. The tweet on a "trojan" in Claude Desktop opened every page of
 * 2026-12-28 at 0.60; the true alerts of 2026-11-14 to 2027-01-01 have 0.68 or more. On 2027-01-02, after this
 * was set, a Dev.to post was an alert at 0.54.
 */
export const BACKED_MIN = 0.65;
/**
 * A banner is about AI or data tooling: 3 of the 6 banner-grade events of 2026-11-14 to 12-06 were not.
 * The pilot drops DoorDash's breach and a trend article; Character.ai's auction still passes as an AI
 * service (`.scratch/security-section/spec.md`, "The fifth question").
 */
const BANNER_ABOUT: ReadonlySet<About> = new Set(["ai_lab", "ai_tool", "data_tool"]);

export interface SecurityDecision {
  flagged: boolean;
  /**
   * Banner-grade: flagged, severe, and claimed by the vendor, a researcher or the press. Null when a
   * flagged story's detail answers are missing (its call failed), so a missed banner reads apart from "no".
   */
  banner: boolean | null;
  /**
   * The claim is the vendor's, a researcher's or the press's (BACKED_MIN), on a page of theirs: a post on a
   * forum or social network confirms nothing (`isUserPost`). Null when the detail answers are missing
   * (not flagged, or its call failed); anything but true shows as not confirmed (`SECURITY.unconfirmed`).
   */
  confirmed: boolean | null;
  /** What the event concerns; null when the detail answers are missing. */
  about: About | null;
}

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const unexpected = (a: unknown): never => {
  throw new Error(`Unexpected Jev answers: ${JSON.stringify(a)}`);
};

/** Throws on an unexpected shape, so a new call counts as failed and a saved entry is asked again. */
export function flagDecision(a: FlagAnswers): { flagged: boolean } {
  if (!isNumber(a?.is_security?.noul)) unexpected(a);
  return { flagged: a.is_security.noul >= FLAG_MIN };
}

const isChoice = (v: unknown, criteria: object): v is string =>
  typeof v === "string" && Object.hasOwn(criteria, v);

/** Whether the vendor, a researcher or the press stands behind a claim, by what Jev gives the three together. */
function isBacked({ choice, probabilities }: ChoiceAnswer): boolean {
  // An entry written by hand may have the choice alone.
  const sum = BACKED_BY.reduce((p, by) => p + (probabilities?.[by] ?? (choice === by ? 1 : 0)), 0);
  return Math.round(sum * 100) / 100 >= BACKED_MIN;
}

/**
 * Whether a flagged story is banner-grade, by its answers alone (`judgeSecurityStories` also looks at its
 * link); throws on an unexpected shape, so a new call counts as
 * failed (a new answer without `about` fails in `judgeSecurityStories`). A saved entry from before
 * `about` was asked (2026-12-06) has no `about`: it keeps its `confirmed`, gets `about: null` and no
 * banner, so a day Jev is down, or a pinned entry, does not lose it. A banner needs `about`.
 */
export function detailDecision(a: DetailAnswers): {
  banner: boolean;
  confirmed: boolean;
  about: About | null;
} {
  const kind = a?.kind?.choice;
  const claim = a?.claim_by?.choice;
  const about = a?.about === undefined ? null : a.about?.choice;
  if (
    !isNumber(a?.severity?.score) ||
    !isChoice(kind, SECURITY_QUESTIONS.kind.criteria) ||
    !isChoice(claim, SECURITY_QUESTIONS.claim_by.criteria) ||
    (about !== null && !isChoice(about, SECURITY_QUESTIONS.about.criteria))
  ) {
    return unexpected(a);
  }
  const confirmed = isBacked(a.claim_by);
  const known = about as About | null;
  return {
    banner: a.severity.score >= BANNER_MIN_SEVERITY && confirmed && known !== null && BANNER_ABOUT.has(known),
    confirmed,
    about: known,
  };
}

/**
 * One file for all stages: a story's flag under its id, its other answers under `<id>#detail`, and for
 * a banner line the sentences picked from its page under `<id>#advice` (`advice.ts`).
 */
export type SecurityVerdicts = VerdictCache<FlagAnswers | DetailAnswers | AdviceAnswers>;

export const SECURITY_VERDICTS_FILE = path.join("digests", "security-verdicts.json");
export const SECURITY_UNSEEN_DAYS = 30;
const detailId = (story: Story): string => `${story.id}#detail`;

/** Missing file → empty cache. Unreadable or malformed → null: every story is asked and nothing is saved. */
export function loadSecurityVerdicts(file = SECURITY_VERDICTS_FILE): SecurityVerdicts | null {
  return loadItemsFile(file, "security");
}

export function saveSecurityVerdicts(cache: SecurityVerdicts, file = SECURITY_VERDICTS_FILE): void {
  saveItemsFile(cache, file);
}

/**
 * The stories of saved verdicts that make a security claim nobody but one person backs, or that has no
 * answer yet. `urlOf`: a story's link, as a claim in a post is one person's (`isUserPost`).
 */
export function unconfirmedStories(
  cache: SecurityVerdicts | null,
  urlOf: (id: string) => string | undefined = () => undefined,
): Set<string> {
  const items = cache?.items ?? {};
  const holds = (check: () => boolean): boolean => {
    try {
      return check();
    } catch {
      return false;
    }
  };
  return new Set(
    Object.entries(items).flatMap(([id, entry]) => {
      const isFlagged = holds(() => flagDecision(entry.answers as FlagAnswers).flagged);
      const detail = items[`${id}#detail`]?.answers as DetailAnswers | undefined;
      const isConfirmed =
        detail && !isUserPost(urlOf(id) ?? "") && holds(() => detailDecision(detail).confirmed);
      return isFlagged && !isConfirmed ? [id] : [];
    }),
  );
}

/** The spike's state: title, description when present, site. */
function securityState(story: Story): object {
  return {
    title: story.title,
    ...(story.description ? { description: story.description } : {}),
    site: siteOf(story.url),
  };
}

export interface SecurityJudgment {
  /** Each story Jev decided (saved verdicts included); a flagged story whose detail call failed has `banner: null`. */
  decisions: Map<string, SecurityDecision>;
  /** "keywords" when the flag stage fell back: then nothing new is flagged (no keyword rule exists). */
  rankedBy: RankedBy;
  nextCache: SecurityVerdicts | null;
  /** The flag's answers and `decided`, then a flagged story's other answers and their `detail_decided`. */
  traceFields(story: Story): Record<string, unknown>;
  traceFile(rows: object[], header: Record<string, unknown>): string;
}

/**
 * Two stages through `judgeItems`, one cache: the flag question for every story not in the cache,
 * then the kind, severity, claim and about questions for each flagged story without saved answers (one
 * saved before `about` was asked is kept, see `detailDecision`). No fingerprint:
 * a story's text flips between filled and empty when its page fetch fails (11 of 103 stories seen on
 * two days or more, 2026-11-07 to 11-10, none from empty to filled), so a text hash would only ask
 * again. Without a key, or when more than half the new calls fail, nothing new is flagged: there is no
 * keyword fallback, since the spike found keywords cannot tell a security event ("60k former agents
 * revealed").
 */
export async function judgeSecurityStories(
  stories: Story[],
  opts: { apiKey?: string; cache: SecurityVerdicts | null; dateStr: string; ask?: AskJev },
): Promise<SecurityJudgment> {
  const flag = await judgeItems(stories, {
    ...opts,
    cache: opts.cache as VerdictCache<FlagAnswers> | null,
    tag: "security",
    request: (story) => ({ state: securityState(story), questions: FLAG_QUESTIONS }),
    decide: (a: FlagAnswers) => flagDecision(a),
    unseenDays: SECURITY_UNSEEN_DAYS,
  });
  const flagged = stories.filter((s) => flag.verdicts.get(s.id)?.flagged);
  const asDetail = (s: Story): Story => ({ ...s, id: detailId(s) });
  // detailDecision lets a saved entry lack `about`; a new answer without it is a failed call, or it
  // would be saved and never asked again.
  const ask = opts.ask ?? askJev;
  const askDetail: AskJev = async (state, questions, apiKey) => {
    const r = await ask(state, questions, apiKey);
    if ((r.answers as Partial<DetailAnswers> | null)?.about === undefined)
      throw new Error(`Jev left out about: ${JSON.stringify(r.answers)}`);
    return r;
  };
  const detail = await judgeItems(flagged.map(asDetail), {
    ...opts,
    cache: flag.nextCache as VerdictCache<DetailAnswers> | null,
    tag: "security",
    request: (story) => ({ state: securityState(story), questions: DETAIL_QUESTIONS }),
    decide: (a: DetailAnswers) => detailDecision(a),
    ask: askDetail,
    unseenDays: SECURITY_UNSEEN_DAYS,
  });
  const decisions = new Map<string, SecurityDecision>();
  for (const s of stories) {
    const f = flag.verdicts.get(s.id);
    if (!f) continue;
    const d = f.flagged ? detail.verdicts.get(detailId(s)) : undefined;
    const isPost = isUserPost(s.url);
    decisions.set(s.id, {
      flagged: f.flagged,
      banner: f.flagged ? (d ? d.banner && !isPost : null) : false,
      confirmed: d ? d.confirmed && !isPost : null,
      about: d?.about ?? null,
    });
  }
  const decided = [...decisions.values()];
  console.log(
    `  [security] ${stories.length} stories: ${decided.filter((d) => d.flagged).length} flagged, ` +
      `${decided.filter((d) => d.banner).length} banner-grade` +
      (flag.rankedBy === "jev"
        ? ""
        : ` from saved verdicts only (${opts.apiKey ? "too many Jev failures" : "no TYPESAFE_API_KEY"})`),
  );
  return {
    decisions,
    rankedBy: flag.rankedBy,
    nextCache: detail.nextCache as SecurityVerdicts | null,
    traceFields(story) {
      const { relevance: _r, ...f } = flag.traceFields(story);
      if (!decisions.get(story.id)?.flagged) return f;
      const { relevance: _d, decided, ...d } = detail.traceFields(asDetail(story));
      return { ...f, ...d, detail_decided: decided };
    },
    // The flag stage's models and rankedBy head the file; the detail stage's fallback is its own key.
    traceFile: (rows, header) => flag.traceFile(rows, { detail_rankedBy: detail.rankedBy, ...header }),
  };
}

/** Where a story went today: its project's News, a listed lab post, a Spotted row or the Overview's lists. */
export type Placement = "news" | "lab" | "spotted" | "talked_about";

/**
 * `digests/YYYY-MM-DD/security-trace.json`: every judged story with `flagged`, `banner`, `confirmed`,
 * its answers (a flagged story's `about` among them), where today's selection placed it (`placed`) and whether a published page
 * showed it (`shown`; a banner line does). A story placed nowhere gets the reason (`dropped_reason`: Spotted's
 * `cap`, `threshold` or `routing`, or `repeat`; null when it has none), so a flagged story
 * lost to selection reads apart from one a same-event check removed. A banner line's row has its
 * `advice` too (`withAdvice`). The header counts the flagged and banner-grade stories.
 */
export function securityTraceFile(
  stories: Story[],
  judgment: SecurityJudgment,
  placed: Map<string, Placement>,
  shownIds: Set<string>,
  dropped: Map<string, DroppedReason>,
  adviceFields: (id: string) => Record<string, unknown> = () => ({}),
): string {
  const rows = stories.map((s) => {
    const v = judgment.decisions.get(s.id);
    return {
      id: s.id,
      title: s.title,
      source: s.source,
      flagged: v?.flagged ?? null,
      banner: v?.banner ?? null,
      confirmed: v?.confirmed ?? null,
      placed: placed.get(s.id) ?? null,
      ...(placed.has(s.id) ? {} : { dropped_reason: dropped.get(s.id) ?? null }),
      shown: shownIds.has(s.id),
      ...judgment.traceFields(s),
      ...adviceFields(s.id),
    };
  });
  const decided = [...judgment.decisions.values()];
  return judgment.traceFile(rows, {
    flag_min: FLAG_MIN,
    banner_min_severity: BANNER_MIN_SEVERITY,
    backed_min: BACKED_MIN,
    flagged: decided.filter((d) => d.flagged).length,
    banner: decided.filter((d) => d.banner).length,
  });
}
