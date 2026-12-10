import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Candidate } from "../../reports/candidates.ts";
import { lastTrendsDate, loadWeek } from "../../weekly/week.ts";

const note = (title: string): Candidate => ({
  page: "ai-data",
  kind: "vendor-note",
  source: "Azure Databricks",
  title,
  url: `https://example.com/${title}`,
  published: "2026-11-01",
  text: `${title} text`,
});
const story: Candidate = { ...note("story"), page: "ai-agents", kind: "story", source: "Hacker News" };

let dir: string;
const save = (date: string, file: string, content: string) => {
  fs.mkdirSync(path.join(dir, date), { recursive: true });
  fs.writeFileSync(path.join(dir, date, file), content);
};

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "weekly-week-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("loadWeek", () => {
  it("reads the six days before the run from disk and takes today from the caller", () => {
    save("2026-11-10", "ai-agents.md", "agents of the 10th");
    save("2026-11-10", "candidates.json", JSON.stringify([story]));
    save("2026-11-15", "ai-data.md", "data of the 15th");
    // A same-day re-run: yesterday's run of today's folder is on disk, and is not today's input.
    save("2026-11-16", "ai-agents.md", "an earlier run of today");
    save("2026-11-16", "candidates.json", JSON.stringify([note("stale")]));
    // Last week's article is no source of this week's.
    save("2026-11-10", "ai-weekly.md", "last week's article");
    const today = {
      date: "2026-11-16",
      candidates: [note("today")],
      pages: { "ai-agents": "today's agents" },
    };

    const { days } = loadWeek(today, dir);

    expect(days.map((d) => d.date)).toEqual([
      "2026-11-10",
      "2026-11-11",
      "2026-11-12",
      "2026-11-13",
      "2026-11-14",
      "2026-11-15",
      "2026-11-16",
    ]);
    expect(days[0]).toEqual({
      date: "2026-11-10",
      candidates: [story],
      pages: { "ai-agents": "agents of the 10th" },
    });
    // A day without a run: nothing, not an error.
    expect(days[1]).toEqual({ date: "2026-11-11", candidates: [], pages: {} });
    expect(days[5]?.pages).toEqual({ "ai-data": "data of the 15th" });
    expect(days[6]).toBe(today);
  });

  it("starts the day after `since`, the previous weekly run, after a missed Monday", () => {
    const today = { date: "2026-12-10", candidates: [], pages: {} };
    const { days } = loadWeek(today, dir, "2026-11-30");
    expect(days.map((d) => d.date)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
    ]);
  });

  it("collects the vendor notes of every saved day, oldest first, then today's", () => {
    save("2026-10-02", "candidates.json", JSON.stringify([note("october"), story]));
    save("2026-11-12", "candidates.json", JSON.stringify([note("this-week")]));
    save("2026-11-16", "candidates.json", JSON.stringify([note("stale")]));
    save("2026-11-13", "candidates.json", "{ not json");
    fs.writeFileSync(path.join(dir, "data-state.json"), "{}");

    const { vendorNotes } = loadWeek(
      { date: "2026-11-16", candidates: [note("today"), story], pages: {} },
      dir,
    );

    expect(vendorNotes.map((c) => c.title)).toEqual(["october", "this-week", "today"]);
  });

  it("logs a candidates.json it cannot use, and stays silent about a day without one", () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    save("2026-11-12", "candidates.json", "{ not json");
    save("2026-11-13", "candidates.json", JSON.stringify({ items: [story] }));
    // An entry of another shape (an older or a hand-edited file) is left out; the rest is read.
    save("2026-11-14", "candidates.json", JSON.stringify([story, { title: "No link" }, "text"]));

    const { days } = loadWeek({ date: "2026-11-16", candidates: [], pages: {} }, dir);

    expect(days.map((d) => d.candidates)).toEqual([[], [], [], [], [story], [], []]);
    const lines = logged.mock.calls.map((call) => String(call[0]));
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("[weekly] 2026-11-12/candidates.json");
    expect(lines[1]).toContain("[weekly] 2026-11-13/candidates.json: not a list");
    expect(lines[2]).toContain("[weekly] 2026-11-14/candidates.json: 2 entries of another shape left out");
  });
});

describe("lastTrendsDate", () => {
  it("is the newest day before the run with a Trends page", () => {
    save("2026-11-23", "ai-trends.md", "x");
    save("2026-11-30", "ai-trends.md", "x");
    save("2026-12-08", "ai-agents.md", "no trends");
    // A same-day re-run's earlier page is not the previous run.
    save("2026-12-10", "ai-trends.md", "x");
    expect(lastTrendsDate("2026-12-10", dir)).toBe("2026-11-30");
  });

  it("is undefined without one", () => {
    save("2026-12-08", "ai-agents.md", "x");
    expect(lastTrendsDate("2026-12-10", dir)).toBeUndefined();
    expect(lastTrendsDate("2026-12-10", path.join(dir, "missing"))).toBeUndefined();
  });
});
