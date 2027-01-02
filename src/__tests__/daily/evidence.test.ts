import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { recentCoverage } from "../../daily/edition.ts";
import { discussedIn, evidenceFindings } from "../../daily/evidence.ts";

const entry = (id: number, over: Record<string, unknown> = {}) => ({
  id,
  page: "data-platforms",
  section: "data",
  place: "Databricks",
  title: `Change ${id}`,
  text: "Something changed.",
  url: `https://example.com/${id}`,
  coverage: "",
  source: "Databricks",
  date: "2027-01-02",
  basis: "official notice",
  attention: false,
  covered: false,
  rendered: true,
  ...over,
});
const story = (ids: number[], over: Record<string, unknown> = {}) => ({
  role: "story",
  section: "data",
  text: "Something changed.",
  ids,
  ...over,
});

function findings(
  edition: { stories?: unknown[]; calendar?: unknown[]; entries?: unknown[] },
  day: Partial<Parameters<typeof evidenceFindings>[1]> = {},
) {
  const raw = { stories: [], calendar: [], entries: [], ...edition };
  return evidenceFindings(raw, { markdown: "", comingUp: [], earlier: [], ...day })?.map((f) => f.category);
}

describe("evidenceFindings", () => {
  it("names a story that rests on an open issue, and not one with a notice beside it", () => {
    const issue = entry(1, { basis: "user's open issue" });
    expect(findings({ stories: [story([1])], entries: [issue] })).toEqual(["unsupported claim"]);
    expect(findings({ stories: [story([1, 2])], entries: [issue, entry(2)] })).toEqual([]);
    const dropped = story([1], { dropped_reason: "too_long" });
    expect(findings({ stories: [dropped], entries: [issue] })).toEqual([]);
  });

  it("names a limit that an alert or the calendar leaves out", () => {
    const text = "Rename the key. Accounts on the free tier need no change.";
    const entries = [entry(1, { attention: true, text })];
    expect(findings({ stories: [story([1], { text: "Rename the key." })], entries })).toEqual([
      "lost exception",
    ]);
    const added = story([1], {
      text: "Rename the key.",
      limits: ["Accounts on the free tier need no change"],
    });
    expect(findings({ stories: [added], entries })).toEqual([]);

    const item = { title: "Key", link: "https://example.com/key", action: "Rename the key" };
    const comingUp = [{ title: "Key", link: "https://example.com/key", action: text }];
    expect(findings({ calendar: [item] }, { comingUp })).toEqual(["lost exception"]);
    expect(findings({ calendar: [{ title: item.title, link: item.link }] }, { comingUp })).toEqual([]);
  });

  it("names a link told twice, except a due action told again on purpose", () => {
    const earlier = ["2027-01-01\n# Yesterday\n\n[Change 1](https://example.com/1)."];
    expect(findings({ stories: [story([1])], entries: [entry(1)] }, { earlier })).toEqual(["duplicate"]);
    const reminder = entry(1, { reminder: true });
    expect(findings({ stories: [story([1])], entries: [reminder] }, { earlier })).toEqual([]);
    const same = entry(2, { url: "https://example.com/1" });
    expect(findings({ stories: [story([1]), story([2])], entries: [entry(1), same] })).toEqual(["duplicate"]);
  });

  it("names an action the edition leaves out, unless its banner or calendar links it", () => {
    const entries = [entry(1, { attention: true, rendered: false })];
    expect(findings({ entries })).toEqual(["missed change"]);
    expect(findings({ entries }, { markdown: "> 🚨 [Alert](https://example.com/1)" })).toEqual([]);
  });

  it("gives a generated draft the week's stories the published one had", () => {
    const raw: unknown = JSON.parse(fs.readFileSync("digests/2026-12-30/daily.json", "utf8"));
    expect(discussedIn(raw).map((s) => s.title)).toContain("Time to DeClaude");
    expect(discussedIn(null)).toEqual([]);
  });

  it("says nothing about a file that is no edition", () => {
    expect(evidenceFindings(null, { markdown: "", comingUp: [], earlier: [] })).toBeNull();
    expect(evidenceFindings({ stories: [] }, { markdown: "", comingUp: [], earlier: [] })).toBeNull();
  });

  // The mistakes of these days, found without a phrase from any of them.
  it.each([
    ["2026-12-29", "missed change", /Snowflake drivers/],
    ["2026-12-29", "lost exception", /issued before February 25, 2026/],
    ["2026-12-30", "unsupported claim", /DeClaude/],
    ["2027-01-01", "unsupported claim", /stealing researchers/],
    ["2027-01-01", "lost exception", /ai_parse_document/],
  ])("finds the %s mistake: %s", (date, category, text) => {
    const read = (name: string) => fs.readFileSync(path.join("digests", date, name), "utf8");
    const found = evidenceFindings(JSON.parse(read("daily.json")), {
      markdown: read("daily.md"),
      comingUp: JSON.parse(read("coming-up.json")) as Record<string, unknown>[],
      earlier: recentCoverage(date),
    });
    expect(found?.some((f) => f.category === category && text.test(f.text))).toBe(true);
  });
});
