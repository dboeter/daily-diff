/**
 * What the Trends prose still gets wrong after its prompt: a tour of the tables, a figure told
 * twice, italics, a list in a Signal. Logged and never repaired: a sentence cut by code leaves its
 * neighbours hanging.
 */

import { SECTIONS, TRENDS_FACTS } from "../core/strings.ts";

const NARRATION =
  /\brows? \d+\b|\b\d+ (?:rows|tables)\b|\bin the tables?\b|\bcategory tables?\b|\b(?:the|this) (?:tables?|rows?) (?:shows?|lists?|has|have)\b|\bfacts block\b/i;
/**
 * A number with a unit ("110.12T", "2.2×", "70%"), a grouped one ("19,558") or a plain one of two or
 * three digits ("722 stars"), without its sign. Not the "30" of "30 days", which is a window, nor
 * the digits inside a name or version ("v4.1", "35B-A3B").
 */
const FIGURE =
  /(?<![\w.,])\d[\d,.]*(?:[TBM]\b(?!-)|[%×])|(?<![\w.,])\d{1,3}(?:,\d{3})+\b|(?<![\w.,]|\w-)\d{2,3}(?![\w%×-]|[.,]\d| days?\b)/g;

/** `*text*` or `_text_`, not `**bold**` nor the underscores inside a name. */
const ITALICS = /(?<!\*)\*[^*\s][^*]*\*(?!\*)|(?<!\w)_[^_\s][^_]*_(?!\w)/;

/** Text without its links and dates, whose digits ("v4.1", "2026-12-14") are no figures. */
const plain = (text: string) => text.replace(/\[[^\]]*\]\([^)]*\)|\b\d{4}-\d{2}-\d{2}\b/g, "");

/**
 * Whether a paragraph goes on with the Signal before it: a Signal opens in bold and the paragraph on
 * a quiet part with its fixed words, so a list or a plain paragraph after either belongs to it.
 */
export const continuesSignal = (signal: string, paragraph: string): boolean =>
  (signal.startsWith("**") || signal.startsWith(TRENDS_FACTS.quietLead)) &&
  !/^(?:\*\*|#)/.test(paragraph) &&
  !paragraph.startsWith(TRENDS_FACTS.quietLead);

/**
 * Whether the claim check's answer is the draft with other words: the same headings and marker in
 * the same order, as many Highlights and bold openings, no paragraph or unlinked paragraph more, no
 * link lost and none from outside `source`. So no code fence, preface, closing remark or cut answer
 * is published; a list made prose and two quiet paragraphs made one still pass.
 */
export function sameShape(draft: string, checked: string, source: string): boolean {
  const shape = (text: string) => {
    const lines = text.trim().split(/\r?\n/);
    const blocks = section(text, SECTIONS.signals)
      .split(/\n{2,}/)
      .filter((b) => b.trim());
    return {
      frame: lines.filter((l) => /^(?:#|<!--|```)/.test(l)).join("\n"),
      highlights: section(text, SECTIONS.highlights)
        .split("\n")
        .filter((l) => l.trim()).length,
      openings: blocks.filter((b) => b.startsWith("**")).length,
      blocks: blocks.length,
      unlinked: blocks.filter((b) => !b.includes("](")).length,
      links: new Set([...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]!)),
    };
  };
  const [a, b] = [shape(draft), shape(checked)];
  return (
    checked.trimStart().startsWith("## ") &&
    a.frame === b.frame &&
    a.highlights === b.highlights &&
    a.openings === b.openings &&
    b.blocks > 0 &&
    b.blocks <= a.blocks &&
    b.unlinked <= a.unlinked &&
    [...a.links].every((l) => b.links.has(l)) &&
    [...b.links].every((l) => a.links.has(l) || source.includes(`](${l})`))
  );
}

function section(prose: string, heading: string): string {
  const [, body = ""] = prose.split(`## ${heading}\n`);
  return body.split(/\n(?:## |<!-- )/)[0]!.trim();
}

/** `facts`: the block the prose was written from, whose QUIET lines get one paragraph each. */
export function trendsProseIssues(prose: string, facts = ""): string[] {
  const highlights = section(prose, SECTIONS.highlights);
  const signals = section(prose, SECTIONS.signals);
  const issues: string[] = [];
  const paragraphs = [...highlights.split("\n"), ...signals.split("\n")].filter((l) => l.trim());
  for (const p of paragraphs) {
    const hit = NARRATION.exec(plain(p));
    if (hit) issues.push(`Table narration ("${hit[0]}"): ${p.slice(0, 80)}`);
  }
  const told = new Set(plain(highlights).match(FIGURE) ?? []);
  const twice = [...new Set(plain(signals).match(FIGURE) ?? [])].filter((f) => told.has(f));
  if (twice.length) issues.push(`In Highlights and in Signals: ${twice.join(", ")}`);
  const item = /^(?:[-*]|\d+[.)]) .*/m.exec(signals);
  if (item) issues.push(`List in Signals: ${item[0].slice(0, 80)}`);
  const quiet = signals.split("\n").filter((l) => l.startsWith(TRENDS_FACTS.quietLead)).length;
  const quietFacts = facts.match(/^- QUIET:/gm)?.length ?? 0;
  if (quietFacts && quiet > quietFacts)
    issues.push(`${quiet} paragraphs on quiet parts for ${quietFacts} QUIET fact(s)`);
  for (const p of paragraphs) {
    const hit = ITALICS.exec(plain(p));
    if (hit) issues.push(`Italics: ${hit[0].slice(0, 80)}`);
  }
  return issues;
}
