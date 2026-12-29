/**
 * Weekly Diff's length and format, which its prompt asks for: the article of 2026-12-21 had 1,170
 * words, six bullets and bold labels, and no code looked.
 */

import type { SecurityEvent } from "./source.ts";

/** What `buildWeeklyArticlePrompt` asks for. */
export const ARTICLE_WORDS = { min: 700, max: 1000 } as const;
export const ARTICLE_SECTIONS = { min: 3, max: 5 } as const;
/** An article is sent back above this many words: a few too many are not worth a call of the writer. */
const WORDS_CEILING = ARTICLE_WORDS.max * 1.1;
/** A revision with a smaller share of its draft's words, and fewer than ARTICLE_WORDS.min, lost a part of it. */
const MIN_SHARE_KEPT = 0.8;

const LINK_RE = /\]\((https?:[^)\s]+)\)/g;
/** The words a reader sees: without link addresses and marks. */
const visible = (markdown: string): string => markdown.replace(LINK_RE, "]").replace(/[*_`#[\]|]/g, " ");
const wordCount = (markdown: string): number =>
  visible(markdown)
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const headingsOf = (markdown: string): string[] => markdown.match(/^#{1,6} .+$/gm) ?? [];

/** Where an article breaks its format, each as an instruction to its writer; none when it keeps to it. */
export function articleIssues(article: string): string[] {
  const words = wordCount(article);
  const sections = headingsOf(article).length;
  return [
    words > WORDS_CEILING &&
      `It has ${words} words. Shorten it to at most ${ARTICLE_WORDS.max}: cut the facts that matter least to the reader.`,
    // Too few is no fault a revision can put right: it may add nothing.
    sections > ARTICLE_SECTIONS.max &&
      `It has ${sections} sections. Keep at most ${ARTICLE_SECTIONS.max}: leave out what matters least to the reader.`,
    /^\s*(?:[-*+]|\d+[.)])\s/m.test(article) && "It has a list. Write its items as sentences.",
    /\*\*[^*\n]+\*\*/.test(article) && "It has bold text. Write it as plain text.",
    /^\s*\|.*\|\s*$/m.test(article) && "It has a table. Write what matters of it as sentences.",
  ].filter((issue) => issue !== false);
}

const FIGURE_RE = /\d+(?:[.,:-]\d+)*/g;
const all = (text: string, pattern: RegExp): Set<string> => new Set(text.match(pattern) ?? []);
const within = (part: Set<string>, whole: Set<string>): boolean => [...part].every((x) => whole.has(x));

/** The security events an article tells: those it links. */
export const eventsIn = (article: string, security: readonly SecurityEvent[]): SecurityEvent[] =>
  security.filter((e) => article.includes(`](${e.url})`));

/**
 * Whether a revision says nothing its draft does not: no link, figure or heading of its own, whole
 * (no shorter than an article, its first and last paragraph end as sentences), and no remark around it.
 * It also still tells each of the week's `security` events its draft told.
 */
export function isRevisionOf(
  draft: string,
  revised: string,
  security: readonly SecurityEvent[] = [],
): boolean {
  const paragraphs = revised.trim().split(/\n{2,}/);
  const endsAsSentence = (p: string | undefined) => /[.!?][)*"”]*$/.test(p?.trim() ?? "");
  return (
    wordCount(revised) >= Math.min(ARTICLE_WORDS.min, wordCount(draft) * MIN_SHARE_KEPT) &&
    within(all(revised, LINK_RE), all(draft, LINK_RE)) &&
    within(all(visible(revised), FIGURE_RE), all(visible(draft), FIGURE_RE)) &&
    within(new Set(headingsOf(revised)), new Set(headingsOf(draft))) &&
    // Its links are among the draft's, so as many events are the same ones.
    eventsIn(revised, security).length === eventsIn(draft, security).length &&
    endsAsSentence(paragraphs[0]) &&
    endsAsSentence(paragraphs.at(-1))
  );
}
