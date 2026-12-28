import { createHash } from "node:crypto";
import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AskJev, ChoiceAnswer } from "../../core/jev.ts";
import type { LineKind } from "../../core/lines.ts";
import type { Story } from "../../spotted/pool.ts";
import {
  dropLineRepeats,
  dropPostRepeats,
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  repeatDecision,
  sameEventTraceFile,
  storyLine,
  type Earlier,
  type SameEventAnswers,
  type SameEventVerdicts,
} from "../../spotted/same-event.ts";
import { withPairAnswer } from "./answer-pairs.ts";

const DATE = "2026-12-24";
afterEach(() => vi.restoreAllMocks());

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

const spotted = async (
  row: Story,
  above: Earlier[],
  ask: AskJev,
  cache: SameEventVerdicts | null = { items: {} },
) =>
  dropSameDayRepeats(
    [],
    (removed) => {
      const rows = [row].filter((s) => !removed.has(s.id));
      return { selection: rows, shown: rows };
    },
    { apiKey: "k", cache, dateStr: DATE, ask, above },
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

describe("a likely repeat beside the line it names", () => {
  // 24 December 2026: over the whole list, Jev took these two for one event at 0.74.
  const complaint = shown("hn:51019938", "talked_about", "Tell HN: Claude is stopping my everything", {
    description: "Claude will no longer allow me, as the developer of my protocol to fuzz my protocol.",
  });
  const row = story("hn:51022703", "Claude 5.6 kills guaranteed JSON outputs and bills you when it fails", {
    description: "Claude 5.6 no longer guarantees structured JSON outputs.",
  });
  const list = answers(0.74, complaint.title);

  it("stays when it has news of its own", async () => {
    const check = await spotted(row, [complaint], withPairAnswer(list, "own_story"));
    expect(check.repeats).toEqual([]);
    expect(check.of.size).toBe(0);
    expect(check.traceFields(row)).toMatchObject({ adds: { choice: "own_story" } });
  });

  it("goes when it tells the same news, and links the line", async () => {
    const check = await spotted(row, [complaint], withPairAnswer(list));
    expect(check.repeats).toEqual([row]);
    expect(check.of.get(row.id)).toEqual(complaint);
  });

  it("stays when the second question fails, and the log says which one did", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const check = await spotted(row, [complaint], async (state, questions, key) => {
      if ("adds" in questions) throw new Error("HTTP 500");
      return list(state, questions, key);
    });
    expect(check.repeats).toEqual([]);
    const logged = log.mock.calls.map(([text]) => String(text)).join("\n");
    expect(logged).toContain(
      "Likely repeats without a saved second answer stay (fallback: too many Jev failures)",
    );
    expect(logged).not.toContain("Saved verdicts only");
  });

  it("is asked with both texts, and once: a re-run uses the saved answer", async () => {
    const ask = vi.fn(withPairAnswer(list));
    const first = await spotted(row, [complaint], ask);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(ask.mock.calls[1]![0]).toMatchObject({
      item: { title: row.title, description: row.description },
      earlier: { title: complaint.title, description: complaint.description },
    });
    const again = await spotted(row, [complaint], ask, first.nextCache);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(again.repeats).toEqual([row]);
  });
});

/**
 * Stories the check dropped in December 2026, with the lines each was compared with (`p`: the probability
 * that it is the one repeated) and Jev's answers of 28 December 2026 (jev-1.14.0) to today's questions.
 * `adds` is there where the pair question was asked.
 */
interface Judged {
  day: string;
  story: Pick<Story, "id" | "title" | "url" | "description">;
  same_event: Pick<ChoiceAnswer, "choice" | "confidence">;
  none: number;
  above: (Pick<Earlier, "kind" | "title" | "url" | "description"> & { p: number })[];
  adds?: ChoiceAnswer;
}
const DECEMBER = JSON.parse(
  fs.readFileSync(new URL("../fixtures/same-event-2026-12.json", import.meta.url), "utf-8"),
) as Judged[];

const asJevDid =
  ({ same_event, none, above, adds }: Judged): AskJev =>
  async (state, questions) => {
    if ("adds" in questions) return { model: "jev-1.14.0", answers: { adds } };
    const { earlier } = state as { earlier: { title: string }[] };
    const lines = earlier.map((e, i) => [`item_${i + 1}`, above.find((l) => l.title === e.title)?.p ?? 0]);
    const probabilities = Object.fromEntries([...lines, ["none", none]]) as Record<string, number>;
    const [choice = "none"] = Object.entries(probabilities).sort((a, b) => b[1] - a[1])[0] ?? [];
    return {
      model: "jev-1.14.0",
      answers: {
        same_event: { ...same_event, probabilities: {} },
        repeated_item: { choice, confidence: 0.5, probabilities },
      },
    };
  };

describe("December's drops, with Jev's answers to today's questions", () => {
  const check = async (title: string) => {
    const judged = DECEMBER.find((d) => d.story.title === title)!;
    const row = story(judged.story.id, title, judged.story);
    const above = judged.above.map((l, i) => shown(`line:${i}`, l.kind, l.title, l));
    const ask = vi.fn(asJevDid(judged));
    const { repeats, of } = await spotted(row, above, ask);
    expect(ask.mock.calls.length).toBe(judged.adds ? 2 : 1);
    return { isDropped: repeats.length > 0, of: of.get(row.id)?.title };
  };

  // The first five were merged into an unrelated line, the sixth is the month's most-voted story.
  it.each([
    "It's Time to Declaude",
    "Opus 5.6 blocks any research in number theory and algebraic geometry",
    "Claude 5.6 kills guaranteed JSON outputs and bills you when it fails",
    "Anthropic employee confirms Opus 5.6's paranoia about rules and guardrails",
    'Anthropic is speedrunning the "trust" problem',
    "Anthropic is becoming one of the greatest threats to scientific freedom",
    "Mistral 5 Architecture Notes",
    "Claude 5.6 Sonnet and Opus, provided Anthropic will let them work for you",
  ])("keeps %s", async (title) => {
    expect((await check(title)).isDropped).toBe(false);
  });

  it.each([
    [
      "OpenAI halts AI experiment after agents begin pursuing own goals",
      "Unexpected goal drift during use of an internal model",
    ],
    ["Gemini Helium", "Gemini Helium"],
    ["DeepSeek-v4.1-Flash-1214", "DeepSeek-v4.1-Flash-1214 weights are out"],
    [
      "Anthropic to block Claude from being used to pretrain new AI models",
      "Expanding our safeguards on AI research",
    ],
    ["Moonshot Kimi 3.2 Flash", "Kimi K3.2 Flash"],
    [
      "OpenAI Codex now refuses to compose original music via MIDI, notation, and code",
      "OpenAI just banned Codex from composing music through code",
    ],
  ])("still drops %s", async (title, of) => {
    expect(await check(title)).toEqual({ isDropped: true, of });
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
    const check = await spotted(row, [issue, post], withPairAnswer(answers(0.94, post.title)));
    expect(check.of.get(row.id)).toEqual(post);
    expect(check.matches.get(row.id)).toEqual(post);
  });

  it("is in the trace when an earlier day showed it, without a link on today's page", async () => {
    const row = story("hn:3", "GPT-6.2 Cyber introduced");
    const check = await dropShownRepeats([row], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(answers(0.9, post.title)),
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
      ask: withPairAnswer(namesPrevious),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([second.id, third.id]);
    expect(check.of.get(third.id)?.id).toBe(first.id);
    // The trace says what Jev answered.
    expect(check.trace.find((r) => r.id === third.id)?.of?.id).toBe(second.id);
  });

  it("ends at an earlier day's line, also when that line's id is in today's list again", async () => {
    // A policy item keeps its id across stages: the news repeats yesterday's notice, today's notice the news.
    const label = { page: "policy", label: "Policy" };
    const notice = shown("policy:ai-act", "policy_item", "AI Act guidelines adopted");
    const news = { ...shown("policy:news", "policy_item", "Guidelines on the AI Act"), ...label };
    const check = await dropLineRepeats([news, { ...notice, ...label }], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(async (state) => {
        const { title, earlier } = state as { title: string; earlier: { title: string }[] };
        return answers(0.9, title === news.title ? notice.title : news.title)({ earlier }, {}, "");
      }),
      earlierDays: [{ ...notice, day: "2026-12-23" }],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([news.id, notice.id]);
    expect(check.of.size).toBe(0);
  });

  /** Of two lines, each repeats the other. */
  const nameEachOther = (a: string, b: string): AskJev =>
    withPairAnswer(async (state) => {
      const { title, earlier } = state as { title: string; earlier: { title: string }[] };
      return answers(0.9, title === a ? b : a)({ earlier }, {}, "");
    });

  it("is a story that the agents page shows as News too, which stays News on the data page", async () => {
    const higher = story("hn:8", "DuckDB 2.0 ships a built-in SQL assistant");
    const both = story("hn:9", "DuckDB 2.0 ships a SQL assistant built on Claude Code", { points: 40 });
    const check = await dropSameDayNewsRepeats([higher, both], "data", {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: nameEachOther(higher.title, both.title),
      above: [storyLine(both, "project_news")],
    });
    expect(check.repeats).toEqual([higher]);
    expect(check.of.get(higher.id)?.id).toBe(both.id);
  });

  it("is none, not an endless search, when a caller gives a line twice and two lines name each other", async () => {
    const post = shown("post:a", "feed_post", "DuckDB 2.0: the new SQL assistant");
    const other = shown("post:b", "feed_post", "The SQL assistant in DuckDB 2.0");
    const check = await dropPostRepeats([other, post], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: nameEachOther(other.title, post.title),
      above: [post],
      earlierLines: [],
    });
    expect(check.of.size).toBe(0);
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
  it("belong to all that Jev was sent, the wording of the questions too", async () => {
    const title = "Xtool v1 ships offline mode";
    const sent: object[] = [];
    const list = answers(0.9, title);
    const { nextCache } = await spotted(
      story("hn:4", "Xtool offline mode is out", { description: "It works without a network." }),
      [shown("release:x@v1", "release", title)],
      async (state, questions, key) => {
        sent.push({ state, questions });
        return withPairAnswer(list)(state, questions, key);
      },
    );
    expect(sent).toHaveLength(2);
    expect(Object.values(nextCache?.items ?? {}).map((e) => e.fingerprint)).toEqual(
      sent.map((request) => createHash("sha1").update(JSON.stringify(request)).digest("hex").slice(0, 8)),
    );
  });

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

describe("a model's news and OpenRouter's listing of it", () => {
  const listing = shown(
    "openrouter:anthropic/claude-opus-5.6",
    "openrouter_model",
    "Anthropic: Claude Opus 5.6",
  );

  it.each([
    ["the maker's page", "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6"],
    ["the maker's page on Hugging Face", "https://huggingface.co/Qwen/Qwen4-35B-A3B"],
    ["a news site", "https://news.example.com/opus"],
  ])("keeps %s beside the listing", async (_name, url) => {
    const ask = answers(0.9, listing.title);
    const check = await spotted(story("hn:5", "Claude Opus 5.6 is out", { url }), [listing], ask);
    expect(ask).not.toHaveBeenCalled();
    expect(check.repeats).toEqual([]);
  });

  it("never leaves the listing alone: of two stories on the launch, the higher one stays", async () => {
    const report = story("hn:6", "Claude Opus 5.6 is out", { points: 900 });
    const page = story("hn:7", "Claude Opus 5.6", { url: "https://www.anthropic.com/claude-opus-5-6" });
    // The report repeats the listing, and the page the report.
    const namesTheOther: AskJev = async (state) => {
      const { title, earlier } = state as { title: string; earlier: { title: string }[] };
      return answers(0.9, title === page.title ? report.title : listing.title)({ earlier }, {}, "");
    };
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const rows = [report, page].filter((s) => !removed.has(s.id));
        return { selection: rows, shown: rows };
      },
      {
        apiKey: "k",
        cache: { items: {} },
        dateStr: DATE,
        ask: withPairAnswer(namesTheOther),
        above: [listing],
      },
    );
    expect(check.selection).toEqual([report]);
    expect(check.of.get(page.id)?.id).toBe(report.id);
  });

  it("still drops a second listing of the model", async () => {
    const second = {
      ...shown("openrouter:anthropic/claude-opus-5.6-fast", "openrouter_model", "Claude Opus 5.6 Fast"),
      page: "ai-models",
      label: "OpenRouter",
    };
    const check = await dropLineRepeats([second], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(answers(0.9, listing.title)),
      earlierDays: [{ ...listing, day: "2026-12-23" }],
    });
    expect(check.kept).toEqual([]);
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
      ask: withPairAnswer(answers(0.9, listing.title)),
      earlierDays: [{ ...listing, day: "2026-12-23" }],
    });
    expect(check.kept.map((l) => l.id)).toEqual([post.id]);
  });
});
