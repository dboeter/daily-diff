/**
 * What a dated action or an alert asks, as fields code renders: the step, and the limits on it (whom it
 * concerns, from which version, who is exempt) in the source row's own words. The calendar of 2027-01-01 told
 * every reader to rename a row key, and left out that batches reading a volume directory need no change.
 */

import { plainText } from "./entries.ts";

export interface ActionTerms {
  /** The first clause, without "Recommended:". */
  step: string;
  /** The clauses behind it that say when or for whom it does not hold, or from which version it does. */
  limits: string[];
}

/** Who is exempt, or the only case a change holds for. */
const EXEMPTION =
  /\b(?:except|unless|excluding|exempt|unaffected|other than|needs? no|no (?:changes?|action) (?:is |are )?(?:needed|required)|(?:is|are) not affected|(?:do|does|will) not (?:apply|affect)|(?:might|may|can|will) (?:still )?keep|only (?:for|in|on|if|when|applies|affects)|only\s[^.;]{1,80}?\s(?:remains?|stays?|continues?|(?:is|are) affected)|(?:is|are) excluded|keeps? working|still (?:works?|accepts?)|continues? to (?:apply|work)|(?:tier|regions?|accounts?|workspaces?|users?) only)\b/i;
/** The versions or the cohort a change holds for. "14.3 LTS+" ends without a word boundary. */
const SCOPE =
  /\b(?:and|or) (?:above|later|higher|newer|earlier|below)\b|\b\d[\d.]*(?: LTS)?\+|\bversions? (?:before|prior|up to|from|\d)|\b(?:created|issued|enrolled) (?:on or )?(?:before|after)\b/i;
/** Opens the part of a clause that holds the limit: what stands before it is the change again. */
const TURN = /,\s+(?:though|although|but|while)\s+(.+)$/i;

/** The end of a step: what follows a colon explains it. "e.g." ends nothing. */
const STEP_END = /[:;](?=\s)|(?<!\b(?:e\.g|i\.e|etc|vs))[.!?](?=\s|$)/;
/** The end of a limit, which a colon is not: "Accounts on the free tier: no change is needed". */
const LIMIT_END = /;(?=\s)|(?<!\b(?:e\.g|i\.e|etc|vs))[.!?](?=\s|$)/;

/** A text's parts between `end`s. A mark inside `code` or a number ends none. */
function clausesOf(text: string, end: RegExp): string[] {
  const code: string[] = [];
  const held = plainText(text).replace(/`[^`]*`/g, (c) => `\uE000${code.push(c) - 1}\uE001`);
  return held
    .split(end)
    .map((c) => c.replace(/\uE000(\d+)\uE001/g, (_, i: string) => code[Number(i)] ?? "").trim())
    .filter(Boolean);
}

const isLimit = (clause: string): boolean => EXEMPTION.test(clause) || SCOPE.test(clause);

function limitIn(clause: string): string[] {
  const tail = TURN.exec(clause)?.[1];
  if (tail && EXEMPTION.test(tail)) {
    const before = clause.slice(0, clause.length - tail.length);
    return isLimit(before) ? [clause] : [tail];
  }
  return isLimit(clause) ? [clause] : [];
}

const limitsOf = (text: string): string[] => clausesOf(text, LIMIT_END).flatMap(limitIn).map(capitalized);

const capitalized = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** The step and the limits of an action's text; a step of "" for a text without words. */
export function actionTerms(text: string): ActionTerms {
  const asked = text.replace(/^\s*Recommended:\s*/, "");
  const [first = ""] = clausesOf(asked, STEP_END);
  const rest = plainText(asked)
    .slice(first.length)
    .replace(/^[\s:;.!?]+/, "");
  return { step: capitalized(first), limits: limitsOf(rest) };
}

/** Words that say nothing about which limit a text tells, those of an exemption among them. */
const COMMON = new Set(
  "action actions affect affected affects applies apply exempt required requires unaffected about above after before being between change changes could during every from have into later need needs only other over still than that their them then there these they this those through under until when where which while will with without would your".split(
    " ",
  ),
);
/** Letters of a word compared, so "reading" and "reads" are one. */
const STEM_CHARS = 4;

/** The names, figures and longer words a limit cannot be told without. */
function keyWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{N}_]+(?:\.\d+)*/gu) ?? [];
  return new Set(
    words
      .filter((w) => /[\d_]/.test(w) || (w.length >= STEM_CHARS && !COMMON.has(w)))
      .map((w) => (/[\d_]/.test(w) ? w : w.slice(0, STEM_CHARS))),
  );
}
/** Share of a limit's key words a text needs to tell it: a writer rewords, but keeps names and versions. */
const TOLD_MIN = 0.5;

/** The limits in `source` that `story` does not tell. */
export function lostLimits(story: string, source: string): string[] {
  const told = keyWords(story);
  return limitsOf(source).filter((limit) => {
    const words = [...keyWords(limit)];
    return words.length > 0 && words.filter((w) => told.has(w)).length / words.length < TOLD_MIN;
  });
}
