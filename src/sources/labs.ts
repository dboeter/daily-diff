/**
 * The lab posts of the models page: new posts from Anthropic, OpenAI, Google DeepMind and Meta AI.
 *
 * Strategy:
 *   - Discover article URLs via sitemaps, or (Meta AI, whose sitemap answers 403) the post
 *     links on its blog index page; Anthropic's also from the Claude changelog's feed
 *   - Compare with stored state to find new URLs (an edited post is not an announcement)
 *   - Fetch content only for new URLs; on first run, cap at MAX_CONTENT_FETCH_FIRST_RUN per site
 *   - After every run, mark ALL discovered URLs as seen so future runs stay incremental
 *   - Keep the run's new URLs under its UTC date, so a same-day re-run lists them again
 *
 * State is persisted in digests/labs-state.json (committed to git by the Actions workflow).
 */

import { nowMs } from "../core/clock.ts";
import fs from "node:fs";
import path from "node:path";
import { sleep } from "../core/date.ts";
import type { AlsoLink } from "../core/lines.ts";
import { fetchRssFeed } from "../core/rss.ts";
import { CHANGELOG_FEED, changelogPost, isChangelogEntry } from "./claude-changelog.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LabPost {
  url: string;
  title: string;
  lastmod: string;
  content: string;
  site: LabSite;
  /** Lines the same-event check dropped as repeats of this one, linked after it (`alsoText`). */
  also?: AlsoLink[];
}

export type LabSite = "anthropic" | "openai" | "deepmind" | "meta";

/** Every lab, in the order its posts are fetched and listed. */
export const LAB_SITES: LabSite[] = ["anthropic", "openai", "deepmind", "meta"];

interface SiteState {
  /** The last run. While the changelog has never been read, the last run before the first try. */
  lastChecked: string;
  /** url → lastmod string (or "seen" if no lastmod available) */
  seenUrls: Record<string, string>;
  /**
   * The last run's UTC date and the URLs new on that day (none on a first crawl), so
   * a same-day re-run lists the same posts: it rebuilds the models page, and on
   * the 2026-10-23 e2e re-run its 4 lab posts were already seen and gone.
   */
  newOn?: { date: string; urls: string[]; firstRun?: true };
}

export type LabsState = Record<LabSite, SiteState>;

export interface LabsFetchResult {
  site: LabSite;
  isFirstRun: boolean;
  newItems: LabPost[];
  /** Total post URLs discovered on the site's sitemaps or index page (for the first-crawl count line) */
  totalDiscovered: number;
  /** False when the fetch threw (a sub-sitemap that fails is skipped on its own). */
  fetchSuccess: boolean;
  /** The site's posts were read, its changelog was not. */
  changelogFailed?: boolean;
  /** The URLs an earlier run of the day listed and this one does not, as it could not read them. */
  missed: string[];
}

// ---------------------------------------------------------------------------
// Site config
// ---------------------------------------------------------------------------

/** Where a site's post URLs come from. */
type Discovery =
  /** One sitemap; only the URLs under these path prefixes, and those whose path is a launch page's, are posts. */
  | { kind: "sitemap"; url: string; prefixes: string[]; launchPages?: RegExp }
  /** Named sub-sitemaps of a sitemap index; `{name}` in the template is each name. */
  | { kind: "subSitemaps"; names: string[]; template: string }
  /** The post links of an HTML index page (no lastmod); group 1 of the pattern is the post URL. */
  | { kind: "indexPage"; url: string; postLinkPattern: RegExp };

interface SiteConfig {
  discovery: Discovery;
  /**
   * For a site whose pages refuse datacenter IPs: its posts' titles and texts come from this feed. A post
   * the feed does not have keeps its URL-slug title and no text.
   */
  postFeed?: string;
  /** The site name its page titles end with, removed from the Post cell. */
  titleSuffix?: RegExp;
  /** A failed page fetch keeps the post with its URL-slug title and no text, instead of dropping it. */
  slugOnFetchFailure?: boolean;
  /** The site's posts include the Claude changelog's entries (`changelogPosts`). */
  readsChangelog?: boolean;
}

/** The titles and texts of OpenAI's posts (`postFeed`). */
export const OPENAI_FEED = "https://openai.com/news/rss.xml";

const SITE_CONFIGS: Record<LabSite, SiteConfig> = {
  anthropic: {
    discovery: {
      kind: "sitemap",
      url: "https://www.anthropic.com/sitemap.xml",
      prefixes: ["/news/", "/research/", "/engineering/", "/learn/"],
      // A model's launch page is at the root of the site: "/claude-opus-5-6-and-sonnet-5-6". The digit
      // leaves out the other root pages ("/claude-corps").
      launchPages: /^\/claude-[a-z0-9-]*\d[a-z0-9-]*$/,
    },
    readsChangelog: true,
  },
  openai: {
    discovery: {
      kind: "subSitemaps",
      // Fetch only content-focused sub-sitemaps; skip app-category and i18n sitemaps
      names: [
        "research",
        "publication",
        "release",
        "company",
        "engineering",
        "milestone",
        "learn-guides",
        "safety",
        "product",
      ],
      template: "https://openai.com/sitemap.xml/{name}/",
    },
    // Article pages return 403 from datacenter IPs (Cloudflare WAF); the sitemaps do not. The feed is not
    // the discovery: it lacked 2 of the 19 posts of 2026-12-14 to 12-27. Unverified on CI.
    postFeed: OPENAI_FEED,
  },
  deepmind: {
    discovery: { kind: "sitemap", url: "https://deepmind.google/sitemap.xml", prefixes: ["/blog/"] },
    titleSuffix: /\s+[—|-]\s+Google DeepMind$/,
  },
  meta: {
    // The sitemap answers 403 and the blog has no RSS feed (2026-11-15); the index page answers 200.
    // The index also links "/blog/" and "/blog/?page=2", which the one-segment slug leaves out.
    discovery: {
      kind: "indexPage",
      url: "https://ai.meta.com/blog/",
      postLinkPattern: /href="((?:https:\/\/ai\.meta\.com)?\/blog\/[^"/?#]+\/?)"/gi,
    },
    // Unverified on CI: Meta may answer 403 to GitHub's runners as OpenAI does, so a post whose
    // page fails keeps its slug title, and without page text it makes no Highlight.
    slugOnFetchFailure: true,
  },
};

/**
 * Sites, subdomains included, on which the makers of models publish. The daily edition calls the page of a
 * maker that is missing a report, not an announcement.
 */
const MAKER_SITES = [
  "anthropic.com",
  "claude.com",
  "openai.com",
  "blog.google",
  "googleblog.com",
  "deepmind.google",
  "gemini.google",
  "ai.google.dev",
  "aistudio.google.com",
  "cloud.google.com",
  "meta.ai",
  "ai.meta.com",
  "mistral.ai",
  "deepseek.com",
  "qwen.ai",
  "kimi.ai",
  "kimi.com",
  "moonshot.ai",
  "minimax.io",
  "z.ai",
  "x.ai",
  "tencent.ai",
  "primeintellect.ai",
  "thinkingmachines.ai",
];

/** A maker's forum, such as `community.openai.com`: its posts are its users'. */
const FORUM_HOST = /^(?:community|discuss|forum)\./;

/** Whether a link is a model maker's own page (`mistral.ai/news/…`, `api-docs.deepseek.com/…`). */
export function isMakerPage(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { hostname } = new URL(url);
  if (FORUM_HOST.test(hostname)) return false;
  return MAKER_SITES.some((site) => hostname === site || hostname.endsWith(`.${site}`));
}

/** Max articles to fetch full content for on the very first run (per site). */
const MAX_CONTENT_FETCH_FIRST_RUN = 25;
/** Characters of page text forwarded to the LLM per article. */
const MAX_CONTENT_LENGTH = 1_500;
/** Polite delay between individual page GETs (ms). */
const FETCH_DELAY_MS = 300;
/** Per-request timeout (ms). */
const FETCH_TIMEOUT_MS = 10_000;

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

const WEB_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; daily-diff/1.0; +https://github.com/dboeter/daily-diff)",
  Accept: "text/html,application/xml,text/xml,*/*",
  "Accept-Language": "en-US,en;q=0.9",
};

async function httpGet(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { headers: WEB_HEADERS, signal: controller.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.text();
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Sitemap parsing (plain-text XML; no DOM needed)
// ---------------------------------------------------------------------------

export function parseSitemapUrls(xml: string): Array<{ loc: string; lastmod?: string }> {
  const results: Array<{ loc: string; lastmod?: string }> = [];
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const loc = block.match(/<loc>\s*(.*?)\s*<\/loc>/)?.[1];
    const lastmod = block.match(/<lastmod>\s*(.*?)\s*<\/lastmod>/)?.[1];
    if (loc) results.push({ loc, lastmod });
  }
  return results;
}

/**
 * One entry per URL, with its latest lastmod. OpenAI lists some URLs in two
 * sub-sitemaps: on 2026-10-22 two of eight "new" articles were listed twice.
 */
export function dedupeSitemapUrls(
  urls: Array<{ loc: string; lastmod?: string }>,
): Array<{ loc: string; lastmod?: string }> {
  const byLoc = new Map<string, { loc: string; lastmod?: string }>();
  for (const u of urls) {
    const prev = byLoc.get(u.loc);
    if (!prev || (u.lastmod ?? "") > (prev.lastmod ?? "")) byLoc.set(u.loc, u);
  }
  return [...byLoc.values()];
}

/** The post URLs an index page links, absolute, once each, in page order. `pattern` needs the g flag. */
function parseIndexLinks(html: string, pattern: RegExp, baseUrl: string): string[] {
  const urls = new Set<string>();
  for (const m of html.matchAll(pattern)) {
    if (!m[1]) continue;
    // One form per post (the state is keyed by the exact URL): a link without its trailing slash,
    // or in another case, would otherwise read as a new post. Meta AI serves a slug in any case
    // (checked 2026-12-05), so the lowercased path is the same page.
    const url = new URL(m[1], baseUrl);
    url.pathname = url.pathname.toLowerCase();
    if (!url.pathname.endsWith("/")) url.pathname += "/";
    urls.add(url.href);
  }
  return [...urls];
}

export function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex[\s>]/.test(xml);
}

// ---------------------------------------------------------------------------
// HTML content extraction
// ---------------------------------------------------------------------------

export function extractTitle(html: string): string {
  return (
    // Prefer OpenGraph title for cleaner strings
    (
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']{1,200})["']/i)?.[1] ??
      html.match(/<meta[^>]+content=["']([^"']{1,200})["'][^>]+property=["']og:title["']/i)?.[1] ??
      html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1] ??
      ""
    ).trim()
  );
}

export function extractText(html: string): string {
  // Prefer <main> or <article> to avoid nav/header/footer boilerplate
  const source =
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ??
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)?.[1] ??
    html;

  return source
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CONTENT_LENGTH);
}

/** Derive a human-readable title from the last URL path segment. */
export function titleFromUrl(url: string): string {
  try {
    const slug = new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
    return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return url;
  }
}

// ---------------------------------------------------------------------------
// URL discovery
// ---------------------------------------------------------------------------

function isLaunchPage(site: LabSite, url: string): boolean {
  const { discovery } = SITE_CONFIGS[site];
  if (discovery.kind !== "sitemap" || !discovery.launchPages || !URL.canParse(url)) return false;
  return discovery.launchPages.test(new URL(url).pathname);
}

/**
 * Whether no page of a kind the site's earlier runs did not read is in its state yet. The pages online
 * at that moment are old news: they are marked as seen, not listed.
 */
const isFirstSight = (seenUrls: Record<string, string>, isOfKind: (url: string) => boolean): boolean =>
  !Object.keys(seenUrls).some(isOfKind);

async function discoverUrls(site: LabSite): Promise<Array<{ loc: string; lastmod?: string }>> {
  const discovery = SITE_CONFIGS[site].discovery;
  const results: Array<{ loc: string; lastmod?: string }> = [];

  if (discovery.kind === "indexPage") {
    const html = await httpGet(discovery.url);
    const links = parseIndexLinks(html, discovery.postLinkPattern, discovery.url);
    // An index always links posts: none means its markup changed, which must read as a failure,
    // not as a quiet day (and an empty first crawl would never end).
    if (links.length === 0) throw new Error(`no post links on ${discovery.url}`);
    results.push(...links.map((loc) => ({ loc })));
  } else if (discovery.kind === "subSitemaps") {
    // Sitemap index: fetch each named sub-sitemap; a failing one loses only its URLs
    let failed = 0;
    for (const name of discovery.names) {
      const subUrl = discovery.template.replace("{name}", name);
      try {
        const xml = await httpGet(subUrl);
        results.push(...parseSitemapUrls(xml));
        await sleep(100);
      } catch (err) {
        failed++;
        console.error(`  [labs/${site}] sub-sitemap "${name}" failed: ${err}`);
      }
    }
    // All of them failing is the site failing, not a day without new posts.
    if (failed === discovery.names.length) throw new Error("every sub-sitemap failed");
  } else {
    const xml = await httpGet(discovery.url);
    const all = isSitemapIndex(xml)
      ? [] // unexpected; skip rather than recurse
      : parseSitemapUrls(xml);

    const { prefixes } = discovery;
    results.push(
      ...all.filter(({ loc }) => {
        if (!URL.canParse(loc)) return false;
        // The prefix itself is the section's index page (DeepMind lists "/blog/"), not a post.
        const { pathname } = new URL(loc);
        return prefixes.some((p) => pathname.startsWith(p) && pathname !== p) || isLaunchPage(site, loc);
      }),
    );
  }

  return dedupeSitemapUrls(results);
}

// ---------------------------------------------------------------------------
// State persistence
// ---------------------------------------------------------------------------

const STATE_FILE = path.join("digests", "labs-state.json");

const emptySiteState = (): SiteState => ({ lastChecked: "", seenUrls: {} });

/** The state of a first run: every lab with no seen URL. */
export function emptyState(): LabsState {
  return {
    anthropic: emptySiteState(),
    openai: emptySiteState(),
    deepmind: emptySiteState(),
    meta: emptySiteState(),
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** One lab's saved state, or null when it has no `seenUrls` map. A malformed `newOn` is dropped. */
function parseSiteState(raw: unknown): SiteState | null {
  if (!isRecord(raw) || !isRecord(raw.seenUrls)) return null;
  const seenUrls: Record<string, string> = {};
  for (const [url, mod] of Object.entries(raw.seenUrls)) if (typeof mod === "string") seenUrls[url] = mod;
  const state: SiteState = {
    lastChecked: typeof raw.lastChecked === "string" ? raw.lastChecked : "",
    seenUrls,
  };
  const n = raw.newOn;
  if (isRecord(n) && typeof n.date === "string" && Array.isArray(n.urls)) {
    const urls = n.urls.filter((u): u is string => typeof u === "string");
    state.newOn = n.firstRun === true ? { date: n.date, urls, firstRun: true } : { date: n.date, urls };
  } else if (n !== undefined) {
    console.warn(`  [labs] malformed newOn in ${STATE_FILE}: dropped`);
  }
  return state;
}

/**
 * The saved labs state. A missing or malformed file reads as a first run; a malformed lab, or one
 * missing from the file (added after it was written), reads as empty: its first crawl.
 */
export function loadLabsState(): LabsState {
  let saved: unknown;
  try {
    saved = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
  } catch (err) {
    console.warn(`  [labs] ${STATE_FILE} unreadable, every lab starts a first crawl: ${err}`);
    return emptyState();
  }
  if (!isRecord(saved)) {
    console.warn(`  [labs] ${STATE_FILE} is not an object, every lab starts a first crawl`);
    return emptyState();
  }
  const state = emptyState();
  for (const site of LAB_SITES) {
    if (saved[site] === undefined) continue;
    const parsed = parseSiteState(saved[site]);
    if (parsed) state[site] = parsed;
    else console.warn(`  [labs/${site}] malformed state in ${STATE_FILE}: starts a first crawl`);
  }
  return state;
}

export function saveLabsState(state: LabsState): void {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
}

/**
 * The state to save with a models page, which replaces the one an earlier run of the day wrote: a post that
 * only the earlier page listed is unseen again. A run without a page saves the state as it is.
 */
export function nextLabsState(state: LabsState, labs: LabsFetchResult[]): LabsState {
  const next = { ...state };
  for (const { site, missed } of labs.filter((r) => r.missed.length)) {
    const seen = Object.entries(state[site].seenUrls).filter(([url]) => !missed.includes(url));
    next[site] = { ...state[site], seenUrls: Object.fromEntries(seen) };
  }
  return next;
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * One site's new pages: URLs not seen before, or new on an earlier run of the
 * same UTC day. Never throws: a failed fetch is an empty result with `fetchSuccess: false`.
 */
export async function fetchSiteContent(
  site: LabSite,
  state: LabsState,
  dateStr: string,
): Promise<LabsFetchResult> {
  try {
    return await fetchSite(site, state, dateStr);
  } catch (err) {
    console.error(`  [labs/${site}] fetch failed: ${err}`);
    const { newOn } = state[site];
    const missed = newOn?.date === dateStr ? newOn.urls : [];
    return { site, isFirstRun: false, newItems: [], totalDiscovered: 0, fetchSuccess: false, missed };
  }
}

type DiscoveredUrl = { loc: string; lastmod?: string };

/**
 * The URLs not seen before, and the ones new on an earlier run of the same day (`newToday`), which a failing
 * sub-sitemap may hide from this run. A moved lastmod is not new: on 2026-10-21 Anthropic's sitemap moved
 * the lastmod of all 476 URLs, and OpenAI's tracks sitemap generation.
 */
function newPostUrls(
  site: LabSite,
  { seenUrls }: SiteState,
  discovered: DiscoveredUrl[],
  newToday: ReadonlySet<string>,
): DiscoveredUrl[] {
  const oldLaunches = isFirstSight(seenUrls, (url) => isLaunchPage(site, url));
  const isNew = (loc: string): boolean => !seenUrls[loc] && !(oldLaunches && isLaunchPage(site, loc));
  const listed = new Set(discovered.map(({ loc }) => loc));
  const hidden = [...newToday]
    .filter((loc) => !listed.has(loc) && !isChangelogEntry(loc))
    .map((loc) => ({ loc, lastmod: seenUrls[loc] === "seen" ? undefined : seenUrls[loc] }));
  return [...discovered.filter(({ loc }) => newToday.has(loc) || isNew(loc)), ...hidden];
}

/** These posts with the title and text their site's feed gives them; as they are when the feed fails. */
async function withFeedText(site: LabSite, feed: string, posts: LabPost[]): Promise<LabPost[]> {
  if (posts.length === 0) return posts;
  // The sitemap's URLs end in a slash, the feed's do not.
  const key = (url: string) => url.replace(/\/$/, "");
  try {
    const entries = new Map((await fetchRssFeed(feed)).map((e) => [key(e.link), e]));
    return posts.map((post) => {
      const entry = entries.get(key(post.url));
      return entry ? { ...post, title: entry.title || post.title, content: entry.description } : post;
    });
  } catch (err) {
    console.error(`  [labs/${site}] feed failed, titles come from the URLs: ${err}`);
    return posts;
  }
}

/** The posts at these URLs: from their pages, or from the site's feed when its pages answer 403. */
async function readPosts(site: LabSite, urls: DiscoveredUrl[]): Promise<LabPost[]> {
  const cfg = SITE_CONFIGS[site];
  const fromUrl = ({ loc, lastmod }: DiscoveredUrl): LabPost => ({
    url: loc,
    title: titleFromUrl(loc),
    lastmod: lastmod ?? "",
    content: "",
    site,
  });
  if (cfg.postFeed) return withFeedText(site, cfg.postFeed, urls.map(fromUrl));
  const posts: LabPost[] = [];
  // One page at a time, with a polite delay.
  for (const url of urls) {
    try {
      const html = await httpGet(url.loc);
      const title = cfg.titleSuffix
        ? extractTitle(html).replace(cfg.titleSuffix, "").trim()
        : extractTitle(html);
      const post = fromUrl(url);
      // A page with no title (a bot check or a script-only shell answers 200 too) keeps the slug's.
      posts.push({ ...post, title: title || post.title, content: extractText(html) });
    } catch (err) {
      console.error(`  [labs/${site}] Failed to fetch ${url.loc}: ${err}`);
      if (cfg.slugOnFetchFailure) posts.push(fromUrl(url));
    }
    await sleep(FETCH_DELAY_MS);
  }
  return posts;
}

/**
 * The changelog entries new to `state` that count as posts (`changelogPost`), and the ones a same-day run
 * listed (`newToday`). Marks the entries it read as seen; one whose page failed is asked again on the next
 * run. On first sight only the entries since the last run are new. Never throws: the site's other posts
 * do not depend on it.
 */
async function changelogPosts(
  state: SiteState,
  newToday: ReadonlySet<string>,
): Promise<{ posts: LabPost[]; changelogFailed: boolean }> {
  let changelogFailed = false;
  const since = isFirstSight(state.seenUrls, isChangelogEntry) ? state.lastChecked : "";
  const posts: LabPost[] = [];
  try {
    for (const entry of await fetchRssFeed(CHANGELOG_FEED)) {
      const { link, published } = entry;
      const isNew = (newToday.has(link) || !state.seenUrls[link]) && published > since;
      if (isNew) {
        try {
          const post = changelogPost(await httpGet(link), entry);
          if (post) posts.push(post);
        } catch (err) {
          console.error(`  [labs/anthropic] Failed to fetch ${link}: ${err}`);
          continue;
        } finally {
          await sleep(FETCH_DELAY_MS);
        }
      }
      state.seenUrls[link] = published || "seen";
    }
  } catch (err) {
    console.error(`  [labs/anthropic] changelog failed: ${err}`);
    changelogFailed = true;
  }
  console.log(`  [labs/anthropic] Changelog: ${posts.length} entries for developers and administrators`);
  return { posts, changelogFailed };
}

async function fetchSite(site: LabSite, state: LabsState, dateStr: string): Promise<LabsFetchResult> {
  const cfg = SITE_CONFIGS[site];
  const siteState = state[site];
  const today = siteState.newOn?.date === dateStr ? siteState.newOn : undefined;
  // A first crawl stays one on a same-day re-run, so a post published between the two runs is
  // counted with it, not listed (once per site).
  const isFirstRun = today ? today.firstRun === true : Object.keys(siteState.seenUrls).length === 0;
  const newToday = new Set(today?.urls);

  console.log(`  [labs/${site}] Discovering URLs...`);
  // An index page gives no dates: a post found there is dated the day it was first seen, so it
  // sorts with the day's dated posts instead of after them (and is not the first cut). That date is
  // kept from the state, so the state does not change for every known post on every run.
  const firstSeen = (loc: string) => {
    const saved = siteState.seenUrls[loc];
    return saved && saved !== "seen" ? saved : dateStr;
  };
  const allDiscovered = (await discoverUrls(site)).map((u) =>
    cfg.discovery.kind === "indexPage" && !u.lastmod ? { ...u, lastmod: firstSeen(u.loc) } : u,
  );
  console.log(`  [labs/${site}] Discovered ${allDiscovered.length} URLs`);

  // Newest first
  allDiscovered.sort((a, b) => {
    if (!a.lastmod && !b.lastmod) return 0;
    if (!a.lastmod) return 1;
    if (!b.lastmod) return -1;
    return b.lastmod.localeCompare(a.lastmod);
  });

  const newUrls = newPostUrls(site, siteState, allDiscovered, newToday);

  // Cap content fetches on first run to avoid excessive runtime
  const toFetch = isFirstRun ? newUrls.slice(0, MAX_CONTENT_FETCH_FIRST_RUN) : newUrls;

  console.log(
    `  [labs/${site}] ${isFirstRun ? "First run" : "Incremental"}: ` +
      `${newUrls.length} new URLs, fetching content for ${toFetch.length}`,
  );

  const items = await readPosts(site, toFetch);
  const changelog = cfg.readsChangelog && !isFirstRun ? await changelogPosts(siteState, newToday) : null;
  if (changelog) items.push(...changelog.posts);
  const listed = new Set(items.map(({ url }) => url));
  const missed = [...newToday].filter((url) => !listed.has(url));

  // Every discovered URL is seen, not only the fetched ones, and so is one this run lists without having
  // found it (`newPostUrls`): a failed run before it made it unseen.
  for (const { loc, lastmod } of [...newUrls, ...allDiscovered]) {
    siteState.seenUrls[loc] = lastmod ?? "seen";
  }
  // The changelog's first reading lists what came after `lastChecked`, so a failed one leaves that date.
  if (isFirstRun || !cfg.readsChangelog || !isFirstSight(siteState.seenUrls, isChangelogEntry)) {
    siteState.lastChecked = new Date(nowMs()).toISOString();
  }
  siteState.newOn = isFirstRun
    ? { date: dateStr, urls: [], firstRun: true }
    : { date: dateStr, urls: [...new Set([...newUrls.map(({ loc }) => loc), ...listed, ...missed])] };

  return {
    site,
    isFirstRun,
    newItems: items,
    totalDiscovered: allDiscovered.length,
    fetchSuccess: true,
    ...(changelog?.changelogFailed ? { changelogFailed: true } : {}),
    missed,
  };
}
