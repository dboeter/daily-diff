import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// The run's own provider: Trends' calls go to it only without a writer, or when the writer fails.
const { runProvider } = vi.hoisted(() => ({
  runProvider: vi.fn<(prompt: string, maxTokens: number) => Promise<string>>(),
}));

vi.mock("../../providers/index.ts", async (importOriginal) => {
  const orig = await importOriginal<typeof import("../../providers/index.ts")>();
  return { ...orig, createProvider: () => ({ name: "run", call: runProvider }) };
});

import { LLM_TOKENS_DEFAULT, LLM_TOKENS_LISTING, llmCalls, llmStats, resetLlmStats } from "../../core/llm.ts";
import { buildTrendsReport, type TrendsInput } from "../../reports/pages.ts";
import { EMPTY_TRENDING } from "../../trending/compose.ts";
import { LLM_TOKENS_WRITER } from "../../weekly/writer.ts";

// A week with a Hugging Face model only: two calls, the model row summaries and the prose.
const input: TrendsInput = {
  trending: EMPTY_TRENDING,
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
  papers: [],
  stories: { rows: [], summaries: new Map() },
};

const isProse = (prompt: string) => prompt.includes("<!-- tables -->");
const answers = (who: string) => (prompt: string) =>
  Promise.resolve(
    isProse(prompt)
      ? `## Highlights\n\n- Highlight by ${who}.\n\n<!-- tables -->\n\n## Signals\n\nNone.`
      : `1: Model by ${who}.`,
  );
const writer = (call: (prompt: string, maxTokens: number) => Promise<string>) => ({
  name: "writer",
  call: vi.fn(call),
});
const build = (w: TrendsInput["writer"]) => buildTrendsReport({ ...input, writer: w }, "05:00", "2026-11-16");

beforeEach(() => {
  resetLlmStats();
  runProvider.mockReset();
  runProvider.mockImplementation(answers("the run's model"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("buildTrendsReport's writer", () => {
  it("has the writer make every call, at the writer's budget", async () => {
    const w = writer(answers("the writer"));

    const report = await build(w);

    expect(w.call.mock.calls.map(([, maxTokens]) => maxTokens)).toEqual([
      LLM_TOKENS_WRITER,
      LLM_TOKENS_WRITER,
      LLM_TOKENS_WRITER,
    ]);
    expect(runProvider).not.toHaveBeenCalled();
    expect(report?.content).toContain("Highlight by the writer.");
    expect(report?.content).toContain("Model by the writer.");
  });

  it("has the run's own model write the page, at its usual budgets, without a writer", async () => {
    const report = await build(null);

    expect(runProvider.mock.calls.map(([, maxTokens]) => maxTokens)).toEqual([
      LLM_TOKENS_DEFAULT,
      LLM_TOKENS_LISTING,
    ]);
    expect(report?.content).toContain("Highlight by the run's model.");
    expect(report?.content).toContain("Model by the run's model.");
  });

  it("gives a call the writer fails to the run's own model: in the trace, not in the tally of lost calls", async () => {
    const w = writer((prompt) =>
      isProse(prompt) ? Promise.reject(new Error("401 invalid x-api-key")) : answers("the writer")(prompt),
    );

    const report = await build(w);

    expect(runProvider).toHaveBeenCalledTimes(1);
    expect(runProvider.mock.calls[0]?.[1]).toBe(LLM_TOKENS_LISTING);
    expect(report?.content).toContain("Highlight by the run's model.");
    expect(report?.content).toContain("Model by the writer.");
    expect(llmCalls.map((c) => [c.label, c.outcome])).toEqual([
      ["trends-hf-summaries", "ok"],
      ["trends", "rerouted"],
      ["trends", "ok"],
      ["trends-check", "rerouted"],
    ]);
    expect(llmStats).toEqual({ attempted: 2, failed: 0 });
  });

  const DRAFT = "## Highlights\n\n- [a](https://a) rose.\n\n<!-- tables -->\n\n## Signals\n\n";
  const isCheck = (prompt: string) => prompt.startsWith("You are the fact checker");
  /** The page when the writer's draft says "took most" and its own check answers `check`. */
  const checkedBy = async (check: () => Promise<string>) => {
    const w = writer((prompt) =>
      isCheck(prompt)
        ? check()
        : isProse(prompt)
          ? Promise.resolve(`${DRAFT}**[a](https://a) took most.** So.`)
          : answers("the writer")(prompt),
    );
    const content = (await build(w))!.content;
    return { content, prompt: w.call.mock.calls.map(([p]) => p).find(isCheck)! };
  };

  it("publishes the draft as its own check corrected it, against the tables and the facts", async () => {
    const { content, prompt } = await checkedBy(() =>
      Promise.resolve(`${DRAFT}**[a](https://a) took some.** So.`),
    );
    expect(content).toContain("took some");
    expect(content).not.toContain("took most");
    expect(prompt).toContain("took most");
    expect(prompt).toContain("Model by the writer.");
  });

  it("keeps the draft when the check fails or loses a part of the page, and counts no lost call", async () => {
    const failed = await checkedBy(() => Promise.reject(new Error("401 invalid x-api-key")));
    expect(failed.content).toContain("took most");
    expect(llmStats.failed).toBe(0);
    const cut = await checkedBy(() => Promise.resolve("## Signals\n\nOnly [a](https://a) took some."));
    expect(cut.content).toContain("took most");
  });
});
