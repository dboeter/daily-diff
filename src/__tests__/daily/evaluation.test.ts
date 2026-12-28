import { expect, it } from "vitest";
import { evaluateEdition } from "../../daily/evaluation.ts";

it("scores the lead, ignores calendar mentions and catches an unnecessary alert", () => {
  const results = evaluateEdition(
    "2026-12-16",
    "# Lakehouse RT\n\nLakehouse supports lineage.\n\n## Needs attention\n\nGenie Ontology changes name.\n\n## Coming up\n\nMore dates.",
  );
  expect(results.map((r) => r.pass)).toEqual([true, false, false, true]);
  expect(evaluateEdition("2026-12-16", "# Other\n\n## Coming up\n\nGenie Ontology")[2]?.pass).toBe(true);
});

it("does not award an alert check to an archive day with highlights only", () => {
  expect(evaluateEdition("2026-12-11", ["GPT-5"])[0]?.pass).toBeNull();
});

it("flags the duplicated 2026-12-18 TikTok fine paragraph and accepts a merged one", () => {
  const duplicated =
    "# Daily Diff 2026-12-18\n\n## Policy\n\nThe European Commission fined TikTok €1.91 billion for breaching the Digital Services Act over addictive design harming users, especially minors and vulnerable adults. Politico Europe reported that the EU fined TikTok €1.9 billion over addictive design and ordered it to disable infinite scrolling and default video autoplay.";
  const merged =
    "# Daily Diff 2026-12-18\n\n## Policy\n\nThe European Commission fined TikTok €1.91 billion for breaching the Digital Services Act over addictive design harming users, especially minors and vulnerable adults. Politico Europe reported that the Commission also ordered TikTok to disable infinite scrolling and default video autoplay.";
  expect(evaluateEdition("2026-12-18", duplicated).map((r) => r.pass)).toEqual([true, true, false, false]);
  expect(evaluateEdition("2026-12-18", merged).map((r) => r.pass)).toEqual([true, true, true, true]);
});

it("flags a maker's page credited to the forum, not a post on the forum itself", () => {
  const post = "A Hacker News item describes querying local Git history with DuckDB SQL.";
  const page = "A Hacker News item describes Thinking Machines' new Inkling Interaction model.";
  const passes = (...paragraphs: string[]) =>
    evaluateEdition("2026-12-27", ["# Today", ...paragraphs].join("\n\n"))[0]?.pass;
  expect(passes(post, "Thinking Machines says its new model is full-duplex.")).toBe(true);
  expect(passes(post, page)).toBe(false);
});

it.each([
  ["A Hacker News report says Anthropic describes Claude Opus 5.6 and Sonnet 5.6.", false],
  ["A Hacker News item with 1.2k points covers Opus 5.6.", false],
  ["Anthropic's Claude Opus 5.6, reported on Hacker News, is out.", false],
  ["A Hacker News story criticises Anthropic's rate limits.", true],
  ["A Hacker News story is about rate limits. Anthropic launched Opus 5.6.", true],
])("looks for the credited story within one sentence: %s", (text, expected) => {
  expect(evaluateEdition("2026-12-25", `# Today\n\n${text}`)[0]?.pass).toBe(expected);
});
