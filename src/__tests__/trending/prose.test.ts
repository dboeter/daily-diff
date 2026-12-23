import { describe, it, expect } from "vitest";
import { continuesSignal, sameShape, trendsProseIssues } from "../../trending/prose.ts";

const prose = (highlights: string, signals: string) =>
  `## Highlights\n\n${highlights}\n\n<!-- tables -->\n\n## Signals\n\n${signals}\n`;

describe("trendsProseIssues", () => {
  it("finds the table narration of the 2026-12-21 page", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose.",
        "Across the 5 agent category tables (34 rows), [b](https://b) (row 1) gained most. This suggests demand.",
      ),
    );
    expect(issues).toEqual([
      expect.stringContaining("Table narration"),
      expect.stringContaining("Signals paragraph without a headline"),
    ]);
  });

  it("finds a figure told in both sections, and ignores digits in names and links", () => {
    const signal = (figure: string) =>
      `**[x/v4.1-20261214](https://o/v4.1-20261214) grew.** It had ${figure}. This looks like a jump.`;
    const highlight = "- [x/v4.1-20261214](https://o/v4.1-20261214) had 110.12T tokens.";
    expect(trendsProseIssues(prose(highlight, signal("110.12T tokens")))).toEqual([
      "In Highlights and in Signals: 110.12T",
    ]);
    expect(trendsProseIssues(prose(highlight, signal("50.66T tokens")))).toEqual([]);
  });

  it("finds the repeats of the 2026-12-21 page, whatever the sign", () => {
    const issues = trendsProseIssues(
      prose(
        "- [u/catalog](https://u) gained 722 stars (20%) in 7 days to reach 4,328.",
        "**[u/catalog](https://u) leads.** It is at 4,328 (+722, +20%). This looks like a jump.",
      ),
    );
    expect(issues).toEqual(["In Highlights and in Signals: 4,328, 722, 20%"]);
  });

  it("takes no window, name or version for a figure", () => {
    const text = "[a](https://a) rose over 30 days, with GLM 5.3, v4.1 and Qwen4-35B-A3B at 12.5";
    expect(trendsProseIssues(prose(`- ${text}.`, `**${text}.** This looks like a rise.`))).toEqual([]);
  });

  it.each([
    "ranks #1 in the table",
    "across the 5 tables",
    "34 rows",
    // 2026-12-14, regenerated: "The tools this page follows on OpenRouter are not rising together".
    "leads the tools this page follows",
    "has no figure, which the page does not show",
  ])("finds the narration %j", (words) => {
    expect(trendsProseIssues(prose(`- [a](https://a) ${words}.`, ""))).toEqual([
      expect.stringContaining("Table narration"),
    ]);
  });

  it("takes no date for a figure", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose in the 7 days to 2026-12-21, or 21 December.",
        "**[b](https://b) fell by 2026-12-21.** It was 21 December.",
      ),
    );
    expect(issues).toEqual([]);
  });

  it("finds a headline that sounds unsure, and a second unsure sentence (2026-12-21)", () => {
    const issues = (signal: string) => trendsProseIssues(prose("- [a](https://a) rose.", signal));
    expect(issues("**[b](https://b) appears to have added volume.** It rose.")).toEqual([
      expect.stringContaining('Unsure headline ("appears to")'),
    ]);
    expect(issues("**[b](https://b) rose.** That may be new use. It probably is. Test it.")).toEqual([
      expect.stringContaining("2 unsure sentences in a Signal"),
    ]);
    expect(issues("**[b](https://b) rose.** That may be new use, and probably is. Test it.")).toEqual([]);
    expect(issues("**[b](https://b) rose.** It seemed new. It looked like a switch.")).toHaveLength(1);
    expect(issues("**[b](https://b) rose on 3 May.** It could not hold. On 5 May it fell.")).toEqual([]);
  });

  it("finds a list in a Signal, which cuts its argument in pieces", () => {
    const signals = "**[b](https://b) fell.** Others too:\n- [c](https://c) fell.";
    expect(trendsProseIssues(prose("- [a](https://a) rose.", signals))).toEqual([
      "List in Signals: - [c](https://c) fell.",
    ]);
  });

  it("finds a numbered list in a Signal, and takes no date or figure at a line's start for one", () => {
    const signals = (line: string) =>
      prose("- [a](https://a) rose.", `**[b](https://b) fell.** Others:\n${line}`);
    expect(trendsProseIssues(signals("1. [c](https://c) fell."))).toEqual([
      "List in Signals: 1. [c](https://c) fell.",
    ]);
    expect(trendsProseIssues(signals("2026-12-21 was quiet, at 3.5T."))).toEqual([]);
  });

  it("finds a QUIET fact told in two paragraphs, and allows one for each fact (2026-12-14)", () => {
    const text = prose("- [a](https://a) rose.", "Little moved in data tools.\n\nLittle moved in Streaming.");
    const fact = "- QUIET: Data tools: the median grew.";
    expect(trendsProseIssues(text, fact)).toEqual(["2 paragraphs on quiet parts for 1 QUIET fact(s)"]);
    expect(trendsProseIssues(text, `${fact}\n- QUIET: Agents: no gain.`)).toEqual([]);
  });

  it("finds a second quiet paragraph whatever its opening words, and any other without a headline", () => {
    const issues = (more: string) =>
      trendsProseIssues(
        prose(
          "- [a](https://a) rose.",
          `**[b](https://b) fell.** It lost users.\n\nLittle moved in data tools.${more}`,
        ),
        "- QUIET: Data tools: the median grew.",
      );
    expect(issues("")).toEqual([]);
    expect(issues("\n\nStreaming was quiet too.")).toEqual([
      "Signals paragraph without a headline: Streaming was quiet too.",
    ]);
    expect(issues("\n\n- [c](https://c) fell.")).toEqual(["List in Signals: - [c](https://c) fell."]);
  });

  it("finds italics, and takes neither bold text nor a list marker nor a name for them", () => {
    const text = "**[b](https://b) fell.** It lost 23% of snake_case_name.";
    expect(trendsProseIssues(prose("* [a](https://a) rose.\n* [c](https://c) fell.", text))).toEqual([]);
    expect(trendsProseIssues(prose("- [a](https://a) rose.", `${text} *This suggests a dip.*`))).toEqual([
      "Italics: *This suggests a dip.*",
    ]);
    expect(trendsProseIssues(prose("- [a](https://a) _rose_.", text))).toEqual(["Italics: _rose_"]);
  });
});

describe("sameShape", () => {
  const signal = "**[b](https://b) took most.** So it did.";
  const quiet = "Little moved in data tools: [c](https://c) led.";
  const draft = prose("- [a](https://a) rose.\n- [d](https://d) fell.", `${signal}\n\n${quiet}`);
  const same = (checked: string, from = draft) => sameShape(from, checked, "| [e](https://e) |");

  it("takes other words, a link of the page, a list made prose and two quiet paragraphs made one", () => {
    expect(same(draft)).toBe(true);
    expect(same(draft.replace("took most", "probably took some"))).toBe(true);
    expect(same(draft.replace("So it did.", "[e](https://e) did."))).toBe(true);
    const listed = draft.replace("So it did.", "Others:\n\n- x fell.");
    expect(same(draft, listed)).toBe(true);
    expect(same(draft, `${draft}\nLittle moved in Streaming.\n`)).toBe(true);
  });

  it("takes a sentence cut from a Signal with its link, and refuses a Signal cut to its headline", () => {
    const facts = "It rose from 1T to 2T while the total of all models stayed level. Test it next.";
    const long = draft.replace("So it did.", `${facts} [e](https://e) probably lost users.`);
    expect(same(draft.replace("So it did.", facts), long)).toBe(true);
    expect(same(draft.replace(" So it did.", ""), long)).toBe(false);
    // Other long stories do not make up for it.
    const second = `\n\n**[f](https://f) fell.** ${facts} ${facts} ${facts}`;
    const two = (text: string) => text.replace(`\n\n${quiet}`, `${second}\n\n${quiet}`);
    expect(same(two(long), two(long))).toBe(true);
    expect(same(two(draft.replace(" So it did.", "")), two(long))).toBe(false);
    // The item is still named, without its link.
    expect(same(long.replace("[e](https://e)", "e"), long)).toBe(false);
  });

  it.each([
    ["a code fence", `\`\`\`markdown\n${draft}\`\`\``],
    ["a preface", `Here is the corrected prose:\n\n${draft}`],
    ["a closing remark", `${draft}\nCorrections made: I changed one word.`],
    ["no Signals", draft.split("**[b]")[0]!],
    ["a Signal less", draft.replace(`${signal}\n\n`, "")],
    ["a Highlight less", draft.replace("\n- [d](https://d) fell.", "")],
    ["a Signal without a link", draft.replace("[b](https://b)", "b")],
    ["a Highlight's link lost", draft.replace("[d](https://d)", "d")],
    ["a cut end", draft.trimEnd().slice(0, -5)],
    ["a link from outside the page", draft.replace("So it did.", "[z](https://z) did.")],
    ["the marker in backticks", draft.replace("<!-- tables -->", "`<!-- tables -->`")],
    ["deeper headings", draft.replace(/^## /gm, "### ")],
  ])("refuses an answer with %s", (_, checked) => {
    expect(same(checked)).toBe(false);
  });
});

describe("continuesSignal", () => {
  it("keeps a second paragraph with the quiet part, and starts a new Signal at bold text", () => {
    expect(continuesSignal("Little moved in data tools.", "That suggests a steady week.")).toBe(true);
    expect(continuesSignal("Little moved in data tools.", "**[b](https://b) fell.**")).toBe(false);
  });
});
