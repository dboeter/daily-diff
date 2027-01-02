import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  toRfc822,
  escapeXml,
  escapeFormatChars,
  selectFeedItems,
  absoluteUrl,
  buildLlmsTxt,
  dailyFeedItem,
  readDateEntries,
  FEED_DESCRIPTION,
} from "../../cli/manifest.ts";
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

describe("escapeFormatChars", () => {
  it("writes an invisible format character as a character reference, which a reader decodes", () => {
    // The technologist emoji is two emoji joined by U+200D; an archived Trends heading has it.
    expect(escapeFormatChars("<h3>🧑\u200d💻 Coding</h3>")).toBe("<h3>🧑&#x200D;💻 Coding</h3>");
    expect(escapeFormatChars("a\u202eb\ufeffc")).toBe("a&#x202E;b&#xFEFF;c");
    expect(escapeFormatChars("plain — text ✓")).toBe("plain — text ✓");
  });
});

describe("selectFeedItems", () => {
  const entries = [
    { date: "2026-10-22", reports: ["ai-agents", "data-platforms"] },
    { date: "2026-10-21", reports: ["ai-agents", "policy", "data-platforms"] },
  ];

  it("takes every report, newest day first, for the all-pages feed", () => {
    expect(selectFeedItems(entries)).toEqual([
      { date: "2026-10-22", report: "ai-agents" },
      { date: "2026-10-22", report: "data-platforms" },
      { date: "2026-10-21", report: "ai-agents" },
      { date: "2026-10-21", report: "policy" },
      { date: "2026-10-21", report: "data-platforms" },
    ]);
  });

  it("takes only the given report for its own feed", () => {
    expect(selectFeedItems(entries, "data-platforms")).toEqual([
      { date: "2026-10-22", report: "data-platforms" },
      { date: "2026-10-21", report: "data-platforms" },
    ]);
  });

  it("takes a renamed page's days under its old id into its feed", () => {
    const renamed = [
      { date: "2026-12-13", reports: ["data-platforms", "policy"] },
      { date: "2026-12-12", reports: ["ai-data", "ai-policy"] },
    ];
    expect(selectFeedItems(renamed, "data-platforms")).toEqual([
      { date: "2026-12-13", report: "data-platforms" },
      { date: "2026-12-12", report: "ai-data" },
    ]);
  });

  it("caps a feed at 30 items", () => {
    const days = Array.from({ length: 40 }, (_, i) => ({
      date: `2026-09-${i}`,
      reports: ["data-platforms"],
    }));
    expect(selectFeedItems(days, "data-platforms")).toHaveLength(30);
  });
});

describe("selectFeedItems with a daily edition", () => {
  const entries = [
    {
      date: "2026-12-21",
      reports: ["data-platforms", "ai-agents", "weekly", "trends"],
      daily: true as const,
    },
    { date: "2026-12-15", reports: ["data-platforms", "policy"] },
  ];

  it("shows the day as one edition and its weekly reports, and a day without one as before", () => {
    expect(selectFeedItems(entries)).toEqual([
      { date: "2026-12-21", report: "daily" },
      { date: "2026-12-21", report: "weekly" },
      { date: "2026-12-21", report: "trends" },
      { date: "2026-12-15", report: "data-platforms" },
      { date: "2026-12-15", report: "policy" },
    ]);
  });

  it("keeps the edition out of a report's own feed", () => {
    expect(selectFeedItems(entries, "data-platforms")).toEqual([
      { date: "2026-12-21", report: "data-platforms" },
      { date: "2026-12-15", report: "data-platforms" },
    ]);
  });
});

describe("readDateEntries", () => {
  it("marks only a day whose edition has text, and never lists it as a report", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "manifest-"));
    try {
      const write = (date: string, file: string, text: string) => {
        fs.mkdirSync(path.join(dir, date), { recursive: true });
        fs.writeFileSync(path.join(dir, date, file), text);
      };
      for (const date of ["2026-12-15", "2026-12-16", "2026-12-17"]) write(date, "policy.md", "# P");
      write("2026-12-16", "daily.md", "# Only a title\n");
      write("2026-12-17", "daily.md", "> 🚨 Alert\n\n# Edition\n\nText.");
      expect(readDateEntries(dir)).toEqual([
        { date: "2026-12-17", reports: ["policy"], daily: true },
        { date: "2026-12-16", reports: ["policy"] },
        { date: "2026-12-15", reports: ["policy"] },
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("dailyFeedItem", () => {
  const SITE = "https://dboeter.github.io/daily-diff";

  it("takes its title from the H1, links the day's overview and makes links absolute", () => {
    const item = dailyFeedItem(
      "2026-12-16",
      "# Spark & *friends*\n\nSee [the page](#2026-12-16/policy) and [a source](https://x.example/a?b=1&c=2).\n\n## Data\n\nMore ]]> text.",
    );
    expect(item.title).toBe("Spark &amp; friends");
    expect(item.link).toBe(`${SITE}/#2026-12-16`);
    expect(item.fullHtml).toContain(`<a href="${SITE}/#2026-12-16/policy">the page</a>`);
    expect(item.fullHtml).toContain('<a href="https://x.example/a?b=1&c=2">a source</a>');
    expect(item.fullHtml).toContain("<h2>Data</h2>");
    expect(item.fullHtml).not.toContain("<h1>");
    expect(item.summary).toMatch(/^See the page and a source\./);
  });

  it("keeps named HTML entities from breaking the XML title", () => {
    expect(dailyFeedItem("2026-12-16", "# Data &nbsp; AI\n\nText.").title).toBe("Data &amp;nbsp; AI");
  });

  it("is titled by its date without an H1", () => {
    expect(dailyFeedItem("2026-12-16", "Text.").title).toBe("Daily Diff 2026-12-16");
  });
});

describe("absoluteUrl", () => {
  it("resolves a link on the site and refuses other schemes", () => {
    expect(absoluteUrl("#2026-12-16", "https://s.example/dd")).toBe("https://s.example/dd/#2026-12-16");
    expect(absoluteUrl("https://x.example/", "https://s.example/dd")).toBe("https://x.example/");
    expect(absoluteUrl("javascript:alert(1)", "https://s.example/dd")).toBeNull();
    expect(absoluteUrl("https://", "https://s.example/dd")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// buildLlmsTxt
// ---------------------------------------------------------------------------

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt();

  it("opens with the site's name and a one-line summary, as llmstxt.org asks", () => {
    expect(text).toMatch(/^# Daily Diff\n\n> \S/);
  });

  // The front door says data & AI, data first (M-26).
  it("sums up the digest as data & AI, the data half first", () => {
    const summary = text.split("\n")[2]!;
    expect(summary).toContain("data & AI");
    expect(summary.indexOf("data platforms")).toBeLessThan(summary.indexOf("AI agents"));
    expect(FEED_DESCRIPTION).toContain("data & AI");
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

  // llmstxt.org's file lists are Markdown links; scripts/build-site.sh copies the newest day's files there.
  it("links the newest day's JSON files", () => {
    for (const file of ["highlights.json", "talked-about.json", "coming-up.json"]) {
      expect(text).toContain(`[${file}](https://dboeter.github.io/daily-diff/latest/${file})`);
    }
  });

  it("is the committed site/llms.txt", () => {
    expect(fs.readFileSync("site/llms.txt", "utf8")).toBe(text);
  });

  it("links no archive-only report", () => {
    expect(text).not.toContain("ai-hn");
  });
});
