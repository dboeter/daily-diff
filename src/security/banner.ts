/**
 * The security banner (`.scratch/security-section/spec.md`, "Shape"): a line per severe event, written
 * by code, above Highlights on every page published that day and at the top of the Overview (from
 * `highlights.json`'s `banner` key). A story is a line on the day it is first seen, once per event.
 * No model prose: free prose is where security claims went wrong (issue 05 of the 11-10 review).
 */

import fs from "node:fs";
import path from "node:path";
import { linkKey, recentIn, siteOf, type SpottedLog, type Story } from "../spotted/pool.ts";
import {
  dropBannerRepeats,
  rankFresh,
  type SameEventVerdicts,
  type StoryDrop,
} from "../spotted/same-event.ts";
import type { AskJev } from "../core/jev.ts";
import { SECURITY, SPOTTED } from "../core/strings.ts";
import { cell, linkUrl } from "../reports/markdown.ts";
import type { About, SecurityDecision } from "./stories.ts";

/** One line of the banner, as `highlights.json` stores it for the Overview and the messages. */
export interface BannerLine {
  id: string;
  title: string;
  url: string;
  /** The article's site ("wiz.io"), or "a Hacker News post" for a text post. */
  source: string;
  /** The story's publish date, UTC. */
  date: string;
  /** What the event concerns: the Teams post carries `ai_lab` and `data_tool` (`src/cli/notify.ts`). */
  about: About;
  /** Who is affected and what to do, as shown (`withAdvice`); absent on a line `withAdvice` has not seen. */
  advice?: string;
}

/**
 * The banner-grade stories (`SecurityDecision.banner`) first seen today, one per link: a story the
 * Spotted log has from an earlier day, under its id or another copy of its link, showed its banner
 * then, or had no banner (Jev down) and gets none later. A carried story is from yesterday's log.
 * Ranked (`rankFresh`); copies of a link keep the highest-ranked.
 */
export function bannerStories(
  stories: Story[],
  decisions: Map<string, SecurityDecision>,
  log: SpottedLog,
  dateStr: string,
): Story[] {
  const seenBefore = new Set(
    Object.values(log.items)
      .filter((e) => e.firstSeen < dateStr)
      .map((e) => linkKey(e.url)),
  );
  const isNew = (s: Story) => {
    const first = log.items[s.id]?.firstSeen;
    return !s.carried && (first === undefined || first >= dateStr) && !seenBefore.has(linkKey(s.url));
  };
  const links = new Set<string>();
  return rankFresh(stories, recentIn(dateStr)).filter((s) => {
    if (decisions.get(s.id)?.banner !== true || !isNew(s) || links.has(linkKey(s.url))) return false;
    links.add(linkKey(s.url));
    return true;
  });
}

export function bannerLine(s: Story, about: About): BannerLine {
  const textPost = linkKey(s.url) === linkKey(s.discussionUrl);
  return {
    id: s.id,
    title: s.title,
    url: s.url,
    source: textPost ? SECURITY.bannerPost(SPOTTED.sources[s.source]) : siteOf(s.url),
    date: s.published.slice(0, 10),
    about,
  };
}

/**
 * Today's banner lines: the banner stories, one per event (`dropBannerRepeats`), the highest-ranked
 * first. A banner story has an `about` (`detailDecision`); one without is no line.
 */
export async function bannerLines(
  stories: Story[],
  decisions: Map<string, SecurityDecision>,
  opts: { apiKey?: string; cache: SameEventVerdicts | null; dateStr: string; ask?: AskJev },
): Promise<{
  lines: BannerLine[];
  /** The stories dropped as repeats of a higher one, for `same-event-trace.json` (step `banner`). */
  drops: StoryDrop[];
  nextCache: SameEventVerdicts | null;
}> {
  const lineOf = (s: Story): BannerLine[] => {
    const about = decisions.get(s.id)?.about;
    return about ? [bannerLine(s, about)] : [];
  };
  if (stories.length < 2) return { lines: stories.flatMap(lineOf), drops: [], nextCache: opts.cache };
  const check = await dropBannerRepeats(stories, opts);
  return {
    lines: check.kept.flatMap(lineOf),
    drops: check.repeats.map((s) => ({
      step: "banner",
      story: s,
      of: check.matches.get(s.id),
      fields: check.traceFields(s),
    })),
    nextCache: check.nextCache,
  };
}

/** `highlights.json`'s banner lines (`SECURITY.bannerKey`); none when absent, a malformed line left out. */
export function bannerOf(file: unknown): BannerLine[] {
  const lines = (file as Record<string, unknown> | null)?.[SECURITY.bannerKey];
  if (!Array.isArray(lines)) return [];
  return lines.filter((l): l is BannerLine => {
    const b = l as Partial<BannerLine> | null;
    const { advice = "" } = b ?? {};
    const fields = [b?.id, b?.title, b?.url, b?.source, b?.date, b?.about, advice];
    return fields.every((f) => typeof f === "string");
  });
}

/** The banner lines an earlier run of the day published; none on the day's first run. */
export function publishedBanner(dateStr: string, digestsDir = "digests"): BannerLine[] {
  const file = path.join(digestsDir, dateStr, "highlights.json");
  if (!fs.existsSync(file)) return [];
  try {
    return bannerOf(JSON.parse(fs.readFileSync(file, "utf-8")));
  } catch (err) {
    console.error(`  [security] ${file} not read: ${err instanceof Error ? err.message : err}`);
    return [];
  }
}

/**
 * A character that Markdown, or GitHub's formulas between `$`, would take out of a text. A "(" behind a "]"
 * too: in a link's text, marked reads "\[a\](b)" as a link. Not an underscore inside a name, which is no
 * emphasis: `neutralizeGitHubRefs` has to recognize "acme/my_repo#12".
 */
const MARKUP = /[\\`*~<$[\]]|(?<=\])\(|&(?=#?\w+;)|_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])_/gu;

/**
 * A web address without the mark, quote or bracket behind it; a pair of its own, as in "XZ_(software)", stays.
 * It ends before what looks like a character code, which Markdown decodes in a link too.
 */
const ADDRESS = /https?:\/\/(?:\([^\s()<>]*\)|(?!&#?\w+;)[^\s()<>"`|\\^{}[\]])+(?<![.,:;!?'’”»*_~])/;
const ADDRESS_OR_MARKUP = new RegExp(`${ADDRESS.source}|${MARKUP.source}`, "gu");

/** A title as Markdown that shows it as written, "__pycache__" and "C:\.data\*.exe" too. */
const titled = (text: string): string => cell(text.replace(MARKUP, "\\$&"));

/** A quote the same, its addresses as links with a clear end: a bare one would take in the "`" behind it. */
const quoted = (text: string): string =>
  cell(text.replace(ADDRESS_OR_MARKUP, (found) => (found.length > 1 ? `<${found}>` : `\\${found}`)));

/**
 * The banner as Markdown: one blockquote, a paragraph per line; "" without lines. A blockquote, as
 * the weekly source (`pageRows`) skips quoted lines and the web UI takes only the one under the H1
 * as the meta line.
 */
export function renderBanner(lines: BannerLine[]): string {
  return lines
    .map((l) => {
      const facts = [`[${titled(l.title)}](${linkUrl(l.url)})`, cell(l.source), l.date].join(" · ");
      return `> ${SECURITY.bannerMarker}${facts}${l.advice ? SECURITY.adviceBreak + quoted(l.advice) : ""}`;
    })
    .join("\n>\n");
}

/**
 * A page with the banner right after the meta line's rule (`assembleReport`): above Highlights on a
 * daily page, above the lede of Weekly Diff, whose first paragraph comes before any heading.
 */
export function withBanner(content: string, banner: string): string {
  const rule = "\n\n---\n\n";
  const at = content.indexOf(rule);
  if (!banner || at === -1) return content;
  const end = at + rule.length;
  return `${content.slice(0, end)}${banner}\n\n${content.slice(end)}`;
}
