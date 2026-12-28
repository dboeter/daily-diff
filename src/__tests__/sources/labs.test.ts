import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  loadLabsState,
  fetchSiteContent,
  parseSitemapUrls,
  dedupeSitemapUrls,
  isSitemapIndex,
  extractTitle,
  extractText,
  titleFromUrl,
  emptyState,
  nextLabsState,
  type LabsState,
} from "../../sources/labs.ts";

// ---------------------------------------------------------------------------
// parseSitemapUrls
// ---------------------------------------------------------------------------

describe("parseSitemapUrls", () => {
  it("parses urls with loc and lastmod", () => {
    const xml = `
      <urlset>
        <url>
          <loc>https://example.com/page1</loc>
          <lastmod>2026-03-09</lastmod>
        </url>
        <url>
          <loc>https://example.com/page2</loc>
          <lastmod>2026-03-08</lastmod>
        </url>
      </urlset>`;
    const result = parseSitemapUrls(xml);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ loc: "https://example.com/page1", lastmod: "2026-03-09" });
    expect(result[1]).toEqual({ loc: "https://example.com/page2", lastmod: "2026-03-08" });
  });

  it("handles urls without lastmod", () => {
    const xml = `<urlset><url><loc>https://example.com/page</loc></url></urlset>`;
    const result = parseSitemapUrls(xml);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ loc: "https://example.com/page", lastmod: undefined });
  });

  it("returns empty array for empty XML", () => {
    expect(parseSitemapUrls("")).toEqual([]);
    expect(parseSitemapUrls("<urlset></urlset>")).toEqual([]);
  });

  it("handles whitespace in loc/lastmod", () => {
    const xml = `<urlset><url><loc>  https://example.com/page  </loc><lastmod>  2026-03-09  </lastmod></url></urlset>`;
    const result = parseSitemapUrls(xml);
    expect(result[0]!.loc).toBe("https://example.com/page");
    expect(result[0]!.lastmod).toBe("2026-03-09");
  });
});

describe("dedupeSitemapUrls", () => {
  it("keeps one entry per URL, with its latest lastmod", () => {
    const result = dedupeSitemapUrls([
      { loc: "https://example.com/a", lastmod: "2026-10-21" },
      { loc: "https://example.com/b" },
      { loc: "https://example.com/a", lastmod: "2026-10-22" },
      { loc: "https://example.com/b", lastmod: "2026-10-20" },
    ]);
    expect(result).toEqual([
      { loc: "https://example.com/a", lastmod: "2026-10-22" },
      { loc: "https://example.com/b", lastmod: "2026-10-20" },
    ]);
  });
});

// ---------------------------------------------------------------------------
// isSitemapIndex
// ---------------------------------------------------------------------------

describe("isSitemapIndex", () => {
  it("detects sitemapindex tag", () => {
    expect(isSitemapIndex('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(true);
    expect(isSitemapIndex("<sitemapindex>")).toBe(true);
  });

  it("returns false for regular sitemap", () => {
    expect(isSitemapIndex('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// extractTitle
// ---------------------------------------------------------------------------

describe("extractTitle", () => {
  it("extracts a <title> that has attributes (Meta AI's post pages)", () => {
    expect(extractTitle(`<title id="pageTitle">Introducing Muse Spark 1.1</title>`)).toBe(
      "Introducing Muse Spark 1.1",
    );
  });

  it("extracts og:title (property first)", () => {
    const html = `<meta property="og:title" content="My Title">`;
    expect(extractTitle(html)).toBe("My Title");
  });

  it("extracts og:title (content first)", () => {
    const html = `<meta content="My Title" property="og:title">`;
    expect(extractTitle(html)).toBe("My Title");
  });

  it("falls back to <title> tag", () => {
    const html = `<html><head><title>Page Title</title></head></html>`;
    expect(extractTitle(html)).toBe("Page Title");
  });

  it("prefers og:title over <title>", () => {
    const html = `<meta property="og:title" content="OG Title"><title>Fallback Title</title>`;
    expect(extractTitle(html)).toBe("OG Title");
  });

  it("returns empty string when no title found", () => {
    expect(extractTitle("<html><body></body></html>")).toBe("");
  });

  it("trims whitespace", () => {
    const html = `<title>  Spaced Title  </title>`;
    expect(extractTitle(html)).toBe("Spaced Title");
  });
});

// ---------------------------------------------------------------------------
// extractText
// ---------------------------------------------------------------------------

describe("extractText", () => {
  it("extracts text from <main> content", () => {
    const html = `<html><nav>Nav</nav><main><p>Main content</p></main><footer>Foot</footer></html>`;
    expect(extractText(html)).toBe("Main content");
  });

  it("falls back to <article> if no <main>", () => {
    const html = `<html><article><p>Article content</p></article></html>`;
    expect(extractText(html)).toBe("Article content");
  });

  it("strips script and style tags", () => {
    const html = `<main><script>alert('x')</script><style>.a{}</style><p>Clean</p></main>`;
    expect(extractText(html)).toBe("Clean");
  });

  it("decodes HTML entities", () => {
    const html = `<main>&amp; &lt; &gt; &quot; &#39; &nbsp;</main>`;
    const result = extractText(html);
    expect(result).toContain("&");
    expect(result).toContain("<");
    expect(result).toContain(">");
    expect(result).toContain('"');
    expect(result).toContain("'");
  });

  it("collapses whitespace", () => {
    const html = `<main><p>  Multiple   spaces   and\n\nnewlines  </p></main>`;
    expect(extractText(html)).toBe("Multiple spaces and newlines");
  });

  it("truncates to MAX_CONTENT_LENGTH (1500 chars)", () => {
    const html = `<main>${"A".repeat(2000)}</main>`;
    expect(extractText(html)).toHaveLength(1500);
  });
});

// ---------------------------------------------------------------------------
// titleFromUrl
// ---------------------------------------------------------------------------

describe("titleFromUrl", () => {
  it("converts slug to title case", () => {
    expect(titleFromUrl("https://example.com/blog/my-great-article")).toBe("My Great Article");
  });

  it("handles single-segment paths", () => {
    expect(titleFromUrl("https://example.com/about")).toBe("About");
  });

  it("returns URL for invalid input", () => {
    expect(titleFromUrl("not-a-url")).toBe("not-a-url");
  });
});

// ---------------------------------------------------------------------------
// emptyState
// ---------------------------------------------------------------------------

describe("emptyState", () => {
  it("returns valid empty state structure", () => {
    const state = emptyState();
    expect(state).toEqual({
      anthropic: { lastChecked: "", seenUrls: {} },
      openai: { lastChecked: "", seenUrls: {} },
      deepmind: { lastChecked: "", seenUrls: {} },
      meta: { lastChecked: "", seenUrls: {} },
    });
  });

  it("returns a new object each time", () => {
    const a = emptyState();
    const b = emptyState();
    expect(a).not.toBe(b);
    a.anthropic.lastChecked = "modified";
    expect(b.anthropic.lastChecked).toBe("");
  });
});

describe("fetchSiteContent", () => {
  afterEach(() => vi.restoreAllMocks());

  it("returns an empty result with fetchSuccess false when the sitemap request throws", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"));
    const result = await fetchSiteContent("anthropic", emptyState(), "2026-10-23");
    expect(result).toEqual({
      site: "anthropic",
      isFirstRun: false,
      newItems: [],
      totalDiscovered: 0,
      fetchSuccess: false,
      missed: [],
    });
  });

  /** Anthropic's sitemap with these paths; every other URL is a post page. */
  function serveSitemap(...paths: string[]) {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const urls = paths.map(
      (p) => `<url><loc>https://www.anthropic.com${p}</loc><lastmod>2026-10-22</lastmod></url>`,
    );
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input).endsWith("/sitemap.xml")
        ? new Response(`<urlset>${urls.join("")}</urlset>`)
        : new Response("<title>A post</title><p>Its text.</p>"),
    );
  }
  const newUrls = (r: { newItems: { url: string }[] }) => r.newItems.map((i) => i.url);

  it("lists a run's new posts again on a same-day re-run, and not the next day", async () => {
    serveSitemap("/news/a", "/news/b");
    const state = emptyState();
    state.anthropic.seenUrls = { "https://www.anthropic.com/news/a": "2026-10-21" };
    const b = ["https://www.anthropic.com/news/b"];
    expect(newUrls(await fetchSiteContent("anthropic", state, "2026-10-23"))).toEqual(b);
    expect(newUrls(await fetchSiteContent("anthropic", state, "2026-10-23"))).toEqual(b);
    expect(newUrls(await fetchSiteContent("anthropic", state, "2026-10-24"))).toEqual([]);
  });

  it("keeps a first crawl a first crawl on a same-day re-run, so the page shows its count line again", async () => {
    serveSitemap("/news/a", "/news/b");
    const state = emptyState();
    expect((await fetchSiteContent("anthropic", state, "2026-10-23")).isFirstRun).toBe(true);
    const rerun = await fetchSiteContent("anthropic", state, "2026-10-23");
    expect(rerun).toMatchObject({ isFirstRun: true, totalDiscovered: 2 });
    expect((await fetchSiteContent("anthropic", state, "2026-10-24")).isFirstRun).toBe(false);
  });

  /** OpenAI's sub-sitemaps: `served` maps a sub-sitemap's name to its paths; every other one, and the feed without `feed`, answers 404. */
  function serveSubSitemaps(served: Record<string, string[]>, feed?: string) {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      if (feed && String(input) === "https://openai.com/news/rss.xml") return new Response(feed);
      const paths = served[String(input).match(/sitemap\.xml\/([^/]+)\/$/)?.[1] ?? ""];
      if (!paths) return new Response("", { status: 404 });
      return new Response(
        `<urlset>${paths.map((p) => `<url><loc>https://openai.com${p}</loc></url>`).join("")}</urlset>`,
      );
    });
  }

  it("keeps the day's new posts through a same-day re-run whose sub-sitemap failed", async () => {
    const state = emptyState();
    state.openai.seenUrls = { "https://openai.com/index/a": "seen" };
    const b = ["https://openai.com/index/b"];
    serveSubSitemaps({ research: ["/index/b"], release: ["/index/a"] });
    expect(newUrls(await fetchSiteContent("openai", state, "2026-10-23"))).toEqual(b);
    serveSubSitemaps({ release: ["/index/a"] });
    expect(newUrls(await fetchSiteContent("openai", state, "2026-10-23"))).toEqual(b);
    serveSubSitemaps({ research: ["/index/b"], release: ["/index/a"] });
    expect(newUrls(await fetchSiteContent("openai", state, "2026-10-23"))).toEqual(b);
  });

  // 2026-12-14 to 12-27: 13 of OpenAI's 19 posts had a title like "Enterprise Ai In 2027" and no summary.
  it("takes an OpenAI post's title and text from the feed, and the slug's title without an entry or a feed", async () => {
    const state = emptyState();
    state.openai.seenUrls = { "https://openai.com/index/a": "seen" };
    const paths = { research: ["/index/enterprise-ai-in-2027/", "/index/pbc-impact-report-2026/"] };
    serveSubSitemaps(
      paths,
      `<rss><channel><item>
        <title><![CDATA[AI use is accelerating. So is the gap between companies.]]></title>
        <description><![CDATA[<p>Enterprise AI use more than doubled in 2026.</p>]]></description>
        <link>https://openai.com/index/enterprise-ai-in-2027</link>
      </item></channel></rss>`,
    );
    const texts = async () =>
      (await fetchSiteContent("openai", state, "2026-12-15")).newItems.map((p) => [p.title, p.content]);
    expect(await texts()).toEqual([
      [
        "AI use is accelerating. So is the gap between companies.",
        "Enterprise AI use more than doubled in 2026.",
      ],
      ["Pbc Impact Report 2026", ""],
    ]);
    serveSubSitemaps(paths);
    expect(await texts()).toEqual([
      ["Enterprise Ai In 2027", ""],
      ["Pbc Impact Report 2026", ""],
    ]);
  });

  it("fails the fetch when every sub-sitemap fails, and leaves the state as it was", async () => {
    const state = emptyState();
    state.openai.seenUrls = { "https://openai.com/index/a": "seen" };
    serveSubSitemaps({ research: ["/index/b"] });
    await fetchSiteContent("openai", state, "2026-10-23");
    const before = structuredClone(state);
    serveSubSitemaps({});
    expect(await fetchSiteContent("openai", state, "2026-10-24")).toMatchObject({
      fetchSuccess: false,
      newItems: [],
      // Yesterday's page still lists its post.
      missed: [],
    });
    expect(state).toEqual(before);
  });

  describe("a day whose re-run fails", () => {
    const FOUND = { research: ["/index/b"], release: ["/index/a"] };
    const b = ["https://openai.com/index/b"];
    let state: LabsState;
    beforeEach(() => {
      state = emptyState();
      state.openai.seenUrls = { "https://openai.com/index/a": "seen" };
    });
    /** What a run lists; `saved` when its page replaces the day's earlier one. */
    const run = async (date: string, served: Record<string, string[]>, { saved }: { saved: boolean }) => {
      serveSubSitemaps(served);
      const result = await fetchSiteContent("openai", state, date);
      if (saved) state = nextLabsState(state, [result]);
      return newUrls(result);
    };

    it("lists its posts the next day when the re-run's page replaced theirs", async () => {
      expect(await run("2026-10-23", FOUND, { saved: true })).toEqual(b);
      expect(await run("2026-10-23", {}, { saved: true })).toEqual([]);
      expect(await run("2026-10-24", FOUND, { saved: true })).toEqual(b);
      // A failed second run, then a third that lists b without finding it itself: not again the next day.
      expect(await run("2026-10-24", {}, { saved: true })).toEqual([]);
      expect(await run("2026-10-24", { release: ["/index/a"] }, { saved: true })).toEqual(b);
      expect(await run("2026-10-25", FOUND, { saved: true })).toEqual([]);
    });

    it("lists them once when the re-run had no page, and the first one's stayed", async () => {
      expect(await run("2026-10-23", FOUND, { saved: true })).toEqual(b);
      expect(await run("2026-10-23", {}, { saved: false })).toEqual([]);
      expect(await run("2026-10-24", FOUND, { saved: true })).toEqual([]);
    });

    it("lists them again in a third run of the day, whose page replaces the first one's", async () => {
      expect(await run("2026-10-23", FOUND, { saved: true })).toEqual(b);
      expect(await run("2026-10-23", {}, { saved: false })).toEqual([]);
      expect(await run("2026-10-23", FOUND, { saved: true })).toEqual(b);
    });
  });
});

describe("Meta AI's blog index", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lists a post linked with and without its trailing slash, or in another case, once", async () => {
    const html =
      `<a href="/blog/muse-spark/">a</a><a href="https://ai.meta.com/blog/muse-spark">b</a>` +
      `<a href="/blog/Muse-Spark/">c</a><a href="/blog/llama_4.1-notes/">d</a>`;
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "https://ai.meta.com/blog/"
        ? new Response(html)
        : new Response("<title>A post</title>"),
    );
    const state = emptyState();
    state.meta.seenUrls = { "https://ai.meta.com/blog/older-post/": "seen" };
    const result = await fetchSiteContent("meta", state, "2026-11-15");
    expect(result.newItems.map((i) => i.url)).toEqual([
      "https://ai.meta.com/blog/muse-spark/",
      "https://ai.meta.com/blog/llama_4.1-notes/",
    ]);
  });

  it("lists its post links, absolute and once each, without the index's own pages", async () => {
    const html = fs.readFileSync(
      path.join(import.meta.dirname, "../fixtures/meta-ai-blog-index.html"),
      "utf-8",
    );
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "https://ai.meta.com/blog/"
        ? new Response(html)
        : new Response("<title>A post</title>"),
    );
    const state = emptyState();
    state.meta.seenUrls = { "https://ai.meta.com/blog/older-post/": "seen" };
    const result = await fetchSiteContent("meta", state, "2026-11-15");
    expect(result.newItems.map((i) => i.url)).toEqual([
      "https://ai.meta.com/blog/introducing-muse-spark-meta-model-api/",
      "https://ai.meta.com/blog/introducing-muse-image-muse-video-msl/",
      "https://ai.meta.com/blog/tribe-v2-brain-predictive-foundation-model/",
    ]);
  });
});

describe("a post page without a title", () => {
  afterEach(() => vi.restoreAllMocks());

  it("takes its title from the URL slug, not an empty Post cell", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input).endsWith("/sitemap.xml")
        ? new Response("<urlset><url><loc>https://deepmind.google/blog/gemini-robotics/</loc></url></urlset>")
        : new Response("<html><body><div id='root'></div></body></html>"),
    );
    const state = emptyState();
    state.deepmind.seenUrls = { "https://deepmind.google/blog/older/": "seen" };
    const result = await fetchSiteContent("deepmind", state, "2026-11-15");
    expect(result.newItems.map((i) => i.title)).toEqual(["Gemini Robotics"]);
  });
});

describe("loadLabsState", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["null", null],
    ["an array", []],
    ["a lab that is null", { meta: null }],
    ["a lab without seenUrls", { meta: { lastChecked: "x", seenUrls: null } }],
  ])("reads %s as empty for that lab, and logs it", (_, saved) => {
    vi.spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify(saved));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(loadLabsState()).toEqual(emptyState());
    expect(warn).toHaveBeenCalled();
  });

  it("drops a malformed newOn and keeps the lab's seen URLs", () => {
    const seenUrls = { "https://ai.meta.com/blog/a/": "seen" };
    const saved = { meta: { lastChecked: "x", seenUrls, newOn: { date: "2026-11-15", urls: "bad" } } };
    vi.spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify(saved));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(loadLabsState().meta).toEqual({ lastChecked: "x", seenUrls });
  });

  it("reads a missing file as empty, and logs it", () => {
    vi.spyOn(fs, "readFileSync").mockImplementation(() => {
      throw new Error("ENOENT");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(loadLabsState()).toEqual(emptyState());
    expect(warn).toHaveBeenCalled();
  });

  it("reads a lab missing from an older labs-state.json as empty, so its next fetch is a first crawl", async () => {
    const saved = {
      anthropic: { lastChecked: "x", seenUrls: { "https://www.anthropic.com/news/a": "seen" } },
    };
    vi.spyOn(fs, "readFileSync").mockReturnValue(JSON.stringify(saved));
    const state = loadLabsState();
    expect(state.anthropic).toEqual(saved.anthropic);
    expect(state.deepmind).toEqual({ lastChecked: "", seenUrls: {} });
    expect(state.meta).toEqual({ lastChecked: "", seenUrls: {} });

    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("<urlset><url><loc>https://deepmind.google/blog/a/</loc></url></urlset>"),
    );
    expect((await fetchSiteContent("deepmind", state, "2026-11-15")).isFirstRun).toBe(true);
  });
});

describe("fetchSiteContent: Google DeepMind and Meta AI", () => {
  afterEach(() => vi.restoreAllMocks());

  it("keeps only DeepMind's /blog/ URLs from its sitemap", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const locs = [
      "/blog/",
      "/blog/gemini-4/",
      "/research/publications/x/",
      "/models/gemini/",
      "/blog/alphafold-5/",
    ];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "https://deepmind.google/sitemap.xml"
        ? new Response(
            `<urlset>${locs.map((p) => `<url><loc>https://deepmind.google${p}</loc><lastmod>2026-11-14</lastmod></url>`).join("")}</urlset>`,
          )
        : new Response("<title>A post — Google DeepMind</title><p>Its text.</p>"),
    );
    const state = emptyState();
    state.deepmind.seenUrls = { "https://deepmind.google/blog/old/": "2026-11-01" };
    const result = await fetchSiteContent("deepmind", state, "2026-11-15");
    expect(result.newItems.map((i) => i.url).sort()).toEqual([
      "https://deepmind.google/blog/alphafold-5/",
      "https://deepmind.google/blog/gemini-4/",
    ]);
    expect(result.newItems[0]?.title).toBe("A post");
  });

  it("keeps a Meta AI post whose page answers 403, with its slug title and no text", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "https://ai.meta.com/blog/"
        ? new Response(`<a href="https://ai.meta.com/blog/introducing-muse-spark-msl/">Muse</a>`)
        : new Response("", { status: 403 }),
    );
    const state = emptyState();
    state.meta.seenUrls = { "https://ai.meta.com/blog/older-post/": "seen" };
    const result = await fetchSiteContent("meta", state, "2026-11-15");
    expect(result.newItems).toEqual([
      {
        url: "https://ai.meta.com/blog/introducing-muse-spark-msl/",
        title: "Introducing Muse Spark Msl",
        lastmod: "2026-11-15",
        content: "",
        site: "meta",
      },
    ]);
  });

  it("keeps a Meta AI post's first-seen date in the state on later runs", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input) === "https://ai.meta.com/blog/"
        ? new Response(
            `<a href="https://ai.meta.com/blog/older-post/">a</a><a href="https://ai.meta.com/blog/new-post/">b</a>`,
          )
        : new Response("", { status: 403 }),
    );
    const state = emptyState();
    state.meta.seenUrls = { "https://ai.meta.com/blog/older-post/": "2026-11-10" };
    await fetchSiteContent("meta", state, "2026-11-15");
    expect(state.meta.seenUrls).toEqual({
      "https://ai.meta.com/blog/older-post/": "2026-11-10",
      "https://ai.meta.com/blog/new-post/": "2026-11-15",
    });
  });

  it("fails Meta AI's fetch when its index page links no post (changed markup, not a quiet day)", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("<div>Blog</div>"));
    const state = emptyState();
    state.meta.seenUrls = { "https://ai.meta.com/blog/older-post/": "seen" };
    expect((await fetchSiteContent("meta", state, "2026-11-15")).fetchSuccess).toBe(false);
  });
});
