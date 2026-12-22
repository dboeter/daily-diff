/**
 * What the Trends prose still gets wrong after its prompt: a tour of the tables, a figure told
 * twice, a Signal without a reading. Logged and never repaired: a sentence cut by code leaves its
 * neighbours hanging.
 */

import { SECTIONS, TRENDS_CONTEXT, TRENDS_FACTS } from "../core/strings.ts";

const NARRATION =
  /\brows? \d+\b|\b\d+ (?:rows|tables)\b|\bin the tables?\b|\bcategory tables?\b|\b(?:the|this) (?:tables?|rows?) (?:shows?|lists?|has|have)\b|\bfacts block\b/i;
/**
 * A number with a unit ("110.12T", "2.2×", "70%"), a grouped one ("19,558") or a plain one of two or
 * three digits ("722 stars"), without its sign. Not the "30" of "30 days", which is a window, nor
 * the digits inside a name or version ("v4.1", "35B-A3B").
 */
const FIGURE =
  /(?<![\w.,])\d[\d,.]*(?:[TBM]\b(?!-)|[%×])|(?<![\w.,])\d{1,3}(?:,\d{3})+\b|(?<![\w.,]|\w-)\d{2,3}(?![\w%×-]|[.,]\d| days?\b)/g;

/** Text without its links and dates, whose digits ("v4.1", "2026-12-14") are no figures. */
const plain = (text: string) => text.replace(/\[[^\]]*\]\([^)]*\)|\b\d{4}-\d{2}-\d{2}\b/g, "");

function section(prose: string, heading: string): string {
  const [, body = ""] = prose.split(`## ${heading}\n`);
  return body.split(/\n(?:## |<!-- )/)[0]!.trim();
}

export function trendsProseIssues(prose: string): string[] {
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
  for (const p of signals.split(/\n{2,}/).filter((s) => s && !s.startsWith("#"))) {
    if (p.startsWith(TRENDS_FACTS.quietLead) || p.startsWith(TRENDS_CONTEXT.lead)) continue;
    if (!/(?<!\*)\*[^*\s][^*]*\*(?!\*)/.test(p)) {
      issues.push(`Signal without a reading in italics: ${p.slice(0, 80)}`);
    }
  }
  return issues;
}
