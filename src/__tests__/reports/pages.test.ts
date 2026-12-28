import type { Candidate } from "../../reports/candidates.ts";
import { entryAnchor, numberEntries, type EntryIndex } from "../../reports/entries.ts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, vi } from "vitest";
import {
  buildAgentsReport,
  buildDataReport,
  buildDataStackReport,
  buildModelsPage,
  buildPolicyReport,
  buildTrendsReport,
  checkTrendsLinks,
  hasDataNews,
  type TrendsInput,
  LAB_POSTS_MAX,
  labPostsWithStoryText,
  type DataSection,
  type CommunityInput,
} from "../../reports/pages.ts";
import { EMPTY_OPENROUTER, EMPTY_TRENDING, type TrendingData } from "../../trending/compose.ts";
import { MSG, TRENDS_REPORT } from "../../core/strings.ts";
import { NO_MODEL_NEWS_NOTE, type ProjectActivity } from "../../reports/prompts.ts";
import type { PolicyData, PolicyItem } from "../../policy/items.ts";
import { isDataLaw } from "../../policy/relevance.ts";
import { emptyState, type LabsFetchResult, type LabPost, type LabsState } from "../../sources/labs.ts";
import type { ModelCatalog } from "../../sources/openrouter.ts";
import type { VendorData, VendorItem } from "../../data/vendors.ts";
import type { CommunityPost } from "../../data/community.ts";
import type { AskJev } from "../../core/jev.ts";
import { selectVendorItems } from "../../data/relevance.ts";
import { type DataState, fetchVendorData } from "../../data/vendors.ts";
import type { Advisory } from "../../data/advisories.ts";
import { numberRows } from "../../reports/summarized-table.ts";
import type { SpottedRow, SpottedSection, Story } from "../../spotted/pool.ts";

const NO_SPOTTED = { rows: [], summaries: new Map<number, string>() };
/** A page's `##` headings, in order. */
const headings = (content: string) => [...content.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
const spottedRow = (n: number, page: SpottedRow["page"]): SpottedRow => ({
  n,
  page,
  id: `hn:${n}`,
  source: "hn",
  title: `Story ${n}`,
  url: `https://example.com/${n}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${n}`,
  points: 100,
  comments: 10,
  published: "2026-10-22T00:00:00Z",
});

const generateBody = vi.fn(async (_prompt: string) => "## Highlights\n\nText.");
vi.mock("../../core/llm.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../core/llm.ts")>()),
  generateBody: (...args: unknown[]) => generateBody(...(args as [string])),
  // generateOr calls llm.ts's own generateBody, which this mock can't reach: route it here.
  generateOr: (_tag: string, prompt: string, fallback: unknown) => generateBody(prompt).catch(() => fallback),
  saveFile: (...args: unknown[]) => saveFile(...(args as [string, string, string])),
}));
// buildModelsPage writes digests/labs-state.json: keep the tests off the real file.
const saveLabsState = vi.fn<(state: LabsState) => void>();
vi.mock("../../sources/labs.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../sources/labs.ts")>()),
  saveLabsState: (state: LabsState) => saveLabsState(state),
}));
/** A vendor result with these items and nothing to save but the pruned state. */
const vendorOf = (items: VendorData["items"]): VendorData => ({
  items,
  fetchSuccess: true,
  nextState: { reported: {} },
  observedState: { reported: {} },
});
const saveFile = vi.fn((_content: string, dateStr: string, name: string) => `digests/${dateStr}/${name}`);
// buildTrendsReport writes digests/trending-state.json: keep the tests off the real file.
const saveStarHistory = vi.fn();
vi.mock("../../trending/rank.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../trending/rank.ts")>()),
  saveStarHistory: (...args: unknown[]) => saveStarHistory(...args),
}));

describe("buildTrendsReport", () => {
  const githubRow = (n: number, fullName: string, onFire = false) => ({
    n,
    key: `github:${fullName}`,
    fullName,
    url: `https://github.com/${fullName}`,
    description: `${fullName} description.`,
    language: "TypeScript",
    totalStars: 5000,
    gain: 800,
    gainFrom: "trending" as const,
    relative: 0.19,
    starsCell: "5,000 (+800, +19.0%)",
    isNew: false,
    onFire,
  });
  const data: TrendingData = {
    ...EMPTY_TRENDING,
    openrouter: {
      ...EMPTY_TRENDING.openrouter,
      topModels: [{ slug: "a/b", tokens: 1e12 }],
      fetchSuccess: true,
    },
    report: {
      radar: [
        {
          n: 1,
          keys: ["npm:kilo"],
          name: "Kilo",
          url: "https://kilo.ai/",
          description: "Kilo description.",
          sources: ["npm"],
          signals: ["1,000/week"],
          isNew: false,
          links: [],
        },
      ],
      categories: [{ category: "coding_agent", rows: [githubRow(2, "o/fast", true)] }],
      onFire: [{ fullName: "o/fast", category: "coding_agent" }],
      classifiedBy: "jev",
    },
  };
  const input: TrendsInput = {
    trending: data,
    hf: {
      models: [
        {
          id: "o/Model-7B",
          author: "o",
          likes: 1200,
          downloads: 3400,
          tags: [],
          pipelineTag: "text-generation",
          parameters: 7e9,
          lastModified: "",
          url: "https://huggingface.co/o/Model-7B",
        },
      ],
      fetchSuccess: true,
    },
    papers: [
      {
        id: "p1",
        title: "Paper 1",
        url: "https://arxiv.org/abs/p1",
        published: "2026-10-20T00:00:00Z",
        relevance: 0.9,
        abstract: "Paper abstract.",
        date: "2026-10-21",
      },
    ],
    // Numbered after the day's Spotted rows: main() summarizes both in the Spotted call.
    stories: {
      rows: [
        {
          n: 9,
          id: "lobsters:x",
          source: "lobsters",
          title: "Essay",
          url: "https://example.com/essay",
          discussionUrl: "https://lobste.rs/s/x",
          points: 40,
          comments: 60,
        },
      ],
      summaries: new Map([[9, "An essay on Y."]]),
    },
    // No writer: these tests count the calls, whatever the shell's ANTHROPIC_API_KEY is.
    writer: null,
  };
  const isTrendingSummaries = (p: string) =>
    p.includes("numbered projects and tools from the weekly trends report");
  const isRowSummaries = (p: string) => p.includes("You summarize research papers");
  const isModels = (p: string) => p.includes("model ecosystem analyst");
  const isProse = (p: string) => p.includes("<!-- tables -->");
  const reply = (p: string) =>
    isTrendingSummaries(p)
      ? "1: Kilo is an agent.\n2: Fast is a coding agent."
      : isRowSummaries(p)
        ? "1: The paper shows X."
        : isModels(p)
          ? "1: A 7B text model."
          : "## Highlights\n\n- H.\n\n<!-- tables -->\n\n## Signals\n\nS.";
  const build = (over: Partial<TrendsInput> = {}) =>
    buildTrendsReport({ ...input, ...over }, "00:00", "2026-10-26");

  it("reads Highlights, Agents & coding tools, Models, Research, Most discussed, Signals", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    const content = (await build())!.content;
    expect(headings(content)).toEqual([
      "Highlights",
      TRENDS_REPORT.agentsHeading,
      TRENDS_REPORT.modelsHeading,
      TRENDS_REPORT.researchHeading,
      TRENDS_REPORT.mostDiscussedHeading,
      "Signals",
    ]);
    expect(content).toContain(`### ${TRENDS_REPORT.radarHeading}`);
    expect(content).toContain(`### ${TRENDS_REPORT.categoryTitles.coding_agent}`);
    expect(content).not.toContain("Skills");
    expect(content).not.toContain(TRENDS_REPORT.candidatesHeading);
    expect(content).toContain("### OpenRouter usage");
    expect(content).toContain("| An agent. |");
    expect(content).toContain("| [Paper 1](https://arxiv.org/abs/p1) | The paper shows X. |");
    expect(content).toContain("| An essay on Y. |");
    expect(content).not.toContain("<!-- tables -->");
  });

  it("puts the data radar's tables under Data tools, after the agents, and counts them apart", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    const report = {
      ...data.report!,
      categories: [
        ...data.report!.categories,
        { category: "data_engines" as const, rows: [githubRow(3, "d/engine", false)] },
      ],
    };
    const content = (await build({ trending: { ...data, report } }))!.content;
    expect(headings(content).slice(0, 4)).toEqual([
      "Highlights",
      TRENDS_REPORT.agentsHeading,
      TRENDS_REPORT.dataHeading,
      TRENDS_REPORT.modelsHeading,
    ]);
    expect(content).toContain(
      `## ${TRENDS_REPORT.dataHeading}\n\n${TRENDS_REPORT.dataLegend}\n\n### ${TRENDS_REPORT.categoryTitles.data_engines}`,
    );
    expect(content).toContain(`> ${TRENDS_REPORT.counts(2, 1, 2, 1, 1)} |`);
    // The prose call reads the data tables and their facts.
    const prose = generateBody.mock.calls.map((c) => c[0] as string).find(isProse)!;
    expect(prose).toContain(`### ${TRENDS_REPORT.categoryTitles.data_engines}`);
    expect(prose).toMatch(/- Data tools: largest star gain: \[d\/engine\]/);
  });

  it("gives the prose call last week's figures, and the digest's own items on its projects", async () => {
    generateBody.mockReset();
    const DATE = "2026-10-26";
    const signal = "**[d/engine](https://github.com/d/engine) sped up.** This suggests interest.";
    generateBody.mockImplementation(async (p: string) =>
      isProse(p) ? `## Highlights\n\n- A.\n\n<!-- tables -->\n\n## Signals\n\n${signal}` : reply(p),
    );
    const engine = { ...githubRow(3, "d/engine", false), url: "https://github.com/d/engine", gain: 700 };
    const earlier = new Date(Date.parse(DATE) - 7 * 86_400_000).toISOString().slice(0, 10);
    const report = {
      ...data.report!,
      categories: [{ category: "data_engines" as const, rows: [engine] }],
      nextStarHistory: {
        repos: {},
        reported: { [earlier]: [], [DATE]: [] },
        gains: { [earlier]: { "d/engine": 7 }, [DATE]: { "d/engine": 700 } },
      },
    };
    const url = "https://github.com/d/engine/releases/tag/2";
    const release = { page: "data-stack", kind: "release", source: "d/engine", title: "Engine 2.0", url };
    const day = {
      date: DATE,
      candidates: [{ ...release, published: `${DATE}T00:00:00Z`, text: "A new planner." } as Candidate],
      pages: { "data-stack": `## Releases\n\n- [Engine 2.0](${url})\n` },
    };
    const content = (await build({
      trending: { ...data, report },
      days: [day],
    }))!.content;
    const prose = generateBody.mock.calls.map((c) => c[0] as string).find(isProse)!;
    expect(prose).toMatch(
      new RegExp(`\\+700.* stars in the 7 days to ${DATE}, against \\+7 in the 7 days to ${earlier}`),
    );
    expect(prose).toContain(`- ${DATE} · release: [Engine 2.0](${url}) — A new planner.`);
    expect(content).toContain(`${signal}\n\nAlso in the digest: [Engine 2.0](${url}), released ${DATE}.`);
  });

  /** The facts lines of the prose prompt for a page of 2026-10-26 with this Radar and state. */
  const factsFor = async (report: Partial<NonNullable<TrendingData["report"]>>) => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    await build({ trending: { ...data, report: { ...data.report!, ...report } } });
    return generateBody.mock.calls.map((c) => c[0] as string).find(isProse)!;
  };

  it("tells the prose of a data group whose rows all gained too little to be on the page", async () => {
    const flink = { ...githubRow(9, "apache/flink", false), gain: 9, relative: 0.0003 };
    const slow = [{ category: "data_streaming" as const, rows: [flink] }];
    const prose = await factsFor({ slow });
    expect(prose).toContain("- QUIET: Data tools: no project compared there gained 50 stars");
    expect(prose).not.toContain("apache/flink");
    const { content } = (await build({ trending: { ...data, report: { ...data.report!, slow } } }))!;
    expect(content).not.toContain("apache/flink");
    expect(headings(content)).not.toContain(TRENDS_REPORT.dataHeading);
  });

  it("never dates an older run's figures as the previous page's when that run measured none", async () => {
    const usage = (tokens: number) => ({ date: "2026-10-11", tokens: { "a/b": tokens } });
    const prose = await factsFor({
      nextStarHistory: {
        repos: {},
        reported: { "2026-10-12": [], "2026-10-19": [], "2026-10-26": [] },
        gains: { "2026-10-12": { "o/fast": 7 }, "2026-10-26": { "o/fast": 800 } },
        figures: { "2026-10-12": { "npm:kilo": 500 }, "2026-10-26": { "npm:kilo": 1000 } },
        modelUsage: { "2026-10-12": usage(5e12) },
      },
    });
    expect(prose).toMatch(/largest star gain: \[o\/fast\].* stars in the 7 days to 2026-10-26\./);
    expect(prose).not.toContain("against +7");
    expect(prose).not.toContain("npm tools with figures, downloads");
    expect(prose).not.toContain("2026-10-11");
  });

  it("counts a tool merged from two npm packages once, and compares it with another tool", async () => {
    const kilo = { ...data.report!.radar[0]!, keys: ["npm:kilo", "npm:@kilo/cli"], sources: ["npm", "npm"] };
    const other = { ...data.report!.radar[0]!, keys: ["npm:pi"], name: "pi", url: "https://pi.dev/" };
    const radar = [kilo, other] as NonNullable<TrendingData["report"]>["radar"];
    const now = { "npm:kilo": 9000, "npm:@kilo/cli": 8000, "npm:pi": 1000 };
    const history = (before: Record<string, number>) => ({
      repos: {},
      reported: { "2026-10-19": [], "2026-10-26": [] },
      figures: { "2026-10-19": before, "2026-10-26": now },
    });
    const both = await factsFor({
      radar,
      nextStarHistory: history({ "npm:kilo": 6000, "npm:@kilo/cli": 4000, "npm:pi": 500 }),
    });
    expect(both).toContain("[Kilo](https://kilo.ai/) 10,000 → 17,000 (+70%)");
    expect(both).toContain("[Kilo](https://kilo.ai/) is ahead of [pi](https://pi.dev/) by 16,000");
    // One package without an earlier figure: the tool has none.
    const one = await factsFor({ radar, nextStarHistory: history({ "npm:kilo": 6000, "npm:pi": 500 }) });
    expect(one).toContain("grew: [pi](https://pi.dev/) 500 → 1,000 (+100%).");
    expect(one).not.toMatch(/\[Kilo\]\([^)]*\) (?:[\d,]+ →|is ahead)/);
  });

  it("opens its meta line with the row counts of its table sections, then the sources", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    const content = (await build())!.content;
    const meta = content.split("\n").find((l) => l.startsWith("> "))!;
    expect(meta).toBe(
      `> ${TRENDS_REPORT.counts(2, 0, 2, 1, 1)} | Sources: ${TRENDS_REPORT.sources} | Generated: 00:00 UTC`,
    );
  });

  it("puts the Highlights on consecutive lines and keeps more than three", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) =>
      isProse(p)
        ? "## Highlights\n\n- A.\n\n- B.\n\n- C.\n\n- D.\n\n<!-- tables -->\n\n## Signals\n\nS."
        : reply(p),
    );
    const content = (await build())!.content;
    expect(content).toContain("## Highlights\n\n- A.\n- B.\n- C.\n- D.\n\n---");
  });

  it("renders Most discussed from the Spotted call's summaries; its own call has the papers only", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    const content = (await build())!.content;
    expect(content).toContain("| An essay on Y. |");
    const research = generateBody.mock.calls.map((c) => c[0]).find(isRowSummaries)!;
    expect(research).toContain("Paper 1");
    expect(research).not.toContain("Essay");
    // No paper: no Research call, and Most discussed still gets its summary.
    generateBody.mockClear();
    const noPapers = (await build({ papers: [] }))!.content;
    expect(generateBody.mock.calls.map((c) => c[0]).some(isRowSummaries)).toBe(false);
    expect(noPapers).toContain("| An essay on Y. |");
  });

  it('drops a Highlight about a row showing "—", a signed one without a list marker too', async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) =>
      isTrendingSummaries(p)
        ? "2: Fast is a coding agent."
        : isProse(p)
          ? "## Highlights\n\n− Kilo lost half its users.\n− o/fast loses its free tier.\n\n<!-- tables -->\n\n## Signals\n\nS."
          : reply(p),
    );
    const radar = [{ ...data.report!.radar[0]!, description: "" }];
    const content = (await build({ trending: { ...data, report: { ...data.report!, radar } } }))!.content;
    expect(content).not.toContain("Kilo lost");
    expect(content).toContain("o/fast loses its free tier.");
  });

  it("makes three calls in the first round, then the prose call over the rendered page", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    await build();
    const prompts = generateBody.mock.calls.map((c) => c[0]);
    expect(prompts).toHaveLength(4);
    expect(isProse(prompts[3]!)).toBe(true);
    expect(prompts.slice(0, 3).some(isProse)).toBe(false);
    // The prose call reads the page with the first round's summaries in it.
    expect(prompts[3]).toContain("| The paper shows X. |");
    expect(prompts[3]).toContain("### OpenRouter usage");
  });

  it("leaves out an empty section, and the failure notice under Highlights when the prose call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => {
      if (isProse(p)) throw new Error("HTTP 504");
      return reply(p);
    });
    const content = (await build({ papers: [] }))!.content;
    expect(headings(content)).toEqual([
      "Highlights",
      TRENDS_REPORT.agentsHeading,
      TRENDS_REPORT.modelsHeading,
      TRENDS_REPORT.mostDiscussedHeading,
    ]);
    expect(content).toContain(`## Highlights\n\n${MSG.summaryFailed}`);
  });

  it("shows the descriptions when a summaries call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => {
      if (isTrendingSummaries(p) || isRowSummaries(p)) throw new Error("HTTP 504");
      return reply(p);
    });
    const content = (await build())!.content;
    expect(content).toContain("| Kilo description. |");
    expect(content).toContain("| Paper abstract. |");
    expect(generateBody).toHaveBeenCalledTimes(4);
  });

  it("renders OpenRouter usage in code next to the model's Hugging Face table, both at ###", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    const openrouter = {
      ...EMPTY_OPENROUTER,
      topModels: [{ slug: "a/b", tokens: 1e12 }],
      topModelsDate: "2026-10-25",
      fetchSuccess: true,
    };
    const content = (await build({ trending: { ...input.trending, openrouter } }))!.content;
    expect(content).toContain(`### ${TRENDS_REPORT.openRouterHeading}`);
    expect(content).toContain("| 1 | [a/b](https://openrouter.ai/a/b) |");
    expect(content).toContain(`### ${TRENDS_REPORT.hfHeading}`);
    expect(content).toContain(
      "| 1 | [o/Model-7B](https://huggingface.co/o/Model-7B) | 1,200 | 3,400 | A 7B text model. |",
    );
    expect(content).not.toContain("####");
  });

  it("reads last week's 🔥 keys and usage ranking from the weekly state, and saves the Hugging Face keys to it", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => reply(p));
    saveStarHistory.mockReset();
    const openrouter = {
      ...EMPTY_OPENROUTER,
      topModels: [{ slug: "a/b", tokens: 1e12 }],
      fetchSuccess: true,
    };
    const nextStarHistory = {
      repos: {},
      reported: { "2026-10-19": ["hf:o/model-7b"], "2026-10-26": ["github:o/fast"] },
      modelRanking: { "2026-10-19": ["x/y", "a/b"] },
    };
    const content = (await build({
      trending: { ...input.trending, openrouter, report: { ...input.trending.report!, nextStarHistory } },
    }))!.content;
    expect(content).toContain("| 1 | 🔥 [o/Model-7B](https://huggingface.co/o/Model-7B) |");
    expect(content).toContain("| 1 | [a/b](https://openrouter.ai/a/b) | 1.00T | 2 |");
    expect(saveStarHistory).toHaveBeenCalledWith({
      ...nextStarHistory,
      reported: { ...nextStarHistory.reported, "2026-10-26": ["github:o/fast", "hf:o/model-7b"] },
    });
  });

  it("tells the prose call a row with neither summary nor description makes no Highlight", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) => (isModels(p) ? "" : reply(p)));
    const bare = { ...input.hf.models[0]!, pipelineTag: "", parameters: null };
    await build({ hf: { models: [bare], fetchSuccess: true } });
    const prose = generateBody.mock.calls.map((c) => c[0]).find(isProse)!;
    expect(prose).toContain('no Highlight for them. "o/Model-7B"');
  });

  it("is skipped without an LLM call when no section has data", async () => {
    generateBody.mockReset();
    expect(
      await build({
        trending: EMPTY_TRENDING,
        hf: { models: [], fetchSuccess: false },
        papers: [],
        stories: { rows: [], summaries: new Map() },
      }),
    ).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
  });

  it("stays under 60 KB with the largest plausible inputs", async () => {
    const sentence =
      "This summary says what the row is and why it matters to developers in two sentences of plain text.";
    const summary = `${sentence} ${sentence}`.slice(0, 250);
    const categories = (
      ["coding_agent", "harness_framework", "multi_agent", "agent_tooling", "other_agent"] as const
    ).map((category, c) => ({
      category,
      rows: Array.from({ length: 8 }, (_, i) => ({
        ...githubRow(13 + c * 8 + i, `some-owner-${c}/a-fairly-long-repository-name-${i}`, true),
        description: "d".repeat(300),
      })),
    }));
    const radar = Array.from({ length: 12 }, (_, i) => ({
      n: i + 1,
      keys: [`openrouter:${i}`, `npm:pkg-${i}`, `github:radar-owner/radar-tool-${i}`],
      name: `Radar Tool ${i}`,
      url: `https://radar-tool-${i}.example.com/`,
      description: "d".repeat(300),
      sources: ["OpenRouter", "npm", "GitHub"] as ("OpenRouter" | "npm" | "GitHub")[],
      signals: ["🆕 week #3 / month #12", "12,345 downloads/week, 4.3x", "1,234 (+567, +85.0%)"],
      isNew: true,
      onFire: true,
      links: [],
    }));
    const hfModels = Array.from({ length: 15 }, (_, i) => ({
      ...input.hf.models[0]!,
      id: `some-org/A-Model-Name-${i}-Instruct`,
      url: `https://huggingface.co/some-org/A-Model-Name-${i}-Instruct`,
    }));
    const big: TrendsInput = {
      ...input,
      hf: { models: hfModels, fetchSuccess: true },
      trending: {
        ...data,
        report: {
          radar,
          categories,
          onFire: categories.flatMap((g) =>
            g.rows.map((r) => ({ fullName: r.fullName, category: g.category })),
          ),
          classifiedBy: "jev",
        },
      },
      papers: Array.from({ length: 10 }, (_, i) => ({
        ...input.papers[0]!,
        id: `p${i}`,
        title: `A long paper title about agents, planning and tool use in large language models, part ${i}`,
        url: `https://arxiv.org/abs/2610.0000${i}`,
      })),
      stories: {
        rows: Array.from({ length: 11 }, (_, i) => ({
          ...input.stories.rows[0]!,
          n: i + 1,
          id: `hn:${i}`,
          source: "hn" as const,
          title: `A fairly long Hacker News story title number ${i} about AI tooling`,
          url: `https://example.com/a/long/path/to/the/article-${i}`,
          discussionUrl: `https://news.ycombinator.com/item?id=4100000${i}`,
        })),
        summaries: new Map(Array.from({ length: 11 }, (_, i) => [i + 1, summary])),
      },
    };
    const lines = (count: number) =>
      Array.from({ length: count }, (_, i) => `${i + 1}: ${summary}`).join("\n");
    generateBody.mockReset();
    generateBody.mockImplementation(async (p: string) =>
      isTrendingSummaries(p)
        ? lines(52)
        : isRowSummaries(p)
          ? lines(10)
          : isModels(p)
            ? lines(15)
            : `## Highlights\n\n${"x".repeat(2000)}\n\n<!-- tables -->\n\n## Signals\n\n${"x".repeat(2000)}`,
    );
    const content = (await build(big))!.content;
    const kb = Buffer.byteLength(content, "utf-8") / 1024;
    expect(kb).toBeLessThan(60);
  });
});

describe("buildAgentsReport", () => {
  const project = (name: string, active: boolean): ProjectActivity => ({
    config: { id: name.toLowerCase(), repo: `org/${name.toLowerCase()}`, name },
    releases: active
      ? [{ tag_name: "v1", name: "v1", published_at: "2026-10-21T00:00:00Z", prerelease: false }]
      : [],
    previews: [],
    prereleaseCount: 0,
    hotIssues: [],
    news: [],
  });
  const groups = (active: boolean) => [
    { title: "Coding Agents", activities: [project("Codex", active)], summary: "## Codex\n- Released v1." },
    { title: "Agent Tooling", activities: [project("Agent Deck", false)], summary: MSG.projectsNoActivity },
  ];
  const spotted = { rows: [spottedRow(1, "agents")], summaries: new Map([[1, "A tool."]]) };
  const build = (g = groups(true), s: typeof spotted = spotted) =>
    buildAgentsReport(g, s, "00:00", "2026-10-22");

  it("reads Highlights, the active group, then Spotted, and names the quiet group in one line", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async () => "## Highlights\n\n- Codex v1 adds a sandbox.");
    const report = await build();
    expect(report.id).toBe("ai-agents");
    expect(report.content).toMatch(/^# AI Agents 2026-10-22\n/);
    expect(headings(report.content)).toEqual(["Highlights", "Coding Agents", "Spotted"]);
    expect(report.content).toContain(
      "Nothing new from Agent Tooling ([Agent Deck](https://github.com/org/agent deck)) today.",
    );
    expect(report.content).toContain("### Codex");
    // The Highlights call reads the rendered groups and the Spotted table.
    const prompt = generateBody.mock.calls[0]![0] as string;
    expect(prompt).toContain("You are the editor of AI Agents");
    expect(prompt).toContain("## Coding Agents\n\n### Codex\n\n- Released v1.");
    expect(prompt).toContain("| [Story 1](https://example.com/1) |");
    expect(generateBody).toHaveBeenCalledTimes(1);
  });

  it("publishes the first 3 of 5 Highlights, as a tight list", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(
      async () => "## Highlights\n\n- One.\n\n- Two.\n- Three.\n- Four.\n- Five.",
    );
    const report = await build();
    expect(report.content).toContain("## Highlights\n\n- One.\n- Two.\n- Three.\n");
    expect(report.content).not.toContain("- Four.");
    expect(report.content).not.toContain("- Five.");
  });

  it("links each Highlight to the entry its number names, and shows no number", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => {
      // The Spotted row's number, as the prompt gives it.
      const n = /\| \[E(\d+)\] [^|]+\| \[Story 1\]/.exec(prompt)?.[1];
      // The Codex section here has no link, so no number: E99 is unknown.
      return `## Highlights\n\n- Codex v1 adds a sandbox. [E99]\n- A spotted tool. [E${n}]\n- Something else.`;
    });
    const report = await build();
    // The Spotted row's anchor, from its line in the prompt (its story and discussion links).
    const prompt = generateBody.mock.calls[0]?.[0] ?? "";
    const anchorOf = (row: RegExp) => {
      const index: EntryIndex = new Map();
      numberEntries((row.exec(prompt)?.[0] ?? "").replace(/\[E\d+\] /, ""), index);
      return index.get(1);
    };
    expect(report.content).toContain(
      "## Highlights\n\n- Codex v1 adds a sandbox.\n- A spotted tool.\n- Something else.\n",
    );
    expect(report.content).not.toMatch(/\[E\d+\]/);
    expect(report.highlightLinks).toEqual([
      { text: "Codex v1 adds a sandbox.", entry: null },
      { text: "A spotted tool.", entry: anchorOf(/^\| \[E\d+\] .*\[Story 1\].*$/m) },
      { text: "Something else.", entry: null },
    ]);
  });

  it("writes Highlights for Spotted alone", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async () => "## Highlights\n\n- A spotted tool.");
    expect(headings((await build(groups(false))).content)[0]).toBe("Highlights");
    expect(generateBody).toHaveBeenCalledTimes(1);
  });

  it("makes no call and has no Highlights when no project is active and Spotted is empty", async () => {
    generateBody.mockReset();
    const report = await build(groups(false), NO_SPOTTED);
    expect(generateBody).not.toHaveBeenCalled();
    expect(headings(report.content)).toEqual(["Coding Agents"]);
    expect(report.content).toContain("Nothing new from Agent Tooling");
  });

  it("leaves the failure notice under Highlights when the call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async () => {
      throw new Error("HTTP 504");
    });
    const report = await build();
    expect(report.content).toContain(`## Highlights\n\n${MSG.summaryFailed}\n\n---\n\n## Coding Agents`);
  });

  it("names a Spotted row that shows only a title as no Highlight, and drops one about it", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(
      async () => "## Highlights\n\n- AegisKernel is a kernel for agents.\n- Codex v1 adds a sandbox.",
    );
    const rows = [
      { ...spottedRow(1, "agents"), title: "AegisKernel: a kernel for agents" },
      { ...spottedRow(2, "agents"), description: "A sandbox for agents." },
    ];
    const report = await build(groups(true), {
      rows,
      summaries: new Map([
        [1, "—"],
        [2, "A sandbox."],
      ]),
    });
    const prompt = generateBody.mock.calls[0]![0] as string;
    expect(prompt).toContain(
      'only a title, no description: no Highlight for them. "AegisKernel: a kernel for agents"',
    );
    expect(prompt).not.toContain('"Story 2"');
    expect(report.content).not.toContain("- AegisKernel is a kernel");
    expect(report.content).toContain("- Codex v1 adds a sandbox.");
  });

  it("does the same for a project's News story without a description (Goldman Sachs under Claude Code, 2026-11-09)", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(
      async () =>
        "## Highlights\n\n- Goldman Sachs is pulling Claude Code from its bankers and traders.\n- Codex v1 adds a sandbox.",
    );
    const title = "Goldman Sachs is pulling Claude Code from its bankers and traders";
    const g = groups(true);
    g[0]!.activities[0]!.news = [
      {
        source: "Hacker News",
        title,
        url: "https://news.ycombinator.com/item?id=1",
        detail: "600 points",
        id: "hn:1",
      },
    ];
    const report = await build(g, NO_SPOTTED);
    const prompt = generateBody.mock.calls[0]![0] as string;
    expect(prompt).toContain(`only a title, no description: no Highlight for them. "${title}"`);
    expect(report.content).not.toContain("- Goldman Sachs is pulling");
    expect(report.content).toContain("- Codex v1 adds a sandbox.");
  });

  // 2026-12-22: "Apache Arrow users gain the major 27.0.0 release." was Data Stack's only Highlight.
  it("drops a Highlight that only announces a project's new version", async () => {
    generateBody.mockImplementationOnce(
      async () => "## Highlights\n\n- Codex users gain the major 27.0.0 release.\n- Codex drops Node 18.",
    );
    const { content } = await build(groups(true), NO_SPOTTED);
    expect(content).not.toContain("gain the major");
    expect(content).toContain("- Codex drops Node 18.");
  });
});

// 2026-11-23 and 11-25: OpenAI's posts (403 on CI) showed "—" while their Hacker News copy had
// the page's own description ("How perplexity measures progress in AI models…").
describe("labPostsWithStoryText", () => {
  const post = (url: string, content: string): LabPost => ({
    url,
    title: "Perplexity And Intelligence",
    lastmod: "2026-11-22",
    content,
    site: "openai",
  });
  const story = (url: string, description?: string, source: Story["source"] = "hn"): Story => ({
    id: `${source}:${url.length}`,
    source,
    title: "Perplexity and intelligence",
    url,
    discussionUrl: "https://news.ycombinator.com/item?id=1",
    points: 40,
    comments: 10,
    published: "2026-11-22T18:00:00Z",
    ...(description ? { description } : {}),
  });
  const labs = (items: LabPost[]): LabsFetchResult[] => [
    {
      site: "openai",
      isFirstRun: false,
      newItems: items,
      totalDiscovered: 900,
      fetchSuccess: true,
      missed: [],
    },
  ];

  it("gives a post without page text the description of a story with the same link", () => {
    const [result] = labPostsWithStoryText(
      labs([post("https://openai.com/index/perplexity-and-intelligence/", "")]),
      [
        story("https://openai.com/index/perplexity-and-intelligence"),
        story("https://openai.com/index/perplexity-and-intelligence", "How perplexity measures progress."),
      ],
    );
    expect(result!.newItems[0]!.content).toBe("How perplexity measures progress.");
  });

  it("keeps a post's own page text, and leaves a post with no described story empty", () => {
    const [result] = labPostsWithStoryText(
      labs([
        post("https://openai.com/index/a/", "The post's own text."),
        post("https://openai.com/index/b/", ""),
      ]),
      [
        story("https://openai.com/index/a/", "A story's text."),
        story("https://openai.com/index/c/", "Other."),
      ],
    );
    expect(result!.newItems.map((p) => p.content)).toEqual(["The post's own text.", ""]);
  });

  it("takes no Lobste.rs description, which opens with the submitter's words", () => {
    const url = "https://openai.com/index/b/";
    const [result] = labPostsWithStoryText(labs([post(url, "")]), [
      story(url, "Feels like a rebrand, pricing unclear.", "lobsters"),
    ]);
    expect(result!.newItems[0]!.content).toBe("");
  });
});

describe("buildModelsPage", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "models-page-"));
  const NOW = Date.parse("2026-10-22T03:00:00Z");
  const post = (i: number, site: LabPost["site"] = "anthropic"): LabPost => ({
    url: `https://www.${site}.com/news/p${i}`,
    title: `Post ${i}`,
    lastmod: `2026-10-${String(10 + (i % 12)).padStart(2, "0")}`,
    content: site === "anthropic" ? `Body ${i}.` : "",
    site,
  });
  const site = (newItems: LabPost[], extra: Partial<LabsFetchResult> = {}): LabsFetchResult => ({
    site: "anthropic",
    isFirstRun: false,
    newItems,
    totalDiscovered: 400,
    fetchSuccess: true,
    missed: [],
    ...extra,
  });
  const model = {
    id: "x/m",
    name: "M",
    description: "A coding model.",
    created: "2026-10-21",
    contextLength: 262144,
    base: null,
  };
  const catalog = (extra: Partial<ModelCatalog> = {}): ModelCatalog => ({
    stealth: [],
    newModels: [],
    ...extra,
  });
  let n = 0;
  const build = (
    labs: LabsFetchResult[],
    cat: ModelCatalog | null,
    spotted: { rows: SpottedRow[]; summaries: Map<number, string> } = NO_SPOTTED,
    stateFile = path.join(dir, `state-${++n}.json`),
    dateStr = "2026-10-22",
    now = NOW,
    labsState = emptyState(),
  ) => buildModelsPage(labs, labsState, cat, spotted, "00:00", dateStr, stateFile, now);
  const stub = () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("You are the editor") ? "## Highlights\n\n- A new model." : "1: Summary one.",
    );
  };

  it("reads Highlights, Lab announcements, New on OpenRouter, then Spotted", async () => {
    stub();
    const report = await build([site([post(1)])], catalog({ newModels: [model] }), {
      rows: [spottedRow(1, "models")],
      summaries: new Map([[1, "A story."]]),
    });
    expect(report?.id).toBe("ai-models");
    expect(report?.content).toMatch(
      /^# AI Models & Labs 2026-10-22\n\n> Lab posts: 1 \| New models: 1 \| Spotted: 1 \| Generated: 00:00 UTC\n/,
    );
    expect(headings(report!.content)).toEqual([
      "Highlights",
      "Lab announcements",
      "New on OpenRouter",
      "Spotted",
    ]);
    // No stealth model in the catalog: named in one line, no heading over a placeholder.
    expect(report?.content).toContain("Nothing new from OpenRouter's stealth models today.");
    expect(report?.content).toContain(
      "| 2026-10-11 | [Post 1](https://www.anthropic.com/news/p1) | Anthropic | Summary one. |",
    );
    // The model is numbered after the post; without its summary line it shows its description.
    expect(report?.content).toContain(
      "| 2026-10-21 | [M](https://openrouter.ai/x/m) `x/m` | 262K | A coding model. |",
    );
    // Two calls: the summaries, then Highlights over the rendered sections.
    expect(generateBody).toHaveBeenCalledTimes(2);
    const highlightsPrompt = generateBody.mock.calls[1]![0] as string;
    expect(highlightsPrompt).toContain("You are the editor of AI Models & Labs");
    expect(highlightsPrompt).toContain("## New on OpenRouter");
    expect(highlightsPrompt).toContain("| [Story 1](https://example.com/1) |");
  });

  it("shows — for a post without page text and drops a Highlight about it (Oracle Apps, 2026-10-28)", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("You are the editor")
        ? "## Highlights\n\n- Post 1 ships a guess.\n- Post 2 ships something."
        : // Newest first: Post 2 is row 1.
          "1: Summary two.\n2: A guess from the slug.",
    );
    const report = await build([site([post(1, "openai"), post(2)])], catalog());
    const content = report!.content;
    expect(content).toContain("[Post 1](https://www.openai.com/news/p1) | OpenAI | — |");
    expect(content).toContain("[Post 2](https://www.anthropic.com/news/p2) | Anthropic | Summary two. |");
    const highlightsPrompt = generateBody.mock.calls[1]![0] as string;
    expect(highlightsPrompt).toContain('only a title: no Highlight for them. "Post 1"');
    expect(content).not.toContain("Post 1 ships a guess.");
    expect(content).toContain("- Post 2 ships something.");
  });

  it("drops a Highlight about a Spotted row that shows only a title (government ID, 2026-11-08)", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("You are the editor")
        ? "## Highlights\n\n- Anthropic now requires a government ID to create an account.\n- Post 2 ships something."
        : "1: Summary two.",
    );
    const story = {
      ...spottedRow(2, "models"),
      title: "Tell HN: Anthropic now requires a government ID to create an account",
    };
    const report = await build([site([post(2)])], catalog(), { rows: [story], summaries: new Map() });
    const content = report!.content;
    expect(content).toContain("| [Tell HN: Anthropic now requires a government ID to create an account]");
    const highlightsPrompt = generateBody.mock.calls[1]![0] as string;
    expect(highlightsPrompt).toContain(
      'only a title, no description: no Highlight for them. "Tell HN: Anthropic now requires a government ID to create an account"',
    );
    expect(content).not.toContain("- Anthropic now requires a government ID");
    expect(content).toContain("- Post 2 ships something.");
  });

  it("gives the Highlights call the no-news rule and the title-only stories as two rule lines", async () => {
    stub();
    const story = { ...spottedRow(2, "models"), title: "Tell HN: a lab now requires a government ID" };
    const report = await build([site([])], catalog(), { rows: [story], summaries: new Map() });
    expect(report?.id).toBe("ai-models");
    const highlightsPrompt = generateBody.mock.calls
      .map((c) => c[0] as string)
      .find((p) => p.includes("You are the editor"));
    expect(highlightsPrompt).toContain(
      `- ${NO_MODEL_NEWS_NOTE}\n- These stories (Spotted rows and News items) show only a title`,
    );
  });

  it("shows at most LAB_POSTS_MAX posts, newest first, then how many more came in", async () => {
    stub();
    const posts = Array.from({ length: LAB_POSTS_MAX + 2 }, (_, i) =>
      post(i, i % 2 ? "openai" : "anthropic"),
    );
    const report = await build([site(posts)], catalog());
    const rows = report!.content.split("\n").filter((l) => /^\| 2026-/.test(l));
    expect(rows).toHaveLength(LAB_POSTS_MAX);
    expect(rows.map((r) => r.slice(2, 12))).toEqual(
      rows
        .map((r) => r.slice(2, 12))
        .sort()
        .reverse(),
    );
    expect(report?.content).toContain("2 more posts not shown.");
    expect(report?.content).toContain(`> Lab posts: ${LAB_POSTS_MAX + 2} |`);
  });

  it("lists the Claude changelog's entries after the labs' own posts, so a full list cuts them first", async () => {
    stub();
    const entry = {
      ...post(9),
      url: "https://claude.com/changelog/structured-outputs-v2",
      title: "Structured outputs change on Claude Opus 5.6",
    };
    const report = await build([site([entry, post(1)])], catalog());
    const rows = report!.content.split("\n").filter((l) => /^\| 2026-/.test(l));
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain(entry.title);
  });

  it("shows one line with the count on a first crawl, with no summaries call for the posts", async () => {
    stub();
    const report = await build([site([post(1), post(2)], { isFirstRun: true })], catalog());
    expect(report?.content).toContain(
      "## Lab announcements\n\nFirst crawl of Anthropic: 400 posts recorded; new posts are listed from the next run.",
    );
    expect(report?.content).not.toContain("| Date | Post | Lab |");
    expect(generateBody).toHaveBeenCalledTimes(1);
  });

  it("lists the other lab's posts when one site is on its first crawl", async () => {
    stub();
    const report = await build(
      [
        site([post(1), post(2)], { isFirstRun: true }),
        site([post(3, "openai")], { site: "openai", totalDiscovered: 50 }),
      ],
      catalog(),
    );
    const content = report!.content;
    expect(content).toContain("| Date | Post | Lab |");
    expect(content.split("\n").filter((l) => /^\| 2026-/.test(l))).toHaveLength(1);
    expect(content).toContain(
      "First crawl of Anthropic: 400 posts recorded; new posts are listed from the next run.",
    );
    expect(content).not.toContain("No new posts today.");
    expect(content).toContain("> Lab posts: 1 |");
  });

  it("is skipped without an LLM call when nothing is new, and still saves the labs state", async () => {
    stub();
    saveLabsState.mockClear();
    const old = { id: "stealth/a", name: "A", created: "2026-10-01", expires: null };
    const stateFile = path.join(dir, "skipped.json");
    expect(await build([site([])], catalog({ stealth: [old] }), NO_SPOTTED, stateFile)).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
    expect(saveLabsState).toHaveBeenCalledOnce();
    expect(fs.existsSync(stateFile)).toBe(false);
  });

  it("makes a post that only the day's earlier page listed unread, once it replaces that page", async () => {
    stub();
    const { url } = post(1);
    const labsState = emptyState();
    labsState.anthropic = { lastChecked: "", seenUrls: { [url]: "seen", "/old": "seen" } };
    labsState.anthropic.newOn = { date: "2026-10-22", urls: [url] };
    const failed = site([], { fetchSuccess: false, missed: [url] });
    const seenAfter = async (spotted: Parameters<typeof build>[2]) => {
      saveLabsState.mockClear();
      const page = await build([failed], catalog(), spotted, undefined, undefined, undefined, labsState);
      expect(saveLabsState).toHaveBeenCalledOnce();
      return { page: page !== null, seen: Object.keys(saveLabsState.mock.lastCall![0].anthropic.seenUrls) };
    };
    expect(await seenAfter(NO_SPOTTED)).toEqual({ page: false, seen: [url, "/old"] });
    const story = { rows: [spottedRow(1, "models")], summaries: new Map<number, string>() };
    expect(await seenAfter(story)).toEqual({ page: true, seen: ["/old"] });
  });

  it("names its empty tracked sections in one line (2026-10-26: three placeholder sections)", async () => {
    stub();
    const spotted = { rows: [spottedRow(1, "models")], summaries: new Map<number, string>() };
    const content = (await build([site([])], catalog(), spotted))!.content;
    expect(headings(content)).toEqual(["Highlights", "Spotted"]);
    expect(content).toContain(
      "Nothing new from the labs (Anthropic, OpenAI, Google DeepMind and Meta AI), OpenRouter's new listings or OpenRouter's stealth models today.",
    );
  });

  it("is published for a 🆕 stealth model alone, or a Spotted row alone", async () => {
    stub();
    const fresh = { id: "stealth/b", name: "B", created: "2026-10-21", expires: null };
    expect(await build([site([])], catalog({ stealth: [fresh] }))).not.toBeNull();
    const spotted = { rows: [spottedRow(1, "models")], summaries: new Map<number, string>() };
    const report = await build([site([])], null, spotted);
    // The lab section has nothing to show: one line names it. An unavailable catalog is news.
    expect(report?.content).toContain(
      "Nothing new from the labs (Anthropic, OpenAI, Google DeepMind and Meta AI) today.",
    );
    expect(report?.content).not.toContain("## Lab announcements");
    expect(report?.content).toContain("⚠️ OpenRouter model catalog unavailable.");
  });

  it("lists a new model again on a same-day re-run, but not the next day", async () => {
    stub();
    const stateFile = path.join(dir, "rerun.json");
    const first = await build([site([])], catalog({ newModels: [model] }), NO_SPOTTED, stateFile);
    expect(first?.content).toContain("`x/m`");
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8")).reported).toEqual({ "x/m": "2026-10-22" });
    const rerun = await build([site([])], catalog({ newModels: [model] }), NO_SPOTTED, stateFile);
    expect(rerun?.content).toContain("`x/m`");
    const nextDay = await build(
      [site([])],
      catalog({ newModels: [model] }),
      NO_SPOTTED,
      stateFile,
      "2026-10-23",
      NOW + 86_400_000,
    );
    expect(nextDay).toBeNull();
  });
});

describe("buildPolicyReport", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "policy-report-"));
  const data = (items: PolicyItem[]): PolicyData => ({
    fetchSuccess: true,
    items: numberRows(items),
    nextState: { reported: Object.fromEntries(items.map((i) => [i.id, "2026-10-14"])) },
    observedState: { reported: {} },
    deadlines: [],
    readerProfile: "A practitioner.",
  });
  const deadline = {
    date: "2026-11-09",
    title: "AI Act implementing act",
    link: "https://x.eu",
    source: "Have your say",
  };
  const item = {
    id: "g1",
    title: "AI Act guidelines",
    link: "https://example.eu/a",
    published: "2026-10-09T07:16:00.000Z",
    description: "Guidelines.",
    source: "European Commission",
    jurisdiction: "eu" as const,
    jevOnly: false,
  };

  it("is skipped on a day with no new items, without an LLM call, but saves the observed state", async () => {
    generateBody.mockClear();
    const file = path.join(dir, "empty.json");
    const observedState = {
      reported: {},
      stages: { "nl:1": "2026-08-01 Passed the Tweede Kamer" },
      deadlines: { "hys:1": deadline },
    };
    expect(await buildPolicyReport({ ...data([]), observedState }, "00:00", "2026-10-14", file)).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
    expect(JSON.parse(fs.readFileSync(file, "utf-8"))).toEqual(observedState);
  });

  it("writes no state when every source failed", async () => {
    const file = path.join(dir, "all-failed.json");
    expect(
      await buildPolicyReport({ ...data([]), fetchSuccess: false }, "00:00", "2026-10-14", file),
    ).toBeNull();
    expect(fs.existsSync(file)).toBe(false);
  });

  it("saves the verdicts and the trace even when Jev kept nothing, so dropped items are not asked again", async () => {
    generateBody.mockClear();
    saveFile.mockClear();
    const verdicts = path.join(dir, "verdicts.json");
    const dropped: PolicyData = {
      ...data([]),
      nextVerdicts: { items: { x: { title: "X", answers: {} as never, lastSeen: "2026-10-14" } } },
      traceFile: "{}\n",
    };
    expect(
      await buildPolicyReport(dropped, "00:00", "2026-10-14", path.join(dir, "s.json"), verdicts),
    ).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
    expect(saveFile).toHaveBeenCalledWith("{}\n", "2026-10-14", "policy-trace.json");
    expect(Object.keys(JSON.parse(fs.readFileSync(verdicts, "utf-8")).items)).toEqual(["x"]);
  });

  it("splices the code-rendered table into the prose and saves the state", async () => {
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("`N: <1-2 sentences>`")
        ? "1: The AI Office published guidelines."
        : "## Highlights\n\nH.",
    );
    const file = path.join(dir, "state.json");
    const report = await buildPolicyReport(data([item]), "00:00", "2026-10-14", file);
    expect(report?.id).toBe("policy");
    expect(report?.content).toContain("# Data & AI Policy 2026-10-14");
    expect(report?.content).toContain(
      "H.\n\n---\n\n## EU\n\n| Date | Item | Source | Stage | Summary |\n| :--- | :--- | :--- | :--- | :--- |\n" +
        "| 2026-10-09 | [AI Act guidelines](https://example.eu/a) | European Commission | — | The AI Office published guidelines. |",
    );
    expect(JSON.parse(fs.readFileSync(file, "utf-8"))).toEqual({ reported: { g1: "2026-10-14" } });
  });

  it("links each Highlights sentence to its item, and shows no number", async () => {
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("`N: <1-2 sentences>`")
        ? "1: The AI Office published guidelines."
        : "## Highlights\n\nThe AI Office published [guidelines](https://example.eu/a) [E1]. More soon.",
    );
    const report = await buildPolicyReport(
      data([item]),
      "00:00",
      "2026-10-14",
      path.join(dir, "linked.json"),
    );
    expect(report?.content).toContain(
      "## Highlights\n\nThe AI Office published [guidelines](https://example.eu/a). More soon.",
    );
    expect(report?.content).not.toMatch(/\[E\d+\]/);
    expect(report?.highlightLinks).toEqual([
      {
        text: "The AI Office published guidelines.",
        entry: entryAnchor([{ url: "https://example.eu/a", text: "AI Act guidelines" }]),
      },
      { text: "More soon.", entry: null },
    ]);
  });

  it("reads Highlights, the jurisdictions, News & commentary, then Coming up with its window line", async () => {
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("`N: <1-2 sentences>`") ? "1: S.\n2: N." : "## Highlights\n\nH.",
    );
    const nl = { ...item, id: "nl1", jurisdiction: "nl" as const };
    const news = { ...item, id: "n1", title: "Op-ed", news: true };
    const report = await buildPolicyReport(
      { ...data([item, nl, news]), deadlines: [deadline] },
      "00:00",
      "2026-10-14",
      path.join(dir, "deadlines.json"),
    );
    expect(headings(report!.content)).toEqual([
      "Highlights",
      "EU",
      "Netherlands",
      "News & commentary",
      "Coming up",
    ]);
    expect(report?.content).toContain(
      "## Coming up\n\nDeadlines and dates in the next 30 days.\n\n| Date | Item | Source |\n| :--- | :--- | :--- |\n" +
        "| 2026-11-09 | [AI Act implementing act](https://x.eu) | Have your say |",
    );
  });

  it("is skipped on a day with only deadlines", async () => {
    generateBody.mockClear();
    const report = await buildPolicyReport(
      { ...data([]), deadlines: [deadline] },
      "00:00",
      "2026-10-14",
      path.join(dir, "only-deadlines.json"),
    );
    expect(report).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
  });

  it("is skipped when the prose call fails, saving only the observed state", async () => {
    generateBody.mockImplementation(async (prompt: string) => {
      if (prompt.includes("`N: <1-2 sentences>`")) return "1: S.";
      throw new Error("down");
    });
    const file = path.join(dir, "failed.json");
    expect(await buildPolicyReport(data([item]), "00:00", "2026-10-14", file)).toBeNull();
    // The item is not marked reported: the next run takes it again.
    expect(JSON.parse(fs.readFileSync(file, "utf-8"))).toEqual({ reported: {} });
  });

  it("is written on a day with only news, which gets its own section after the jurisdiction tables", async () => {
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.includes("`N: <1-2 sentences>`") ? "1: Politico reports." : "## Highlights\n\nH.",
    );
    const news = { ...item, id: "n1", source: "Politico Europe", news: true };
    const report = await buildPolicyReport(data([news]), "00:00", "2026-10-14", path.join(dir, "news.json"));
    expect(report?.content).toContain(
      "H.\n\n---\n\n## News & commentary\n\n| Date | Item | Source | Summary |\n| :--- | :--- | :--- | :--- |\n" +
        "| 2026-10-09 | [AI Act guidelines](https://example.eu/a) | Politico Europe | Politico reports. |",
    );
    expect(report?.content).not.toContain("## EU");
  });
});

// ---------------------------------------------------------------------------
// buildDataReport
// ---------------------------------------------------------------------------

describe("buildDataReport", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "data-report-"));
  const stateFile = path.join(dir, "data-state.json");
  const verdictsFile = path.join(dir, "data-verdicts.json");
  const build = (s: DataSection[], vendor: VendorData = vendorOf([]), dataLaw: PolicyItem[] = []) =>
    buildDataReport(s, vendor, dataLaw, NO_SPOTTED, "00:00", "2026-10-17", stateFile, verdictsFile);

  const project = (name: string, active: boolean): ProjectActivity => ({
    config: { id: name.toLowerCase(), repo: `org/${name.toLowerCase()}`, name },
    releases: active
      ? [{ tag_name: "v1", name: "v1", published_at: "2026-10-16T00:00:00Z", prerelease: false }]
      : [],
    previews: [],
    prereleaseCount: 0,
    hotIssues: [],
    news: [],
  });
  const sections = (snowflakeActive: boolean, active = true): DataSection[] => [
    { key: "databricks", subject: "dbx", activities: [project("Delta", active), project("MLflow", false)] },
    { key: "snowflake", subject: "sf", activities: [project("Polaris", snowflakeActive)] },
    { key: "data_stack", subject: "oss", activities: [project("DuckDB", active)] },
  ];
  const PROSE = "## Highlights\n- Something changed.\n\n<!-- tables -->\n\n## Worth a Look\n- Read this.";
  // The model writes one section per active project it was given, a line per vendor row, and the prose.
  const reply = (prompt: string) => {
    if (prompt.startsWith("You summarize data platform")) return "1: Retiring soon.\n3: Snowflake note.";
    if (prompt.startsWith("You are the editor")) return PROSE;
    return `${["Delta", "MLflow", "Polaris", "DuckDB"]
      .filter((n) => prompt.includes(`## ${n} (github.com`))
      .map((n) => `## ${n}\n- Released v1.`)
      .join("\n\n")}`;
  };
  const vendorItem = (id: string, over: Partial<VendorItem>): VendorItem => ({
    id,
    vendor: "databricks",
    source: "Azure Databricks",
    title: `Title ${id}`,
    link: `https://example.com/${id}`,
    date: "2026-10-16",
    description: `Description ${id}.`,
    ...over,
  });
  // Through the keyword fallback, so the order is the selection's: feed order here is not report order.
  const vendorData = async (): Promise<VendorData> => {
    const { items, traceFile, nextVerdicts } = await selectVendorItems(
      [
        vendorItem("sf", {
          vendor: "snowflake",
          source: "Snowflake",
          title: "Snowflake feature now available",
        }),
        vendorItem("gcp", { vendor: "gcp", source: "BigQuery", title: "Feature: new preview" }),
        vendorItem("dbx-new", { title: "Genie spaces now available" }),
        vendorItem("dbx-old", { title: "Retirement: legacy runtime", date: "2026-10-19" }),
        vendorItem("bundle", {
          vendor: "snowflake",
          source: "Snowflake BCR",
          title: "2026_08 bundle",
          date: "",
          stage: "Enabled by default",
        }),
      ],
      { cache: { items: {} }, dateStr: "2026-10-17" },
    );
    return {
      ...vendorOf(items),
      traceFile,
      nextVerdicts,
      nextState: { reported: { "dbx-new": "2026-10-17" }, stages: {} },
    };
  };

  it("renders Highlights, the sections in order, and names the empty sections with their quiet repos in one line", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const report = await build(sections(false));
    const content = report!.content;
    expect(report!.id).toBe("data-platforms");
    expect(content).toMatch(/^# Data Platforms 2026-10-17\n/);
    expect(content.indexOf("## Highlights")).toBeLessThan(content.indexOf("## Databricks"));
    // The open-source stack is Data Stack's: its section is not built here.
    expect(content).not.toContain("Open-source stack");
    expect(content).not.toContain("DuckDB");
    // The model wrote one; code drops it.
    expect(content).not.toContain("## Worth a Look");
    // 2026-10-19..21: "Active today: 0" and no sign the stack was tracked at all. An empty section
    // goes in one line, its quiet repos named in it.
    expect(content).toContain(
      "Nothing new from Snowflake ([Polaris](https://github.com/org/polaris)) or Azure / Fabric, AWS & GCP today.",
    );
    expect(content).not.toContain("## Snowflake");
    expect(content).not.toContain("## Azure / Fabric, AWS & GCP");
    // After the sections, before Spotted and the footer.
    expect(content.indexOf("## Databricks")).toBeLessThan(content.indexOf("Nothing new from"));
    expect(content).not.toContain("<!-- tables -->");
    expect(content).toContain("### Delta");
    expect(content).toContain("**Quiet today:** [MLflow](https://github.com/org/mlflow)");
    expect(content).toContain("Projects: 3 | Active today: 1");
    // One repo section and the prose; no vendor items, so no summaries call.
    expect(generateBody).toHaveBeenCalledTimes(2);
  });

  const advisory = (n: number, over: Partial<Advisory> = {}): Advisory => ({
    id: `advisory:GHSA-${n}`,
    page: "data-platforms",
    title: `Driver flaw ${n}`,
    url: `https://github.com/advisories/GHSA-${n}`,
    number: `CVE-2026-${n}`,
    date: "2026-10-16",
    severity: "high",
    step: "Update driver to 4.7.3 (affected: `< 4.7.3`). It leaks | tokens.",
    ...over,
  });

  it("is made for a security advisory alone, above the sections, and shows each one once", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const vendor = {
      ...vendorOf([]),
      nextState: { reported: { "advisory:GHSA-0": "2026-10-10" } },
      advisories: [advisory(1, { severity: "critical" }), ...[2, 3, 4, 5, 6].map((n) => advisory(n))],
    };
    const content = (await build(sections(false, false), vendor))!.content;
    expect(content).toContain(
      "## Security advisories\n\n| Date | Item | Severity | What to do |\n| :--- | :--- | :--- | :--- |\n" +
        "| 2026-10-16 | 🔓 [Driver flaw 1](https://github.com/advisories/GHSA-1) (CVE-2026-1) | Critical | " +
        "Update driver to 4.7.3 (affected: `< 4.7.3`). It leaks \\| tokens. |\n",
    );
    // Five rows, the rest as links.
    expect(content.match(/^\| 2026-10-16 /gm)).toHaveLength(5);
    expect(content).toContain(
      "*Also new:* 🔓 [Driver flaw 6](https://github.com/advisories/GHSA-6) (CVE-2026-6)",
    );
    expect(content.indexOf("## Highlights")).toBeLessThan(content.indexOf("## Security advisories"));
    // The Highlights call sees them.
    const prose = generateBody.mock.calls.map((c) => c[0] as string).find((p) => p.startsWith("You are the"));
    expect(prose).toContain("Driver flaw 1");
    expect(Object.keys(JSON.parse(fs.readFileSync(stateFile, "utf-8")).reported).sort()).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((n) => `advisory:GHSA-${n}`),
    );
  });

  it("has news from a vendor item, a release of the week no report showed or an active project", () => {
    const weekOnly: DataSection[] = [
      {
        key: "data_stack",
        subject: "oss",
        activities: [
          {
            ...project("Trino", false),
            weekReleases: [
              { tag_name: "484", name: "484", published_at: "2026-10-14T00:00:00Z", prerelease: false },
            ],
          },
        ],
      },
    ];
    const shownBefore = {
      ...vendorOf([]),
      nextState: { reported: { "release:org/trino@484": "2026-10-15" } },
    };
    expect(hasDataNews(sections(false, false), vendorOf([]), "2026-10-17")).toBe(false);
    const kept = { ...vendorItem("a", {}), deprecation: false, aiInData: false, n: 1 };
    expect(hasDataNews(sections(false, false), vendorOf([kept]), "2026-10-17")).toBe(true);
    expect(hasDataNews(sections(true, false), vendorOf([]), "2026-10-17")).toBe(true);
    expect(hasDataNews(weekOnly, vendorOf([]), "2026-10-17")).toBe(true);
    expect(hasDataNews(weekOnly, shownBefore, "2026-10-17")).toBe(false);
  });

  it("is skipped without an LLM call when there are no vendor items and no repo activity", async () => {
    generateBody.mockReset();
    expect(await build(sections(false, false))).toBeNull();
    expect(generateBody).not.toHaveBeenCalled();
  });

  it("shows the failure notice for a section whose LLM call failed and keeps the others", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => {
      if (prompt.includes("covering sf")) throw new Error("HTTP 504");
      return reply(prompt);
    });
    const content = (await build(sections(true)))!.content;
    expect(content).toContain(`## Snowflake\n\n${MSG.summaryFailed}`);
    expect(content).toContain("### Delta");
  });

  it("puts each vendor's table above its repo section, deprecations first, rows numbered across sections", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    fs.rmSync(stateFile, { force: true });
    const content = (await build(sections(false), await vendorData()))!.content;
    const at = (s: string) => content.indexOf(s);
    // Databricks: the retirement (row 1) before the feature (row 2), both before the repo body.
    expect(content).toContain(
      "| 2026-10-19 | ⚠️ [Retirement: legacy runtime](https://example.com/dbx-old) | Retiring soon. |",
    );
    expect(at("dbx-old)")).toBeLessThan(at("dbx-new)"));
    expect(at("dbx-new)")).toBeLessThan(at("### Delta"));
    // Row 2 has no summary line: its description stands in.
    expect(content).toContain(
      "[Genie spaces now available](https://example.com/dbx-new) | Description dbx-new. |",
    );
    // Snowflake: the bundle (row 3: a deprecation, no date) before the feature (row 4).
    expect(at("## Databricks")).toBeLessThan(at("## Snowflake"));
    expect(content).toContain(
      "| — | ⚠️ [2026_08 bundle](https://example.com/bundle) | Snowflake BCR | Snowflake note. |",
    );
    expect(at("bundle)")).toBeLessThan(at("sf)"));
    // Snowflake's repos are quiet: its table, then the quiet line.
    expect(content.slice(at("## Snowflake"), at("## Azure"))).toContain("**Quiet today:** [Polaris]");
    expect(content).toContain("[Feature: new preview](https://example.com/gcp)");
    // One repo section, the summaries and the prose; the state is saved once the report exists.
    expect(generateBody).toHaveBeenCalledTimes(3);
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8"))).toEqual({
      reported: { "dbx-new": "2026-10-17" },
      stages: {},
    });
    expect(saveFile).toHaveBeenCalledWith(
      expect.stringContaining('"rankedBy": "keywords"'),
      "2026-10-17",
      "data-trace.json",
    );
  });

  it("is written on a day with only vendor items", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const content = (await build(sections(false, false), await vendorData()))!.content;
    // Every Databricks row is from one source: no Source column.
    expect(content).toContain("## Databricks\n\n| Date | Item | Summary |");
    // Databricks' table keeps its section (and its quiet repos' line); the empty ones share one line.
    expect(content).toContain("**Quiet today:** [Delta](https://github.com/org/delta)");
    expect(content).not.toContain("Open-source stack");
    // 2026-10-19: "Projects: 17 | Active today: 0" sat above 16 vendor rows.
    expect(content).toContain("Vendor items: 5 | Projects:");
    expect(generateBody).toHaveBeenCalledTimes(2);
  });

  it("counts the Also new links apart in the meta line (2026-11-10: 15 rows and 5 links read as 15)", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const data = await vendorData();
    const content = (await build(sections(false, false), { ...data, alsoNew: data.items.slice(0, 2) }))!
      .content;
    expect(content).toContain("*Also new:*");
    expect(content).toContain("Vendor items: 5 | Also new: 2 | Projects:");
  });

  const PROSE_AI =
    "## Highlights\n- H.\n\n<!-- tables -->\n\n## Worth a Look\n- Read this.\n\n## Data × AI\n- Genie spaces arrive.";
  const prosePrompts = () =>
    generateBody.mock.calls.map((c) => c[0] as string).filter((p) => p.startsWith("You are the editor"));

  it("marks an AI-flagged vendor row with 🤖 and drops a Data × AI or Worth a Look section the model wrote", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You are the editor") ? PROSE_AI : reply(prompt),
    );
    const content = (await build(sections(false), await vendorData()))!.content;
    // "Genie" is an AI term in the keyword fallback; the retirement is not AI.
    expect(content).toContain("| 🤖 [Genie spaces now available](https://example.com/dbx-new) |");
    expect(content).toContain("| ⚠️ [Retirement: legacy runtime](https://example.com/dbx-old) |");
    expect(prosePrompts()[0]).not.toContain("Data × AI");
    expect(prosePrompts()[0]).not.toContain("## Worth a Look");
    expect(content).not.toContain("Data × AI");
    expect(content).not.toContain("## Worth a Look");
    expect(content).not.toContain("Read this.");
    expect(content).toContain("## Highlights\n\n- H.");
  });

  it("turns a Highlight the model opened with the sign instead of a marker into a bullet", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You are the editor") ? "## Highlights\n\n− Legacy runtime retires." : reply(prompt),
    );
    const content = (await build(sections(false), await vendorData()))!.content;
    expect(content).toContain("## Highlights\n\n- Legacy runtime retires.");
  });

  it("shows only the Highlights of the prose reply: a section the model adds anyway is dropped", async () => {
    generateBody.mockReset();
    // Across platforms was removed on 2026-11-15 (issue 05): 7 of its 9 reviewed bullets overstated their rows.
    const extra =
      "## Highlights\n- H.\n\n## Across platforms\n\n- Governance tagging: Snowflake GA, Databricks GA.\n\n## Data × AI\n- X.";
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You are the editor") ? extra : reply(prompt),
    );
    const content = (await build(sections(false), await vendorData()))!.content;
    expect(content).toContain("## Highlights\n\n- H.");
    expect(content).not.toContain("Across platforms");
    expect(content).not.toContain("Data × AI");
  });

  it("lists the open end dates under Action required, nearest first, with today's row summary", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const data = await vendorData();
    const retiring = data.items.find((i) => i.id === "dbx-old")!;
    const saved = {
      date: "2026-12-01",
      title: "Old retirement",
      link: "https://example.com/saved",
      source: "Microsoft Fabric",
      summary: "Move to Fabric IQ.",
    };
    const vendor: VendorData = {
      ...data,
      items: data.items.map((i) => (i.id === "dbx-old" ? { ...i, endDate: "2026-11-19" } : i)),
      nextState: {
        reported: {},
        actions: {
          saved,
          "dbx-old": {
            date: "2026-11-19",
            title: retiring.title,
            link: retiring.link,
            source: retiring.source,
          },
          passed: {
            date: "2026-10-16",
            title: "Gone",
            link: "https://example.com/gone",
            source: "Snowflake",
          },
        },
      },
    };
    const content = (await build(sections(false), vendor))!.content;
    const at = (s: string) => content.indexOf(s);
    expect(at("## Highlights")).toBeLessThan(at("## Action required"));
    expect(at("## Action required")).toBeLessThan(at("## Databricks"));
    const table = content.slice(at("## Action required"), at("## Databricks"));
    expect(table).toContain("| Date | Item | Platform | What to do |");
    expect(table).toContain(
      "| 2026-11-19 | 🆕 [Retirement: legacy runtime](https://example.com/dbx-old) | Azure Databricks | Retiring soon. |\n| 2026-12-01 | [Old retirement](https://example.com/saved) | Microsoft Fabric | Move to Fabric IQ. |",
    );
    expect(table).not.toContain("Gone");
    // Today's summary is saved with the end date, for the later report days.
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8")).actions["dbx-old"].summary).toBe("Retiring soon.");
  });

  it("records the day it first names an Action required row to the Highlights call", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const data = await vendorData();
    const genie = {
      date: "2026-11-30",
      title: "Genie One MCP Beta end of life",
      link: "https://x",
      source: "S",
    };
    const vendor: VendorData = { ...data, nextState: { reported: {}, actions: { g: genie } } };
    await buildDataReport(
      sections(true),
      vendor,
      [],
      NO_SPOTTED,
      "00:00",
      "2026-10-31",
      stateFile,
      verdictsFile,
    );
    const prompt = generateBody.mock.calls
      .map(([p]) => p as string)
      .find((p) => p.startsWith("You are the editor"))!;
    expect(prompt).toContain(genie.title);
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8")).actions.g.urgentNamed).toBe("2026-10-31");
  });

  it("names only the nearest urgent row, the one the prompt asks a bullet for", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const data = await vendorData();
    const near = { date: "2026-11-20", title: "Near end of life", link: "https://x/near", source: "S" };
    const later = { date: "2026-11-28", title: "Later end of life", link: "https://x/later", source: "S" };
    const vendor: VendorData = { ...data, nextState: { reported: {}, actions: { near, later } } };
    await buildDataReport(
      sections(true),
      vendor,
      [],
      NO_SPOTTED,
      "00:00",
      "2026-10-31",
      stateFile,
      verdictsFile,
    );
    const actions = JSON.parse(fs.readFileSync(stateFile, "utf-8")).actions;
    expect(actions.near.urgentNamed).toBe("2026-10-31");
    expect(actions.later.urgentNamed).toBeUndefined();
  });

  it("names no urgent row when the Highlights call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => {
      if (prompt.startsWith("You are the editor")) throw new Error("HTTP 504");
      return reply(prompt);
    });
    const data = await vendorData();
    const genie = {
      date: "2026-11-30",
      title: "Genie One MCP Beta end of life",
      link: "https://x",
      source: "S",
    };
    const vendor: VendorData = { ...data, nextState: { reported: {}, actions: { g: genie } } };
    await buildDataReport(
      sections(true),
      vendor,
      [],
      NO_SPOTTED,
      "00:00",
      "2026-10-31",
      stateFile,
      verdictsFile,
    );
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8")).actions.g.urgentNamed).toBeUndefined();
  });

  it("reads Highlights, Action required, the vendor and repo sections, Spotted, then EU data law", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You are the editor") ? "## Highlights\n- H." : reply(prompt),
    );
    const data = await vendorData();
    const vendor: VendorData = {
      ...data,
      nextState: {
        reported: {},
        actions: { a: { date: "2026-12-01", title: "T", link: "https://x", source: "S" } },
      },
    };
    const s = sections(true);
    s[0]!.activities[1] = {
      ...s[0]!.activities[1]!,
      weekReleases: [weekRelease("v2.0.0", "2026-10-14T09:00:00Z")],
    };
    const policy = [policyItem("nis2", "NIS2 implementing act adopted")];
    const spotted = { rows: [spottedRow(1, "data")], summaries: new Map([[1, "A story."]]) };
    const report = await buildDataReport(
      s,
      vendor,
      dataLawOf(policy),
      spotted,
      "00:00",
      "2026-10-17",
      stateFile,
      verdictsFile,
    );
    expect(headings(report!.content)).toEqual([
      "Highlights",
      "Action required",
      "Databricks",
      "Snowflake",
      "Azure / Fabric, AWS & GCP",
      "Releases this week",
      "Spotted",
      "EU data law",
    ]);
  });

  it("drops a Highlight about a Spotted row that shows only a title (PostgreSQL Internals, 2026-11-08)", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You are the editor")
        ? "## Highlights\n- The PostgreSQL Internals pdf explains the planner.\n- H.\n\n<!-- tables -->"
        : reply(prompt),
    );
    const story = { ...spottedRow(1, "data"), title: "PostgreSQL Internals [pdf] (2023)" };
    const report = await buildDataReport(
      sections(true),
      await vendorData(),
      dataLawOf([]),
      { rows: [story], summaries: new Map([[1, "—"]]) },
      "00:00",
      "2026-10-17",
      stateFile,
      verdictsFile,
    );
    const prosePrompt = generateBody.mock.calls
      .map((c) => c[0] as string)
      .find((prompt) => prompt.startsWith("You are the editor"))!;
    expect(prosePrompt).toContain(
      'only a title, no description: no Highlight for them. "PostgreSQL Internals [pdf] (2023)"',
    );
    expect(report!.content).not.toContain("PostgreSQL Internals pdf explains");
    expect(report!.content).toContain("- H.");
  });

  it("leaves a release of the last 24h to its repo section, and records it as shown", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    fs.rmSync(stateFile, { force: true });
    const s = releasedThisWeek();
    const today = weekRelease("v2.0.1", "2026-10-16T09:00:00Z");
    s[0]!.activities[1] = {
      ...s[0]!.activities[1]!,
      releases: [today],
      weekReleases: [today, ...s[0]!.activities[1]!.weekReleases!],
    };
    const content = (await build(s, vendorOf([])))!.content;
    const table = content.slice(content.indexOf("## Releases this week"));
    expect(table).toContain("[v2.0.0]");
    expect(table).not.toContain("[v2.0.1]");
    expect(content).toContain("### MLflow");
    expect(JSON.parse(fs.readFileSync(stateFile, "utf-8")).reported).toMatchObject({
      "release:org/mlflow@v2.0.1": "2026-10-17",
      "release:org/mlflow@v2.0.0": "2026-10-17",
    });
  });

  it("shows the description as the action when the row summary is '—'", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You summarize data platform") ? "1: —" : reply(prompt),
    );
    const data = await vendorData();
    const retiring = data.items.find((i) => i.id === "dbx-old")!;
    const vendor: VendorData = {
      ...data,
      items: data.items.map((i) => (i.id === "dbx-old" ? { ...i, endDate: "2026-11-19" } : i)),
      nextState: {
        reported: {},
        actions: {
          "dbx-old": {
            date: "2026-11-19",
            title: retiring.title,
            link: retiring.link,
            source: retiring.source,
          },
        },
      },
    };
    const content = (await build(sections(false), vendor))!.content;
    expect(content).toContain("(https://example.com/dbx-old) | Azure Databricks | Description dbx-old. |");
  });

  it("is still skipped when only open end dates are left", async () => {
    generateBody.mockReset();
    const vendor: VendorData = {
      ...vendorOf([]),
      nextState: {
        reported: {},
        actions: { a: { date: "2026-12-01", title: "T", link: "https://x", source: "S" } },
      },
    };
    expect(await build(sections(false, false), vendor)).toBeNull();
  });

  const weekRelease = (tag: string, published: string) => ({
    tag_name: tag,
    name: tag,
    body: `## Notes\n${tag} notes.`,
    published_at: published,
    prerelease: false,
  });
  /** Quiet today, with a stable release earlier this week. */
  const releasedThisWeek = (): DataSection[] => {
    const s = sections(false, false);
    s[0]!.activities[1] = {
      ...s[0]!.activities[1]!,
      weekReleases: [weekRelease("v2.0.0", "2026-10-14T09:00:00Z")],
    };
    return s;
  };

  it("lists a release of this week once under Releases this week, and not on the next run", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) =>
      prompt.startsWith("You summarize data platform")
        ? "1: Major release: drops Python 3.9."
        : reply(prompt),
    );
    fs.rmSync(stateFile, { force: true });
    const vendor: VendorData = {
      ...vendorOf([]),
      nextState: { reported: { "older|2026-10-10": "2026-10-11" } },
    };
    const content = (await build(releasedThisWeek(), vendor))!.content;
    const at = (s: string) => content.indexOf(s);
    expect(content).toContain(
      "## Releases this week\n\n| Date | Project | Version | Summary |\n| :--- | :--- | :--- | :--- |\n| 2026-10-14 | [MLflow](https://github.com/org/mlflow) | [v2.0.0](https://github.com/org/mlflow/releases/tag/v2.0.0) | Major release: drops Python 3.9. |",
    );
    expect(at("## Databricks")).toBeLessThan(at("## Releases this week"));
    // The summaries call lists the release after the (here: no) vendor rows.
    const summariesPrompt = generateBody.mock.calls
      .map((c) => c[0] as string)
      .find((p) => p.startsWith("You summarize data platform"))!;
    expect(summariesPrompt).toContain("1. MLflow v2.0.0 (release, 2026-10-14) — ## Notes v2.0.0 notes.");
    const state = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
    expect(state.reported).toEqual({
      "older|2026-10-10": "2026-10-11",
      "release:org/mlflow@v2.0.0": "2026-10-17",
    });

    // The next day: already shown, and nothing else new, so no report.
    generateBody.mockClear();
    const next = await buildDataReport(
      releasedThisWeek(),
      { ...vendorOf([]), nextState: state },
      [],
      NO_SPOTTED,
      "00:00",
      "2026-10-18",
      stateFile,
      verdictsFile,
    );
    expect(next).toBeNull();
    // A same-day re-run shows it again.
    const again = await build(releasedThisWeek(), { ...vendorOf([]), nextState: state });
    expect(again!.content).toContain("## Releases this week");
  });

  it("leaves the failure notice in Highlights and no EU data law when the prose call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => {
      if (prompt.startsWith("You are the editor")) throw new Error("HTTP 504");
      return reply(prompt);
    });
    const content = (await build(sections(false), await vendorData()))!.content;
    expect(content).toContain(`## Highlights\n\n${MSG.summaryFailed}`);
    expect(content).not.toContain("## EU data law");
    expect(content).toContain("## Databricks");
  });

  const policyItem = (id: string, title: string, stage?: string): PolicyItem => ({
    id,
    title,
    link: `https://example.eu/${id}`,
    published: "2026-10-16",
    description: "",
    source: "EUR-Lex",
    jurisdiction: "eu",
    jevOnly: false,
    ...(stage ? { stage } : {}),
  });
  const dataLawOf = (items: PolicyItem[]) => items.filter((i) => isDataLaw(i, ["Data Act", "NIS2"]));

  it("links the data-law policy items, and only those, under EU data law", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => reply(prompt));
    const policy = [
      policyItem("data-act", "Data Act: guidance on smart contracts", "Guidance"),
      policyItem("ai-act", "AI Act: Code of Practice published"),
    ];
    const content = (await build(sections(false), vendorOf([]), dataLawOf(policy)))!.content;
    expect(content).toContain(
      "## EU data law\n\n- [Data Act: guidance on smart contracts](https://example.eu/data-act) — Data & AI Policy, Guidance",
    );
    expect(content).not.toContain("https://example.eu/ai-act");
  });

  it("keeps the EU data law links when the prose call fails", async () => {
    generateBody.mockReset();
    generateBody.mockImplementation(async (prompt: string) => {
      if (prompt.startsWith("You are the editor")) throw new Error("HTTP 504");
      return reply(prompt);
    });
    const policy = [policyItem("nis2", "NIS2 implementing act adopted")];
    const content = (await build(sections(false), vendorOf([]), dataLawOf(policy)))!.content;
    expect(content).toContain(
      "## EU data law\n\n- [NIS2 implementing act adopted](https://example.eu/nis2) — Data & AI Policy",
    );
  });

  it("is still skipped when only data-law policy items are new", async () => {
    generateBody.mockReset();
    const policy = [policyItem("nis2", "NIS2 implementing act adopted")];
    expect(await build(sections(false, false), vendorOf([]), policy)).toBeNull();
  });

  describe("with fetchVendorData", () => {
    const bcr = fs.readFileSync(new URL("../fixtures/snowflake-bcr.html", import.meta.url), "utf-8");
    const feeds = [
      {
        name: "Snowflake BCR",
        vendor: "snowflake" as const,
        url: "https://x/bcr",
        parser: "snowflake-bcr" as const,
      },
    ];
    const fetchWith = async (resp: () => Response, state: DataState | null) => {
      vi.spyOn(console, "log").mockImplementation(() => {});
      const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => resp());
      const data = await fetchVendorData({ feeds }, new Date("2026-10-17T00:00:00Z"), {
        state,
        jev: { cache: { items: {} } },
      });
      spy.mockRestore();
      return data;
    };

    it("saves a quiet day's record-only bundles and leaves reported unchanged", async () => {
      generateBody.mockReset();
      fs.rmSync(stateFile, { force: true });
      const first = await fetchWith(() => new Response(bcr), null);
      // 2026_08 was reported on an earlier day at its current stage; 2026_05..07 were never seen.
      const reported = { "older-note|2026-10-16": "2026-10-16" };
      const stage08 = first.nextState.stages!["snowflake-bcr:2026_08"]!;
      const data = await fetchWith(() => new Response(bcr), {
        reported,
        stages: { "snowflake-bcr:2026_08": stage08 },
      });
      expect(data.items).toEqual([]);
      expect(await build(sections(false, false), data)).toBeNull();
      const saved = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
      expect(saved.reported).toEqual(reported);
      expect(Object.keys(saved.stages).sort()).toEqual([
        "snowflake-bcr:2026_05",
        "snowflake-bcr:2026_06",
        "snowflake-bcr:2026_07",
        "snowflake-bcr:2026_08",
      ]);
    });

    it("reports fetchSuccess false when every feed fails, and writes no state on a quiet day", async () => {
      generateBody.mockReset();
      fs.rmSync(stateFile, { force: true });
      const data = await fetchWith(() => new Response("", { status: 500 }), { reported: {} });
      expect(data.fetchSuccess).toBe(false);
      expect(await build(sections(false, false), data)).toBeNull();
      expect(fs.existsSync(stateFile)).toBe(false);
    });
  });

  describe("Data Stack (buildDataStackReport)", () => {
    const stackState = path.join(dir, "stack-state.json");
    const stack = (
      s: DataSection[],
      state: DataState = { reported: {} },
      spotted: SpottedSection = NO_SPOTTED,
    ) => buildDataStackReport(s, state, spotted, "00:00", "2026-10-17", stackState);

    it("shows the open-source stack, its releases of the week and Spotted, and no vendor section", async () => {
      generateBody.mockReset();
      generateBody.mockImplementation(async (prompt: string) =>
        prompt.startsWith("You summarize") ? "1: Drops Python 3.9." : reply(prompt),
      );
      fs.rmSync(stackState, { force: true });
      const s = sections(false);
      s[2]!.activities.push({
        ...project("Trino", false),
        weekReleases: [weekRelease("484", "2026-10-14T09:00:00Z")],
      });
      const spotted = { rows: [spottedRow(1, "stack")], summaries: new Map([[1, "A story."]]) };
      const report = await stack(s, { reported: {} }, spotted);
      const content = report!.content;
      expect(report!.id).toBe("data-stack");
      expect(content).toMatch(/^# Data Stack 2026-10-17\n/);
      expect(headings(content)).toEqual(["Highlights", "Open-source stack", "Releases this week", "Spotted"]);
      // Its own repos only: Databricks' active Delta is Data Platforms'.
      expect(content).not.toContain("Delta");
      expect(content).not.toContain("Vendor items");
      expect(content).toContain("Projects: 2 | Active today: 1");
      // Its own reader, in its own calls.
      const prompts = generateBody.mock.calls.map((c) => c[0] as string);
      expect(prompts.find((p) => p.startsWith("You summarize"))).toContain(
        "You summarize open-source data stack releases and posts for a data engineer who runs the open-source data stack",
      );
      expect(prompts.find((p) => p.startsWith("You are the editor"))).toContain(
        "You are the editor of a daily open-source data stack report",
      );
      // Its own state file, with the release it showed.
      expect(JSON.parse(fs.readFileSync(stackState, "utf-8")).reported).toEqual({
        "release:org/trino@484": "2026-10-17",
      });
    });

    it("is skipped on a day with only vendor news, which writes Data Platforms", async () => {
      generateBody.mockReset();
      generateBody.mockImplementation(async (prompt: string) => reply(prompt));
      // Quiet repos on both pages, vendor items for Data Platforms.
      const quiet = sections(false, false);
      expect(await stack(quiet)).toBeNull();
      expect(generateBody).not.toHaveBeenCalled();
      const platforms = await build(quiet, await vendorData());
      expect(platforms!.id).toBe("data-platforms");
      // The skipped page still saves its (pruned) state, as a quiet data page always did.
      expect(JSON.parse(fs.readFileSync(stackState, "utf-8"))).toEqual({ reported: {} });
    });

    it("leaves a release Data Stack showed before out, whatever the Data Platforms state says", async () => {
      generateBody.mockReset();
      const s = sections(false, false);
      s[2]!.activities[0] = {
        ...s[2]!.activities[0]!,
        weekReleases: [weekRelease("v2.0.0", "2026-10-14T09:00:00Z")],
      };
      expect(await stack(s, { reported: { "release:org/duckdb@v2.0.0": "2026-10-15" } })).toBeNull();
      generateBody.mockImplementation(async (prompt: string) => reply(prompt));
      expect(await stack(s, { reported: {} })).not.toBeNull();
    });
  });

  describe("News & discussion (community feeds)", () => {
    // Data Stack's: News & discussion is built the same on both data pages, from the feeds main() gives each.
    const communityVerdicts = path.join(dir, "community-verdicts.json");
    const stackStateFile = path.join(dir, "data-stack-state.json");
    const feeds = [
      {
        name: "DuckDB blog",
        url: "https://duckdb.org/feed.xml",
        kind: "blog" as const,
        cap: 1,
        page: "data-stack" as const,
      },
      {
        name: "dbt Developer blog",
        url: "https://docs.getdbt.com/blog/rss.xml",
        kind: "blog" as const,
        cap: 2,
        page: "data-stack" as const,
      },
    ];
    const post = (id: string, source: string, title: string, date: string): CommunityPost => ({
      id: `post:example.com/${id}`,
      source,
      kind: "blog",
      title,
      url: `https://example.com/${id}`,
      published: `${date}T00:00:00.000Z`,
      date,
      description: `Text of ${id}.`,
    });
    const posts = [
      post("a", "DuckDB blog", "What is inside an Iceberg table?", "2026-10-16"),
      post("b", "dbt Developer blog", "dbt and Polars", "2026-10-15"),
      post("c", "dbt Developer blog", "A conference recap", "2026-10-16"),
    ];
    const askJev: AskJev = async (state) => {
      const title = (state as { title: string }).title;
      const insight = title.includes("recap") ? 0.3 : 1.8;
      return {
        model: "jev-test",
        answers: {
          insight: { score: insight, confidence: 1 },
          audience: {
            choice: "open_source_stack",
            confidence: 0.9,
            probabilities: { open_source_stack: 0.9 },
          },
          kind: { choice: "technical", confidence: 0.9, probabilities: { technical: 0.9 } },
        },
      };
    };
    const community = (over: Partial<CommunityInput> = {}): CommunityInput => ({
      feeds,
      posts,
      matchedPosts: [
        post("news", "DuckDB blog", "DuckDB 2.0 released", "2026-10-16"),
        post("passing", "DuckDB blog", "A DuckDB meetup recap", "2026-10-16"),
      ],
      counts: { "DuckDB blog": 3, "dbt Developer blog": 5 },
      taken: new Set(),
      jev: { apiKey: "k", cache: { items: {} }, ask: askJev },
      verdictsFile: communityVerdicts,
      ...over,
    });
    const withCommunity = (s: DataSection[], state: DataState, c: CommunityInput) =>
      buildDataStackReport(s, state, NO_SPOTTED, "00:00", "2026-10-17", stackStateFile, c);

    it("renders the kept posts after the sections and before Spotted, summarized by the vendor call, and records them as shown", async () => {
      generateBody.mockReset();
      saveFile.mockClear();
      generateBody.mockImplementation(async (prompt: string) => {
        if (prompt.startsWith("You summarize open-source data stack")) {
          // The posts are numbered after the vendor rows (none here) and the releases (none).
          expect(prompt).toContain(
            "1. What is inside an Iceberg table? (blog post, 2026-10-16, DuckDB blog) — Text of a.",
          );
          expect(prompt).toContain(
            "2. dbt and Polars (blog post, 2026-10-15, dbt Developer blog) — Text of b.",
          );
          expect(prompt).not.toContain("conference recap");
          return "1: Iceberg metadata walkthrough.\n2: Native Polars conversion.";
        }
        if (prompt.startsWith("You are the editor")) {
          expect(prompt).toContain("## News & discussion");
          return PROSE;
        }
        // The model links one matched post and leaves the other out as a passing mention.
        if (prompt.includes("## DuckDB (github.com"))
          // A trailing slash the post's link lacks: still the same link.
          return "## DuckDB\n- Released v1.\n- **News:** [DuckDB 2.0 released](https://example.com/news/).";
        return reply(prompt);
      });
      const report = await withCommunity(sections(true), { reported: {} }, community());
      const content = report!.content;
      expect(content).toContain(
        "## News & discussion\n\n| Date | Post | Source | Summary |\n| :--- | :--- | :--- | :--- |\n" +
          "| 2026-10-16 | [What is inside an Iceberg table?](https://example.com/a) | DuckDB blog | Iceberg metadata walkthrough. |\n" +
          "| 2026-10-15 | [dbt and Polars](https://example.com/b) | dbt Developer blog | Native Polars conversion. |",
      );
      expect(content).not.toContain("conference recap");
      expect(content.indexOf("## Open-source stack")).toBeLessThan(content.indexOf("## News & discussion"));
      // Trace and verdicts saved; the one the model left out was a News & discussion candidate (a
      // recap: dropped), the linked one was not. Every matched post is in the state.
      const trace = (saveFile.mock.calls as unknown[][]).find(
        (c) => c[2] === "data-stack-community-trace.json",
      )![0];
      expect(trace).toContain("A DuckDB meetup recap");
      expect(trace).not.toContain("DuckDB 2.0 released");
      expect(saveFile).toHaveBeenCalledWith(
        expect.stringContaining('"insight_min"'),
        "2026-10-17",
        "data-stack-community-trace.json",
      );
      expect(Object.keys(JSON.parse(fs.readFileSync(communityVerdicts, "utf-8")).items)).toHaveLength(4);
      const state = JSON.parse(fs.readFileSync(stackStateFile, "utf-8")) as DataState;
      expect(state.reported).toMatchObject({
        "post:example.com/a": "2026-10-17",
        "post:example.com/b": "2026-10-17",
        "post:example.com/news": "2026-10-17",
      });
      expect(state.reported["post:example.com/c"]).toBeUndefined();
      expect(state.reported["post:example.com/passing"]).toBe("2026-10-17");
    });

    it("leaves out a selected row the same-event check drops, renumbers the rest and records it as shown", async () => {
      generateBody.mockReset();
      generateBody.mockImplementation(async (prompt: string) => {
        if (prompt.startsWith("You summarize open-source data stack")) {
          // Row b is number 1 once row a is dropped.
          expect(prompt).toContain("1. dbt and Polars");
          expect(prompt).not.toContain("Iceberg table");
          return "1: Native Polars conversion.";
        }
        if (prompt.startsWith("You are the editor")) return PROSE;
        return reply(prompt);
      });
      const seen: unknown[] = [];
      const report = await withCommunity(
        sections(true),
        { reported: {} },
        community({
          dropRepeats: async (rows, leftOut) => {
            seen.push({ rows: rows.map((r) => r.id), leftOut: [...leftOut] });
            return new Set(["post:example.com/a"]);
          },
        }),
      );
      // Only the selected rows are checked (the recap never was a row). No section links a matched
      // post here, so neither shows above the rows.
      expect(seen).toEqual([
        {
          rows: ["post:example.com/a", "post:example.com/b"],
          leftOut: ["post:example.com/news", "post:example.com/passing"],
        },
      ]);
      expect(report!.content).not.toContain("Iceberg table");
      expect(report!.content).toContain(
        "| [dbt and Polars](https://example.com/b) | dbt Developer blog | Native Polars conversion. |",
      );
      const state = JSON.parse(fs.readFileSync(stackStateFile, "utf-8")) as DataState;
      expect(state.reported["post:example.com/a"]).toBe("2026-10-17");
    });

    it("skips posts an earlier report showed and never makes a report on its own", async () => {
      generateBody.mockReset();
      generateBody.mockImplementation(async (prompt: string) => reply(prompt));
      const shown = { reported: { "post:example.com/a": "2026-10-16" }, stages: {} };
      // Quiet sections, no vendor item: the posts alone do not publish, but the trace is written.
      saveFile.mockClear();
      const quiet = await withCommunity(sections(false, false), shown, community());
      expect(quiet).toBeNull();
      expect(saveFile).toHaveBeenCalledWith(
        expect.any(String),
        "2026-10-17",
        "data-stack-community-trace.json",
      );
      // With news: a is left out as shown, b is a row.
      const report = await withCommunity(sections(true), shown, community());
      expect(report!.content).not.toContain("Iceberg table");
      expect(report!.content).toContain("[dbt and Polars](https://example.com/b)");
    });
  });
});

describe("checkTrendsLinks", () => {
  const prose = (signals: string[], highlights = "- [A](https://a) rose.") =>
    `## Highlights\n\n${highlights}\n\n<!-- tables -->\n\n## Signals\n\n${signals.join("\n\n")}\n`;

  it("keeps every story when none has a link, also beside a quiet paragraph without one", () => {
    const p = prose(["**A rose.** So.", "**B fell.** So.", "Little moved in data tools."]);
    expect(checkTrendsLinks(p)).toBe(p);
  });

  it("drops a Signal without a link while a linked one remains, and logs it", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const out = checkTrendsLinks(prose(["[a/b](https://x) gained most.", "Stars rose overall."]));
    expect(out).toContain("[a/b](https://x) gained most.");
    expect(out).not.toContain("Stars rose overall.");
    expect(out).toContain("## Highlights\n\n- [A](https://a) rose.");
    expect(log).toHaveBeenCalledWith("  [trends] Signal without a link: Stars rose overall.");
    log.mockRestore();
  });

  it("keeps an unlinked paragraph or list that goes on with a Signal, and drops an unlinked Signal", () => {
    const whole = "**[a/b](https://x) rose.** Others fell:\n- c by 3\n\nThis looks like one event.";
    const out = checkTrendsLinks(prose([whole, "**Stars rose overall.** They did."]));
    expect(out).toContain(whole);
    expect(out).not.toContain("Stars rose overall.");
  });

  it("keeps the paragraph on a quiet part of the page without a link", () => {
    const p = prose(["[a/b](https://x) gained most.", "Little moved in streaming tools."]);
    expect(checkTrendsLinks(p)).toBe(p);
  });

  it("keeps every Signal when none has a link, so the section never goes empty", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const p = prose(["One.", "Two."]);
    expect(checkTrendsLinks(p)).toBe(p);
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
  });

  it("treats each list item as a Signal and keeps a sub-heading", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const p = prose([
      "### Agents",
      "- [a/b](https://x) gained most.\n- Stars rose overall.\n- [c/d](https://y) fell.",
    ]);
    expect(checkTrendsLinks(p)).toBe(
      prose(["### Agents", "- [a/b](https://x) gained most.\n- [c/d](https://y) fell."]),
    );
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("  [trends] Signal without a link: - Stars rose overall.");
    log.mockRestore();
  });

  it("logs a Highlight without a link and keeps it", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const p = prose(["[a](https://x) one."], "- Plain bullet.\n- [B](https://b) linked.");
    expect(checkTrendsLinks(p)).toBe(p);
    expect(log).toHaveBeenCalledWith("  [trends] Highlight without a link: - Plain bullet.");
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
