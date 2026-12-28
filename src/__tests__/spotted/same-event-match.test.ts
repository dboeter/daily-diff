import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import type { LineKind } from "../../core/lines.ts";
import type { Story } from "../../spotted/pool.ts";
import {
  dropLineRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  repeatDecision,
  sameEventTraceFile,
  type Earlier,
  type SameEventAnswers,
} from "../../spotted/same-event.ts";

const DATE = "2026-12-24";

const shown = (id: string, kind: LineKind, title: string, extra: Partial<Earlier> = {}): Earlier => ({
  id,
  kind,
  title,
  url: `https://example.com/${encodeURIComponent(id)}`,
  ...extra,
});

const story = (id: string, title: string, extra: Partial<Story> = {}): Story => ({
  id,
  source: "hn",
  title,
  url: `https://blog.example.com/${id}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
  points: 600,
  comments: 80,
  published: `${DATE}T08:00:00Z`,
  ...extra,
});

/** `same_event`'s "no development" at a confidence, and the line `repeated_item` names by its title. */
const answers = (confidence: number, named: string | null): AskJev =>
  vi.fn(async (state: unknown) => {
    const { earlier } = state as { earlier: { title: string }[] };
    const at = earlier.findIndex((e) => e.title === named);
    const option = at < 0 ? "none" : `item_${at + 1}`;
    return {
      model: "jev-test",
      answers: {
        same_event: { choice: "same_event_no_development", confidence, probabilities: {} },
        repeated_item: { choice: option, confidence: 0.9, probabilities: { [option]: 0.9 } },
      },
    };
  });

const spotted = async (row: Story, above: Earlier[], ask: AskJev) =>
  dropSameDayRepeats(
    [],
    (removed) => {
      const rows = [row].filter((s) => !removed.has(s.id));
      return { selection: rows, shown: rows };
    },
    { apiKey: "k", cache: { items: {} }, dateStr: DATE, ask, above },
  );

// The stories dropped from 20 to 27 December 2026 for a line that says something else, with the confidence
// of that day's answer and the line their link went to.
const WRONG = [
  [
    "It's Time to Declaude",
    0.48,
    shown("release:1jehuang/jcode@v1.11.1", "release", "jcode v1.11.1", { description: "Time to declaude" }),
  ],
  [
    "Opus 5.6 blocks any research in number theory and algebraic geometry",
    0.76,
    shown("lab:ai-changing-ai-research", "lab_post", "How AI is changing AI research"),
  ],
  [
    "Claude 5.6 kills guaranteed JSON outputs and bills you when it fails",
    0.72,
    shown("vendor:lakewatch#unwrap", "vendor_note", "Unwrap Cribl text logs in Lakewatch", {
      description: "Unwrap JSON outputs",
    }),
  ],
  [
    "Anthropic employee confirms Opus 5.6's paranoia about rules and guardrails",
    0.11,
    shown("release:microsoft/FreeHand@v0.2.0", "release", "FreeHand v0.2.0 (Preview)", {
      description: "Guardrails and rules",
    }),
  ],
  [
    'Anthropic is speedrunning the "trust" problem',
    0.26,
    shown("release:1jehuang/jcode@v1.12.0", "release", "jcode v1.12.0", {
      description: "Trust prompts, a problem with speedrunning",
    }),
  ],
] as const;

describe("a story no earlier line reports", () => {
  it.each(WRONG)("keeps %s", async (title, confidence, line) => {
    const row = story("hn:1", title);
    const ask = answers(confidence, null);
    const check = await spotted(row, [line], ask);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(check.repeats).toEqual([]);
    expect(check.of.size).toBe(0);
  });
});

describe("the line a repeat repeats", () => {
  const issue = shown(
    "issue:openai/codex#61769",
    "hot_issue",
    "OpenAI Codex: Elevated sandbox reports ready with missing runner alias on GPT Cyber accounts",
  );
  const post = shown("lab:introducing-gpt-6-2-cyber", "lab_post", "Introducing Gpt 6 2 Cyber");

  it("is the one Jev names, not the one sharing the most words", async () => {
    const row = story("hn:2", "OpenAI Codex accounts get GPT-6.2 Cyber sandbox");
    const check = await spotted(row, [issue, post], answers(0.94, post.title));
    expect(check.of.get(row.id)).toEqual(post);
    expect(check.matches.get(row.id)).toEqual(post);
  });

  it("is in the trace when an earlier day showed it, without a link on today's page", async () => {
    const row = story("hn:3", "GPT-6.2 Cyber introduced");
    const check = await dropShownRepeats([row], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: answers(0.9, post.title),
      log: { items: {} },
      earlierLines: [{ ...post, day: "2026-12-22" }],
    });
    expect(check.of.size).toBe(0);
    const trace: unknown = JSON.parse(
      sameEventTraceFile({
        dateStr: DATE,
        sameItems: [],
        lines: [],
        stories: [{ step: "earlier_days", story: row, of: check.matches.get(row.id) }],
      }),
    );
    expect(trace).toMatchObject({ items: [{ of: { id: post.id, title: post.title, day: "2026-12-22" } }] });
  });

  it("is the kept line when the named one was dropped as a repeat itself", async () => {
    const label = { page: "ai-agents", label: "x" };
    const first = { ...shown("issue:a#1", "hot_issue", "Chrome blocks amazon.com"), ...label };
    const second = { ...shown("issue:a#2", "hot_issue", "Chrome amazon.com blocked"), ...label };
    const third = { ...shown("issue:a#3", "hot_issue", "Blocked amazon.com in Chrome"), ...label };
    const namesPrevious: AskJev = async (state) => {
      const { title, earlier } = state as { title: string; earlier: { title: string }[] };
      const before = title === third.title ? second.title : first.title;
      return answers(0.9, before)({ earlier }, {}, "");
    };
    const check = await dropLineRepeats([first, second, third], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: namesPrevious,
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([second.id, third.id]);
    expect(check.of.get(third.id)?.id).toBe(first.id);
    // The trace says what Jev answered.
    expect(check.trace.find((r) => r.id === third.id)?.of?.id).toBe(second.id);
  });
});

describe("repeatDecision", () => {
  const list = [
    shown("a", "openrouter_model", "Gemini Helium"),
    shown("b", "spotted_story", "Gemini Helium"),
  ];
  const same = (
    confidence: number | undefined,
    repeated_item?: SameEventAnswers["repeated_item"],
  ): SameEventAnswers => ({
    same_event: {
      choice: "same_event_no_development",
      ...(confidence === undefined ? {} : { confidence }),
      probabilities: {},
    } as SameEventAnswers["same_event"],
    ...(repeated_item ? { repeated_item } : {}),
  });

  it("takes two lines on one event as a match, though they share the probability", () => {
    // Gemini Helium, 19 December: two lines on the launch, and `same_event` at only 0.44.
    const split = {
      choice: "none",
      confidence: 0.1,
      probabilities: { item_1: 0.35, item_2: 0.25, none: 0.4 },
    };
    expect(repeatDecision(same(0.44, split), list)).toEqual({ repeat: true, of: list[0] });
  });

  it("keeps a line when most of the probability is on none of them, or `same_event` is a guess", () => {
    const none = { choice: "none", confidence: 0.6, probabilities: { item_1: 0.2, item_2: 0.1, none: 0.7 } };
    const named = { choice: "item_1", confidence: 0.9, probabilities: { item_1: 0.9, none: 0.1 } };
    expect(repeatDecision(same(0.8, none), list)).toEqual({ repeat: false });
    expect(repeatDecision(same(0.28, named), list)).toEqual({ repeat: false });
  });

  it("keeps a line when the answer names no line of the list", () => {
    const past = { choice: "item_7", confidence: 0.9, probabilities: { item_7: 0.9 } };
    expect(repeatDecision(same(0.8), list)).toEqual({ repeat: false });
    expect(repeatDecision(same(0.8, past), list)).toEqual({ repeat: false });
  });

  it("applies a pinned verdict as it was written, whatever else its answers hold", () => {
    const pinned = (...of: Parameters<typeof same>) => repeatDecision(same(...of), list, true);
    const item = (choice: string) => ({ choice }) as SameEventAnswers["repeated_item"];
    expect(pinned(undefined)).toEqual({ repeat: true });
    expect(pinned(0.28, item("none"))).toEqual({ repeat: true });
    expect(pinned(undefined, item("item_2"))).toEqual({ repeat: true, of: list[1] });
    // Its place may be past the end of a later, shorter list.
    expect(pinned(undefined, item("item_7"))).toEqual({ repeat: true });
  });
});

describe("saved verdicts", () => {
  const line = shown("release:x@v1", "release", "Xtool v1 ships offline mode");
  const row = story("hn:4", "Xtool offline mode is out");

  it("asks again about a verdict given to the question before the line was named", async () => {
    const first = await spotted(row, [line], answers(0.9, line.title));
    const [key, entry] = Object.entries(first.nextCache?.items ?? {})[0]!;
    const old = { items: { [key]: { ...entry, fingerprint: "0a1b2c3d" } } };
    const ask = answers(0.9, null);
    const again = await dropSameDayRepeats([], () => ({ selection: [row], shown: [row] }), {
      apiKey: "k",
      cache: old,
      dateStr: DATE,
      ask,
      above: [line],
    });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(again.repeats).toEqual([]);
  });

  it("a pinned one outlives its list: it still drops, but its place in the old list links nothing", async () => {
    const first = await spotted(row, [line], answers(0.9, line.title));
    const [key, entry] = Object.entries(first.nextCache?.items ?? {})[0]!;
    const other = shown("release:y@v2", "release", "Ytool offline mode");
    const ask = answers(0.9, null);
    const check = await dropShownRepeats([row], {
      apiKey: "k",
      cache: { items: { [key.replace("#same-day", "")]: { ...entry, pinned: true } } },
      dateStr: DATE,
      ask,
      log: { items: {} },
      earlierLines: [{ ...other, day: "2026-12-23" }],
    });
    expect(ask).not.toHaveBeenCalled();
    expect(check.repeats).toEqual([row]);
    expect(check.matches.size).toBe(0);
  });
});

describe("the maker's own page and OpenRouter's listing of the model", () => {
  const listing = shown(
    "openrouter:anthropic/claude-opus-5.6",
    "openrouter_model",
    "Anthropic: Claude Opus 5.6",
  );

  it.each([
    ["Opus 5.6 and Sonnet 5.6", "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6"],
    ["Claude Opus 5.6 on the API", "https://api-docs.deepseek.com/updates/"],
  ])("keeps the maker's page: %s", async (title, url) => {
    const ask = answers(0.9, listing.title);
    const check = await spotted(story("hn:5", title, { url }), [listing], ask);
    expect(ask).not.toHaveBeenCalled();
    expect(check.repeats).toEqual([]);
  });

  it("still drops another site's story on the launch", async () => {
    const row = story("hn:6", "Claude Opus 5.6 is out", { url: "https://notanthropic.com/opus" });
    const check = await spotted(row, [listing], answers(0.9, listing.title));
    expect(check.repeats).toEqual([row]);
  });

  it("keeps a lab post when an earlier day showed the listing", async () => {
    const post = {
      ...shown("lab:opus", "lab_post", "Introducing Claude Opus 5.6", {
        url: "https://www.anthropic.com/claude-opus-5-6",
      }),
      page: "ai-models",
      label: "Anthropic",
    };
    const check = await dropLineRepeats([post], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: answers(0.9, listing.title),
      earlierDays: [{ ...listing, day: "2026-12-23" }],
    });
    expect(check.kept.map((l) => l.id)).toEqual([post.id]);
  });
});
