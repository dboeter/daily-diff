/**
 * The news "about" question: whether a community story or feed post that names a tracked project is
 * about that project, asked per (item, project) pair through `judgeItems` before the item becomes
 * the project's News (`matchProjectNews`). Cached in `digests/about-verdicts.json`, traced in
 * `about-trace.json`.
 *
 * The question and the bar are the pilot's (2026-11-15, 27 labelled pairs): change them together
 * or pilot again.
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
  type RankedBy,
  type VerdictCache,
} from "../core/jev.ts";
import type { AboutPair, NewsItem } from "./project-news.ts";

export const ABOUT_QUESTIONS = {
  about: {
    type: "noul",
    instructions:
      "Is the story described by `title` (and `description` when present) about `project` itself?",
    criteria: {
      true: "It reports news about the project: a release, feature, change, incident, outage, bug, pricing, policy, adoption decision, benchmark or a guide to using it",
      false:
        "It names the project only in passing: as one of several tools a general product supports or integrates with, as an example in a general essay or workflow story, or in a list of tools",
    },
  },
};

/**
 * Pilot, 2026-11-15: every passing mention scored ≤ 0.59, every real one ≥ 0.71. A small sample and a
 * narrow gap: the closest passing mention was "How I Fight AI Brain Fry" under Claude Code, at 0.59.
 */
export const ABOUT_MIN = 0.65;

export interface AboutAnswers {
  about: { noul: number };
}

export type AboutVerdicts = VerdictCache<AboutAnswers>;

export const ABOUT_VERDICTS_FILE = path.join("digests", "about-verdicts.json");
const ABOUT_UNSEEN_DAYS = 30;

/** Missing file → empty cache. Unreadable or malformed → null: every pair is asked and nothing is saved. */
export function loadAboutVerdicts(file = ABOUT_VERDICTS_FILE): AboutVerdicts | null {
  return loadItemsFile(file, "about");
}

/** Writes the cache, one pair per line. */
export function saveAboutVerdicts(cache: AboutVerdicts, file = ABOUT_VERDICTS_FILE): void {
  saveItemsFile(cache, file);
}

/** Whether the pair is about the project; throws on an unexpected shape, so the pair counts as unanswered. */
function aboutDecision(a: AboutAnswers): { about: boolean } {
  const noul = a?.about?.noul;
  if (typeof noul !== "number" || !Number.isFinite(noul)) {
    throw new Error(`Unexpected Jev answers: ${JSON.stringify(a)}`);
  }
  return { about: noul >= ABOUT_MIN };
}

export interface AboutJudgment {
  /** The pair ids Jev judged not about their project: `matchProjectNews` skips them. */
  notAbout: Set<string>;
  rankedBy: RankedBy;
  nextCache: AboutVerdicts | null;
  /** `about-trace.json`; `repeatPairs`: the pair ids of the items each pool removed as same-day news repeats. */
  traceFile(news: Map<string, NewsItem[]>, repeatPairs: Set<string>): string;
}

/**
 * Ask each pair once. No fingerprint: a story's description flips between filled and empty when its
 * page fetch fails, so a text hash would only ask again. A pair without a verdict (no key, more
 * than half the new calls failed, or its own call failed) is kept: matching by name alone is the
 * fallback. Logs the pair counts.
 */
export async function judgeNewsAbout(
  pairs: AboutPair[],
  opts: { apiKey?: string; cache: AboutVerdicts | null; dateStr: string; ask?: AskJev },
): Promise<AboutJudgment> {
  const judgment = await judgeItems(pairs, {
    ...opts,
    tag: "about",
    request: (pair) => ({
      state: {
        title: pair.title,
        ...(pair.description ? { description: pair.description } : {}),
        project: pair.project,
      },
      questions: ABOUT_QUESTIONS,
    }),
    decide: (a: AboutAnswers) => aboutDecision(a),
    unseenDays: ABOUT_UNSEEN_DAYS,
  });
  const notAbout = new Set(
    pairs.filter((p) => judgment.verdicts.get(p.id)?.about === false).map((p) => p.id),
  );
  console.log(
    `  [about] ${pairs.length} news pairs: ${notAbout.size} not about their project` +
      (judgment.rankedBy === "jev"
        ? ""
        : ` from saved verdicts only (${opts.apiKey ? "too many Jev failures" : "no TYPESAFE_API_KEY"})`),
  );
  return {
    notAbout,
    rankedBy: judgment.rankedBy,
    nextCache: judgment.nextCache,
    traceFile(news, repeatPairs) {
      const rows = pairs.map((p) => {
        const hash = p.id.lastIndexOf("#");
        const itemId = p.id.slice(0, hash);
        const projectId = p.id.slice(hash + 1);
        const v = judgment.verdicts.get(p.id);
        const rank = (news.get(projectId) ?? []).findIndex((n) => n.id === itemId) + 1;
        return {
          id: p.id,
          title: p.title,
          project: p.project,
          is_about: v?.about ?? null,
          ...(notAbout.has(p.id) ? droppedFor("routing") : outcome(rank, repeatPairs.has(p.id))),
          ...withoutRelevance(judgment.traceFields(p)),
        };
      });
      return judgment.traceFile(rows, { about_min: ABOUT_MIN, not_about: notAbout.size });
    },
  };
}

/** The question has no relevance score: a pair Jev did not answer would otherwise get `relevance: null`. */
const withoutRelevance = ({ relevance: _r, ...f }: Record<string, unknown>): Record<string, unknown> => f;

/** A kept pair: its row in the project's News, else a same-day repeat, else cut (full list, another project or copy). */
function outcome(
  rank: number,
  repeat: boolean,
): ReturnType<typeof droppedFor> | ReturnType<typeof renderedAt> {
  if (repeat) return droppedFor("repeat" satisfies DroppedReason);
  return rank > 0 ? renderedAt(rank) : droppedFor("cap");
}
