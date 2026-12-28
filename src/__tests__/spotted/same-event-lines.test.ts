import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import {
  distinctiveWords,
  earlierDayLines,
  loadShownLines,
  mostSimilar,
  nextShownLines,
  type Line,
  type ShownLinesLog,
} from "../../core/lines.ts";
import {
  dropLineRepeats,
  dropPostRepeats,
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  lineEarlier,
  sameEventFingerprint,
  sameEventTraceFile,
  storyLine,
  type Earlier,
} from "../../spotted/same-event.ts";
import type { SpottedLog, Story } from "../../spotted/pool.ts";
import { withPairAnswer } from "./answer-pairs.ts";

// Lines from the pairs the spec counted (.scratch/same-event-all/pairs.json), 2026-11-23 to 12-06.
const DATE = "2026-12-06";

const line = (id: string, kind: Line["kind"], title: string, extra: Partial<Line> = {}): Line => ({
  id,
  kind,
  page: "ai-agents",
  title,
  url: `https://example.com/${encodeURIComponent(id)}`,
  label: id,
  ...extra,
});

const story = (id: string, title: string, extra: Partial<Story> = {}): Story => ({
  id,
  source: "hn",
  title,
  url: `https://news.example.com/${id}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
  points: 300,
  comments: 80,
  published: `${DATE}T08:00:00Z`,
  ...extra,
});

const picked = (choice: string) => ({ choice, confidence: 0.9, probabilities: { [choice]: 0.9 } });

/**
 * A stub Jev: an item repeats one of its `earlier` list when both titles are in one event group,
 * with the group's answer (`no`: no new development, `yes`: a new development), and names that line.
 */
function truth(groups: { titles: string[]; development: "no" | "yes" }[]): AskJev {
  return async (state) => {
    const { title, earlier } = state as { title: string; earlier: { title: string }[] };
    const group = groups.find((g) => g.titles.includes(title));
    const at = earlier.findIndex((e) => group?.titles.includes(e.title) && e.title !== title);
    const choice =
      at < 0
        ? "new_event"
        : group?.development === "yes"
          ? "same_event_new_development"
          : "same_event_no_development";
    return {
      model: "jev-test",
      answers: { same_event: picked(choice), repeated_item: picked(at < 0 ? "none" : `item_${at + 1}`) },
    };
  };
}

const opts = (ask: AskJev) => ({
  apiKey: "k",
  cache: { items: {} },
  dateStr: DATE,
  ask: withPairAnswer(ask),
});

describe("the prefilter", () => {
  it("keeps distinctive words: versions and dotted names, no stop word or date", () => {
    expect([...distinctiveWords("jcode v1.1.7 fixes todo timestamps on 2026-11-28 in AI.PREDICT.")]).toEqual([
      "jcode",
      "v1.1.7",
      "todo",
      "timestamps",
      "ai.predict",
    ]);
  });

  it("ranks by shared rare words, leaves out a line sharing none, and keeps at most `max`", () => {
    const corpus = [
      "Claude in Chrome blocks amazon.com URLs",
      "Claude Code release",
      "Claude Desktop crash",
      "Polars CLI announced",
    ];
    const ranked = mostSimilar(
      "Claude in Chrome: amazon.com blocked",
      corpus.slice(1).concat(corpus[0]!),
      (c) => c,
      corpus,
      2,
    );
    // "amazon.com" and "chrome" are rare; "claude" is in three of four lines.
    expect(ranked.map((r) => r.item)).toEqual([
      "Claude in Chrome blocks amazon.com URLs",
      "Claude Code release",
    ]);
    expect(mostSimilar("Polars CLI", ["Claude Desktop crash"], (c) => c, corpus)).toEqual([]);
  });
});

describe("the shown-lines log", () => {
  const log: ShownLinesLog = {
    items: {
      a: { kind: "release", page: "ai-agents", title: "A", url: "https://a", shown: "2026-12-05" },
      b: { kind: "release", page: "ai-agents", title: "B", url: "https://b", shown: "2026-12-03" },
      c: { kind: "release", page: "ai-agents", title: "C", url: "https://c", shown: "2026-11-30" },
      t: { kind: "release", page: "ai-agents", title: "T", url: "https://t", shown: DATE },
    },
  };

  it("gives the last two published days before today: a missed day is no day", () => {
    // No pages on 12-04 or 12-01..02: the two published days before 12-06 are 12-05 and 12-03.
    expect(earlierDayLines(log, DATE).map((l) => l.id)).toEqual(["a", "b"]);
  });

  it("reads a line saved before the page-id rename (2026-12-13) under its page's id now", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "shown-lines-"));
    const file = path.join(dir, "shown-lines.json");
    const saved: ShownLinesLog = {
      items: {
        p: { kind: "policy_item", page: "ai-policy", title: "P", url: "https://p", shown: "2026-12-12" },
        d: { kind: "vendor_note", page: "ai-data", title: "D", url: "https://d", shown: "2026-12-12" },
        a: { kind: "release", page: "ai-agents", title: "A", url: "https://a", shown: "2026-12-12" },
      },
    };
    fs.writeFileSync(file, JSON.stringify(saved));
    const loaded = loadShownLines(file);
    fs.rmSync(dir, { recursive: true, force: true });
    expect(Object.values(loaded?.items ?? {}).map((l) => l.page)).toEqual([
      "policy",
      "data-platforms",
      "ai-agents",
    ]);
    // The next save writes the new ids, the rest of each line unchanged.
    expect(nextShownLines(loaded, [], "2026-12-13").items["p"]).toEqual({
      ...saved.items["p"],
      page: "policy",
    });
  });

  it("replaces today's lines on a re-run and prunes after 14 days", () => {
    const next = nextShownLines(log, [line("n", "hot_issue", "New")], DATE);
    expect(Object.keys(next.items).sort()).toEqual(["a", "b", "c", "n"]);
    expect(Object.keys(nextShownLines(log, [], "2026-12-20").items)).toEqual(["t"]);
  });
});

describe("dropLineRepeats: the Tracked lines", () => {
  it("hot issue × hot issue: drops the second issue on one bug, names the kept one", async () => {
    const kept = line(
      "issue:anthropics/claude-code#114233",
      "hot_issue",
      "Claude Code: Claude in Chrome has blocked all amazon.com URLs since 2026-12-05",
    );
    const dup = line(
      "issue:anthropics/claude-code#114273",
      "hot_issue",
      "Claude Code: Claude in Chrome blocking amazon.com since 12-05",
    );
    const other = line(
      "issue:anthropics/claude-code#114300",
      "hot_issue",
      "Claude Code: MCP server timeout on Windows",
    );
    const check = await dropLineRepeats([kept, dup, other], {
      ...opts(truth([{ titles: [kept.title, dup.title], development: "no" }])),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([dup.id]);
    expect(check.kept.map((l) => l.id)).toEqual([kept.id, other.id]);
    expect(check.of.get(dup.id)?.id).toBe(kept.id);
    const row = check.trace.find((r) => r.id === dup.id)!;
    expect(row).toMatchObject({ repeat: true, of: { id: kept.id, day: DATE } });
    expect(row["same_event"]).toMatchObject({ choice: "same_event_no_development" });
  });

  it("release × release: drops a release an earlier day showed (no link to an earlier page)", async () => {
    const earlier: Earlier = {
      ...lineEarlier(line("release:NousResearch/hermes-agent@v0.23.4", "release", "Hermes Agent v0.23.4")),
      url: "https://github.com/NousResearch/hermes-agent/releases/tag/v0.23.4-a",
      day: "2026-11-24",
    };
    const again = line(
      "release:NousResearch/hermes-agent@v0.23.4b",
      "release",
      "Hermes Agent v0.23.4: patch release",
    );
    const check = await dropLineRepeats([again], {
      ...opts(truth([{ titles: [earlier.title, again.title], development: "no" }])),
      earlierDays: [earlier],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([again.id]);
    expect(check.of.size).toBe(0);
    expect(check.trace[0]).toMatchObject({ repeat: true, of: { day: "2026-11-24" } });
  });

  it("vendor note × vendor note: drops a same-day repeat, keeps the GA note after its coming-soon note", async () => {
    const ga = line(
      "vendor:ga",
      "vendor_note",
      "CREATE OR REPLACE VIEW now preserves grants, comments, and tags by default",
      { page: "data-platforms" },
    );
    const soon = line(
      "vendor:soon",
      "vendor_note",
      "CREATE OR REPLACE VIEW will soon preserve grants, comments, and tags by default",
      { page: "data-platforms" },
    );
    const runtime = line(
      "vendor:dbr",
      "vendor_note",
      "Databricks Runtime 19: preserve grants and tags on CREATE OR REPLACE VIEW",
      { page: "data-platforms" },
    );
    const check = await dropLineRepeats([soon, ga, runtime], {
      ...opts(
        truth([
          { titles: [soon.title, ga.title], development: "yes" },
          { titles: [ga.title, runtime.title], development: "no" },
        ]),
      ),
      earlierDays: [],
    });
    expect(check.kept.map((l) => l.id)).toEqual([soon.id, ga.id]);
    expect(check.repeats.map((l) => l.id)).toEqual([runtime.id]);
  });

  it("policy item × policy news item: the official item stays, a news item with a new development too", async () => {
    const official = line(
      "policy:ap",
      "policy_item",
      "Chatbot moet klanten en burgers helpen, niet van het kastje naar de muur sturen",
      { page: "policy" },
    );
    const news = line(
      "policy:bb",
      "policy_news",
      "Leidraad ACM en AP: Chatbot is geen vervanging voor een medewerker, klanten helpen",
      { page: "policy" },
    );
    const ban = line("policy:ban", "policy_item", "EU ban on AI nudification apps starts to apply", {
      page: "policy",
    });
    const politico = line(
      "policy:politico",
      "policy_news",
      "Europe's nudification ban tests limits of policing AI apps",
      { page: "policy" },
    );
    const check = await dropLineRepeats([official, news, ban, politico], {
      ...opts(
        truth([
          { titles: [official.title, news.title], development: "no" },
          { titles: [ban.title, politico.title], development: "yes" },
        ]),
      ),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([news.id]);
    expect(check.kept.map((l) => l.id)).toEqual([official.id, ban.id, politico.id]);
  });

  it("ranks official policy notices above policy news articles and sends kind and same_day to Jev", async () => {
    const news = line(
      "policy:politico",
      "policy_news",
      "EU slaps TikTok with €1.9 billion fine over addictive design",
      { page: "policy" },
    );
    const official = line(
      "policy:ec",
      "policy_item",
      "Commission fines TikTok €1.91 billion for breaching the Digital Services Act",
      { page: "policy" },
    );
    const older: Earlier = {
      ...lineEarlier(
        line("policy:prev", "policy_item", "Commission opens TikTok investigation", {
          page: "policy",
        }),
      ),
      day: "2026-12-05",
    };
    const ask = vi.fn(truth([{ titles: [official.title, news.title], development: "no" }]));
    const check = await dropLineRepeats([news, official], {
      ...opts(ask),
      earlierDays: [older],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([news.id]);
    expect(check.of.get(news.id)?.id).toBe(official.id);
    const newsCall = ask.mock.calls.find(
      ([state]) => (state as { title: string }).title === news.title,
    )?.[0] as {
      kind: string;
      earlier: { title: string; kind: string; same_day: boolean }[];
    };
    expect(newsCall.kind).toBe("policy news article");
    expect(newsCall.earlier).toEqual([
      expect.objectContaining({
        title: official.title,
        kind: "official policy notice",
        same_day: true,
      }),
      expect.objectContaining({
        title: older.title,
        kind: "official policy notice",
        same_day: false,
      }),
    ]);
  });

  it("fingerprints same_day without depending on which earlier date the item showed on", () => {
    const candidate = line("policy:politico", "policy_news", "EU fines TikTok", { page: "policy" });
    const base = lineEarlier(line("policy:ec", "policy_item", "Commission fines TikTok", { page: "policy" }));
    const todayFp = sameEventFingerprint(candidate, [base]);
    const prev1 = sameEventFingerprint(candidate, [{ ...base, day: "2026-12-17" }]);
    const prev2 = sameEventFingerprint(candidate, [{ ...base, day: "2026-12-16" }]);
    expect(todayFp).not.toBe(prev1);
    expect(prev1).toBe(prev2);
  });

  it("keeps the primary source: a release listed after a hot issue on it is still the one that stays", async () => {
    const issue = line("issue:x/y#1", "hot_issue", "Polars: polars-cli 0.10.0 SQL agentic iteration broken");
    const release = line("release:x/y@0.10.0", "release", "Polars polars-cli 0.10.0 SQL agentic iteration");
    const check = await dropLineRepeats([issue, release], {
      ...opts(truth([{ titles: [issue.title, release.title], development: "no" }])),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([issue.id]);
    expect(check.of.get(issue.id)?.id).toBe(release.id);
  });

  it("does not ask about a line sharing no distinctive word with any earlier line", async () => {
    const ask = vi.fn(truth([]));
    const check = await dropLineRepeats(
      [line("a", "release", "Hermes Agent v0.23.4"), line("b", "lab_post", "Introducing Claude for Chrome")],
      { ...opts(ask), earlierDays: [] },
    );
    expect(ask).not.toHaveBeenCalled();
    expect(check.trace.map((r) => r.earlier)).toEqual([[], []]);
  });
});

describe("the story steps against the Tracked lines", () => {
  it("OpenRouter row × Spotted story: the story goes, the row it repeats is named", async () => {
    const row = lineEarlier(
      line("openrouter:minimax/minimax-m4", "openrouter_model", "MiniMax: MiniMax M4", {
        page: "ai-models",
        description: "open-weight natively multimodal mixture-of-experts model",
      }),
    );
    const spotted = story("hn:1", "MiniMax-M4, an open-weight, natively multimodal Mixture-of-Experts model");
    const bystander = story("hn:2", "Show HN: a terminal for Postgres");
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const shown = [spotted, bystander].filter((s) => !removed.has(s.id));
        return { selection: shown.map((s) => s.id), shown };
      },
      { ...opts(truth([{ titles: [row.title, spotted.title], development: "no" }])), above: [row] },
    );
    expect(check.repeats.map((s) => s.id)).toEqual([spotted.id]);
    expect(check.selection).toEqual([bystander.id]);
    expect(check.of.get(spotted.id)?.id).toBe(row.id);
  });

  it("release × project news: a news story on a release shown today leaves the project's News", async () => {
    const release = lineEarlier(
      line(
        "release:pola-rs/polars@polars-cli-0.10.0",
        "release",
        "Polars polars-cli-0.10.0: Polars SQL CLI",
        { page: "data-platforms" },
      ),
    );
    const news = story("lobsters:abc", "Introducing Polars CLI: Polars SQL is available as a CLI", {
      source: "lobsters",
    });
    const check = await dropSameDayNewsRepeats([news], "data", {
      ...opts(truth([{ titles: [release.title, news.title], development: "no" }])),
      above: [release],
    });
    expect(check.repeats.map((s) => s.id)).toEqual([news.id]);
    expect(check.of.get(news.id)?.id).toBe(release.id);
  });

  it("release × a feed post matched as project news: the post leaves the News (Polars CLI, 12-03)", async () => {
    const release = lineEarlier(
      line("release:pola-rs/polars@polars-cli-0.10.0", "release", "Polars polars-cli-0.10.0", {
        page: "data-platforms",
      }),
    );
    const post = {
      id: "post:pola.rs/posts/announcing-agentic-polars-cli",
      title: "Introducing Polars CLI: Polars SQL as a CLI",
      url: "https://pola.rs/posts/announcing-agentic-polars-cli/",
    };
    const other = {
      id: "post:pola.rs/posts/polars-nanook-0-14",
      title: "Announcing Polars Nanook 0.14",
      url: "https://pola.rs/posts/polars-nanook-0-14/",
    };
    const check = await dropSameDayNewsRepeats([], "data", {
      ...opts(truth([{ titles: [release.title, post.title], development: "no" }])),
      above: [release],
      posts: [post, other],
    });
    expect(check.postRepeats).toEqual([post.id]);
    expect(check.repeats).toEqual([]);
    expect(check.of.get(post.id)?.id).toBe(release.id);
  });

  it("Spotted story × an earlier day's OpenRouter row: the fresh story leaves the pool", async () => {
    const row: Earlier = {
      ...lineEarlier(line("openrouter:qwen/qwen4-35b-a3b", "openrouter_model", "Qwen: Qwen4 35B A3B")),
      day: "2026-12-05",
    };
    const fresh = story("hn:3", "Qwen4-35B-A3B");
    const check = await dropShownRepeats([fresh], {
      ...opts(truth([{ titles: [row.title, fresh.title], development: "no" }])),
      log: { items: {} } satisfies SpottedLog,
      earlierLines: [row],
    });
    expect(check.repeats.map((s) => s.id)).toEqual([fresh.id]);
  });

  it("Spotted story × talked-about row: the lower row goes, a follow-up with news stays", async () => {
    const top = story("hn:10", "OpenAI raises $40B at a $500B valuation", { points: 900 });
    const talked = story("hn:11", "OpenAI's $40B raise at $500B valuation", { points: 200 });
    const followUp = story("hn:12", "OpenAI $500B valuation raise: SoftBank cuts its share", { points: 150 });
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const shown = [top, talked, followUp].filter((s) => !removed.has(s.id));
        return { selection: shown.map((s) => s.id), shown };
      },
      opts(
        truth([
          { titles: [top.title, talked.title], development: "no" },
          { titles: [top.title, followUp.title], development: "yes" },
        ]),
      ),
    );
    expect(check.repeats.map((s) => s.id)).toEqual([talked.id]);
    expect(check.selection).toEqual([top.id, followUp.id]);
  });
});

describe("sameEventTraceFile", () => {
  it("lists the code layer's drops, every Tracked line and the dropped stories with what they repeat", async () => {
    const a = line("issue:r#1", "hot_issue", "Claude in Chrome blocks amazon.com");
    const b = line("issue:r#2", "hot_issue", "Claude in Chrome amazon.com blocked");
    const check = await dropLineRepeats([a, b], {
      ...opts(truth([{ titles: [a.title, b.title], development: "no" }])),
      earlierDays: [],
    });
    const trace = JSON.parse(
      sameEventTraceFile({
        dateStr: DATE,
        sameItems: [{ id: "release:r@v1", kind: "release", title: "R v1", reason: "shown on 2026-12-05" }],
        lines: check.trace,
        stories: [{ step: "same_day", story: story("hn:9", "Amazon blocked in Claude"), of: lineEarlier(a) }],
      }),
    ) as { counts: Record<string, number>; items: Record<string, unknown>[] };
    expect(trace.counts).toEqual({ same_item: 1, tracked: 2, tracked_repeats: 1, story_repeats: 1 });
    expect(trace.items.map((r) => [r["step"], r["id"]])).toEqual([
      ["same_item", "release:r@v1"],
      ["tracked", a.id],
      ["tracked", b.id],
      ["same_day", "hn:9"],
    ]);
    expect(trace.items[3]).toMatchObject({ of: { id: a.id, day: DATE } });
  });
});

describe("review fixes", () => {
  it("a story linking today's release is the same item: dropped unasked, the release links it", async () => {
    const release = lineEarlier(
      line("release:x/y@v2.0", "release", "Y v2.0", { url: "https://github.com/x/y/releases/tag/v2.0" }),
    );
    const s = story("hn:20", "Y 2.0 is out", { url: "https://github.com/x/y/releases/tag/v2.0" });
    const ask = vi.fn(truth([]));
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const shown = [s].filter((x) => !removed.has(x.id));
        return { selection: shown, shown };
      },
      { ...opts(ask), above: [release] },
    );
    expect(ask).not.toHaveBeenCalled();
    expect(check.repeats.map((x) => x.id)).toEqual([s.id]);
    expect(check.of.get(s.id)?.id).toBe(release.id);
    expect(check.traceFields(s)).toEqual({ same_link: true, decided: null });
  });

  it("two notes of one kind sharing a link (BigQuery's) are no same item", async () => {
    const link = "https://cloud.google.com/bigquery/docs/release-notes";
    const a = line("vendor:a", "vendor_note", "Feature: TabFM in AI.PREDICT", { url: link });
    const b = line("vendor:b", "vendor_note", "Feature: Gemini in AI.GENERATE", { url: link });
    const check = await dropLineRepeats([a, b], { ...opts(truth([])), earlierDays: [] });
    expect(check.repeats).toEqual([]);
  });

  it("a news post is checked against the last two published days too", async () => {
    const yesterday: Earlier = {
      ...lineEarlier(
        line("release:pola-rs/polars@polars-cli-0.10.0", "release", "Polars polars-cli 0.10.0 SQL CLI"),
      ),
      day: "2026-12-05",
    };
    const post = {
      id: "post:pola.rs/posts/cli",
      title: "Introducing Polars CLI: Polars SQL as a CLI",
      url: "https://pola.rs/posts/cli/",
    };
    const check = await dropSameDayNewsRepeats([], "data", {
      ...opts(truth([{ titles: [yesterday.title, post.title], development: "no" }])),
      posts: [post],
      earlierLines: [yesterday],
    });
    expect(check.postRepeats).toEqual([post.id]);
    // An earlier day's line keeps nothing on today's page.
    expect(check.of.size).toBe(0);
  });

  it("a News & discussion candidate repeating a Spotted row is no candidate", async () => {
    const row = lineEarlier(line("hn:30", "spotted_story", "DuckDB 2.0 released with a new storage format"));
    const post = {
      id: "post:blog/duckdb-2",
      title: "DuckDB 2.0: the new storage format",
      url: "https://blog.example/duckdb-2",
    };
    const other = {
      id: "post:blog/iceberg",
      title: "Iceberg v3 deletion vectors",
      url: "https://blog.example/iceberg",
    };
    const check = await dropPostRepeats([post, other], {
      ...opts(truth([{ titles: [row.title, post.title], development: "no" }])),
      above: [row],
      earlierLines: [],
    });
    expect(check.repeats).toEqual([post.id]);
    expect(check.of.get(post.id)?.id).toBe(row.id);
  });

  it("asks again when the line's own text changes, even with the same list", async () => {
    const earlier = line("policy:a", "policy_item", "AI Act omnibus: Council position", {
      page: "policy",
    });
    const item = line("policy:b", "policy_item", "AI Act omnibus: Parliament vote", {
      page: "policy",
      description: "First reading",
    });
    const first = await dropLineRepeats([earlier, item], {
      ...opts(truth([{ titles: [earlier.title, item.title], development: "no" }])),
      earlierDays: [],
    });
    expect(first.repeats.map((l) => l.id)).toEqual([item.id]);
    const ask = vi.fn(truth([]));
    const moved = await dropLineRepeats([earlier, { ...item, description: "Trilogue agreement reached" }], {
      ...opts(ask),
      cache: first.nextCache,
      earlierDays: [],
    });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(moved.repeats).toEqual([]);
  });

  it("the log keeps today's record of a line an earlier day showed too", () => {
    const log: ShownLinesLog = {
      items: {
        p: {
          kind: "policy_item",
          page: "policy",
          title: "Old stage",
          url: "https://p",
          shown: "2026-12-01",
        },
      },
    };
    const next = nextShownLines(log, [line("p", "policy_item", "New stage")], DATE);
    expect(next.items["p"]).toMatchObject({ title: "New stage", shown: DATE });
  });
});

describe("review round 2", () => {
  it("compares notes of one kind sharing a link: a same-day BigQuery repeat goes", async () => {
    const link = "https://cloud.google.com/bigquery/docs/release-notes";
    const a = line("vendor:a", "vendor_note", "Feature: TabFM 1.1 default model in AI.PREDICT", {
      url: link,
    });
    const b = line("vendor:b", "vendor_note", "Feature: AI.PREDICT now uses TabFM 1.1 by default", {
      url: link,
    });
    const check = await dropLineRepeats([a, b], {
      ...opts(truth([{ titles: [a.title, b.title], development: "no" }])),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([b.id]);
  });

  it("compares only the lab posts the page lists; a dropped one lets the next one in, checked too", async () => {
    const posts = Array.from({ length: 4 }, (_, i) =>
      line(`lab:${i}`, "lab_post", `Lab post ${i} about agents ${i === 3 ? "and Hermes v0.23.4" : ""}`, {
        page: "ai-models",
      }),
    );
    const release = line("release:h@v0.23.4", "release", "Hermes Agent v0.23.4 and agents");
    const ask = vi.fn(
      truth([
        { titles: [release.title, posts[0]!.title], development: "no" },
        { titles: [release.title, posts[3]!.title], development: "no" },
      ]),
    );
    const check = await dropLineRepeats([release, ...posts], {
      ...opts(ask),
      earlierDays: [],
      caps: { lab_post: 2 },
    });
    // Post 0 goes, so post 2 shows; post 3 stays past the cap: never asked, not kept, no context.
    expect(check.repeats.map((l) => l.id)).toEqual(["lab:0"]);
    expect(check.kept.map((l) => l.id)).toEqual([release.id, "lab:1", "lab:2"]);
    const asked = ask.mock.calls.map(([state]) => (state as { title: string }).title);
    expect(asked).not.toContain(posts[3]!.title);
  });

  it("checks a list's rows among themselves and against what shows (Most discussed, News & discussion)", async () => {
    const shown = lineEarlier(line("release:x@v1", "release", "Xtool v1 ships offline mode"));
    const rows = [
      { id: "hn:1", title: "Xtool v1 is out with an offline mode", url: "https://a" },
      { id: "hn:2", title: "Ytool raises funding", url: "https://b" },
      { id: "hn:3", title: "Ytool funding round closes", url: "https://c" },
    ];
    const check = await dropPostRepeats(rows, {
      ...opts(
        truth([
          { titles: [shown.title, rows[0]!.title], development: "no" },
          { titles: [rows[1]!.title, rows[2]!.title], development: "no" },
        ]),
      ),
      kind: "spotted_story",
      key: "#discussed",
      above: [shown],
      earlierLines: [],
    });
    expect(check.repeats).toEqual(["hn:1", "hn:3"]);
    expect(check.of.get("hn:3")?.id).toBe("hn:2");
    expect(Object.keys(check.nextCache!.items).every((k) => /#discussed(#pair)?$/.test(k))).toBe(true);
  });
});

describe("review round 4", () => {
  const POST_URL = "https://duckdb.org/2026/12/04/duckdb-2.html";
  const post = {
    id: "post:duckdb.org/2026/12/04/duckdb-2.html",
    title: "Announcing DuckDB 2.0",
    url: POST_URL,
  };
  const postLine: Earlier = { ...post, kind: "feed_post" };
  const hn = story("hn:40", "DuckDB 2.0", { url: POST_URL });

  it("a story on a news post's link is the same item: dropped unasked from Spotted", async () => {
    const ask = vi.fn(truth([]));
    const check = await dropSameDayRepeats(
      [],
      (removed) => {
        const shown = [hn].filter((s) => !removed.has(s.id));
        return { selection: shown, shown };
      },
      { ...opts(ask), above: [postLine] },
    );
    expect(ask).not.toHaveBeenCalled();
    expect(check.repeats.map((s) => s.id)).toEqual([hn.id]);
    expect(check.of.get(hn.id)?.id).toBe(post.id);
  });

  it("yesterday's news post makes today's story on its link a repeat, and yesterday's story today's post", async () => {
    const shown = await dropShownRepeats([hn], {
      ...opts(truth([])),
      log: { items: {} },
      earlierLines: [{ ...postLine, day: "2026-12-05" }],
    });
    expect(shown.repeats.map((s) => s.id)).toEqual([hn.id]);
    const news = await dropSameDayNewsRepeats([], "data", {
      ...opts(truth([])),
      posts: [post],
      earlierLines: [{ ...storyLine(hn), day: "2026-12-05" }],
    });
    expect(news.postRepeats).toEqual([post.id]);
  });

  it("a vendor note reworded since an earlier day reaches Jev, which reads both", async () => {
    const earlier: Earlier = {
      ...lineEarlier(
        line("vendor:old", "vendor_note", "TabFM 1.1 is now the default model used by AI.PREDICT"),
      ),
      day: "2026-11-24",
    };
    const now = line(
      "vendor:new",
      "vendor_note",
      "TabFM 1.1 is now available as the default model for AI.PREDICT",
    );
    const check = await dropLineRepeats([now], {
      ...opts(truth([{ titles: [earlier.title, now.title], development: "no" }])),
      earlierDays: [earlier],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([now.id]);
  });
});
