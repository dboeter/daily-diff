import { describe, it, expect } from "vitest";
import { toRfc822, escapeXml, selectFeedItems, latestDates, buildLlmsTxt } from "../../cli/manifest.ts";
import { LIVE_REPORT_IDS } from "../../core/strings.ts";

// ---------------------------------------------------------------------------
// toRfc822
// ---------------------------------------------------------------------------

describe("toRfc822", () => {
  it("formats a known date correctly", () => {
    // 2026-03-09 is a Monday
    const date = new Date(Date.UTC(2026, 2, 9, 14, 30, 0));
    const result = toRfc822(date);
    expect(result).toBe("Mon, 09 Mar 2026 14:30:00 +0000");
  });

  it("pads single-digit day and hours", () => {
    const date = new Date(Date.UTC(2026, 0, 5, 3, 7, 9));
    const result = toRfc822(date);
    expect(result).toBe("Mon, 05 Jan 2026 03:07:09 +0000");
  });

  it("handles midnight correctly", () => {
    const date = new Date(Date.UTC(2026, 5, 15, 0, 0, 0));
    const result = toRfc822(date);
    expect(result).toContain("00:00:00 +0000");
  });

  it("handles end of year", () => {
    const date = new Date(Date.UTC(2026, 11, 31, 23, 59, 59));
    const result = toRfc822(date);
    expect(result).toContain("Dec 2026");
    expect(result).toContain("23:59:59");
  });
});

// ---------------------------------------------------------------------------
// escapeXml
// ---------------------------------------------------------------------------

describe("escapeXml", () => {
  it("escapes ampersand", () => {
    expect(escapeXml("A & B")).toBe("A &amp; B");
  });

  it("escapes angle brackets", () => {
    expect(escapeXml("<tag>")).toBe("&lt;tag&gt;");
  });

  it("escapes double quotes", () => {
    expect(escapeXml('say "hello"')).toBe("say &quot;hello&quot;");
  });

  it("handles multiple escapes in one string", () => {
    expect(escapeXml('A & B < C > D "E"')).toBe("A &amp; B &lt; C &gt; D &quot;E&quot;");
  });

  it("returns unchanged string if no special chars", () => {
    expect(escapeXml("plain text")).toBe("plain text");
  });

  it("handles empty string", () => {
    expect(escapeXml("")).toBe("");
  });
});

// ---------------------------------------------------------------------------
// selectFeedItems
// ---------------------------------------------------------------------------

describe("selectFeedItems", () => {
  const entries = [
    { date: "2026-10-22", reports: ["ai-agents", "ai-data"] },
    { date: "2026-10-21", reports: ["ai-agents", "ai-policy", "ai-data"] },
  ];

  it("takes every report, newest day first, for the all-pages feed", () => {
    expect(selectFeedItems(entries)).toEqual([
      { date: "2026-10-22", report: "ai-agents" },
      { date: "2026-10-22", report: "ai-data" },
      { date: "2026-10-21", report: "ai-agents" },
      { date: "2026-10-21", report: "ai-policy" },
      { date: "2026-10-21", report: "ai-data" },
    ]);
  });

  it("takes only the given report for its own feed", () => {
    expect(selectFeedItems(entries, "ai-data")).toEqual([
      { date: "2026-10-22", report: "ai-data" },
      { date: "2026-10-21", report: "ai-data" },
    ]);
  });

  it("caps a feed at 30 items", () => {
    const days = Array.from({ length: 40 }, (_, i) => ({ date: `2026-09-${i}`, reports: ["ai-data"] }));
    expect(selectFeedItems(days, "ai-data")).toHaveLength(30);
  });
});

// ---------------------------------------------------------------------------
// latestDates / buildLlmsTxt
// ---------------------------------------------------------------------------

describe("latestDates", () => {
  it("gives each live report its newest day, and no archive-only report", () => {
    const entries = [
      { date: "2026-11-27", reports: ["ai-agents", "ai-data"] },
      { date: "2026-11-26", reports: ["ai-agents", "ai-policy"] },
      { date: "2026-11-23", reports: ["ai-weekly", "ai-trends", "ai-agents"] },
      { date: "2026-10-20", reports: ["ai-hn"] },
    ];
    expect(latestDates(entries)).toEqual({
      "ai-agents": "2026-11-27",
      "ai-data": "2026-11-27",
      "ai-policy": "2026-11-26",
      "ai-weekly": "2026-11-23",
      "ai-trends": "2026-11-23",
    });
  });
});

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt();

  it("opens with the site's name and a one-line summary, as llmstxt.org asks", () => {
    expect(text).toMatch(/^# Daily Diff\n\n> \S/);
  });

  it("links every live report's latest page and feed", () => {
    for (const id of LIVE_REPORT_IDS) {
      expect(text).toContain(`https://dboeter.github.io/daily-diff/latest/${id}.md`);
      expect(text).toContain(`https://dboeter.github.io/daily-diff/feeds/${id}.xml`);
    }
  });

  it("names the archive's path, the manifest and the MCP server", () => {
    expect(text).toContain("https://dboeter.github.io/daily-diff/digests/YYYY-MM-DD/<id>.md");
    expect(text).toContain("https://dboeter.github.io/daily-diff/manifest.json");
    expect(text).toContain("https://daily-diff-mcp.dboeter.workers.dev");
  });

  it("links no archive-only report", () => {
    expect(text).not.toContain("ai-hn");
  });
});
