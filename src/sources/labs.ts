/**
 * The lab posts of the models page: new posts on the Anthropic and OpenAI sitemaps.
 *
 * Strategy:
 *   - Discover article URLs via sitemaps
 *   - Compare with stored state to find new URLs (an edited post is not an announcement)
 *   - Fetch content only for new URLs; on first run, cap at MAX_CONTENT_FETCH_FIRST_RUN per site
 *   - After every run, mark ALL discovered URLs as seen so future runs stay incremental
 *   - Keep the run's new URLs under its CST date, so a same-day re-run lists them again
 *
 * State is persisted in digests/labs-state.json (committed to git by the Actions workflow).
 */

import { nowMs } from "../core/clock.ts";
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
  site: "anthropic" | "openai";
}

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

export interface LabsState {
  anthropic: SiteState;
  openai: SiteState;
}

export interface LabsFetchResult {
  site: "anthropic" | "openai";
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
}

const SITE_CONFIGS: Record<"anthropic" | "openai", SiteConfig> = {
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

async function discoverUrls(site: "anthropic" | "openai"): Promise<Array<{ loc: string; lastmod?: string }>> {
  const cfg = SITE_CONFIGS[site];
  const results: Array<{ loc: string; lastmod?: string }> = [];

  if (cfg.subSitemapNames && cfg.subSitemapTemplate) {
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
          return prefixes.some((p) => new URL(loc).pathname.startsWith(p));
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
  return {
    anthropic: { lastChecked: "", seenUrls: {} },
    openai: { lastChecked: "", seenUrls: {} },
  };
}

export function loadLabsState(): LabsState {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8")) as LabsState;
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
  site: "anthropic" | "openai",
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

async function fetchSite(
  site: "anthropic" | "openai",
  state: LabsState,
  dateStr: string,
): Promise<LabsFetchResult> {
  const cfg = SITE_CONFIGS[site];
  const siteState = state[site];
  const today = siteState.newOn?.date === dateStr ? siteState.newOn : undefined;
  // A first crawl stays one on a same-day re-run, so a post published between the two runs is
  // counted with it, not listed (once per site: both labs are past their first crawl).
  const isFirstRun = today ? today.firstRun === true : Object.keys(siteState.seenUrls).length === 0;
  const newToday = new Set(today?.urls);

  console.log(`  [labs/${site}] Discovering URLs from sitemap...`);
  const allDiscovered = await discoverUrls(site);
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
          title: extractTitle(html),
          lastmod: lastmod ?? "",
          content: extractText(html),
          site,
        });
      } catch (err) {
        console.error(`  [labs/${site}] Failed to fetch ${loc}: ${err}`);
      }
      await sleep(FETCH_DELAY_MS);
    }
  }

  // Mark ALL discovered URLs as seen (not just fetched ones)
  // This ensures future runs are truly incremental
  for (const { loc, lastmod } of allDiscovered) {
    siteState.seenUrls[loc] = lastmod ?? "seen";
  }
  siteState.lastChecked = new Date(nowMs()).toISOString();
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
