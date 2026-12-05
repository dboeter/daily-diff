/**
 * The run's clock: one instant for every data window (`since=` parameters, age cut-offs, "new in the
 * last N days"), so a replay rebuilds the same request URLs as the recorded run (`recording.ts`).
 * `main()` pins it at start, to the recording's start time on a replay; unpinned (tests) it is `Date.now()`.
 * Elapsed time (timeouts, backoff, rate-limit spacing) keeps `Date.now()`.
 */

let pinned: number | undefined;

/** Pin the run clock; `iso` (the recording's `startedAt`) replays a recorded run's start. Returns the instant. */
export function pinClock(iso?: string): number {
  const ms = iso ? Date.parse(iso) : Date.now();
  if (Number.isNaN(ms)) throw new Error(`The replay start is not a date: ${iso}`);
  pinned = ms;
  return ms;
}

/** The run's start in ms once pinned, else the current time. */
export function nowMs(): number {
  return pinned ?? Date.now();
}

/** For tests: unpin the clock. */
export function resetClock(): void {
  pinned = undefined;
}
