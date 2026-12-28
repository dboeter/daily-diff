import { afterEach, describe, expect, it, vi } from "vitest";
import {
  articleOpening,
  fetchHnData,
  isAiOrDataRelated,
  isGeneralPage,
  metaDescription,
  pageDescription,
} from "../../sources/hn.ts";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchHnData", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("preserves Hacker News rank order after filtering AI stories", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);

      if (url.endsWith("/topstories.json")) {
        return jsonResponse([101, 102, 103, 104]);
      }

      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      const items = new Map<number, unknown>([
        [
          101,
          {
            id: 101,
            type: "story",
            by: "alice",
            time: 1_800_000_000,
            title: "Open hardware router",
            score: 500,
            descendants: 20,
            url: "https://example.com/router",
          },
        ],
        [
          102,
          {
            id: 102,
            type: "story",
            by: "bob",
            time: 1_800_000_100,
            title: "A global workspace in language models",
            score: 100,
            descendants: 10,
            url: "https://example.com/language-models",
          },
        ],
        [
          103,
          {
            id: 103,
            type: "story",
            by: "carol",
            time: 1_800_000_200,
            title: "Office suite for AI agents",
            score: 300,
            descendants: 15,
            url: "https://example.com/ai-agents",
          },
        ],
        [
          104,
          {
            id: 104,
            type: "story",
            by: "dave",
            time: 1_800_000_300,
            title: "Ask HN: Favorite terminals",
            score: 400,
            descendants: 30,
            url: "https://example.com/terminals",
          },
        ],
      ]);

      return jsonResponse(items.get(id) ?? null);
    });

    const result = await fetchHnData();

    expect(result.fetchSuccess).toBe(true);
    expect(result.stories.map((story) => story.id)).toEqual(["102", "103"]);
    expect(result.stories.map((story) => story.points)).toEqual([100, 300]);
  });

  it("keeps stories shown on an earlier day but does not count them toward the cut", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse(Array.from({ length: 50 }, (_, i) => i + 1));
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      return jsonResponse({
        id,
        type: "story",
        title: `AI story ${id}`,
        score: id,
        url: `https://e.com/${id}`,
      });
    });

    expect((await fetchHnData()).stories).toHaveLength(40);
    const shown = new Set(["2", "5", "7"]);
    const { stories } = await fetchHnData((s) => shown.has(s.id));
    expect(stories.map((s) => s.id)).toEqual(Array.from({ length: 43 }, (_, i) => String(i + 1)));
  });

  it("admits data engineering stories next to AI ones", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([1, 2, 3]);
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      const titles = ["DuckDB 2.0 released", "Postgres 19 beta", "A new terminal emulator"];
      return jsonResponse({ id, type: "story", title: titles[id - 1], score: 1, url: `https://e.com/${id}` });
    });

    expect((await fetchHnData()).stories.map((s) => s.title)).toEqual([
      "DuckDB 2.0 released",
      "Postgres 19 beta",
    ]);
  });

  it("sets a popular story apart when its title names neither AI nor data (the Meta ruling, 2026-12-24)", async () => {
    const items = [
      { title: "Judge bans Meta glasses in the Netherlands", score: 1218 },
      { title: "Shellvetica", score: 299 },
      { title: "Claude Code 3 released", score: 900 },
    ];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([1, 2, 3]);
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      return id
        ? jsonResponse({ id, type: "story", url: `https://e.com/${id}`, ...items[id - 1] })
        : new Response('<meta name="description" content="What the page says.">', {
            headers: { "Content-Type": "text/html" },
          });
    });

    const { stories, popular } = await fetchHnData();
    expect(stories.map((s) => s.title)).toEqual(["Claude Code 3 released"]);
    expect(popular.map((s) => [s.title, s.description])).toEqual([
      ["Judge bans Meta glasses in the Netherlands", "What the page says."],
    ]);
  });

  it("returns an unsuccessful result when the topstories request fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ error: "failed" }, 500));

    const result = await fetchHnData();

    expect(result).toEqual({ stories: [], popular: [], fetchSuccess: false });
  });
});

describe("isAiOrDataRelated", () => {
  const related = (title: string) => isAiOrDataRelated({ title });

  it("matches a model named with its version, which names no lab (the missed Opus thread, 2026-11-09)", () => {
    expect(related("Tell HN: A flood of reports of Opus 5.5 being nerfed")).toBe(true);
    expect(related("GPT-6 Cyber is out")).toBe(true);
    expect(related("Running Qwen 4 on a laptop")).toBe(true);
  });

  it("leaves a model's word without a version alone: a codec, a poem", () => {
    expect(related("Opus codec gets a new release")).toBe(false);
    expect(related("A haiku a day")).toBe(false);
  });

  it("leaves a sonnet or opus numbered without a dotted version alone: music, poetry", () => {
    expect(related("Shakespeare's Sonnet 18")).toBe(false);
    expect(related("Beethoven's Opus 131")).toBe(false);
    expect(related("Magnum Opus 2")).toBe(false);
    // The Opus audio codec's releases are 1.x.
    expect(related("Opus 1.5 released")).toBe(false);
  });
});

describe("metaDescription", () => {
  it("reads og:description in either attribute order, else the meta description", () => {
    expect(metaDescription(`<meta property="og:description" content="Goodfire on SAEs &amp; probes">`)).toBe(
      "Goodfire on SAEs & probes",
    );
    expect(metaDescription(`<meta content='Reversed order' property='og:description' />`)).toBe(
      "Reversed order",
    );
    expect(metaDescription(`<head><meta name="description" content="Plain meta"></head>`)).toBe("Plain meta");
    expect(metaDescription("<head><title>None</title></head>")).toBe("");
    expect(metaDescription(`<meta name="og:description" data-content="no" content="Named og">`)).toBe(
      "Named og",
    );
  });
});

describe("articleOpening", () => {
  const long = (s: string) =>
    `${s} ${"and more words that make this a paragraph of real text. ".repeat(2)}`.trim();

  it("takes the article's paragraphs, not the page's navigation or footer", () => {
    const html = `<body><nav><p>${long("Home, archive and about")}</p></nav>
      <article><p>${long("I spent a month using coding agents.")}</p><p>Short byline.</p>
      <p>${long("The production function had changed.")}</p></article>
      <footer><p>${long("Copyright and newsletter signup")}</p></footer></body>`;
    const text = articleOpening(html, 1000);
    expect(text).toMatch(/^I spent a month using coding agents\./);
    expect(text).toContain("The production function had changed.");
    expect(text).not.toMatch(/Home, archive|Short byline|Copyright/);
  });

  it("reads <main>, else <body>, when the page has no <article>", () => {
    expect(articleOpening(`<main><p>${long("Main text.")}</p></main>`, 1000)).toMatch(/^Main text\./);
    expect(articleOpening(`<body><script>var x;</script><p>${long("Body text.")}</p>`, 1000)).toMatch(
      /^Body text\./,
    );
  });

  // 2026-11-28: Bloomberg answered a story's link with its bot check, and its paragraphs became the opening.
  it("gives nothing for a bot check, and drops a page's JavaScript and cookie notices", () => {
    const notice =
      "Please make sure your browser supports JavaScript and cookies and that you are not blocking them.";
    const pitch = long("Get the most important global markets news with a subscription.");
    expect(
      articleOpening(`<title>Bloomberg - Are you a robot?</title><body><p>${notice}</p><p>${pitch}</p>`),
    ).toBe("");
    expect(articleOpening(`<title>Just a moment...</title><body><p>${pitch}</p>`)).toBe("");
    const signUp = long("Sign up for Semafor Technology: What's next in the new era of tech.");
    expect(
      articleOpening(`<body><p>${notice}</p><p>${signUp}</p><p>${long("The real first paragraph.")}</p>`),
    ).toMatch(/^The real first paragraph\./);
  });

  it("reads past an <article> without text of its own: a teaser in an aside, a card", () => {
    expect(
      articleOpening(
        `<body><aside><article><p>${long("Related teaser.")}</p></article></aside><main><p>${long("Main text.")}</p></main></body>`,
        1000,
      ),
    ).toMatch(/^Main text\./);
    expect(
      articleOpening(
        `<body><article><a href="/x">Card</a></article><p>${long("Body text.")}</p></body>`,
        1000,
      ),
    ).toMatch(/^Body text\./);
  });

  // An ASP.NET Web Forms page wraps its whole body in one <form>.
  it("reads a page whose body is one <form>", () => {
    expect(
      articleOpening(`<body><form id="aspnetForm"><p>${long("Form text.")}</p></form></body>`, 1000),
    ).toMatch(/^Form text\./);
  });

  it("keeps an article about CAPTCHAs, or one whose text names JavaScript support", () => {
    const text = long("TypeScript 7 supports JavaScript decorators without a flag.");
    expect(
      articleOpening(`<title>AI agents now solve CAPTCHAs</title><article><p>${text}</p></article>`),
    ).toMatch(/^TypeScript 7 supports JavaScript decorators/);
  });

  it("cuts at the given length, and is empty without a paragraph", () => {
    expect(articleOpening(`<article><p>${long("Cut me.")}</p></article>`, 20)).toBe("Cut me. and more wor…");
    expect(articleOpening(`<body><div id="app"></div></body>`, 800)).toBe("");
  });
});

// 2026-10-19: with titles only, summaries guessed what "Neural networks are clean" argues.
describe("fetchHnData descriptions", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives each linked story its page's description, and none to a text post", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([1, 2]);
      if (url === "https://example.com/clean") {
        return new Response(`<meta property="og:description" content="Sparse features generalize.">`, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      return jsonResponse({
        id,
        type: "story",
        title: id === 1 ? "Neural networks are clean (AI)" : "Ask HN: AI at work?",
        score: 10,
        ...(id === 1 ? { url: "https://example.com/clean" } : {}),
      });
    });

    const { stories } = await fetchHnData();
    expect(stories.map((s) => s.description)).toEqual(["Sparse features generalize.", undefined]);
  });

  // 2026-11-26: "Multiagent coding is the future" (kalzumeus.com, 62 points) showed "—": the page
  // has no meta description. 300 characters of its opening are the author's career anecdote; 800
  // reach the subject, and the summary written from them was right (2026-11-28 test).
  it("gives a story whose page has no meta description the opening of its article, up to 800 characters", async () => {
    const opening = "Like many people with engineering degrees, I did not stay an engineer. ".repeat(20);
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([4]);
      if (url === "https://example.com/essay") {
        return new Response(
          `<head><title>Essay</title></head><body><article><p>${opening}</p></article></body>`,
          {
            headers: { "Content-Type": "text/html" },
          },
        );
      }
      return jsonResponse({
        id: 4,
        type: "story",
        title: "Multiagent coding is the future (AI)",
        score: 62,
        url: "https://example.com/essay",
      });
    });

    const { stories } = await fetchHnData();
    const got = stories[0]!.opening!;
    expect(got).toMatch(/^Like many people with engineering degrees/);
    expect(got).toHaveLength(801); // 800 and the cut's ellipsis
    // Not its description: news matching and Jev read that, and an opening names tools in passing.
    expect(stories[0]!.description).toBeUndefined();
  });

  // 2026-12-13: "Claude Ultra Plan now only 10x Pro" linked claude.com/pricing, whose description
  // lists the plans; with it the summary said Ultra is priced at 10× Pro, which the story did not say.
  // 2026-12-18: "Google suspended our whole GCP project on a suspected Gemini terms violation" (421 points)
  // showed "—", while its article opened with Google having restored the project.
  it("reads past a page description that is the story's title again", async () => {
    const title = "Google suspended our AI project – a suspected Gemini terms violation";
    const opening =
      "Update, same evening. A human from Google wrote to me, and the project is back online again.";
    const page = (body: string) =>
      new Response(
        `<meta name="description" content="Google suspended our AI project - a suspected Gemini terms violation.">${body}`,
        { headers: { "Content-Type": "text/html" } },
      );
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([1, 2]);
      if (url === "https://example.com/1") return page(`<article><p>${opening}</p></article>`);
      if (url === "https://example.com/2") return page("");
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1]);
      return jsonResponse({ id, type: "story", title, score: 421, url: `https://example.com/${id}` });
    });
    const { stories } = await fetchHnData();
    expect(stories.map((s) => [s.description, s.opening])).toEqual([
      [undefined, opening],
      [undefined, undefined],
    ]);
  });

  describe("a page description off the story's subject", () => {
    const SLOGAN = "The most powerful AI platform for enterprises. Customize and deploy AI assistants.";
    const LEDE =
      "Mistral AI unveils Mistral 5 Nano and Flash, two ultra-efficient open models for reasoning.";
    /** The texts of one story on a page with this description, whose article opens after `before` bytes. */
    async function textsOf(title: string, description: string, before = 0, url = "https://example.com/post") {
      const html = `<meta name="description" content="${description}">${" ".repeat(before)}<article><p>${LEDE}</p></article>`;
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        if (String(input).endsWith("/topstories.json")) return jsonResponse([1]);
        if (String(input) === url) return new Response(html, { headers: { "Content-Type": "text/html" } });
        return jsonResponse({ id: 1, type: "story", title, score: 1691, url });
      });
      const { stories } = await fetchHnData();
      return [stories[0]!.description, stories[0]!.opening];
    }

    // 2026-12-21: the launch (1,691 points) read "The story links to Mistral's site for Mistral 5 Nano and
    // Flash.", written from this slogan; its article starts far into the page.
    it("comes with the article's opening, also when that is past the first read", async () => {
      expect(await textsOf("Mistral 5 Nano and Flash", SLOGAN, 200_000)).toEqual([SLOGAN, LEDE]);
    });

    it("stays alone when it names the subject, for a project's own post, and when the opening is off it too", async () => {
      expect(await textsOf("AI assistants for enterprises", SLOGAN)).toEqual([SLOGAN, undefined]);
      expect(await textsOf("Show HN: Mistral 5 Nano (AI) at 107 tok/s", "One line.")).toEqual([
        "One line.",
        undefined,
      ]);
      expect(await textsOf("Goodbye, Anthropic", SLOGAN)).toEqual([SLOGAN, undefined]);
    });

    // Willison's review of Claude 5.6 was summed up as the release alone on 2026-12-28: his point starts right
    // after the words his blog's software kept.
    it("comes with the opening when it is only the article's first words", async () => {
      const cut = "Mistral AI unveils Mistral 5 Nano and Flash, two ultra-effi…";
      expect(await textsOf("Mistral 5 Nano (AI)", cut)).toEqual([cut, LEDE]);
      expect(await textsOf("Show HN: Mistral 5 Nano (AI)", cut)).toEqual([cut, undefined]);
      expect(await textsOf("Mistral 5 Nano (AI)", LEDE)).toEqual([LEDE, undefined]);
    });

    it("gets no longer read of a GitHub repo, whose README opens with badges and links", async () => {
      const repo = "https://github.com/mistralai/mistral-5";
      expect(await textsOf("Mistral 5 Nano (AI)", "One line.", 200_000, repo)).toEqual([
        "One line.",
        undefined,
      ]);
    });
  });

  it("gives a story linking a general page (pricing, home, docs) no description or opening", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([5]);
      if (url === "https://claude.com/pricing") {
        return new Response(
          `<meta name="description" content="Free, Pro, Max, Ultra plans, plus API pricing.">`,
          {
            headers: { "Content-Type": "text/html" },
          },
        );
      }
      return jsonResponse({
        id: 5,
        type: "story",
        title: "Claude Ultra Plan now only 10x Pro (AI)",
        score: 64,
        url: "https://claude.com/pricing",
      });
    });

    const { stories } = await fetchHnData();
    expect(stories[0]!.description).toBeUndefined();
    expect(stories[0]!.opening).toBeUndefined();
  });

  it("keeps the description of the site a Show HN or Launch HN shows", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([6]);
      if (url === "https://tool.dev/") {
        return new Response(`<meta name="description" content="A fast query engine for agents.">`, {
          headers: { "Content-Type": "text/html" },
        });
      }
      return jsonResponse({
        id: 6,
        type: "story",
        title: "Show HN: Tool, an AI query engine",
        score: 40,
        url: "https://tool.dev/",
      });
    });

    const { stories } = await fetchHnData();
    expect(stories[0]!.description).toBe("A fast query engine for agents.");
  });

  // A release announcement or a Radar row's site is a landing page: its body is no description.
  it("leaves pageDescription to the meta description", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        `<body><article><p>${"A landing page paragraph that is long enough to count. ".repeat(3)}</p></article></body>`,
        {
          headers: { "Content-Type": "text/html" },
        },
      ),
    );
    expect(await pageDescription("https://example.com/landing")).toBe("");
  });

  // The page arrives as one chunk past the limit, as a replay serves it: only its first 64 KiB count,
  // so a run reads the same description whatever chunk sizes the network gave.
  describe("reads only the first 64 KiB of a page", () => {
    const LIMIT = 64 * 1024;
    const tag = `<meta name="description" content="Past the head.">`;
    const pageWithTagAt = (offset: number) => `${" ".repeat(offset)}${tag}${" ".repeat(LIMIT)}`;
    const serve = (html: string) =>
      vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValue(new Response(html, { headers: { "Content-Type": "text/html" } }));

    it("reads a meta tag that ends at the limit", async () => {
      serve(pageWithTagAt(LIMIT - tag.length));
      expect(await pageDescription("https://example.com/at-limit")).toBe("Past the head.");
    });

    it("drops a meta tag that straddles the limit", async () => {
      serve(pageWithTagAt(LIMIT - tag.length + 1));
      expect(await pageDescription("https://example.com/straddle")).toBe("");
    });

    it("drops a meta tag past the limit", async () => {
      serve(pageWithTagAt(LIMIT + 10));
      expect(await pageDescription("https://example.com/past")).toBe("");
    });
  });

  // 2026-11-25: "Ask HN: Anthropic is accusing my company of distilling" (258 points) showed "—",
  // though its post says what happened, as Lobste.rs's submitter text does.
  it("gives a text post its own text, as plain text", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/topstories.json")) return jsonResponse([3]);
      return jsonResponse({
        id: 3,
        type: "story",
        title: "Ask HN: Anthropic is accusing my company of distilling AI",
        score: 258,
        text: "Basically the title.<p>We do not train our own models &amp; never did.",
      });
    });

    const { stories } = await fetchHnData();
    expect(stories[0]!.description).toBe("Basically the title. We do not train our own models & never did.");
  });
});

describe("isGeneralPage", () => {
  it("is a site's home, pricing, plans, about, features, docs or download page", () => {
    for (const url of [
      "https://claude.com/pricing",
      "https://example.com/pricing/",
      "https://example.com/en/plans",
      "https://example.com/en-US/pricing",
      "https://example.com/about-us",
      "https://example.com/about.html",
      "https://example.com/docs/index.html",
      "https://example.com/",
      "https://example.com",
      "https://example.com/index.html",
    ]) {
      expect(isGeneralPage(url, true), url).toBe(true);
    }
  });

  it("is no article, nothing a query or fragment names, and no home page without `withHome`", () => {
    expect(isGeneralPage("https://example.com/blog/pricing-changes", true)).toBe(false);
    expect(isGeneralPage("https://example.com/docs/getting-started", true)).toBe(false);
    expect(isGeneralPage("https://example.com/ai/", true)).toBe(false);
    expect(isGeneralPage("https://blog.example.com/?p=4521", true)).toBe(false);
    expect(isGeneralPage("https://example.com/#/post/12", true)).toBe(false);
    expect(isGeneralPage("https://example.com/", false)).toBe(false);
    expect(isGeneralPage("https://example.com/pricing", false)).toBe(true);
    expect(isGeneralPage("not a url", true)).toBe(false);
  });
});
