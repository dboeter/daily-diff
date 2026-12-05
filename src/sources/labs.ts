/**
 * The lab posts of the models page: new posts from Anthropic, OpenAI, Google DeepMind and Meta AI.
 *
 * Strategy:
 *   - Discover article URLs via sitemaps, or (Meta AI, whose sitemap answers 403) the post
 *     links on its blog index page
 *   - Compare with stored state to find new URLs (an edited post is not an announcement)
 *   - Fetch content only for new URLs; on first run, cap at MAX_CONTENT_FETCH_FIRST_RUN per site
 *   - After every run, mark ALL discovered URLs as seen so future runs stay incremental
 *   - Keep the run's new URLs under its CST date, so a same-day re-run lists them again
 *
 * State is persisted in digests/labs-state.json (committed to git by the Actions workflow).
 */

import fs from "node:fs";
import path from "node:path";
import { sleep } from "../core/date.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LabPost {
  url: string;
  title: string;
  lastmod: string;
  content: string;
  site: LabSite;
}

export type LabSite = "anthropic" | "openai" | "deepmind" | "meta";

/** Every lab, in the order its posts are fetched and listed. */
export const LAB_SITES: LabSite[] = ["anthropic", "openai", "deepmind", "meta"];

interface SiteState {
  lastChecked: string;
  /** url → lastmod string (or "seen" if no lastmod available) */
  seenUrls: Record<string, string>;
  /**
   * The last run's CST date and the URLs new on it (none on a first crawl), so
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
  /** Total URLs discovered in sitemap (for context in the report) */
  totalDiscovered: number;
  /** False when the fetch threw (a sub-sitemap that fails is skipped on its own). */
  fetchSuccess: boolean;
}

// ---------------------------------------------------------------------------
// Site config
// ---------------------------------------------------------------------------

interface SiteConfig {
  /** For single sitemaps: URL to fetch */
  sitemapUrl: string;
  /** For single sitemaps: only keep URLs starting with these path prefixes */
  prefixes?: string[];
  /** For sitemap indexes: named sub-sitemaps to fetch */
  subSitemapNames?: string[];
  /** URL template for sub-sitemaps; {name} is replaced with each sub-sitemap name */
  subSitemapTemplate?: string;
  /** Skip fetching article pages; derive title from URL slug instead. Use when the
   *  site blocks bot requests (e.g. Cloudflare WAF on datacenter IPs). */
  metadataOnly?: boolean;
  /** Read post links from this HTML index page instead of a sitemap (no lastmod). */
  indexUrl?: string;
  /** With `indexUrl`: the hrefs that are posts; group 1 is the post URL. */
  postLinkPattern?: RegExp;
  /** The site name its page titles end with, removed from the Post cell. */
  titleSuffix?: RegExp;
  /** A failed page fetch keeps the post with its URL-slug title and no text, instead of dropping it. */
  slugOnFetchFailure?: boolean;
}

const SITE_CONFIGS: Record<LabSite, SiteConfig> = {
  anthropic: {
    sitemapUrl: "https://www.anthropic.com/sitemap.xml",
    prefixes: ["/news/", "/research/", "/engineering/", "/learn/"],
  },
  openai: {
    sitemapUrl: "https://openai.com/sitemap.xml",
    // Fetch only content-focused sub-sitemaps; skip app-category and i18n sitemaps
    subSitemapNames: [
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
    subSitemapTemplate: "https://openai.com/sitemap.xml/{name}/",
    // Article pages return 403 from datacenter IPs (Cloudflare WAF);
    // sitemaps are accessible, so use metadata-only mode.
    metadataOnly: true,
  },
  deepmind: {
    sitemapUrl: "https://deepmind.google/sitemap.xml",
    prefixes: ["/blog/"],
    titleSuffix: /\s+[—|-]\s+Google DeepMind$/,
  },
  meta: {
    sitemapUrl: "",
    // The sitemap answers 403 and the blog has no RSS feed (2026-11-15); the index page answers 200.
    // The index also links "/blog/" and "/blog/?page=2", which the slug pattern leaves out.
    indexUrl: "https://ai.meta.com/blog/",
    postLinkPattern: /href="((?:https:\/\/ai\.meta\.com)?\/blog\/[a-z0-9-]+\/?)"/gi,
    // Unverified on CI: Meta may answer 403 to GitHub's runners as OpenAI does, so a post whose
    // page fails keeps its slug title, and without page text it makes no Highlight.
    slugOnFetchFailure: true,
  },
};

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
export function parseIndexLinks(html: string, pattern: RegExp, baseUrl: string): string[] {
  const urls = new Set<string>();
  for (const m of html.matchAll(pattern)) {
    if (!m[1]) continue;
    // One form per post (the state is keyed by the exact URL): a link without its trailing
    // slash would otherwise read as a new post.
    const url = new URL(m[1], baseUrl);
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

async function discoverUrls(site: LabSite): Promise<Array<{ loc: string; lastmod?: string }>> {
  const cfg = SITE_CONFIGS[site];
  const results: Array<{ loc: string; lastmod?: string }> = [];

  if (cfg.indexUrl && cfg.postLinkPattern) {
    const html = await httpGet(cfg.indexUrl);
    const links = parseIndexLinks(html, cfg.postLinkPattern, cfg.indexUrl);
    // An index always links posts: none means its markup changed, which must read as a failure,
    // not as a quiet day (and an empty first crawl would never end).
    if (links.length === 0) throw new Error(`no post links on ${cfg.indexUrl}`);
    results.push(...links.map((loc) => ({ loc })));
  } else if (cfg.subSitemapNames && cfg.subSitemapTemplate) {
    // Sitemap index: fetch each named sub-sitemap; a failing one loses only its URLs
    let failed = 0;
    for (const name of cfg.subSitemapNames) {
      const subUrl = cfg.subSitemapTemplate.replace("{name}", name);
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
    if (failed === cfg.subSitemapNames.length) throw new Error("every sub-sitemap failed");
  } else {
    // Single sitemap
    const xml = await httpGet(cfg.sitemapUrl);
    const all = isSitemapIndex(xml)
      ? [] // unexpected; skip rather than recurse
      : parseSitemapUrls(xml);

    const prefixes = cfg.prefixes ?? [];
    results.push(
      ...all.filter(({ loc }) => {
        try {
          // The prefix itself is the section's index page (DeepMind lists "/blog/"), not a post.
          const { pathname } = new URL(loc);
          return prefixes.some((p) => pathname.startsWith(p) && pathname !== p);
        } catch {
          return false;
        }
      }),
    );
  }

  return dedupeSitemapUrls(results);
}

// ---------------------------------------------------------------------------
// State persistence
// ---------------------------------------------------------------------------

const STATE_FILE = path.join("digests", "labs-state.json");

export function emptyState(): LabsState {
  return Object.fromEntries(LAB_SITES.map((s) => [s, { lastChecked: "", seenUrls: {} }])) as LabsState;
}

/** A lab missing from the file (added after it was written) reads as empty: its first crawl. */
export function loadLabsState(): LabsState {
  try {
    const saved = JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")) as Partial<LabsState>;
    return { ...emptyState(), ...saved };
  } catch {
    return emptyState();
  }
}

export function saveLabsState(state: LabsState): void {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * One site's new pages: URLs not seen before, or new on an earlier run of the
 * same CST day. Never throws: a failed fetch is an empty result with `fetchSuccess: false`.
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
    const empty = { isFirstRun: false, newItems: [], totalDiscovered: 0, fetchSuccess: false };
    return { site, ...empty };
  }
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
    cfg.indexUrl && !u.lastmod ? { ...u, lastmod: firstSeen(u.loc) } : u,
  );
  console.log(`  [labs/${site}] Discovered ${allDiscovered.length} URLs`);

  // Newest first
  allDiscovered.sort((a, b) => {
    if (!a.lastmod && !b.lastmod) return 0;
    if (!a.lastmod) return 1;
    if (!b.lastmod) return -1;
    return b.lastmod.localeCompare(a.lastmod);
  });

  // New = a URL not seen before. A moved lastmod is not: on 2026-10-21 Anthropic's sitemap moved
  // the lastmod of all 476 URLs, and OpenAI's tracks sitemap generation.
  // The day's earlier new URLs that a failing sub-sitemap hid from this run are listed again too.
  const discovered = new Set(allDiscovered.map(({ loc }) => loc));
  const hidden = [...newToday]
    .filter((loc) => !discovered.has(loc))
    .map((loc) => ({
      loc,
      lastmod: siteState.seenUrls[loc] === "seen" ? undefined : siteState.seenUrls[loc],
    }));
  const newUrls = [
    ...allDiscovered.filter(({ loc }) => !siteState.seenUrls[loc] || newToday.has(loc)),
    ...hidden,
  ];

  // Cap content fetches on first run to avoid excessive runtime
  const toFetch = isFirstRun ? newUrls.slice(0, MAX_CONTENT_FETCH_FIRST_RUN) : newUrls;

  console.log(
    `  [labs/${site}] ${isFirstRun ? "First run" : "Incremental"}: ` +
      `${newUrls.length} new URLs, fetching content for ${toFetch.length}`,
  );

  // Build items — either from full page fetches or from sitemap metadata only
  const items: LabPost[] = [];
  if (cfg.metadataOnly) {
    for (const { loc, lastmod } of toFetch) {
      items.push({
        url: loc,
        title: titleFromUrl(loc),
        lastmod: lastmod ?? "",
        content: "",
        site,
      });
    }
  } else {
    // Fetch page content sequentially with a polite delay
    for (const { loc, lastmod } of toFetch) {
      try {
        const html = await httpGet(loc);
        items.push({
          url: loc,
          title: cfg.titleSuffix
            ? extractTitle(html).replace(cfg.titleSuffix, "").trim()
            : extractTitle(html),
          lastmod: lastmod ?? "",
          content: extractText(html),
          site,
        });
      } catch (err) {
        console.error(`  [labs/${site}] Failed to fetch ${loc}: ${err}`);
        if (cfg.slugOnFetchFailure) {
          items.push({ url: loc, title: titleFromUrl(loc), lastmod: lastmod ?? "", content: "", site });
        }
      }
      await sleep(FETCH_DELAY_MS);
    }
  }

  // Mark ALL discovered URLs as seen (not just fetched ones)
  // This ensures future runs are truly incremental
  for (const { loc, lastmod } of allDiscovered) {
    siteState.seenUrls[loc] = lastmod ?? "seen";
  }
  siteState.lastChecked = new Date().toISOString();
  siteState.newOn = isFirstRun
    ? { date: dateStr, urls: [], firstRun: true }
    : { date: dateStr, urls: newUrls.map(({ loc }) => loc) };

  return {
    site,
    isFirstRun,
    newItems: items,
    totalDiscovered: allDiscovered.length,
    fetchSuccess: true,
  };
}
