/**
 * What a banner line takes from its story's own page: who is affected and what to do about it, quoted.
 * Code splits the page into sentences, Jev picks one for each question and code copies it, so the
 * banner still holds no model prose (`banner.ts`). December 2026's alerts gave a headline only,
 * while Redis asked its users to replace a signing key before their next install.
 */

import { createHash } from "node:crypto";
import { judgeItems, type AskJev, type ChoiceAnswer, type VerdictCache } from "../core/jev.ts";
import { SECURITY, SPOTTED } from "../core/strings.ts";
import { type Article, type Sentence, readArticle } from "../sources/article.ts";
import type { BannerLine } from "./banner.ts";
import { SECURITY_UNSEEN_DAYS, type SecurityVerdicts } from "./stories.ts";

/** Raise it with any change to the questions, the options or the sentence filters: saved picks are asked again. */
const QUESTION_VERSION = 2;
const NO_SENTENCE = "none";

/** Shorter is a label, longer is no line of an alert. */
const SENTENCE_CHARS = { min: 25, max: 400 };
/** Jev takes 255 options; the three articles of December 2026 had 2 to 40 for a question. */
const MAX_OPTIONS = 200;

/** What a reader can be asked to do, as verb stems: "updat" is update and updating. */
const STEPS =
  "updat|upgrad|rotat|replac|revok|remov|delet|disabl|enabl|chang|configur|isolat|pin|patch|check|audit|inspect|" +
  "review|reset|avoid|open|install|reinstall|uninstall|read|block|treat|verify|scan|move|restrict|stop|contact|" +
  "search|look for|run|use|sign out|roll back|log out|make sure|ensure";
const STEP = new RegExp(`\\b(?:${STEPS})(?:e|es|ing)?\\b`, "i");
/** Said to a reader, or an order: 144 of the sentences in JFrog's article name a step, most of them the attacker's. */
const TO_READER = new RegExp(
  "\\b(?:you|your|users|customers|developers|organi[sz]ations|teams|anyone|admins|administrators|recommend(?:ed|s)?|should|must|need to)\\b" +
    `|^["“(]*(?:to be safe|please|do not|don['’]t|never|always|immediately|then|(?:${STEPS})e?)\\b`,
  "i",
);
/** Who can be hit: a condition on the reader, or the versions and people concerned. */
const AFFECTED =
  /\b(?:affect(?:s|ed)|vulnerable|impact(?:s|ed)|at risk|if you|anyone who|(?:users?|customers?|developers?|people|teams?|organi[sz]ations?) (?:of|who|that|on|with|running|using)|versions? (?:before|prior|up to|through|\d)|(?:earlier|all|older) versions|any version)\b/i;

const options = (sentences: Sentence[], filter: (text: string) => boolean): Record<string, Sentence> =>
  Object.fromEntries(
    sentences
      .map((s, i): [string, Sentence] => [`s${i + 1}`, s])
      .filter(([, { text }]) => {
        const fits = text.length >= SENTENCE_CHARS.min && text.length <= SENTENCE_CHARS.max;
        // A sentence ending in a colon opens a list, which the quote would leave out.
        return fits && !text.endsWith(":") && filter(text);
      })
      .slice(0, MAX_OPTIONS),
  );

interface Candidates {
  affected: Record<string, Sentence>;
  step: Record<string, Sentence>;
}

const candidatesOf = ({ sentences }: Article): Candidates => ({
  affected: options(sentences, (t) => AFFECTED.test(t)),
  step: options(sentences, (t) => STEP.test(t) && TO_READER.test(t)),
});

const OPTIONS_ARE =
  "`title` names a security event and `site` published an article on it. Each option is a sentence of that article, with the heading it stands under.";

/** One choice question per list of candidates; a list without any is not asked. */
function questionsOf({ affected, step }: Candidates): object {
  return {
    ...(Object.keys(affected).length
      ? {
          affected: {
            type: "choice",
            instructions: `${OPTIONS_ARE} Which sentence best lets a reader tell whether the event can hit them: what they installed, run, use or did? A sentence that does not say which product or action it is about is no answer.`,
            criteria: {
              ...affected,
              [NO_SENTENCE]: {
                what: "No sentence tells a reader whether they are affected",
                examples: [
                  "the company says which of its own systems were hit",
                  "a count of the victims",
                  "an advertisement for the author's product",
                ],
              },
            },
          },
        }
      : {}),
    ...(Object.keys(step).length
      ? {
          step: {
            type: "choice",
            instructions: `${OPTIONS_ARE} Which sentence tells a reader who may be hit what to do because of this event? Choose a step that undoes or prevents its harm, such as replacing a key, removing a package, updating to a fixed version or not opening something, over advice that always holds, such as multi-factor authentication. Choose one a reader can follow without the rest of the page.`,
            criteria: {
              ...step,
              [NO_SENTENCE]: {
                what: "No sentence asks a reader to do something about this event",
                examples: [
                  "the company describes its own response",
                  "a description of how the attack works",
                  "a general opinion on security",
                  "an advertisement for the author's product",
                ],
              },
            },
          },
        }
      : {}),
  };
}

/** Jev's answers to the questions that were asked. */
export interface AdviceAnswers {
  affected?: ChoiceAnswer;
  step?: ChoiceAnswer;
}

interface Quoted {
  affected: string | null;
  step: string | null;
}

/** The sentence an answer picked, null for none or a question that was not asked; throws on any other answer. */
function pickedText(answer: ChoiceAnswer | undefined, from: Record<string, Sentence>): string | null {
  if (!Object.keys(from).length) return null;
  const choice = answer?.choice;
  if (choice === NO_SENTENCE) return null;
  const sentence = typeof choice === "string" ? from[choice] : undefined;
  if (!sentence) throw new Error(`Unexpected Jev answers: ${JSON.stringify(answer)}`);
  return sentence.text;
}

/**
 * Under this the choice is spread over sentences on different products: on 2026-12-28 Jev picked "Vulnerable
 * in 3.34.14", said of one of three editors, at 0.12. The step has no such bar: the sentences it is spread
 * over ask for the same thing.
 */
const MIN_AFFECTED_CONFIDENCE = 0.3;

function quotedOf(answers: AdviceAnswers, { affected, step }: Candidates): Quoted {
  const who = pickedText(answers.affected, affected);
  const quoted = {
    // An entry written by hand may have the choice alone.
    affected: (answers.affected?.confidence ?? 1) >= MIN_AFFECTED_CONFIDENCE ? who : null,
    step: pickedText(answers.step, step),
  };
  return quoted.affected === quoted.step ? { ...quoted, affected: null } : quoted;
}

const adviceText = ({ affected, step }: Quoted): string =>
  [...(affected ? [SECURITY.affected(affected)] : []), step ? SECURITY.step(step) : SECURITY.noStep].join(
    " ",
  );

const MULTIPLIERS: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  m: 1e6,
  million: 1e6,
  b: 1e9,
  bn: 1e9,
  billion: 1e9,
};

/** A text's figures as numbers, so "4k" and "4,000" are one. */
const figuresOf = (text: string): Set<number> =>
  new Set(
    [...text.matchAll(/(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s?(k|m|bn?|thousand|million|billion)\b)?/gi)].map(
      ([, digits = "", unit = ""]) =>
        Math.round(Number(digits.replaceAll(",", "")) * (MULTIPLIERS[unit.toLowerCase()] ?? 1) * 100),
    ),
  );

/** The submitted title, or the page's own when the submitted one states a figure the page does not. */
function titleFor(line: BannerLine, article: Article): string {
  const known = figuresOf(article.text);
  return article.title && [...figuresOf(line.title)].some((n) => !known.has(n)) ? article.title : line.title;
}

interface Item {
  id: string;
  title: string;
  site: string;
  candidates: Candidates;
}

const adviceId = (line: BannerLine): string => `${line.id}#advice`;

/** Over all that Jev reads: the page's sentences, and the title and site they are judged against. */
const fingerprintOf = ({ title, site, candidates }: Item): string =>
  createHash("sha256")
    .update(JSON.stringify([QUESTION_VERSION, title, site, candidates]))
    .digest("hex")
    .slice(0, 16);

/** A text post has no article: the sentences on its page are the comments. */
const isTextPost = (line: BannerLine): boolean =>
  Object.values(SPOTTED.sources).some((name) => line.source === SECURITY.bannerPost(name));

/**
 * The banner lines with their `advice`, and with the page's own title where the submitted one states
 * a figure the page lacks. A page or an answer that is missing gives the line that says so, or what an
 * earlier run of the day showed (`published`). Never throws.
 */
export async function withAdvice(
  lines: BannerLine[],
  opts: {
    apiKey?: string;
    cache: SecurityVerdicts | null;
    dateStr: string;
    ask?: AskJev;
    /** The banner lines today's pages already carry, on a second run. */
    published?: BannerLine[];
  },
): Promise<{
  lines: BannerLine[];
  nextCache: SecurityVerdicts | null;
  /** `advice` for the story's row in `security-trace.json`; nothing for a story without a banner line. */
  traceFields(id: string): Record<string, unknown>;
}> {
  if (!lines.length) return { lines, nextCache: opts.cache, traceFields: () => ({}) };
  const read = await Promise.all(
    lines.map(async (line) => ({ line, article: isTextPost(line) ? null : await readArticle(line.url) })),
  );
  const items = read.flatMap(({ line, article }): Item[] => {
    if (!article) return [];
    return [
      {
        id: adviceId(line),
        title: titleFor(line, article),
        site: line.source,
        candidates: candidatesOf(article),
      },
    ];
  });
  const hasOptions = ({ candidates: { affected, step } }: Item): boolean =>
    Object.keys(affected).length + Object.keys(step).length > 0;
  const judgment = await judgeItems(items.filter(hasOptions), {
    ...opts,
    cache: opts.cache as VerdictCache<AdviceAnswers> | null,
    tag: "security",
    request: ({ title, site, candidates }) => ({
      state: { title, site },
      questions: questionsOf(candidates),
    }),
    decide: (answers: AdviceAnswers, { candidates }) => ({ quoted: quotedOf(answers, candidates) }),
    fingerprint: fingerprintOf,
    unseenDays: SECURITY_UNSEEN_DAYS,
  });
  const byId = new Map(items.map((item) => [item.id, item]));
  const quotedFor = (item: Item): Quoted | null =>
    hasOptions(item) ? (judgment.verdicts.get(item.id)?.quoted ?? null) : { affected: null, step: null };
  return {
    lines: lines.map((line) => {
      const item = byId.get(adviceId(line));
      const quoted = item && quotedFor(item);
      if (quoted) return { ...line, title: item.title, advice: adviceText(quoted) };
      const before = opts.published?.find((p) => p.id === line.id);
      return before?.advice && before.advice !== SECURITY.unreadStep
        ? { ...line, title: before.title, advice: before.advice }
        : { ...line, title: item?.title ?? line.title, advice: SECURITY.unreadStep };
    }),
    nextCache: judgment.nextCache as SecurityVerdicts | null,
    traceFields(id) {
      const line = lines.find((l) => l.id === id);
      if (!line) return {};
      const item = byId.get(adviceId(line));
      if (!item) return { advice: { read: false } };
      const { relevance: _relevance, ...answers } = judgment.traceFields(item);
      return { advice: { read: true, quoted: quotedFor(item), ...answers } };
    },
  };
}
