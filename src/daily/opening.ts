/** Monday's opening: the first story of the Weekly Diff, which otherwise reaches readers of the edition as a link. */

import { DAILY_EDITION } from "../core/strings.ts";
import { plainText } from "./entries.ts";
import { HEADLINE_MAX_WORDS, STORY_MAX_WORDS } from "./prompt.ts";

export interface Opening {
  /** The story's heading in the Weekly Diff; "" when it is too long for a headline. */
  headline: string;
  /** Its first paragraph, cut after a whole sentence, and a link to the page. */
  markdown: string;
}

const wordCount = (markdown: string): number => plainText(markdown).split(/\s+/).filter(Boolean).length;

/** The opening of the edition of `date` from the Weekly Diff's page; undefined when its first section opens with no prose. */
export function weeklyOpening(page: string, date: string): Opening | undefined {
  const [, body = ""] = page.split(/\n---\n([\s\S]*)/);
  const [, heading = "", section = ""] = /^## (.+)\n+([\s\S]*)/m.exec(body) ?? [];
  const paragraph =
    section
      .split(/\n\s*\n/)[0]
      ?.replace(/\s*\n\s*/g, " ")
      .trim() ?? "";
  if (!paragraph || /^(?:[-*|>#]\s?|\d+\. )/.test(paragraph)) return undefined;

  const sentences: string[] = [];
  for (const sentence of paragraph.split(/(?<=[.!?])\s+(?=[\p{Lu}“"[])/u)) {
    if (wordCount([...sentences, sentence].join(" ")) > STORY_MAX_WORDS) break;
    sentences.push(sentence);
  }
  if (!sentences.length) return undefined;
  const headline = plainText(heading);
  return {
    headline: wordCount(headline) <= HEADLINE_MAX_WORDS ? headline : "",
    markdown: `${sentences.join(" ")} [${DAILY_EDITION.weeklyLink}](#${date}/weekly)`,
  };
}
