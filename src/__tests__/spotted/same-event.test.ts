import fs from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import type { SpottedLog, Story } from "../../spotted/pool.ts";
import {
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  storyLine,
  rankFresh,
  repeatDecision,
  type SameEventVerdicts,
} from "../../spotted/same-event.ts";
import { routeStories, spottedTraceFile } from "../../spotted/topics.ts";
import { withPairAnswer } from "./answer-pairs.ts";

const DATE = "2026-11-01";

// Frozen from 2026-11-01's spotted-log.json: the three outlets' game stories, the Dev.to follow-up
// on the Open-VSX incident, a bystander, and the incident's HN story shown on 10-31.
const day = JSON.parse(
  fs.readFileSync(new URL("../fixtures/spotted-2026-11-01.json", import.meta.url), "utf-8"),
) as { pool: Story[]; log: SpottedLog["items"] };
const log: SpottedLog = { items: day.log };
const byId = (id: string) => day.pool.find((s) => s.id === id)!;

const TOP = "hn:50320255";
const GAME = new Set([TOP, "hn:50315987", "hn:50316635"]);
const VSX = new Set(["hn:50300683", "devto:4945893"]);
const BYSTANDER = "hn:50320588";
const picked = (key: string) => ({ choice: key, confidence: 0.9, probabilities: { [key]: 0.9 } });
const choice = (key: string, item = "none") => ({ same_event: picked(key), repeated_item: picked(item) });
const titleToId = new Map([
  ...day.pool.map((s): [string, string] => [s.title, s.id]),
  ...Object.entries(day.log).map(([id, e]): [string, string] => [e.title, id]),
]);
/**
 * A stub Jev from the reviewed ground truth: a story repeats only when its `earlier` list holds
 * another story on its event (the game stories, the Open-VSX incident), whatever the order, and
 * names the first one.
 */
const truth: AskJev = async (state) => {
  const { title, earlier } = state as { title: string; earlier: { title: string }[] };
  const id = titleToId.get(title)!;
  const group = [GAME, VSX].find((g) => g.has(id));
  const at = earlier.findIndex((e) => group?.has(titleToId.get(e.title)!));
  const answers = at < 0 ? choice("new_event") : choice("same_event_no_development", `item_${at + 1}`);
  return { model: "jev-test", answers };
};

/** A Spotted lane of `cap` rows, by `rankFresh`, over `candidates` minus the removed ones. */
const lane =
  (candidates: Story[], cap: number) =>
  (removed: ReadonlySet<string>): { selection: string[]; shown: Story[] } => {
    const shown = rankFresh(candidates.filter((s) => !removed.has(s.id))).slice(0, cap);
    return { selection: shown.map((s) => s.id), shown };
  };

describe("repeatDecision", () => {
  it("is a repeat only for the same event without a new development; throws on an unknown key", () => {
    const line = { id: TOP, kind: "spotted_story", title: "Shown", url: "https://example.com/" } as const;
    const repeats = (key: string) => repeatDecision(choice(key, "item_1"), [line]).repeat;
    expect(repeats("same_event_no_development")).toBe(true);
    expect(repeats("same_event_new_development")).toBe(false);
    expect(repeats("new_event")).toBe(false);
    expect(() => repeats("maybe")).toThrow(/Unexpected/);
  });
});

describe("rankFresh", () => {
  it("ranks by source order, then points: an HN story outranks a bigger Dev.to one", () => {
    const ids = rankFresh(day.pool).map((s) => s.id);
    expect(ids).toEqual(["hn:50320255", "hn:50315987", "hn:50320588", "hn:50316635", "devto:4945893"]);
  });
});

describe("dropShownRepeats: the 2026-11-01 pool against earlier days", () => {
  it("drops the Dev.to follow-up of a story shown 10-31; keeps the game stories, which no earlier day showed", async () => {
    const ask = vi.fn(truth);
    const check = await dropShownRepeats(day.pool, {
      log,
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
    });
    expect(check.repeats.map((s) => s.id)).toEqual(["devto:4945893"]);
    expect(check.kept.map((s) => s.id)).toEqual(
      day.pool.filter((s) => s.id !== "devto:4945893").map((s) => s.id),
    );
    // Each story sees only the stories shown on earlier days, never today's fresh ones.
    for (const [state] of ask.mock.calls) {
      expect((state as { earlier: { title: string }[] }).earlier.map((e) => e.title)).toEqual([
        log.items["hn:50300683"]!.title,
      ]);
    }
    expect(check.nextCache!.items["devto:4945893"]!.fingerprint).toMatch(/^[0-9a-f]{8}$/);
  });

  it("compares with no security claim that one person made, so a report that confirms it stays", async () => {
    const ask = vi.fn(truth);
    // The Dev.to follow-up of that event, as an outlet's report: a post would confirm nothing.
    const report = (s: Story) => (s.source === "devto" ? { ...s, url: "https://outlet.example/report" } : s);
    const check = await dropShownRepeats(day.pool.map(report), {
      log,
      claims: new Set(["hn:50300683"]),
      earlierLines: [{ ...storyLine(byId(TOP)), id: "hn:50300683", day: "2026-10-31" }],
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
    });
    expect(check.repeats).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
  });

  it("still drops another post that repeats an unconfirmed claim", async () => {
    const top = byId(TOP);
    const post = { ...top, id: "hn:post", url: "https://www.reddit.com/r/x/comments/1/claim" };
    const check = await dropShownRepeats([post], {
      log: { items: {} },
      claims: new Set(["hn:claim"]),
      earlierLines: [{ ...storyLine(top), id: "hn:claim", day: "2026-10-31" }],
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(async () => ({
        model: "jev-test",
        answers: choice("same_event_no_development", "item_1"),
      })),
    });
    expect(check.repeats.map((s) => s.id)).toEqual(["hn:post"]);
  });

  it("compares with stories shown within SPOTTED_MAX_AGE_DAYS, not today, 8 days ago or a copy of its own link", async () => {
    const top = byId(TOP);
    const shown = (s: Partial<SpottedLog["items"][string]>) => ({ ...log.items["hn:50300683"]!, ...s });
    const window: SpottedLog = {
      items: {
        "hn:six": shown({ title: "Six days ago", shown: "2026-10-26" }),
        "hn:eight": shown({ title: "Eight days ago", shown: "2026-10-24" }),
        "hn:today": shown({ title: "Today", shown: DATE }),
        "hn:copy": shown({ title: "Own link", url: top.url, shown: "2026-10-31" }),
      },
    };
    const ask = vi.fn(truth);
    await dropShownRepeats([top], {
      log: window,
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
    });
    const earlier = (ask.mock.calls[0]![0] as { earlier: { title: string }[] }).earlier.map((e) => e.title);
    expect(earlier).toEqual(["Six days ago"]);
  });

  it("does not send a story's article opening", async () => {
    const top = { ...byId(TOP), opening: "The article's first lines." };
    const ask = vi.fn(truth);
    await dropShownRepeats([top], {
      log,
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
    });
    expect(ask.mock.calls[0]![0]).not.toHaveProperty("opening");
  });
});

describe("dropSameDayRepeats: among what shows today", () => {
  const opts = { apiKey: "k", dateStr: DATE };

  it("removes a lower row repeating a higher shown one, refills its slot and checks the refill", async () => {
    const ask = vi.fn(truth);
    const games = [...GAME].map(byId);
    const check = await dropSameDayRepeats([], lane([...games, byId(BYSTANDER)], 2), {
      ...opts,
      cache: { items: {} },
      ask: withPairAnswer(ask),
    });
    expect(check.repeats.map((s) => s.id)).toEqual(["hn:50315987"]);
    expect(check.selection).toEqual([TOP, BYSTANDER]);
    // The second game story only: the bystander that took its slot shares no distinctive word with
    // the top story (the prefilter), so it is not asked; the third game story never showed.
    expect(ask).toHaveBeenCalledTimes(1);
    expect(Object.keys(check.nextCache!.items)).toEqual([
      "hn:50315987#same-day",
      "hn:50315987#same-day#pair",
    ]);
  });

  it("ranks a story from the day's window above an older one with more points, as Spotted does", async () => {
    // Window: from 00:00 UTC the day before DATE. The older, higher-scored copy is the repeat.
    const recent = { ...byId("hn:50315987"), points: 50, published: "2026-10-31T12:00:00Z" };
    const older = { ...byId(TOP), points: 900, published: "2026-10-30T12:00:00Z" };
    const shown = [recent, older];
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const rows = shown.filter((s) => !removed.has(s.id));
        return { selection: rows.map((s) => s.id), shown: rows };
      },
      { ...opts, cache: { items: {} }, ask: withPairAnswer(truth) },
    );
    expect(check.repeats.map((s) => s.id)).toEqual([TOP]);
  });

  it("keeps a story whose only same-event story does not show", async () => {
    const check = await dropSameDayRepeats([], lane([byId("hn:50315987"), byId(BYSTANDER)], 2), {
      ...opts,
      cache: { items: {} },
      ask: withPairAnswer(truth),
    });
    expect(check.repeats).toEqual([]);
    expect(check.selection).toEqual(["hn:50315987", BYSTANDER]);
  });

  it("ranks project news above every row: a row repeating it goes, the news is never asked", async () => {
    const ask = vi.fn(truth);
    const check = await dropSameDayRepeats([byId("hn:50316635")], lane([byId(TOP)], 2), {
      ...opts,
      cache: { items: {} },
      ask: withPairAnswer(ask),
    });
    expect(check.repeats.map((s) => s.id)).toEqual([TOP]);
    expect(check.selection).toEqual([]);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("does not drop both copies on a same-day re-run whose ranking changed", async () => {
    // Project news above both rows; it shares no word with them, so only the lower row is asked.
    const news = [byId(BYSTANDER)];
    const pair = [byId(TOP), byId("hn:50315987")];
    const first = await dropSameDayRepeats(news, lane(pair, 2), {
      ...opts,
      cache: { items: {} },
      ask: withPairAnswer(truth),
    });
    expect(first.selection).toEqual([TOP]);
    // Points moved overnight: the second story now ranks first. Its saved repeat verdict was made
    // against [TOP], so it is not reused (nothing above it is similar now): it shows, and TOP is
    // asked against it and is the repeat.
    const reordered = [byId(TOP), { ...byId("hn:50315987"), points: 500 }];
    const ask = vi.fn(truth);
    const again = await dropSameDayRepeats(news, lane(reordered, 2), {
      ...opts,
      cache: first.nextCache,
      ask: withPairAnswer(ask),
    });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(again.selection).toEqual(["hn:50315987"]);
    expect(again.repeats.map((s) => s.id)).toEqual([TOP]);
  });

  it("applies saved verdicts without a key, and keeps a story without one", async () => {
    const games = [...GAME].map(byId);
    const first = await dropSameDayRepeats([], lane(games, 2), {
      ...opts,
      cache: { items: {} },
      ask: withPairAnswer(truth),
    });
    const ask = vi.fn(truth);
    const noKey = await dropSameDayRepeats([], lane(games, 2), {
      dateStr: DATE,
      cache: first.nextCache,
      ask: withPairAnswer(ask),
    });
    expect(ask).not.toHaveBeenCalled();
    // The fingerprint has no date: the next day, an unchanged list reuses the verdict.
    await dropSameDayRepeats([], lane(games, 2), {
      ...opts,
      dateStr: "2026-11-02",
      cache: first.nextCache,
      ask: withPairAnswer(ask),
    });
    expect(ask).not.toHaveBeenCalled();
    expect(noKey.repeats.map((s) => s.id)).toEqual(first.repeats.map((s) => s.id));
    // The third game story was asked in the first run (it refilled the slot): saved, so dropped too.
    expect(noKey.selection).toEqual(first.selection);

    const shown = await dropShownRepeats(day.pool, { log, cache: first.nextCache, dateStr: DATE });
    expect(shown.repeats).toEqual([]);
    const nothingSaved = await dropSameDayRepeats([], lane(games, 2), {
      dateStr: DATE,
      cache: { items: {} },
    });
    expect(nothingSaved.repeats).toEqual([]);
  });

  it("keeps the earlier-days verdicts in the cache it hands on", async () => {
    const shown = await dropShownRepeats(day.pool, {
      log,
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(truth),
    });
    const check = await dropSameDayRepeats([], lane(shown.kept, 3), {
      ...opts,
      cache: shown.nextCache,
      ask: withPairAnswer(truth),
    });
    const keys = Object.keys((check.nextCache as SameEventVerdicts).items);
    expect(keys).toContain("devto:4945893");
    expect(keys).toContain("hn:50315987#same-day");
  });
});

describe("spottedTraceFile: same-event repeats", () => {
  it("lists an earlier-days repeat as a `repeat` row, and gives a removed routed row its answers", async () => {
    const shown = await dropShownRepeats(day.pool, {
      log,
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(truth),
    });
    const sameDay = await dropSameDayRepeats([], lane(shown.kept, 2), {
      apiKey: "k",
      cache: shown.nextCache,
      dateStr: DATE,
      ask: withPairAnswer(truth),
    });
    const routing = await routeStories(shown.kept, { cache: { items: {} }, dateStr: DATE });
    const dropped = new Map(sameDay.repeats.map((s) => [s.id, "repeat" as const]));
    const trace = JSON.parse(
      spottedTraceFile(shown.kept, routing, new Set(), {
        rows: [],
        dropped,
        shownRepeats: shown,
        sameDayRepeats: sameDay,
        sources: {},
      }),
    ) as { items: Record<string, unknown>[] };
    const row = (id: string) => trace.items.find((r) => r["id"] === id)!;
    expect(row("devto:4945893")).toMatchObject({ rendered: false, dropped_reason: "repeat", topic: null });
    expect(row("devto:4945893")["same_event"]).toMatchObject({ choice: "same_event_no_development" });
    expect(row("hn:50315987")).toMatchObject({ rendered: false, dropped_reason: "repeat" });
    expect(row("hn:50315987")["topic"]).not.toBeNull();
    expect(row("hn:50315987")).toMatchObject({
      same_event: { choice: "same_event_no_development" },
      adds: { choice: "same_report" },
    });
  });

  it("gives a row that stayed the answers that kept it, and its topic verdict's `decided`", async () => {
    const sameDay = await dropSameDayRepeats([], lane(day.pool, 2), {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(truth, "own_story"),
    });
    const routing = await routeStories(day.pool, { cache: { items: {} }, dateStr: DATE });
    const trace = JSON.parse(
      spottedTraceFile(day.pool, routing, new Set(), {
        rows: [],
        dropped: new Map(),
        sameDayRepeats: sameDay,
        sources: {},
      }),
    ) as { items: Record<string, unknown>[] };
    const row = (id: string) => trace.items.find((r) => r["id"] === id)!;
    expect(sameDay.repeats).toEqual([]);
    expect(row("hn:50315987")).toMatchObject({
      same_event: { choice: "same_event_no_development" },
      adds: { choice: "own_story" },
    });
    expect(row("hn:50315987")["decided"]).toEqual(
      routing.judgment.traceFields(byId("hn:50315987"))["decided"],
    );
    expect(row(TOP)).not.toHaveProperty("same_event");
  });
});

describe("dropSameDayNewsRepeats: two outlets on one event are one news bullet", () => {
  it("removes the lower-ranked news story on the same event; keeps the top one and a bystander", async () => {
    const news = [byId("hn:50316635"), byId(TOP), byId(BYSTANDER)];
    const check = await dropSameDayNewsRepeats(news, "agents", {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(truth),
    });
    expect(check.repeats.map((s) => s.id)).toEqual(["hn:50316635"]);
    expect(Object.keys(check.nextCache?.items ?? {}).every((k) => /#news-agents(#pair)?$/.test(k))).toBe(
      true,
    );
  });

  it("asks nothing for a single news story", async () => {
    const ask = vi.fn(truth);
    const check = await dropSameDayNewsRepeats([byId(TOP)], "data", {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
    });
    expect(check.repeats).toEqual([]);
    expect(ask).not.toHaveBeenCalled();
  });
});
