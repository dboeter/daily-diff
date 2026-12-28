/**
 * Hacker News AI and data stories fetched from the official Firebase API.
 */

import { fetchOk } from "../core/http.ts";
import { plainText } from "../core/rss.ts";
import { contentWords } from "../core/words.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HnStory {
  id: string;
  title: string;
  url: string; // external URL, or HN discussion link if no external URL
  hnUrl: string; // always the HN discussion link
  points: number;
  comments: number;
  createdAt: string;
  /** The linked page's og:description or meta description, or a text post's own text; absent when none. */
  description?: string;
  /** Its article's opening when the page's meta description says less (`storyText`); for the summaries only. */
  opening?: string;
}

export interface HnData {
  stories: HnStory[];
  /** Stories of HN_POPULAR_POINTS or more whose title names neither AI nor data: their topic decides (`popularOnTopic`). */
  popular: HnStory[];
  fetchSuccess: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Stories no page has shown yet; a story shown on an earlier day is kept but not counted. */
const HN_TOP_STORIES = 40;
const HN_STORIES_TO_SCAN = 500;
const HN_BATCH_SIZE = 50;
/**
 * Points past which a title need not name AI or data. The title filter dropped "Judge bans Meta glasses
 * in the Netherlands" (1,218 points) and "Neutrino-2: Frontier 26B Reasoning in 4.8 GB" (759), both on
 * 2026-12-24; 2026-12-14 to 12-27 had 6 to 20 such stories a day.
 */
const HN_POPULAR_POINTS = 300;

const HN_TOPSTORIES_URL = "https://hacker-news.firebaseio.com/v0/topstories.json";
const HN_ITEM_URL = (id: number) => `https://hacker-news.firebaseio.com/v0/item/${id}.json`;

// ---------------------------------------------------------------------------
// Firebase API types
// ---------------------------------------------------------------------------

interface HnFirebaseItem {
  id: number;
  deleted?: boolean;
  dead?: boolean;
  type?: string;
  time?: number;
  title?: string;
  url?: string;
  /** A text post's body (Ask HN), as HTML. */
  text?: string;
  score?: number;
  descendants?: number;
}

const AI_KEYWORD_PATTERNS = [
  /\bai\b/i,
  /\ba\.i\./i,
  /\bllm(s)?\b/i,
  /\bml\b/i,
  /machine learning/i,
  /deep learning/i,
  /neural/i,
  /transformer/i,
  /language model(s)?\b/i,
  /foundation model(s)?\b/i,
  /\brag\b/i,
  /agent(s)?\b/i,
  /openai/i,
  /anthropic/i,
  /claude/i,
  /chatgpt/i,
  /gemini/i,
  /copilot/i,
  // A model named with its version names no lab ("Opus 5.5 being nerfed" was missed, 2026-11-09).
  // The version is required: alone, "opus" is an audio codec and "haiku" a poem.
  // Claude's names need a dotted version from 3 up: "Sonnet 18" and "Opus 131" are poetry and music,
  // and the Opus codec's releases are 1.0 to 1.5.
  /\b(opus|sonnet|haiku)[ -][3-9]\.\d/i,
  /\b(gpt|llama|qwen|deepseek|mistral|grok|glm|kimi)[ -]?v?\d/i,
];

/**
 * Without these the Data page has no HN stories to spot: the AI list admits AI
 * stories only. Spark, Iceberg and Arrow only with "Apache" or as their Python
 * packages: bare, they match "tip of the iceberg", Meta's Muse Spark model and
 * arrow functions.
 */
export const DATA_KEYWORD_PATTERNS = [
  /\bdatabases?\b/i,
  /\bsql\b/i,
  /\bpostgres(ql)?\b/i,
  /\bsqlite\b/i,
  /\bduckdb\b/i,
  /\bclickhouse\b/i,
  /\bsnowflake\b/i,
  /\bdatabricks\b/i,
  /\bbigquery\b/i,
  /\bapache (spark|iceberg|arrow)\b/i,
  /\bpy(spark|iceberg|arrow)\b/i,
  /\bspark sql\b/i,
  /\bparquet\b/i,
  /\bdbt\b/i,
  /\bairflow\b/i,
  /\bdagster\b/i,
  /\bkafka\b/i,
  /\bpolars\b/i,
  /\btrino\b/i,
  /data engineering/i,
  /data warehouse/i,
  /data lake/i,
  /lakehouse/i,
  /\betl\b/i,
];

/** Whether an HN story's title or URL matches an AI or a data keyword (`AI_KEYWORD_PATTERNS`, `DATA_KEYWORD_PATTERNS`). */
export function isAiOrDataRelated(item: Pick<HnFirebaseItem, "title" | "url">): boolean {
  const text = `${item.title ?? ""} ${item.url ?? ""}`;
  return [...AI_KEYWORD_PATTERNS, ...DATA_KEYWORD_PATTERNS].some((pattern) => pattern.test(text));
}

function toHnStory(item: HnFirebaseItem): HnStory {
  const id = String(item.id);
  const hnUrl = `https://news.ycombinator.com/item?id=${id}`;
  // A text post links no page: its own text is its description, as a Lobste.rs submitter's is.
  const description = item.url ? "" : plainText(item.text ?? "");

  return {
    id,
    title: item.title ?? "(untitled)",
    url: item.url ?? hnUrl,
    hnUrl,
    points: item.score ?? 0,
    comments: item.descendants ?? 0,
    createdAt: item.time ? new Date(item.time * 1000).toISOString() : new Date(0).toISOString(),
    ...(description ? { description } : {}),
  };
}

// ---------------------------------------------------------------------------
// Article descriptions
// ---------------------------------------------------------------------------

/**
 * The model saw titles only, and on 2026-10-19 summaries guessed what an
 * article argues ("Neural networks are clean": "when properly regularized…").
 * A page's own description is one request per story, cut short: a slow or
 * huge page only loses its description.
 */
const DESCRIPTION_TIMEOUT_MS = 8000;
/** The `<head>` is near the top; a `text()` on a 20 MB page would be a timeout, not a cap. */
const DESCRIPTION_MAX_BYTES = 64 * 1024;
export const DESCRIPTION_MAX_CHARS = 300;

/** Some sites write `name="og:description"`. `\s` before each attribute, so `data-name=` is not one. */
const META_KEYS = [/\s(?:property|name)=["']og:description["']/i, /\sname=["']description["']/i];

/** `og:description`, else `<meta name="description">`, as plain text; "" when neither. */
export function metaDescription(html: string, maxChars = DESCRIPTION_MAX_CHARS): string {
  const tags = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => tag);
  for (const key of META_KEYS) {
    for (const tag of tags) {
      if (!key.test(tag)) continue;
      const content = tag.match(/\scontent=(?:"([^"]*)"|'([^']*)')/i);
      const text = plainText(content?.[1] ?? content?.[2] ?? "", maxChars);
      if (text) return text;
    }
  }
  return "";
}

/** The first `maxBytes` of an HTML page, null for another content type; throws when the request fails. */
export async function fetchHtml(url: string, maxBytes = DESCRIPTION_MAX_BYTES): Promise<string | null> {
  const res = await fetchOk(url, { timeoutMs: DESCRIPTION_TIMEOUT_MS });
  if (!res.headers.get("content-type")?.includes("text/html") || !res.body) {
    await res.body?.cancel();
    return null;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel();
  // Cut at the limit: the last chunk's size depends on the network, so without the cut a meta tag
  // just past it was read on one run and not another (and always on a replay, served as one chunk).
  return Buffer.concat(chunks).subarray(0, maxBytes).toString("utf8");
}

/**
 * An opening is cut at 800 characters, not 300: on 2026-11-26 "Multiagent coding is the future"
 * (kalzumeus.com, no meta description) opened with 300 characters of the author's career, and the
 * summary written from them described that. The first 800 reach the subject, and its summary was
 * right (one story, tested 2026-11-28).
 */
export const OPENING_MAX_CHARS = 800;
/** Under this a paragraph is a byline, caption or button label, not the article's text. */
const OPENING_MIN_PARAGRAPH_CHARS = 80;
/** Not `<form>`: an ASP.NET page wraps its whole body in one. */
export const NOT_ARTICLE =
  /<(script|style|noscript|svg|nav|header|footer|aside|figure|template)\b[\s\S]*?<\/\1>/gi;
export const ARTICLE_SCOPES = [
  /<article\b[\s\S]*?(?:<\/article>|$)/i,
  /<main\b[\s\S]*?(?:<\/main>|$)/i,
  /<body\b[\s\S]*$/i,
];

/**
 * A bot check's whole title, which can come with a 200: on 2026-11-28 Bloomberg's ("Bloomberg - Are
 * you a robot?") would have made three stories' opening its "supports JavaScript and cookies"
 * notice. Whole titles, so an article about CAPTCHAs keeps its text.
 */
const BOT_CHECK_TITLE =
  /^\s*(?:.{0,30}\bare you a robot\??|just a moment\.*|access denied|attention required!?(?: \| cloudflare)?|verify you are human|captcha)\s*$/i;
/** Whether a page is a bot check instead of the article it stands for. */
export const isBotCheck = (html: string): boolean =>
  BOT_CHECK_TITLE.test(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
/** A page's request for JavaScript, which is not the article's text. */
export const ASKS_FOR_SCRIPT =
  /enable JavaScript|browser supports JavaScript|JavaScript is (?:disabled|required)/i;
/** Another notice on a page that lets the fetch through. */
const NOTICE_PARAGRAPH =
  /^(?:sign up|subscribe)\b|cookie (?:policy|settings|preferences)|we use cookies|not a robot/i;

/**
 * The first paragraphs of a page's article (`<article>`, else `<main>`, else `<body>`: the first
 * with a paragraph, so a teaser `<article>` in an aside is skipped), as plain text cut at
 * `maxChars`; "" when it has none, as a page that renders in the browser does, or when the page is
 * a bot check.
 */
export function articleOpening(html: string, maxChars = OPENING_MAX_CHARS): string {
  if (isBotCheck(html)) return "";
  const page = html.replace(NOT_ARTICLE, " ");
  for (const scope of ARTICLE_SCOPES) {
    const paragraphs = [...(page.match(scope)?.[0] ?? "").matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(([, p]) => plainText(p ?? "", Infinity))
      .filter(
        (p) =>
          p.length >= OPENING_MIN_PARAGRAPH_CHARS && !NOTICE_PARAGRAPH.test(p) && !ASKS_FOR_SCRIPT.test(p),
      );
    if (paragraphs.length) return plainText(paragraphs.join(" "), maxChars);
  }
  return "";
}

/** A page's meta description (also the agents and data reports' release announcements); "" on any failure. */
export async function pageDescription(url: string, maxChars = DESCRIPTION_MAX_CHARS): Promise<string> {
  try {
    const html = await fetchHtml(url);
    return html ? metaDescription(html, maxChars) : "";
  } catch {
    return "";
  }
}

/** A project's own post: its site, docs or pricing are what it shows, so they keep their description. */
const SHOWS_ITS_SITE = /^(?:Show|Launch) HN\b/i;
const GITHUB_PAGE = /^https?:\/\/(?:www\.)?github\.com\//i;

/** A text's letters and digits alone, so a title compares equal whatever its punctuation and case. */
const lettersOf = (text: string): string => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Whether a text names something its story's title does; a site's slogan as the page description does not. */
function isOnSubject(text: string, title: string): boolean {
  const words = new Set(contentWords(title));
  return contentWords(text).some((w) => words.has(w));
}

/**
 * Whether a page's description is only its article's first words, as blog software cuts them: Simon
 * Willison's on Claude 5.6 stopped at "but appear to be …", before his point (2026-12-22).
 */
function isCutOpening(description: string, opening: string): boolean {
  const [start, whole] = [lettersOf(description), lettersOf(opening)];
  return whole.length > start.length && whole.startsWith(start);
}

/**
 * How far a page is read again for its article's opening: 19 of 29 pages without one in the first
 * DESCRIPTION_MAX_BYTES had one here (2026-12-28).
 */
const OPENING_MAX_BYTES = 512 * 1024;

/** The opening of the article at `url`, whose first DESCRIPTION_MAX_BYTES are `html`; "" without one. */
async function openingAt(url: string, html: string): Promise<string> {
  const opening = articleOpening(html);
  if (opening || GITHUB_PAGE.test(url)) return opening;
  try {
    return articleOpening((await fetchHtml(url, OPENING_MAX_BYTES)) ?? "");
  } catch {
    return "";
  }
}

/**
 * A community story's page description and, without one on the story's subject, the opening of its
 * article. A description that is the title again counts as none; one that shares no word with it (a
 * site's slogan; 58 of 490 stories of 2026-12-08 to 12-27) comes with the opening, and so does one that
 * is only the opening's first words.
 * The opening is a field of its own, for the summaries prompt only: news matching and Jev read the
 * description, and on 2026-11-26 an essay's opening named Claude Code and Codex in passing, which
 * would have made it News of both. Not for a release announcement or a site: a landing page's body
 * describes nothing. Nor for a GitHub repo: its README starts past DESCRIPTION_MAX_BYTES, with badges
 * and links.
 */
export async function storyText(
  url: string,
  title: string,
): Promise<{ description?: string; opening?: string }> {
  try {
    const html = await fetchHtml(url);
    if (!html) return {};
    const own = metaDescription(html);
    const description = lettersOf(own) === lettersOf(title) ? "" : own;
    if (description && SHOWS_ITS_SITE.test(title)) return { description };
    if (description && isOnSubject(description, title)) {
      const opening = articleOpening(html);
      return isCutOpening(description, opening) ? { description, opening } : { description };
    }
    const opening = await openingAt(url, html);
    if (!description) return opening ? { opening } : {};
    return isOnSubject(opening, title) ? { description, opening } : { description };
  } catch {
    return {};
  }
}

/**
 * A site's own page: its home (the root only), or its pricing, plans, about, features, docs or download page, at most
 * behind a locale. Its description describes the site, not the story: on 2026-12-13 "Claude Ultra
 * Plan now only 10x Pro" linked claude.com/pricing, and the summary turned the plan list into a price.
 * A query or fragment names something on the page (WordPress's `/?p=4521`), so that is no general page.
 */
const LOCALE = String.raw`(?:[a-z]{2}(?:-[a-z]{2})?/)?`;
// No locale before a home page: `/en/` and a section's `/ai/` look alike.
const HOME_PATH = /^\/(?:index\.html?)?$/i;
const NAMED_PATH = new RegExp(
  String.raw`^/${LOCALE}(?:pricing|plans|about|about-us|features|docs|download|downloads)(?:/index)?(?:\.html?)?/?$`,
  "i",
);

/** `withHome`: whether a home page counts, false where the caller cannot tell a project's own post. */
export function isGeneralPage(url: string, withHome: boolean): boolean {
  let page: URL;
  try {
    page = new URL(url);
  } catch {
    return false;
  }
  if (page.search || page.hash) return false;
  return NAMED_PATH.test(page.pathname) || (withHome && HOME_PATH.test(page.pathname));
}

async function withDescription(story: HnStory): Promise<HnStory> {
  if (story.url === story.hnUrl) return story;
  if (!SHOWS_ITS_SITE.test(story.title) && isGeneralPage(story.url, true)) return story;
  return { ...story, ...(await storyText(story.url, story.title)) };
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

/**
 * The top AI and data stories, and separately the popular stories on any other subject. `isShown(story)`:
 * a story a page showed, or a copy of its link, stays in the result, for its latest counts, but does not
 * count toward HN_TOP_STORIES, so the cut yields stories no page has shown.
 */
export async function fetchHnData(isShown: (story: HnStory) => boolean = () => false): Promise<HnData> {
  try {
    const topResp = await fetch(HN_TOPSTORIES_URL, {
      headers: { "User-Agent": "daily-diff/1.0" },
    });
    if (!topResp.ok) {
      console.error(`  [hn] topstories: HTTP ${topResp.status}`);
      return { stories: [], popular: [], fetchSuccess: false };
    }

    const topIds = ((await topResp.json()) as number[]).slice(0, HN_STORIES_TO_SCAN);
    const stories: HnStory[] = [];
    const popular: HnStory[] = [];
    let unshown = 0;

    for (let i = 0; i < topIds.length && unshown < HN_TOP_STORIES; i += HN_BATCH_SIZE) {
      const batchIds = topIds.slice(i, i + HN_BATCH_SIZE);
      const items = await Promise.all(
        batchIds.map(async (id): Promise<HnFirebaseItem | null> => {
          const resp = await fetch(HN_ITEM_URL(id), {
            headers: { "User-Agent": "daily-diff/1.0" },
          });
          if (!resp.ok) {
            console.error(`  [hn] item ${id}: HTTP ${resp.status}`);
            return null;
          }
          return (await resp.json()) as HnFirebaseItem;
        }),
      );

      for (let j = 0; j < items.length && unshown < HN_TOP_STORIES; j += 1) {
        const item = items[j];
        if (!item || item.deleted || item.dead || item.type !== "story" || !item.title) {
          continue;
        }
        if (isAiOrDataRelated(item)) {
          const story = toHnStory(item);
          stories.push(story);
          if (!isShown(story)) unshown += 1;
        } else if ((item.score ?? 0) >= HN_POPULAR_POINTS) {
          popular.push(toHnStory(item));
        }
      }
    }

    const [described, describedPopular] = await Promise.all([
      Promise.all(stories.map(withDescription)),
      Promise.all(popular.map(withDescription)),
    ]);
    console.log(
      `  [hn] ${stories.length} AI and data stories, ${unshown} not shown before (scanned ${topIds.length} topstories), ` +
        `${popular.length} popular ones on another subject, ` +
        `${described.filter((s) => s.description).length} with a description, ` +
        `${described.filter((s) => !s.description && s.opening).length} with only an article opening`,
    );
    return { stories: described, popular: describedPopular, fetchSuccess: stories.length > 0 };
  } catch (err) {
    console.error(`  [hn] fetch failed: ${err}`);
    return { stories: [], popular: [], fetchSuccess: false };
  }
}
