import { describe, it, expect } from "vitest";
import { toUtcDateStr, toUtcStr, weekdayOf, isWeeklyRun, inDayWindow, weekSince } from "../../core/date.ts";

describe("toUtcDateStr", () => {
  it("names the UTC day, however late in it the run starts", () => {
    // 2026-12-02: a run started at 21:21 UTC wrote the 12-03 folder while the date was CST.
    expect(toUtcDateStr(new Date("2026-12-02T21:21:47Z"))).toBe("2026-12-02");
    expect(toUtcDateStr(new Date("2026-12-03T00:07:00Z"))).toBe("2026-12-03");
  });
});

describe("toUtcStr", () => {
  it("formats as 'YYYY-MM-DD HH:MM'", () => {
    expect(toUtcStr(new Date("2026-08-27T04:07:31Z"))).toBe("2026-08-27 04:07");
  });
});

describe("weekdayOf", () => {
  it("returns 1 for a Monday", () => {
    expect(weekdayOf("2026-08-31")).toBe(1);
  });

  it("returns 0 for a Sunday", () => {
    expect(weekdayOf("2026-08-30")).toBe(0);
  });

  it("reads the date string as UTC, not local time", () => {
    // A local-time parse would shift the day in negative-offset time zones.
    expect(weekdayOf("2026-08-27")).toBe(4); // Thursday
  });
});

describe("isWeeklyRun", () => {
  it("is true on Monday (UTC date)", () => {
    expect(isWeeklyRun("2026-10-05")).toBe(true);
  });

  it("is false on other days", () => {
    expect(isWeeklyRun("2026-10-04")).toBe(false);
    expect(isWeeklyRun("2026-10-06")).toBe(false);
  });

  it("can be forced on any day", () => {
    expect(isWeeklyRun("2026-10-04", true)).toBe(true);
  });
});

describe("inDayWindow", () => {
  it("opens at 00:00 UTC the day before the run's date, 24 hours before the 00:07 UTC cron", () => {
    expect(inDayWindow("2026-12-02T23:59:59Z", "2026-12-04")).toBe(false);
    expect(inDayWindow("2026-12-03T00:00:00Z", "2026-12-04")).toBe(true);
  });

  it("counts a date without a time from the day before, a later date in, and no date out", () => {
    expect(inDayWindow("2026-12-03", "2026-12-04")).toBe(true);
    expect(inDayWindow("2026-12-02", "2026-12-04")).toBe(false);
    expect(inDayWindow("2026-12-10", "2026-12-04")).toBe(true);
    expect(inDayWindow("", "2026-12-04")).toBe(false);
  });
});

describe("weekSince", () => {
  it("is 7 days back after last Monday's page, or without any earlier page", () => {
    expect(weekSince("2026-12-14", "2026-12-07")).toBe("2026-12-07");
    expect(weekSince("2026-12-14")).toBe("2026-12-07");
  });

  it("is the previous page's date after a missed Monday", () => {
    expect(weekSince("2026-12-10", "2026-11-30")).toBe("2026-11-30");
  });

  it("never reads back more than 14 days", () => {
    expect(weekSince("2026-12-21", "2026-11-30")).toBe("2026-12-07");
  });

  it("keeps 7 days after a forced mid-week page", () => {
    expect(weekSince("2026-12-14", "2026-12-10")).toBe("2026-12-07");
  });
});
