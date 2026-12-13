import { describe, it, expect } from "vitest";
import {
  OVERVIEW,
  POLICY_REPORT,
  REPORT_META,
  REPORTS,
  SPOTTED,
  LIVE_REPORT_IDS,
  REPORT_LABELS,
  WEEKLY_REPORT_IDS,
  OLD_REPORT_IDS,
  currentReportId,
  reportFileIds,
  reportHeading,
  reportIssueTitle,
} from "../../core/strings.ts";

// ---------------------------------------------------------------------------
// One name per report
// ---------------------------------------------------------------------------

describe("report names", () => {
  it("derives the H1, the issue title and the label from the one name", () => {
    for (const id of LIVE_REPORT_IDS) {
      const { emoji, name } = REPORTS[id];
      expect(reportHeading(id, "2026-03-12")).toBe(`# ${name} 2026-03-12`);
      expect(reportIssueTitle(id, "2026-03-12")).toBe(`${emoji} ${name} 2026-03-12`);
      expect(REPORT_LABELS[id]).toBe(name);
    }
  });

  it("keeps cadence words out of the names: the archive holds daily and weekly editions", () => {
    // Weekly Diff is the article's own name, on a page with no daily edition.
    for (const id of LIVE_REPORT_IDS.filter((id) => id !== "weekly"))
      expect(REPORTS[id].name).not.toMatch(/daily|weekly|today/i);
  });

  it("reads the data half first, then the AI half, then the shared weekly pages", () => {
    expect(LIVE_REPORT_IDS).toEqual([
      "data-platforms",
      "data-stack",
      "ai-agents",
      "ai-models",
      "policy",
      "weekly",
      "trends",
    ]);
  });

  it("gives every report its own square, none the Overview's", () => {
    const marks = [OVERVIEW.emoji, ...LIVE_REPORT_IDS.map((id) => REPORTS[id].emoji)];
    expect(new Set(marks).size).toBe(marks.length);
  });
});

// ---------------------------------------------------------------------------
// Dynamic content functions
// ---------------------------------------------------------------------------

describe("dynamic content helpers", () => {
  it("REPORT_META.line ends with the generation timestamp", () => {
    expect(REPORT_META.line(["Items: 2"], "12:00")).toBe("> Items: 2 | Generated: 12:00 UTC");
  });
});

describe("POLICY_REPORT.newItems", () => {
  it("pluralizes the count", () => {
    expect(POLICY_REPORT.newItems(1)).toBe("1 new item");
    expect(POLICY_REPORT.newItems(2)).toBe("2 new items");
  });
});

// ---------------------------------------------------------------------------
// REPORT_LABELS
// ---------------------------------------------------------------------------

describe("REPORT_LABELS", () => {
  it("keeps the retired reports for archived days", () => {
    for (const id of ["ai-cli", "ai-ph", "ai-monthly", "ai-trending", "ai-hf", "ai-arxiv"])
      expect(REPORT_LABELS[id]).toBeTruthy();
  });
});

describe("the page-id rename of 2026-12-13", () => {
  it("gives an old id its page's id now, and any other id itself", () => {
    expect(currentReportId("ai-data")).toBe("data-platforms");
    expect(currentReportId("ai-policy")).toBe("policy");
    expect(currentReportId("ai-trends")).toBe("trends");
    expect(currentReportId("ai-weekly")).toBe("weekly");
    expect(currentReportId("ai-agents")).toBe("ai-agents");
    expect(currentReportId("data-stack")).toBe("data-stack");
    expect(currentReportId("ai-hn")).toBe("ai-hn");
    // Not an own property: an id is never looked up on the object's prototype.
    expect(currentReportId("toString")).toBe("toString");
  });

  it("renames four live pages and keeps the other three", () => {
    expect(Object.values(OLD_REPORT_IDS).sort()).toEqual(["data-platforms", "policy", "trends", "weekly"]);
    for (const id of Object.values(OLD_REPORT_IDS)) expect(LIVE_REPORT_IDS).toContain(id);
    for (const old of Object.keys(OLD_REPORT_IDS)) expect(LIVE_REPORT_IDS).not.toContain(old);
    expect(LIVE_REPORT_IDS).toEqual(expect.arrayContaining(["ai-agents", "ai-models", "data-stack"]));
  });

  it("lists a page's file names, its id first", () => {
    expect(reportFileIds("data-platforms")).toEqual(["data-platforms", "ai-data"]);
    expect(reportFileIds("trends")).toEqual(["trends", "ai-trends"]);
    expect(reportFileIds("ai-agents")).toEqual(["ai-agents"]);
  });

  it("labels an archived file under an old id with its page's name", () => {
    for (const [old, id] of Object.entries(OLD_REPORT_IDS)) expect(REPORT_LABELS[old]).toBe(REPORTS[id].name);
  });
});

describe("WEEKLY_REPORT_IDS", () => {
  it("names live reports", () => {
    for (const id of WEEKLY_REPORT_IDS) expect(LIVE_REPORT_IDS).toContain(id);
  });

  it("gives every live report its own issue label", () => {
    const labels = LIVE_REPORT_IDS.map((id) => REPORTS[id].label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});

describe("SPOTTED.counts", () => {
  it("pluralises each count (2026-10-26: '9 points, 1 comments')", () => {
    expect(SPOTTED.counts("hn", 9, 1)).toBe("9 points, 1 comment");
    expect(SPOTTED.counts("devto", 1, 0)).toBe("1 reaction, 0 comments");
    expect(SPOTTED.counts("lobsters", 1, 2)).toBe("1 point, 2 comments");
  });
});

describe("REPORT_META.line", () => {
  it("puts the counts first and Generated last, skipping empty parts", () => {
    expect(REPORT_META.line(["A: 1", "", "B: 2"], "04:31")).toBe("> A: 1 | B: 2 | Generated: 04:31 UTC");
  });
});
