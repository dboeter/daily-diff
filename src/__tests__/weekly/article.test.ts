import fs from "node:fs";
import { describe, it, expect } from "vitest";
import { articleIssues, isRevisionOf } from "../../weekly/article.ts";

/** The article of a published page, between its head and its footer. */
const published = (file: string): string =>
  fs
    .readFileSync(new URL(`../../../digests/${file}`, import.meta.url), "utf-8")
    .split("\n---\n")[1]!
    .trim();

const words = (n: number): string => `${Array.from({ length: n }, () => "word").join(" ")}.`;
const article = (perSection: number, sections = 3): string =>
  [
    "The [lede](https://example.com/lede) of 2026-12-21.",
    ...Array.from(
      { length: sections },
      (_, i) => `## Section ${i + 1}\n\n${words(perSection)}\n\n*A reading.*`,
    ),
  ].join("\n\n");

describe("articleIssues", () => {
  it("names the length, the lists and the bold labels of the article of 2026-12-21", () => {
    expect(articleIssues(published("2026-12-21/weekly.md"))).toEqual([
      expect.stringMatching(/^It has 11\d\d words\. Shorten it to at most 1000/),
      expect.stringMatching(/^It has a list/),
      expect.stringMatching(/^It has bold text/),
    ]);
  });

  it("finds nothing in an article that keeps to its format: 2026-12-14, 900 words in five sections of prose", () => {
    expect(articleIssues(published("2026-12-14/weekly.md"))).toEqual([]);
  });

  it("lets a few words too many pass, and counts no word of a link's address", () => {
    expect(articleIssues(article(355))).toEqual([]);
    expect(articleIssues(article(380))).toHaveLength(1);
    const linked = article(300).replaceAll(
      "*A reading.*",
      `*A [reading](https://example.com/${"a-".repeat(200)}).*`,
    );
    expect(articleIssues(linked)).toEqual([]);
  });

  it("names too many sections and a table", () => {
    expect(articleIssues(article(150, 6))).toEqual([
      expect.stringMatching(/^It has 6 sections\. Keep at most 5/),
    ]);
    expect(articleIssues(`${article(250)}\n\n| a | b |`)).toEqual([
      "It has a table. Write what matters of it as sentences.",
    ]);
  });
});

describe("isRevisionOf", () => {
  const draft = article(300).replace(
    "word word",
    "[Trace writes](https://example.com/trace) cost money from 2027-01-05, 14 days later",
  );

  it("accepts a draft that was cut and reworded", () => {
    expect(
      isRevisionOf(draft, draft.replace("cost money", "are charged").replace("word word word ", "")),
    ).toBe(true);
  });

  it.each([
    ["a figure", draft.replace("14 days", "15 days")],
    ["a date", draft.replace("2027-01-05", "2027-01-15")],
    ["a link", draft.replace("https://example.com/trace", "https://example.com/other")],
    ["a heading", draft.replace("## Section 2", "## Another section")],
    ["a remark before it", `Here is the revised article:\n\n${draft}`],
    ["a remark after it", `${draft}\n\nChanges: shortened the second section`],
  ])("refuses %s of its own", (_, revised) => {
    expect(isRevisionOf(draft, revised)).toBe(false);
  });

  // The revision of the replayed 2026-12-28 dropped one to save words, and was accepted.
  it("refuses one that lost a security event the draft tells, and only that", () => {
    const [told, untold] = ["trace", "elsewhere"].map((name) => ({
      title: name,
      url: `https://example.com/${name}`,
    }));
    const cut = draft.replace("[Trace writes](https://example.com/trace)", "Trace writes");
    expect(isRevisionOf(draft, cut)).toBe(true);
    expect(isRevisionOf(draft, cut, [untold!])).toBe(true);
    expect(isRevisionOf(draft, cut, [untold!, told!])).toBe(false);
  });

  it("refuses an answer that lost most of the article", () => {
    expect(isRevisionOf(draft, article(100))).toBe(false);
  });
});
