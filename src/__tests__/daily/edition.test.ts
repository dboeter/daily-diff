import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { publishDaily, recentCoverage } from "../../daily/edition.ts";

import { buildDaily } from "../../daily/digest.ts";
import { saveFile } from "../../core/llm.ts";
import { buildCoverage } from "../../reports/coverage.ts";

vi.mock("../../daily/digest.ts", () => ({ buildDaily: vi.fn() }));
vi.mock("../../core/llm.ts", () => ({ saveFile: vi.fn() }));

const NOTHING = {
  reports: [],
  comingUp: [],
  banner: "",
  weekly: null,
  discussed: [],
  reader: "A reader.",
  coverage: buildCoverage([{ name: "EUR-Lex", page: "policy", ok: false }], []),
};
const CHECKED = "*0 of 1 sources answered. Not checked: EUR-Lex (Data & AI Policy).*";

it("uses the last two published days across gaps, preferring the article and excluding today's rerun", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-history-"));
  try {
    expect(recentCoverage("2026-12-15", dir)).toEqual([]);
    for (const day of ["10", "11", "13", "15", "16"]) {
      const folder = path.join(dir, "2026-12-" + day);
      fs.mkdirSync(folder);
      fs.writeFileSync(path.join(folder, "highlights.json"), "{}");
    }
    // The coverage line says nothing about what an edition told.
    fs.writeFileSync(path.join(dir, "2026-12-13", "daily.md"), `Yesterday\n\n${CHECKED}\n`);
    expect(recentCoverage("2026-12-15", dir)).toEqual(["2026-12-11\n{}", "2026-12-13\nYesterday"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("discards a stale edition when the writer fails, keeping the topic pages", async () => {
  const remove = vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce(null);
  await publishDaily("2026-12-15", {
    ...NOTHING,
    reports: [
      { id: "policy", content: "facts" },
      { id: "trends", content: "weekly" },
    ],
  });
  expect(buildDaily).toHaveBeenCalledWith(expect.objectContaining({ pages: { policy: "facts" } }));
  expect(remove.mock.calls.map(([file]) => file)).toEqual([
    "digests/2026-12-15/daily.md",
    "digests/2026-12-15/daily.json",
    "digests/2026-12-15/editorial-plan.json",
  ]);
  expect(saveFile).not.toHaveBeenCalled();
});

it("puts the security banner under the headline and what was checked at the end", async () => {
  vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce({
    markdown: "# Headline\n\nArticle",
    trace: { words: 2 },
    plan: { lead: null, stories: [], excluded: [] },
  });
  await publishDaily("2026-12-15", { ...NOTHING, banner: "> 🚨 Alert" });
  expect(saveFile).toHaveBeenCalledWith(
    JSON.stringify({ lead: null, stories: [], excluded: [] }, null, 2),
    "2026-12-15",
    "editorial-plan.json",
  );
  expect(saveFile).toHaveBeenCalledWith(
    `# Headline\n\n> 🚨 Alert\n\nArticle\n\n${CHECKED}\n`,
    "2026-12-15",
    "daily.md",
  );
  expect(saveFile).toHaveBeenCalledWith(JSON.stringify({ words: 2 }, null, 2), "2026-12-15", "daily.json");
});

const WEEKLY = fs.readFileSync("digests/2026-12-21/weekly.md", "utf8");

// 21 December: the message held one Hermes Agent item, with the week's largest change behind a bare link.
it("hands the Weekly Diff's first story to the edition as its opening", async () => {
  vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce(null);
  await publishDaily("2026-12-21", { ...NOTHING, weekly: WEEKLY });
  const { opening } = vi.mocked(buildDaily).mock.calls[0]![0];
  expect(opening?.headline).toBe("Azure Databricks credentials and AI costs");
  expect(opening?.markdown).toMatch(/^Azure Databricks is \[shortening token lifetimes\]\(https:\/\/learn\./);
  expect(opening?.markdown).toMatch(/to prepare\. \[Read the Weekly Diff\]\(#2026-12-21\/weekly\)$/);
});

it.each([
  ["without a section", "# Weekly Diff\n\n---\n\nOnly a lede."],
  ["that opens with a list", "# Weekly Diff\n\n---\n\nLede.\n\n## Costs\n\n- One.\n- Two.\n"],
])("gives no opening for a Weekly Diff %s", async (_what, weekly) => {
  vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce(null);
  await publishDaily("2026-12-21", { ...NOTHING, weekly });
  expect(vi.mocked(buildDaily).mock.calls[0]![0].opening).toBeUndefined();
});

it("offers the week's stories by section, without those an edition of the week linked", async () => {
  vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce(null);
  const talk = (title: string, topic?: string, url = `https://posts.example/${title}`) => ({
    title,
    url,
    date: "2026-12-24",
    ...(topic ? { topic } : {}),
  });
  await publishDaily("2026-12-28", {
    ...NOTHING,
    discussed: [
      talk("a", "policy"),
      talk("b", "data_stack"),
      talk("c"),
      talk("told", "models", "https://thinkingmachines.ai/news/inkling-interaction/"),
    ],
  });
  expect(vi.mocked(buildDaily).mock.calls[0]![0].discussed).toEqual([
    { ...talk("a"), section: "policy" },
    { ...talk("b"), section: "data" },
    { ...talk("c"), section: "ai" },
  ]);
});
