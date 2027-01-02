import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import type { Story } from "../../spotted/pool.ts";
import {
  detailDecision,
  flagDecision,
  judgeSecurityStories,
  securityTraceFile,
  unconfirmedStories,
  type DetailAnswers,
  type FlagAnswers,
} from "../../security/stories.ts";

const DATE = "2026-11-10";

interface Recorded {
  title: string;
  description?: string;
  url: string;
  answers: FlagAnswers & DetailAnswers;
}
const RECORDED = (
  JSON.parse(readFileSync(path.join(__dirname, "../fixtures/security-stories.json"), "utf8")) as {
    stories: Record<string, Recorded>;
  }
).stories;

const story = (id: string): Story => {
  const r = RECORDED[id]!;
  return {
    id: `hn:${id}`,
    source: "hn",
    title: r.title,
    url: r.url,
    discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
    points: 100,
    comments: 10,
    published: `${DATE}T00:00:00Z`,
    ...(r.description ? { description: r.description } : {}),
  };
};

/** Answers the questions asked, from each story's recorded spike answers. */
const recorded: AskJev = async (state, questions) => {
  const title = (state as { title: string }).title;
  const r = Object.values(RECORDED).find((x) => x.title === title)!;
  const answers = Object.fromEntries(
    Object.keys(questions).map((k) => [k, r.answers[k as keyof Recorded["answers"]]]),
  );
  return { model: "jev-1.14.0", answers };
};

const judge = (ids: string[], ask: AskJev = recorded) =>
  judgeSecurityStories(ids.map(story), { apiKey: "k", cache: { items: {} }, dateStr: DATE, ask });

describe("judgeSecurityStories decisions", () => {
  it("flags the Forbes Fireworks story as a banner: severe, reported by the press", async () => {
    expect((await judge(["s354"])).decisions.get("hn:s354")).toEqual({
      flagged: true,
      banner: true,
      confirmed: true,
      about: "ai_tool",
    });
  });

  it("flags the Bloomberg Fireworks story (no text) without a banner: its severity is under the bar", async () => {
    expect((await judge(["s353"])).decisions.get("hn:s353")).toEqual({
      flagged: true,
      banner: false,
      confirmed: true,
      about: "ai_tool",
    });
  });

  it("flags the email leak without a banner: one user's GitHub issue", async () => {
    expect((await judge(["s213"])).decisions.get("hn:s213")).toEqual({
      flagged: true,
      banner: false,
      confirmed: false,
      about: "ai_lab",
    });
  });

  it("does not flag a story that is no security event", async () => {
    expect((await judge(["s000"])).decisions.get("hn:s000")).toEqual({
      flagged: false,
      banner: false,
      confirmed: null,
      about: null,
    });
  });
});

describe("a claim in a post on a forum or social network", () => {
  // Nothing in code or in Jev's answer shows who holds the account.
  it.each([
    "https://twitter.com/someone/status/1",
    "https://www.reddit.com/r/claude/comments/1",
    "https://news.ycombinator.com/item?id=1",
  ])("is not confirmed, whoever Jev thinks wrote it: %s", async (url) => {
    const post = { ...story("s354"), url };
    const judged = await judgeSecurityStories([post], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: recorded,
    });
    expect(judged.decisions.get(post.id)).toMatchObject({ flagged: true, banner: false, confirmed: false });
  });
});

describe("flagDecision and detailDecision", () => {
  it("throw on an unexpected shape, so the call counts as failed", () => {
    const a = RECORDED["s354"]!.answers;
    expect(() => flagDecision({} as FlagAnswers)).toThrow(/Unexpected/);
    expect(() => detailDecision({ ...a, claim_by: { ...a.claim_by, choice: "blogger" } })).toThrow(
      /Unexpected/,
    );
  });

  it("keep a saved detail entry from before `about` was asked: confirmed stays, no banner (PR #354 review)", () => {
    // Thrown, it was asked again, and on a day Jev is down its story showed as not confirmed.
    const { about: _about, ...before } = RECORDED["s354"]!.answers;
    expect(detailDecision(before as unknown as DetailAnswers)).toEqual({
      banner: false,
      confirmed: true,
      about: null,
    });
  });

  const claimedBy = (probabilities: Record<string, number>): DetailAnswers => ({
    ...RECORDED["s354"]!.answers,
    severity: { score: 1.46 },
    claim_by: { choice: "vendor_or_researcher", confidence: 0.43, probabilities },
    about: { choice: "ai_lab", confidence: 0.97, probabilities: { ai_lab: 0.98 } },
  });

  // The alert of 2026-12-28, on the title of a tweet: "Anthropic engineer confirms putting a trojan in Claude Desktop".
  it("confirm no claim that is likely one person's, even when another answer is the likeliest", () => {
    const tweet = { vendor_or_researcher: 0.57, press: 0.03, individual: 0.32, unclear: 0.08 };
    expect(detailDecision(claimedBy(tweet))).toEqual({ banner: false, confirmed: false, about: "ai_lab" });
  });

  it("confirm a claim split between the vendor and the press (Mistral's breach, 2026-12-29)", () => {
    expect(detailDecision(claimedBy({ vendor_or_researcher: 0.41, press: 0.59 }))).toMatchObject({
      banner: true,
      confirmed: true,
    });
    expect(detailDecision(claimedBy({ vendor_or_researcher: 0.6, press: 0.05 })).confirmed).toBe(true);
    expect(detailDecision(claimedBy({ vendor_or_researcher: 0.6, press: 0.04 })).confirmed).toBe(false);
  });

  it("throw on an `about` that is no known choice", () => {
    const a = RECORDED["s354"]!.answers;
    expect(() => detailDecision({ ...a, about: { ...a.about, choice: "bank" } })).toThrow(/Unexpected/);
  });

  const choice = (c: string): DetailAnswers["about"] => ({
    choice: c,
    confidence: 1,
    probabilities: { [c]: 1 },
  });
  const detail = (score: number, about: string, claim = "press"): DetailAnswers => ({
    ...RECORDED["s354"]!.answers,
    severity: { score },
    claim_by: choice(claim),
    about: choice(about),
  });

  it("give no banner for an event outside AI and data tooling, however severe (DoorDash, 2026-12-04)", () => {
    expect(detailDecision(detail(1.98, "other"))).toEqual({ banner: false, confirmed: true, about: "other" });
  });

  it("give a banner from severity 1.15 for AI and data tooling (the prompt leaks of 2026-11-22)", () => {
    for (const about of ["ai_lab", "ai_tool", "data_tool"]) {
      expect(detailDecision(detail(1.17, about)).banner).toBe(true);
    }
    expect(detailDecision(detail(1.14, "ai_tool")).banner).toBe(false);
    expect(detailDecision(detail(1.98, "ai_tool", "individual")).banner).toBe(false);
  });
});

describe("judgeSecurityStories", () => {
  it("asks the flag of every story and the other questions of a flagged story only, in one cache", async () => {
    const ask = vi.fn(recorded);
    const j = await judge(["s354", "s000"], ask);
    expect(ask).toHaveBeenCalledTimes(3);
    const asked = ask.mock.calls.map(([state, questions]) => [
      (state as { title: string }).title,
      Object.keys(questions).sort().join(","),
    ]);
    expect(asked).toEqual(
      expect.arrayContaining([
        [RECORDED["s354"]!.title, "is_security"],
        [RECORDED["s000"]!.title, "is_security"],
        [RECORDED["s354"]!.title, "about,claim_by,kind,severity"],
      ]),
    );
    expect(ask.mock.calls[0]![0]).toEqual({ title: RECORDED["s354"]!.title, site: "forbes.com" });
    expect(Object.keys(j.nextCache!.items).sort()).toEqual(["hn:s000", "hn:s354", "hn:s354#detail"]);

    // Saved verdicts are reused, even when the text changed: a failed page fetch empties it.
    const again = vi.fn(recorded);
    const described = { ...story("s354"), description: "Customer data and models exposed." };
    const k = await judgeSecurityStories([described, story("s000"), story("s213")], {
      apiKey: "k",
      cache: j.nextCache,
      dateStr: DATE,
      ask: again,
    });
    expect(again.mock.calls.map(([s]) => (s as { title: string }).title)).toEqual([
      RECORDED["s213"]!.title,
      RECORDED["s213"]!.title,
    ]);
    expect(k.decisions.get("hn:s354")).toEqual({
      flagged: true,
      banner: true,
      confirmed: true,
      about: "ai_tool",
    });
  });

  it("does not send a story's article opening", async () => {
    const ask = vi.fn(recorded);
    await judgeSecurityStories([{ ...story("s000"), opening: "The article's first lines." }], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask,
    });
    expect(ask.mock.calls[0]![0]).not.toHaveProperty("opening");
  });

  it("flags nothing without Jev: keywords cannot tell a security event", async () => {
    const j = await judgeSecurityStories([story("s354")], { cache: { items: {} }, dateStr: DATE });
    expect(j.rankedBy).toBe("keywords");
    expect(j.decisions.size).toBe(0);
  });

  it("keeps a flagged story with an unknown banner when its detail call fails", async () => {
    const ask: AskJev = async (state, questions, key) => {
      if ("kind" in questions) throw new Error("HTTP 500");
      return recorded(state, questions, key);
    };
    const j = await judge(["s354"], ask);
    expect(j.decisions.get("hn:s354")).toEqual({ flagged: true, banner: null, confirmed: null, about: null });
  });

  it("counts a new detail answer without `about` as a failed call and saves none (T-172 review)", async () => {
    // Only a saved entry may lack `about`: saved fresh, it would never be asked again, nor get a banner.
    const ask: AskJev = async (state, questions, key) => {
      const r = await recorded(state, questions, key);
      const { about: _about, ...rest } = r.answers as Record<string, unknown>;
      return { ...r, answers: rest };
    };
    const j = await judge(["s354"], ask);
    expect(j.decisions.get("hn:s354")).toEqual({ flagged: true, banner: null, confirmed: null, about: null });
    expect(j.nextCache?.items["hn:s354#detail"]).toBeUndefined();
  });
});

describe("unconfirmedStories", () => {
  it("names the flagged stories one person claims, or whose claim has no answer yet", () => {
    const entry = (answers: FlagAnswers | DetailAnswers) => ({ title: "t", answers, lastSeen: "2026-12-20" });
    const flag = (noul: number) => entry({ is_security: { noul } });
    const claimed = (claim: string) =>
      entry({
        kind: { choice: "incident", confidence: 1, probabilities: {} },
        severity: { score: 1.9 },
        claim_by: { choice: claim, confidence: 1, probabilities: {} },
        about: { choice: "ai_lab", confidence: 1, probabilities: {} },
      });
    const items = {
      "hn:plain": flag(0.1),
      "hn:press": flag(0.9),
      "hn:press#detail": claimed("press"),
      "hn:one": flag(0.9),
      "hn:one#detail": claimed("individual"),
      "hn:open": flag(0.9),
      "hn:broken": entry({} as FlagAnswers),
    };
    expect([...unconfirmedStories({ items })]).toEqual(["hn:one", "hn:open"]);
    const urls: Record<string, string> = { "hn:press": "https://x.com/someone/status/1" };
    expect([...unconfirmedStories({ items }, (id) => urls[id])]).toEqual(["hn:press", "hn:one", "hn:open"]);
    expect(unconfirmedStories(null).size).toBe(0);
  });
});

describe("securityTraceFile", () => {
  it("lists every judged story with its decision, answers and where it went today", async () => {
    const stories = [story("s354"), story("s213"), story("s000")];
    const j = await judge(["s354", "s213", "s000"]);
    const trace = JSON.parse(
      securityTraceFile(
        stories,
        j,
        new Map([["hn:s213", "news"]]),
        new Set(["hn:s213"]),
        new Map([["hn:s354", "cap"]]),
      ),
    ) as { rankedBy: string; flagged: number; banner: number; items: Record<string, unknown>[] };
    expect(trace.rankedBy).toBe("jev");
    expect(trace).toMatchObject({ flagged: 2, banner: 1 });
    expect(trace.items[0]).toMatchObject({
      id: "hn:s354",
      flagged: true,
      banner: true,
      confirmed: true,
      about: { choice: "ai_tool" },
      placed: null,
      dropped_reason: "cap",
      shown: false,
      decided: null,
      detail_decided: null,
    });
    expect(trace.items[0]).toHaveProperty("severity");
    expect(trace.items[1]).toMatchObject({
      id: "hn:s213",
      flagged: true,
      banner: false,
      confirmed: false,
      about: { choice: "ai_lab" },
      placed: "news",
      shown: true,
    });
    expect(trace.items[1]).not.toHaveProperty("dropped_reason");
    expect(trace.items[2]).toMatchObject({
      flagged: false,
      confirmed: null,
      placed: null,
      dropped_reason: null,
    });
    expect(trace.items[2]).toHaveProperty("is_security");
    expect(trace.items[2]).not.toHaveProperty("severity");
    expect(trace.items[2]).not.toHaveProperty("about");
  });
});
