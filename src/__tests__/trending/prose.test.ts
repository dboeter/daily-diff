import { describe, it, expect } from "vitest";
import { trendsProseIssues } from "../../trending/prose.ts";

const prose = (highlights: string, signals: string) =>
  `## Highlights\n\n${highlights}\n\n<!-- tables -->\n\n## Signals\n\n${signals}\n`;

describe("trendsProseIssues", () => {
  it("finds the table narration of the 2026-12-21 page", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose.",
        "Across the 5 agent category tables (34 rows), [b](https://b) (row 1) gained most. *This suggests demand.*",
      ),
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("Table narration");
  });

  it("finds a figure told in both sections, and ignores digits in names and links", () => {
    const signal = (figure: string) =>
      `**[x/v4.1-20261214](https://o/v4.1-20261214) grew.** It had ${figure}. *This looks like a jump.*`;
    const highlight = "- [x/v4.1-20261214](https://o/v4.1-20261214) had 110.12T tokens.";
    expect(trendsProseIssues(prose(highlight, signal("110.12T tokens")))).toEqual([
      "In Highlights and in Signals: 110.12T",
    ]);
    expect(trendsProseIssues(prose(highlight, signal("50.66T tokens")))).toEqual([]);
  });

  it("takes no date for a figure", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose in the 7 days to 2026-12-21.",
        "**[b](https://b) fell by 2026-12-21.** *This looks like a dip.*",
      ),
    );
    expect(issues).toEqual([]);
  });

  it("asks each Signal for a reading in italics, except the sentence on a quiet part and code's own line", () => {
    const issues = trendsProseIssues(
      prose(
        "- [a](https://a) rose.",
        "**[b](https://b) fell.** It lost 23%.\n\nAlso in the digest: [B 2](https://b/2), released 2026-12-15.\n\nLittle moved in streaming tools.",
      ),
    );
    expect(issues).toEqual([expect.stringContaining("Signal without a reading in italics: **[b]")]);
  });
});
