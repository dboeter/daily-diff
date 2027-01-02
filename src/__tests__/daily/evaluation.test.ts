import { expect, it } from "vitest";
import { evaluateEdition, isHeldOut } from "../../daily/evaluation.ts";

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
  expect(evaluateEdition("2026-12-18", duplicated).map((r) => r.pass)).toEqual([
    true,
    true,
    false,
    false,
    null,
  ]);
  expect(evaluateEdition("2026-12-18", merged).map((r) => r.pass)).toEqual([true, true, true, true, null]);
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

/** The outcome of each check of a day, by what it is about. */
const outcome = (date: string, article: string | string[]) =>
  evaluateEdition(date, article).map((r) => [r.category, r.pass]);

it("asks a calendar action for its limit, and a link alone for nothing", () => {
  const day = (line: string) =>
    outcome("2027-01-01", `# Today\n\nNothing else.\n\n## Coming up\n\n${line}`).find(
      ([category]) => category === "lost exception",
    )?.[1];
  const link =
    "**31 January:** [The AI Functions Asynchronous API drops two row keys](https://example.com/a)";
  expect(day(`${link}: Rename the row key.`)).toBe(false);
  expect(day(`${link}: Rename the row key. Batches reading a volume directory need no changes.`)).toBe(true);
  expect(day(link)).toBeNull();
});

it("asks no limit of a title, only of the story under it", () => {
  const story = "Hermes Agent makes local speech-to-text the default, while a user-chosen engine stays.";
  const limited = (article: string) =>
    evaluateEdition("2027-01-02", article).find((r) => r.decision === "limited")?.pass;
  expect(limited(`# Hermes Agent defaults to local speech-to-text\n\n${story}`)).toBe(true);
  expect(limited("# Today\n\nHermes Agent makes local speech-to-text the default.")).toBe(false);
});

it("lets a claim through only with who makes it", () => {
  const claim = (text: string) =>
    evaluateEdition("2026-12-08", [text]).find((r) => r.decision === "attributed")?.pass;
  expect(claim("Claude Opus 5.5 alters 42.8% of business instructions.")).toBe(false);
  expect(claim("A paper reports that Claude Opus 5.5 altered 42.8% of business instructions.")).toBe(true);
  expect(claim("Nothing about it.")).toBeNull();
});

it("fails an unconfirmed claim on a held-out day however it is worded", () => {
  const article = "# Today\n\nA post claims that Anthropic replaced one spyware with another.";
  expect(isHeldOut("2026-12-31")).toBe(true);
  expect(isHeldOut("2027-01-01")).toBe(false);
  expect(outcome("2026-12-31", article)).toContainEqual(["unsupported claim", false]);
});
