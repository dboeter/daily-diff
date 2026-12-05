import { describe, it, expect } from "vitest";
import { toCstDateStr, toUtcStr, weekdayOf, isWeeklyRun, inDayWindow } from "../../core/date.ts";

describe("toCstDateStr", () => {
  it("shifts a late-UTC timestamp to the next CST day", () => {
    // 22:37 UTC (the cron time until October 2026) is 06:37 CST the following day.
    expect(toCstDateStr(new Date("2026-08-27T22:37:00Z"))).toBe("2026-08-28");
  });

  it("keeps a mid-UTC-day timestamp on the same CST day", () => {
    expect(toCstDateStr(new Date("2026-08-27T04:00:00Z"))).toBe("2026-08-27");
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
  it("is true on Monday (CST date)", () => {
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
  it("opens at 12:00 CST (04:00 UTC) the day before the run's date", () => {
    expect(inDayWindow("2026-12-03T03:59:59Z", "2026-12-04")).toBe(false);
    expect(inDayWindow("2026-12-03T04:00:00Z", "2026-12-04")).toBe(true);
  });

  it("counts a date without a time from the day before, a later date in, and no date out", () => {
    expect(inDayWindow("2026-12-03", "2026-12-04")).toBe(true);
    expect(inDayWindow("2026-12-02", "2026-12-04")).toBe(false);
    expect(inDayWindow("2026-12-10", "2026-12-04")).toBe(true);
    expect(inDayWindow("", "2026-12-04")).toBe(false);
  });
});
