import { describe, it, expect } from "vitest";
import { trendsProseIssues } from "../../trending/prose.ts";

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
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("Table narration");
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

  it.each(["ranks #1 in the table", "across the 5 tables", "34 rows"])("finds the narration %j", (words) => {
    expect(trendsProseIssues(prose(`- [a](https://a) ${words}.`, ""))).toEqual([
      expect.stringContaining("Table narration"),
    ]);
  });

  it("takes no date for a figure", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose in the 7 days to 2026-12-21.",
        "**[b](https://b) fell by 2026-12-21.** This looks like a dip.",
      ),
    );
    expect(issues).toEqual([]);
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

  it("finds italics, and takes neither bold text nor a list marker nor a name for them", () => {
    const text = "**[b](https://b) fell.** It lost 23% of snake_case_name.";
    expect(trendsProseIssues(prose("* [a](https://a) rose.\n* [c](https://c) fell.", text))).toEqual([]);
    expect(trendsProseIssues(prose("- [a](https://a) rose.", `${text} *This suggests a dip.*`))).toEqual([
      "Italics: *This suggests a dip.*",
    ]);
    expect(trendsProseIssues(prose("- [a](https://a) _rose_.", text))).toEqual(["Italics: _rose_"]);
  });
});
