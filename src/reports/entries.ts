/**
 * The entries a Highlight can link: each list item and table row of a page's sections that links
 * its subject (a release, lab post, model, vendor item, policy item, news item, Spotted row). The
 * Highlights call sees each entry numbered ([E3]) and ends each bullet with the number it is based
 * on; code maps the number to the entry's anchor, so the link never comes from a URL the model writes.
 */

import { dropInvisible } from "../core/regex.ts";

/** Entry number → the entry's anchor (`entryAnchor` of its link). */
export type EntryIndex = Map<number, string>;

/** How an entry number is written in the Highlights prompt and in its reply. */
export const entryMarker = (n: number): string => `[E${n}]`;

// Also a list ([E2, E5]: the first counts). Not a link text: a model may echo one.
const MARKER_SRC = String.raw`\[E(\d+)(?:\s*[,;]\s*E?\d+)*\](?:\([^()\s]*\))?`;
const MARKER = new RegExp(MARKER_SRC, "g");
const LIST_ITEM = /^(\s*(?:[-*+]|\d+[.)])\s+)/;
const TABLE_ROW = /^(\s*\|)/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
/** One link of an entry: its target and its text. */
export interface EntryLink {
  url: string;
  text: string;
}

/**
 * A line's Markdown links, not images, in order: each label with its brackets balanced, as the
 * renderer reads "[Θ(n^2.25) [pdf]](…)", and its target with its parentheses balanced.
 */
export function lineLinks(line: string): { label: string; url: string }[] {
  const out: { label: string; url: string }[] = [];
  for (let i = line.indexOf("["); i !== -1; i = line.indexOf("[", i + 1)) {
    if (line[i - 1] === "!" || line[i - 1] === "\\") continue;
    let depth = 0;
    let j = i;
    for (; j < line.length; j++) {
      const c = line[j];
      if (c === "\\") j++;
      else if (c === "`") j = Math.max(j, line.indexOf("`", j + 1));
      else if (c === "[") depth++;
      else if (c === "]" && --depth === 0) break;
    }
    if (depth !== 0 || line[j + 1] !== "(") continue;
    let k = j + 2;
    while (line[k] === " ") k++;
    const angled = line[k] === "<";
    const start = angled ? k + 1 : k;
    let parens = 0;
    let end = start;
    for (; end < line.length; end++) {
      const c = line[end];
      if (angled ? c === ">" : /\s/.test(c ?? "")) break;
      if (c === "(") parens++;
      else if (c === ")" && parens-- === 0) break;
    }
    const url = line.slice(start, end);
    if (!url) continue;
    out.push({ label: line.slice(i + 1, j), url });
    i = end;
  }
  return out;
}

/** A link label as the rendered link's text reads: no code ticks, escapes, emphasis or entities. */
function plainLabel(label: string): string {
  return label
    .replace(/`([^`]*)`/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/(^|[\s(])[*_]([^*_]+)[*_](?=[\s.,;:!?)]|$)/g, "$1$2")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1")
    .replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

// A link the renderer made of bare text (GFM autolink: a URL, www., an e-mail address such as the
// "pty@0.4.0" in "@opencode/pty@0.4.0") is no key: the Markdown has no such link.
const BARE_URL = /^(https?:\/\/|www\.)/i;

/**
 * An entry's anchor on the page: "e" and an FNV-1a hash of its links, each decoded and with its
 * text. All of them, not the first: BigQuery lists several notes under one daily URL, and a
 * release row opens with its project's link. The web UI (site/index.html, `entryAnchor`) computes
 * the same from each entry's own links, so an entry keeps its anchor however the page around it
 * changes. Keep the two identical.
 */
export function entryAnchor(links: readonly EntryLink[]): string {
  const key = links
    .map(({ url, text }) => ({ url: url.trim(), text: text.replace(/\s+/g, " ").trim() }))
    .filter(({ url, text }) => !BARE_URL.test(text) && url !== `mailto:${text}`)
    .map(({ url, text }) => {
      try {
        return `${decodeURI(url)}\n${text}`;
      } catch {
        // A malformed escape: the link as written, on both sides.
        return `${url}\n${text}`;
      }
    })
    .join("\n\n");
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `e${h.toString(36)}`;
}

/**
 * Numbers the entry with these Markdown links as the next of `index`; the same anchor keeps its first
 * number. The anchor is the saved page's, whose links have no invisible characters (`saveFile`).
 */
export function addEntry(index: EntryIndex, links: readonly { label: string; url: string }[]): number {
  const anchor = entryAnchor(
    links.map((l) => ({ url: dropInvisible(l.url), text: plainLabel(dropInvisible(l.label)) })),
  );
  for (const [n, a] of index) if (a === anchor) return n;
  const n = index.size + 1;
  index.set(n, anchor);
  return n;
}

/**
 * `md` with each entry's marker after its list marker or its row's first `|`: every list item and
 * table body row (not a header or separator row, not in a code fence) with a Markdown link. Each
 * is added to `index`.
 */
export function numberEntries(md: string, index: EntryIndex): string {
  const lines = md.split("\n");
  let fence = false;
  return lines
    .map((line, i) => {
      if (/^\s*```/.test(line)) fence = !fence;
      if (fence) return line;
      const links = lineLinks(dropInvisible(line));
      if (!links.length) return line;
      const row = TABLE_ROW.test(line);
      if (row && (TABLE_SEPARATOR.test(line) || TABLE_SEPARATOR.test(lines[i + 1] ?? ""))) return line;
      const lead = (row ? TABLE_ROW : LIST_ITEM).exec(line)?.[1];
      if (lead === undefined) return line;
      return `${lead.trimEnd()} ${entryMarker(addEntry(index, links))} ${line.slice(lead.length).trimStart()}`;
    })
    .join("\n");
}

/** `text` without its entry markers, and a marker alone on its line without that line. */
export function stripEntryMarkers(text: string): string {
  return text
    .replace(new RegExp(String.raw`^[ \t]*(?:${MARKER_SRC}[ \t]*)+\n`, "gm"), "")
    .replace(new RegExp(String.raw`[ \t]*${MARKER_SRC}`, "g"), "");
}

/** What a reply's text says of its entry: the anchor, or why it has none. */
export type EntryRef = { anchor: string } | { missing: true } | { unknown: number };

/** The entry `text` names: its first marker's, looked up in `index`. */
export function entryOf(text: string, index: EntryIndex): EntryRef {
  const n = [...text.matchAll(MARKER)][0]?.[1];
  if (n === undefined) return { missing: true };
  const anchor = index.get(Number(n));
  return anchor ? { anchor } : { unknown: Number(n) };
}

/**
 * The prose cut after each marker: each sentence group with the marker that ends it (and the
 * punctuation right after it: "the Act [E2]."), the rest without one.
 */
export function proseSegments(text: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (const m of text.matchAll(new RegExp(String.raw`(?:[ \t]*${MARKER_SRC})+[.!?;:,)]*`, "g"))) {
    const end = (m.index ?? 0) + m[0].length;
    out.push(text.slice(from, end));
    from = end;
  }
  if (text.slice(from).trim()) out.push(text.slice(from));
  return out.map((s) => s.trim()).filter(Boolean);
}
