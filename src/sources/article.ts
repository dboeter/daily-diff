/**
 * A page read whole: its own title, its text, and its sentences with the heading each stands under.
 * Regex parsing as in `hn.ts`, whose `storyText` needs only a page's description or opening.
 */

import { plainText } from "../core/rss.ts";
import {
  ARTICLE_SCOPES,
  ASKS_FOR_SCRIPT,
  NOT_ARTICLE,
  fetchHtml,
  isBotCheck,
  metaDescription,
} from "./hn.ts";

export interface Sentence {
  /** The last heading above it; "" before the first one. */
  under: string;
  text: string;
}

export interface Article {
  /** The page's own title, without the name the page gives its site behind it; "" when it has none. */
  title: string;
  /** All of the page's text, its title and description included: what a claim about it is checked against. */
  text: string;
  sentences: Sentence[];
}

/** Redis' incident page was 429 KB on 2026-12-27, most of it before the article's own text. */
const ARTICLE_MAX_BYTES = 2 * 1024 * 1024;
/** Marks a heading's line between the block tags, where no page text holds it. */
const HEADING = "\uE000";
const BLOCK_TAG = /<\/?(?:p|li|ul|ol|div|section|blockquote|br|td|tr|dt|dd|pre|h[1-6])\b[^>]*>/gi;
const TITLE_MAX_CHARS = 300;
/**
 * An `<article>` or `<main>` with a smaller part of the page's sentences is a teaser or an empty shell
 * (pluto.security, 2026-12-21: three teasers in `<article>`, the post outside them).
 */
const SCOPE_MIN_SHARE = 0.5;

const SENTENCES = new Intl.Segmenter("en", { granularity: "sentence" });

/** Plain text; `plainText` leaves a space where an inline tag ended before a comma or full stop. */
const textOf = (html: string): string => plainText(html, Infinity).replace(/\s+([,.;:!?)])(?=\s|$)/g, "$1");

/**
 * The HTML on one line, as its own line breaks wrap text and tags. A blank line in preformatted text does end
 * a paragraph: the WireGuard list's page of December 2026 is one `<pre>`, wrapped at 72 characters.
 */
const unwrapped = (html: string): string =>
  html
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, (pre) => pre.replace(/\n\s*\n/g, "<br>"))
    .replace(/\s+/g, " ");

function sentencesOf(html: string): Sentence[] {
  const lines = unwrapped(html)
    .replace(
      /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
      (_, _level, heading: string) => `\n${HEADING}${heading.replace(/<[^>]*>/g, " ")}\n`,
    )
    .replace(BLOCK_TAG, "\n")
    .split("\n");
  const sentences: Sentence[] = [];
  let under = "";
  for (const line of lines) {
    const text = textOf(line.replace(HEADING, ""));
    if (!text) continue;
    if (line.startsWith(HEADING)) under = text;
    else for (const { segment } of SENTENCES.segment(text)) sentences.push({ under, text: segment.trim() });
  }
  return sentences;
}

/** The content of the page's `<meta property>` as plain text; "" when it has none. */
function metaProperty(html: string, property: string): string {
  const tag = new RegExp(String.raw`<meta\b[^>]*\bproperty=["']${property}["'][^>]*>`, "i").exec(html)?.[0];
  const content = /\scontent=(?:"([^"]*)"|'([^']*)')/i.exec(tag ?? "");
  return plainText(content?.[1] ?? content?.[2] ?? "", TITLE_MAX_CHARS);
}

/** What stands between a title and the site's name behind it: "… | Redis", "…- Google Developers Blog". */
const SITE_NAME_SEPARATOR = /\s*[|·–—-]+\s+/g;

const headingsOf = (html: string, level: 1 | 2): string[] =>
  [...html.matchAll(new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)</h${level}>`, "gi"))].map(([, h]) =>
    textOf(h ?? ""),
  );

/**
 * The page's title, cut where its `<h1>` ends or its site's name begins. Headings are read from the whole
 * page: on 51 of 179 sites (2026-12-28) the article's own `<h1>` stood in a `<header>`.
 */
function titleOf(html: string): string {
  const tag = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  const title = metaProperty(html, "og:title") || plainText(tag ?? "", TITLE_MAX_CHARS);
  const site = metaProperty(html, "og:site_name").toLowerCase();
  const h1 = headingsOf(html, 1);
  const headings = [...h1, ...headingsOf(html, 2)];
  for (const { 0: separator, index } of title.matchAll(SITE_NAME_SEPARATOR)) {
    const own = title.slice(0, index);
    const behind = title.slice(index + separator.length);
    if (behind.toLowerCase() === site) return own;
    // A logo can be an `<h1>` too, and its name stand first ("Redis | …"). That name is the one the page gives
    // its site, or the shorter part; when both parts are headings, either can be it.
    const isSiteName = own.toLowerCase() === site || own.length <= behind.length || headings.includes(behind);
    if (h1.includes(own) && !isSiteName) return own;
  }
  return title;
}

/** An HTML page as an article; its sentences come from the narrowest of `<article>`, `<main>` and `<body>` that holds the text. */
export function parseArticle(html: string): Article {
  const page = html.replace(NOT_ARTICLE, " ");
  const title = titleOf(html);
  const scopes = ARTICLE_SCOPES.map((scope) => sentencesOf(page.match(scope)?.[0] ?? ""));
  const most = Math.max(...scopes.map((s) => s.length));
  return {
    title,
    text: [title, metaDescription(html, Infinity), textOf(page)].join("\n"),
    sentences: scopes.find((s) => s.length >= most * SCOPE_MIN_SHARE) ?? [],
  };
}

/** A page that asks for JavaScript and holds less text than this is empty without it: x.com's had 531 characters. */
const SHELL_MAX_CHARS = 1_500;

function isScriptShell({ sentences }: Article): boolean {
  const text = sentences.map((s) => s.text).join(" ");
  return text.length < SHELL_MAX_CHARS && ASKS_FOR_SCRIPT.test(text);
}

/** The page at `url` as an article; null (logged) when it cannot be read or has no text of its own. Never throws. */
export async function readArticle(url: string): Promise<Article | null> {
  let reason = "no text on the page";
  try {
    const html = await fetchHtml(url, ARTICLE_MAX_BYTES);
    const article = html && !isBotCheck(html) ? parseArticle(html) : null;
    if (article?.sentences.length && !isScriptShell(article)) return article;
  } catch (err) {
    reason = err instanceof Error ? err.message : String(err);
  }
  const site = URL.canParse(url) ? new URL(url).hostname : url;
  console.error(`  [article] ${site} not read: ${reason}`);
  return null;
}
