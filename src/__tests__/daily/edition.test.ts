import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { publishDaily, recentCoverage } from "../../daily/edition.ts";

import { buildDaily } from "../../daily/digest.ts";
import { saveFile } from "../../core/llm.ts";

vi.mock("../../daily/digest.ts", () => ({ buildDaily: vi.fn() }));
vi.mock("../../core/llm.ts", () => ({ saveFile: vi.fn() }));

it("uses the last two published days across gaps, preferring the article and excluding today's rerun", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "daily-history-"));
  try {
    expect(recentCoverage("2026-12-15", dir)).toEqual([]);
    for (const day of ["10", "11", "13", "15", "16"]) {
      const folder = path.join(dir, "2026-12-" + day);
      fs.mkdirSync(folder);
      fs.writeFileSync(path.join(folder, "highlights.json"), "{}");
    }
    fs.writeFileSync(path.join(dir, "2026-12-13", "daily.md"), "Yesterday");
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
  await publishDaily(
    "2026-12-15",
    [
      { id: "policy", content: "facts" },
      { id: "trends", content: "weekly" },
    ],
    [],
    "",
  );
  expect(buildDaily).toHaveBeenCalledWith(expect.objectContaining({ pages: { policy: "facts" } }));
  expect(remove.mock.calls.map(([file]) => file)).toEqual([
    "digests/2026-12-15/daily.md",
    "digests/2026-12-15/daily.json",
    "digests/2026-12-15/editorial-plan.json",
  ]);
  expect(saveFile).not.toHaveBeenCalled();
});

it("puts the security banner under the headline for Markdown and RSS readers", async () => {
  vi.spyOn(fs, "rmSync").mockImplementation(() => {});
  vi.mocked(buildDaily).mockResolvedValueOnce({
    markdown: "# Headline\n\nArticle",
    trace: { words: 2 },
    plan: { lead: null, stories: [], excluded: [] },
  });
  await publishDaily("2026-12-15", [], [], "> 🚨 Alert");
  expect(saveFile).toHaveBeenCalledWith(
    JSON.stringify({ lead: null, stories: [], excluded: [] }, null, 2),
    "2026-12-15",
    "editorial-plan.json",
  );
  expect(saveFile).toHaveBeenCalledWith("# Headline\n\n> 🚨 Alert\n\nArticle", "2026-12-15", "daily.md");
  expect(saveFile).toHaveBeenCalledWith(JSON.stringify({ words: 2 }, null, 2), "2026-12-15", "daily.json");
});
