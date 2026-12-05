import { afterEach, describe, expect, it } from "vitest";
import { nowMs, pinClock, resetClock } from "../../core/clock.ts";

describe("pinClock", () => {
  afterEach(resetClock);

  it("pins nowMs to a replayed run's start", () => {
    const ms = pinClock("2026-11-21T03:07:00Z");
    expect(ms).toBe(Date.parse("2026-11-21T03:07:00Z"));
    expect(nowMs()).toBe(ms);
  });

  it("rejects a start that is not a date", () => {
    expect(() => pinClock("yesterday")).toThrow("not a date");
  });

  it("leaves nowMs on the current time once unpinned", () => {
    pinClock("2026-11-21T03:07:00Z");
    resetClock();
    expect(Math.abs(nowMs() - Date.now())).toBeLessThan(1000);
  });
});
