import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import type { RepoConfig } from "../../core/github.ts";
import type { Story } from "../../spotted/pool.ts";
import { ABOUT_QUESTIONS, judgeNewsAbout, type AboutVerdicts } from "../../reports/news-about.ts";
import { aboutPairs, FIRST_NAMED, matchProjectNews, type NewsSources } from "../../reports/project-news.ts";
import { EMPTY_NPM, EMPTY_OPENROUTER, type TrendingData } from "../../trending/compose.ts";

const DATE = "2026-11-16";

const claudeCode: RepoConfig = { id: "claude-code", repo: "anthropics/claude-code", name: "Claude Code" };
const codex: RepoConfig = { id: "codex", repo: "openai/codex", name: "OpenAI Codex", keywords: ["codex"] };
const opencode: RepoConfig = { id: "opencode", repo: "sst/opencode", name: "OpenCode" };
const duckdb: RepoConfig = { id: "duckdb", repo: "duckdb/duckdb", name: "DuckDB" };
const polars: RepoConfig = { id: "polars", repo: "pola-rs/polars", name: "Polars" };

function story(id: string, title: string, description?: string): Story {
  return {
    id: `hn:${id}`,
    source: "hn",
    title,
    url: `https://example.com/${id}`,
    discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
    points: 100,
    comments: 20,
    published: `${DATE}T00:00:00Z`,
    ...(description ? { description } : {}),
  };
}

const brainFry = story(
  "brainfry",
  "How I Fight AI Brain Fry",
  "If you work with Claude Code or Codex from the terminal, you know this one.",
);
const release = story("release", "Claude Code 3.0 ships background agents");

/** Answers each pair with the noul of its (title, project) from `scores`. */
const stub = (scores: Record<string, number>): AskJev =>
  vi.fn(async (state: unknown) => {
    const s = state as { title: string; project: string };
    const noul = scores[`${s.title} | ${s.project}`];
    if (noul === undefined) throw new Error(`unexpected pair ${s.title} | ${s.project}`);
    return { model: "jev-test", answers: { about: { type: "noul", noul } } };
  });

const agents = [claudeCode, codex];

async function newsFor(
  projects: RepoConfig[],
  sources: NewsSources,
  ask: AskJev,
  opts: { apiKey?: string; cache?: AboutVerdicts | null; maxPerItem?: number | typeof FIRST_NAMED } = {},
) {
  const maxPerItem = opts.maxPerItem;
  const judgment = await judgeNewsAbout(aboutPairs(projects, sources, maxPerItem), {
    apiKey: "apiKey" in opts ? opts.apiKey : "k",
    cache: opts.cache === undefined ? { items: {} } : opts.cache,
    dateStr: DATE,
    ask,
  });
  return { judgment, news: matchProjectNews(projects, sources, maxPerItem, judgment.notAbout) };
}

const titles = (news: Map<string, { title: string }[]>, id: string) =>
  (news.get(id) ?? []).map((n) => n.title);

describe("judgeNewsAbout with matchProjectNews", () => {
  it("lists a story that names projects only in passing under none of them, and a story about a project under it", async () => {
    const ask = stub({
      "How I Fight AI Brain Fry | Claude Code": 0.59,
      "How I Fight AI Brain Fry | OpenAI Codex": 0.41,
      "Claude Code 3.0 ships background agents | Claude Code": 0.9,
    });
    const { news } = await newsFor(agents, { stories: [brainFry, release] }, ask);
    expect(titles(news, "claude-code")).toEqual(["Claude Code 3.0 ships background agents"]);
    expect(titles(news, "codex")).toEqual([]);
  });

  it("sends the piloted question with title, description and the project's display name", async () => {
    const ask = stub({
      "Claude Code 3.0 ships background agents | Claude Code": 0.9,
      "How I Fight AI Brain Fry | Claude Code": 0.9,
      "How I Fight AI Brain Fry | OpenAI Codex": 0.9,
    });
    await newsFor(agents, { stories: [release, brainFry] }, ask);
    expect(ask).toHaveBeenCalledWith(
      { title: "Claude Code 3.0 ships background agents", project: "Claude Code" },
      ABOUT_QUESTIONS,
      "k",
    );
    expect(ask).toHaveBeenCalledWith(
      {
        title: "How I Fight AI Brain Fry",
        description: "If you work with Claude Code or Codex from the terminal, you know this one.",
        project: "OpenAI Codex",
      },
      ABOUT_QUESTIONS,
      "k",
    );
  });

  it("keeps the bar itself: 0.65 is about the project", async () => {
    const { news } = await newsFor(
      [claudeCode],
      { stories: [release] },
      stub({ "Claude Code 3.0 ships background agents | Claude Code": 0.65 }),
    );
    expect(titles(news, "claude-code")).toHaveLength(1);
  });

  it("keeps every pair without a TYPESAFE_API_KEY, and asks nothing", async () => {
    const ask = stub({});
    const { judgment, news } = await newsFor(agents, { stories: [brainFry] }, ask, { apiKey: undefined });
    expect(ask).not.toHaveBeenCalled();
    expect(judgment.rankedBy).toBe("keywords");
    expect(titles(news, "claude-code")).toEqual(["How I Fight AI Brain Fry"]);
    expect(titles(news, "codex")).toEqual(["How I Fight AI Brain Fry"]);
  });

  it("keeps every pair when more than half the new calls fail", async () => {
    const ask: AskJev = vi.fn(async () => {
      throw new Error("down");
    });
    const { news } = await newsFor(agents, { stories: [brainFry] }, ask);
    expect(titles(news, "codex")).toEqual(["How I Fight AI Brain Fry"]);
  });

  it("reuses a saved verdict without a call, also without a key", async () => {
    const ask = stub({});
    const cache: AboutVerdicts = {
      items: {
        "hn:brainfry#claude-code": {
          title: "How I Fight AI Brain Fry",
          answers: { about: { noul: 0.59 } },
          decided: "2026-11-15",
          lastSeen: "2026-11-15",
        },
        "hn:brainfry#codex": {
          title: "How I Fight AI Brain Fry",
          answers: { about: { noul: 0.41 } },
          decided: "2026-11-15",
          lastSeen: "2026-11-15",
        },
      },
    };
    const { judgment, news } = await newsFor(agents, { stories: [brainFry] }, ask, {
      apiKey: undefined,
      cache,
    });
    expect(ask).not.toHaveBeenCalled();
    expect(titles(news, "claude-code")).toEqual([]);
    expect(titles(news, "codex")).toEqual([]);
    expect(judgment.nextCache?.items["hn:brainfry#codex"]?.lastSeen).toBe(DATE);
  });

  it("asks nothing for an item naming 3+ agents or for a project's own trending repo", async () => {
    const ask = stub({});
    const trending: TrendingData = {
      trendingFetchSuccess: true,
      openrouter: EMPTY_OPENROUTER,
      npm: EMPTY_NPM,
      trendingRepos: [
        {
          fullName: "openai/codex",
          description: "Codex CLI",
          language: "Rust",
          periodStars: 500,
          totalStars: 1000,
          forks: 10,
          url: "https://github.com/openai/codex",
        },
      ],
      searchRepos: [],
    };
    const list = story("list", "Works with Claude Code, Codex and OpenCode");
    const { news } = await newsFor([claudeCode, codex, opencode], { stories: [list], trending }, ask);
    expect(ask).not.toHaveBeenCalled();
    expect(titles(news, "codex")).toEqual(["openai/codex — Codex CLI"]);
    expect(titles(news, "claude-code")).toEqual([]);
  });

  it("lists a data story under the next project it names when the first-named one is rejected", async () => {
    const s = story("duck", "DuckDB vs Polars: a Polars 2.0 deep dive");
    const ask = stub({
      "DuckDB vs Polars: a Polars 2.0 deep dive | DuckDB": 0.3,
      "DuckDB vs Polars: a Polars 2.0 deep dive | Polars": 0.9,
    });
    const { news } = await newsFor([duckdb, polars], { stories: [s] }, ask, { maxPerItem: FIRST_NAMED });
    expect(titles(news, "duckdb")).toEqual([]);
    expect(titles(news, "polars")).toEqual(["DuckDB vs Polars: a Polars 2.0 deep dive"]);
  });

  it("traces a pair the check dropped as routing and a listed one with its rank", async () => {
    const ask = stub({
      "How I Fight AI Brain Fry | Claude Code": 0.59,
      "How I Fight AI Brain Fry | OpenAI Codex": 0.41,
      "Claude Code 3.0 ships background agents | Claude Code": 0.9,
    });
    const { judgment, news } = await newsFor(agents, { stories: [brainFry, release] }, ask);
    const rows = (JSON.parse(judgment.traceFile(news, new Set())) as { items: Record<string, unknown>[] })
      .items;
    expect(rows.find((r) => r["id"] === "hn:brainfry#codex")).toMatchObject({
      is_about: false,
      rendered: false,
      dropped_reason: "routing",
    });
    expect(rows.find((r) => r["id"] === "hn:release#claude-code")).toMatchObject({
      is_about: true,
      rendered: true,
      rank: 1,
    });
  });
});

describe("judgeNewsAbout edge cases", () => {
  it("asks nothing and traces nothing for no pairs", async () => {
    const ask = stub({});
    const judgment = await judgeNewsAbout([], { apiKey: "k", cache: { items: {} }, dateStr: DATE, ask });
    expect(ask).not.toHaveBeenCalled();
    expect(judgment.notAbout.size).toBe(0);
    expect((JSON.parse(judgment.traceFile(new Map(), new Set())) as { items: unknown[] }).items).toEqual([]);
  });

  it("keeps a pair whose answer has no score, and traces it with no verdict", async () => {
    const ask: AskJev = vi.fn(async (state: unknown) => {
      const s = state as { title: string };
      return s.title === release.title
        ? { model: "jev-test", answers: { about: { type: "noul" } } }
        : { model: "jev-test", answers: { about: { type: "noul", noul: 0.9 } } };
    });
    const other = story("other", "Claude Code plugins, a tour");
    const { judgment, news } = await newsFor([claudeCode], { stories: [release, other] }, ask);
    expect(judgment.notAbout.size).toBe(0);
    expect(titles(news, "claude-code")).toContain(release.title);
    const rows = (JSON.parse(judgment.traceFile(news, new Set())) as { items: Record<string, unknown>[] })
      .items;
    expect(rows.find((r) => r["id"] === "hn:release#claude-code")).toMatchObject({ is_about: null });
  });

  it("asks about a community feed post and leaves it out of a project it only names", async () => {
    const post = {
      id: "post:example.com/polars-tips",
      source: "A data blog",
      kind: "blog" as const,
      title: "Ten DuckDB tips, and a word on Polars",
      url: "https://example.com/polars-tips",
      published: `${DATE}T08:00:00Z`,
      date: DATE,
      description: "",
    };
    const ask = stub({
      "Ten DuckDB tips, and a word on Polars | DuckDB": 0.9,
      "Ten DuckDB tips, and a word on Polars | Polars": 0.2,
    });
    const { news } = await newsFor([duckdb, polars], { posts: [post] }, ask, { maxPerItem: FIRST_NAMED });
    expect(titles(news, "duckdb")).toEqual([post.title]);
    expect(titles(news, "polars")).toEqual([]);
  });

  it("traces a same-day news repeat as repeat and an unlisted copy of a listed link as cap", async () => {
    const copy = { ...story("copy", "Claude Code 3.0 is out"), url: release.url };
    const ask = stub({
      "Claude Code 3.0 ships background agents | Claude Code": 0.9,
      "Claude Code 3.0 is out | Claude Code": 0.9,
      "How I Fight AI Brain Fry | Claude Code": 0.9,
      "How I Fight AI Brain Fry | OpenAI Codex": 0.9,
    });
    const { judgment, news } = await newsFor(agents, { stories: [release, copy, brainFry] }, ask);
    const rows = (
      JSON.parse(judgment.traceFile(news, new Set(["hn:brainfry#codex"]))) as {
        items: Record<string, unknown>[];
      }
    ).items;
    expect(rows.find((r) => r["id"] === "hn:copy#claude-code")).toMatchObject({
      rendered: false,
      dropped_reason: "cap",
    });
    expect(rows.find((r) => r["id"] === "hn:brainfry#codex")).toMatchObject({
      rendered: false,
      dropped_reason: "repeat",
    });
  });
});
