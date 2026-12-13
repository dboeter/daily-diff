import { afterEach, describe, expect, it, vi } from "vitest";
import { type LobstersApiStory, fetchLobstersData, toLobstersStory } from "../../sources/lobsters.ts";

describe("toLobstersStory", () => {
  it("maps raw Lobste.rs JSON story to LobstersStory structure", () => {
    const raw: LobstersApiStory = {
      short_id: "xyz123",
      title: "Show Lobsters: Minimal Llama Inference Engine in C",
      url: "https://github.com/example/llama-c",
      comments_url: "https://lobste.rs/s/xyz123/minimal_llama",
      score: 45,
      comment_count: 12,
      created_at: "2026-03-09T16:00:00Z",
    };

    const story = toLobstersStory(raw);
    expect(story).toEqual({
      id: "xyz123",
      title: "Show Lobsters: Minimal Llama Inference Engine in C",
      url: "https://github.com/example/llama-c",
      commentsUrl: "https://lobste.rs/s/xyz123/minimal_llama",
      score: 45,
      commentCount: 12,
      publishedAt: "2026-03-09T16:00:00Z",
    });
  });

  it("falls back to comments_url if external url is empty", () => {
    const raw: LobstersApiStory = {
      short_id: "ask456",
      title: "Ask Lobsters: State of Open LLM Fine-tuning",
      url: "",
      comments_url: "https://lobste.rs/s/ask456/fine_tuning",
      score: 20,
      comment_count: 8,
      created_at: "2026-03-09T10:00:00Z",
    };

    const story = toLobstersStory(raw);
    expect(story.url).toBe("https://lobste.rs/s/ask456/fine_tuning");
  });

  it("takes the submitter's text as the description, as one line", () => {
    const raw: LobstersApiStory = {
      short_id: "txt789",
      title: "Byte Language Models",
      url: "https://arxiv.org/abs/2610.00001",
      comments_url: "https://lobste.rs/s/txt789/byte_language_models",
      score: 9,
      comment_count: 2,
      created_at: "2026-10-22T10:00:00Z",
      description_plain: "The paper drops the tokenizer.\n\nIt scales anyway.",
    };
    expect(toLobstersStory(raw).description).toBe("The paper drops the tokenizer. It scales anyway.");
    expect(toLobstersStory({ ...raw, description_plain: " " })).not.toHaveProperty("description");
  });
});

describe("fetchLobstersData", () => {
  afterEach(() => vi.restoreAllMocks());

  it("gives a link story without the submitter's text its page's description, and a text story none", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const now = new Date().toISOString();
    const api = (id: string, url: string): LobstersApiStory => ({
      short_id: id,
      title: id,
      url,
      comments_url: `https://lobste.rs/s/${id}`,
      score: 5,
      comment_count: 1,
      created_at: now,
    });
    const pages: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "https://lobste.rs/t/ai.json") {
        return Response.json([api("link", "https://example.com/post"), api("ask", "")]);
      }
      if (url.endsWith(".json")) return Response.json([]);
      pages.push(url);
      return new Response('<meta property="og:description" content="What the post says.">', {
        headers: { "content-type": "text/html" },
      });
    });
    const { stories } = await fetchLobstersData();
    expect(stories.map((s) => [s.id, s.description])).toEqual([
      ["link", "What the post says."],
      ["ask", undefined],
    ]);
    expect(pages).toEqual(["https://example.com/post"]);
  });

  // A project's own post links its home page and has no Show HN title to tell it by.
  it("gives a story linking a pricing or docs page no description, and one linking a home page its own", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const now = new Date().toISOString();
    const api = (id: string, url: string): LobstersApiStory => ({
      short_id: id,
      title: id,
      url,
      comments_url: `https://lobste.rs/s/${id}`,
      score: 5,
      comment_count: 1,
      created_at: now,
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "https://lobste.rs/t/ai.json") {
        return Response.json([
          api("pricing", "https://example.com/pricing"),
          api("home", "https://tool.dev/"),
        ]);
      }
      if (url.endsWith(".json")) return Response.json([]);
      return new Response('<meta property="og:description" content="The site says.">', {
        headers: { "content-type": "text/html" },
      });
    });
    const { stories } = await fetchLobstersData();
    expect(stories.map((s) => [s.id, s.description])).toEqual([
      ["pricing", undefined],
      ["home", "The site says."],
    ]);
  });

  it("gives a link story whose page has no meta description the opening of its article", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const opening = "The first paragraph of the post, long enough to be its text and not a byline. ".repeat(
      2,
    );
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url === "https://lobste.rs/t/ai.json") {
        return Response.json([
          {
            short_id: "essay",
            title: "essay",
            url: "https://example.com/essay",
            comments_url: "https://lobste.rs/s/essay",
            score: 5,
            comment_count: 1,
            created_at: new Date().toISOString(),
          },
        ]);
      }
      if (url.endsWith(".json")) return Response.json([]);
      return new Response(`<body><article><p>${opening}</p></article></body>`, {
        headers: { "content-type": "text/html" },
      });
    });
    const { stories } = await fetchLobstersData();
    expect(stories[0]).toMatchObject({ id: "essay", opening: expect.stringMatching(/^The first paragraph/) });
    expect(stories[0]).not.toHaveProperty("description");
  });

  it("fetches the data tags and keeps their stories when the AI tags' fill the cap", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const now = new Date().toISOString();
    const api = (id: string, score: number): LobstersApiStory => ({
      short_id: id,
      title: id,
      url: "",
      comments_url: `https://lobste.rs/s/${id}`,
      score,
      comment_count: 1,
      created_at: now,
    });
    const tagUrls: string[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      tagUrls.push(url);
      if (url.endsWith("/t/ai.json"))
        return Response.json(Array.from({ length: 25 }, (_, i) => api(`ai${i}`, 50)));
      if (url.endsWith("/t/distributed.json")) return Response.json([api("dist", 6)]);
      return Response.json([]);
    });
    const { stories } = await fetchLobstersData();
    expect(tagUrls.sort()).toEqual([
      "https://lobste.rs/t/ai.json",
      "https://lobste.rs/t/databases.json",
      "https://lobste.rs/t/distributed.json",
      "https://lobste.rs/t/vibecoding.json",
    ]);
    expect(stories).toHaveLength(21);
    expect(stories.map((s) => s.id)).toContain("dist");
  });
});
