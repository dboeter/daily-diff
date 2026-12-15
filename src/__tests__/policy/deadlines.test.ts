import { describe, expect, it } from "vitest";
import {
  comingUpTitle,
  nearPolicyDeadlines,
  renderDeadlines,
  upcomingDeadlines,
} from "../../policy/deadlines.ts";
import { loadConfig } from "../../core/config.ts";

describe("upcomingDeadlines", () => {
  it("lists open deadlines and calendar dates in the next 30 days, soonest first", () => {
    const open = {
      a: { date: "2026-11-09", title: "B", link: "l", source: "Have your say" },
      b: { date: "2026-11-14", title: "Too late", link: "l", source: "Have your say" },
      c: { date: "2026-10-14", title: "Today", link: "l", source: "Have your say" },
    };
    const calendar = [
      { date: "2026-11-13", label: "Last day", link: "c" },
      { date: "2026-10-13", label: "Past", link: "c" },
      { date: "2026-11-09", label: "A", link: "c" },
    ];
    expect(upcomingDeadlines(open, calendar, "2026-10-14").map((d) => d.title)).toEqual([
      "Today",
      "A",
      "B",
      "Last day",
    ]);
  });
});

describe("config.yml policy.calendar", () => {
  const calendar = loadConfig().policy.calendar;

  it("lists the EU data law dates in Coming up once they are within 30 days", () => {
    const md = renderDeadlines(upcomingDeadlines({}, calendar, "2026-12-13"));
    expect(md).toContain(
      "| 2027-01-12 | [Data Act: cloud and data processing providers may no longer charge",
    );
    expect(md).toContain("(https://eur-lex.europa.eu/eli/reg/2023/2854/oj)");
    expect(upcomingDeadlines({}, calendar, "2027-03-01").map((d) => d.date)).toEqual(["2027-03-26"]);
    expect(upcomingDeadlines({}, calendar, "2027-03-27").map((d) => d.date)).toEqual(["2027-04-02"]);
    expect(upcomingDeadlines({}, calendar, "2027-11-15").map((d) => d.date)).toEqual([
      "2027-12-02",
      "2027-12-11",
    ]);
  });

  it("holds no date twice and keeps the dates in order", () => {
    const dates = calendar.map((c) => `${c.date} ${c.label}`);
    expect(new Set(dates).size).toBe(dates.length);
    expect([...calendar.map((c) => c.date)].sort()).toEqual(calendar.map((c) => c.date));
  });
});

describe("comingUpTitle", () => {
  it.each([
    [
      "European Health Data Space - Requirements for Secure Processing Environments",
      "Requirements for Secure Processing Environments (EHDS)",
    ],
    [
      "European Health Data Space – common specifications for the European digital testing environment",
      "Common specifications for the European digital testing environment (EHDS)",
    ],
  ])("puts the title's own part first: %s", (title, short) => {
    expect(comingUpTitle(title)).toBe(short);
  });

  it.each([
    "European Health Data Space: the regulation applies",
    "European Health Data Space",
    "Data Act – model contractual terms",
  ])("keeps a title without a listed name and a dash: %s", (title) => {
    expect(comingUpTitle(title)).toBe(title);
  });
});

describe("renderDeadlines", () => {
  it("shortens a title that opens with a listed name", () => {
    const md = renderDeadlines([
      {
        date: "2027-01-04",
        title: "European Health Data Space – Data Quality and Utility Label",
        link: "https://x.eu",
        source: "Have your say",
      },
    ]);
    expect(md).toContain("[Data Quality and Utility Label (EHDS)](https://x.eu)");
  });

  it("truncates a long title like the item tables", () => {
    const md = renderDeadlines([
      { date: "2026-11-09", title: "y".repeat(300), link: "https://x.eu", source: "S" },
    ]);
    expect(md).toContain(`[${"y".repeat(200)}…](https://x.eu)`);
  });

  it("renders a table under the section heading", () => {
    const md = renderDeadlines([
      {
        date: "2026-11-09",
        title: "AI Act | implementing act",
        link: "https://x.eu",
        source: "Have your say",
      },
    ]);
    expect(md).toBe(
      "## Coming up\n\nDeadlines and dates in the next 30 days.\n\n| Date | Item | Source |\n| :--- | :--- | :--- |\n" +
        "| 2026-11-09 | [AI Act \\| implementing act](https://x.eu) | Have your say |",
    );
  });

  it("renders nothing without deadlines", () => {
    expect(renderDeadlines([])).toBe("");
  });
});

describe("nearPolicyDeadlines", () => {
  const d = (date: string, link: string) => ({ date, title: link, link, source: "Have your say" });
  it("keeps deadlines within 7 days of earlier items: not today's, not passed, not the calendar", () => {
    const deadlines = [
      d("2026-10-25", "a"),
      d("2026-10-29", "b"),
      d("2026-10-30", "c"),
      d("2026-10-24", "today"),
      d("2026-10-21", "past"),
      { ...d("2026-10-23", "cal"), source: "Calendar" },
    ];
    expect(nearPolicyDeadlines(deadlines, [{ link: "today" }], "2026-10-22").map((x) => x.link)).toEqual([
      "a",
      "b",
    ]);
  });
});
