import { describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import {
  fallbackTopic,
  popularOnTopic,
  routeStories,
  spottedTraceFile,
  PAGE_OF_TOPIC,
  topicOf,
  topicProbability,
  type TopicAnswers,
} from "../../spotted/topics.ts";
import type { Story } from "../../spotted/pool.ts";

const DATE = "2026-10-22";
const MODEL = "jev-2026-10";

const choice = (key: string) => ({ choice: key, confidence: 0.9, probabilities: { [key]: 0.9 } });
const answers = (key: string): TopicAnswers => ({ topic: choice(key) });
const answer =
  (key: string): AskJev =>
  async () => ({ model: MODEL, answers: answers(key) });

const story = (id: string, title: string, description?: string): Story => ({
  id: `hn:${id}`,
  source: "hn",
  title,
  url: `https://www.example.com/${id}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
  points: 1,
  comments: 0,
  published: "2026-10-22T00:00:00Z",
  ...(description ? { description } : {}),
});

describe("topicOf", () => {
  it("returns the chosen topic", () => {
    expect(topicOf(answers("research"))).toBe("research");
  });

  it("throws on a key outside the list", () => {
    expect(() => topicOf(answers("science"))).toThrow(/Unexpected/);
    expect(() => topicOf({} as TopicAnswers)).toThrow(/Unexpected/);
  });

  // Verdicts saved before the data topic split in two (2026-12) chose `data`.
  it("splits a saved data verdict by its story: a platform or vendor is Data Platforms'", () => {
    expect(topicOf(answers("data"), { title: "Snowflake buys a Postgres company" })).toBe("data_platforms");
    expect(topicOf(answers("data"), { title: "DuckDB 2.0 released" })).toBe("data_stack");
    expect(() => topicOf(answers("data"))).toThrow(/Unexpected/);
  });
});

describe("topicProbability", () => {
  it("reads the chosen topic's probability, a saved data verdict's under data", () => {
    expect(topicProbability(answers("data_stack"), "data_stack")).toBe(0.9);
    expect(topicProbability(answers("data"), "data_platforms")).toBe(0.9);
    expect(topicProbability(answers("models"), "data_stack")).toBeUndefined();
  });

  // 2026-12-13: Schanuel's conjecture (120 points) had research 0.56 and models 0.04, both the
  // models page, and fell under the topic bar.
  it("adds the topics that share the chosen topic's page", () => {
    const split: TopicAnswers = {
      topic: {
        choice: "research",
        confidence: 0.49,
        probabilities: { research: 0.56, models: 0.04, other: 0.39 },
      },
    };
    expect(topicProbability(split, "research")).toBeCloseTo(0.6);
    const off: TopicAnswers = {
      topic: { choice: "other", confidence: 0.5, probabilities: { other: 0.5, policy: 0.45 } },
    };
    expect(topicProbability(off, "other")).toBe(0.5);
  });
});

describe("PAGE_OF_TOPIC", () => {
  it("sends models and research to the models page and drops policy and other", () => {
    expect(PAGE_OF_TOPIC).toEqual({
      agents: "agents",
      models: "models",
      research: "models",
      data_platforms: "data",
      data_stack: "stack",
      policy: null,
      other: null,
    });
  });
});

describe("fallbackTopic", () => {
  it("tries policy, data, agents, research, models, else other", () => {
    expect(fallbackTopic({ title: "DeepSeek banned from U.S. federal civilian agencies" })).toBe("policy");
    expect(fallbackTopic({ title: "An LLM agent that writes SQL for DuckDB" })).toBe("data_stack");
    expect(fallbackTopic({ title: "A coding agent paper with a new model" })).toBe("agents");
    expect(fallbackTopic({ title: "A paper on a new model" })).toBe("research");
    expect(fallbackTopic({ title: "Qwen 4 released" })).toBe("models");
    expect(fallbackTopic({ title: "AI is eating my job" })).toBe("other");
  });

  it("reads the description too", () => {
    expect(fallbackTopic({ title: "Show HN: Rill", description: "A lakehouse in one binary" })).toBe(
      "data_stack",
    );
  });

  it("splits data: a story naming a data platform or vendor is Data Platforms'", () => {
    expect(fallbackTopic({ title: "Databricks raises at a $100B valuation" })).toBe("data_platforms");
    expect(fallbackTopic({ title: "Amazon Redshift adds Iceberg writes" })).toBe("data_platforms");
    expect(fallbackTopic({ title: "Migrating from BigQuery to DuckDB" })).toBe("data_platforms");
    expect(fallbackTopic({ title: "Apache Iceberg 2.0 and the data lake" })).toBe("data_stack");
    // "Fabric" alone is an ordinary word.
    expect(fallbackTopic({ title: "A fabric of agents" })).toBe("agents");
  });
});

describe("routeStories", () => {
  it("asks Jev for the title, description and site, and caches the answer", async () => {
    const ask = vi.fn(answer("models"));
    const s = story("1", "Voxtral 3", "Mistral's speech model");
    const { topics, judgment } = await routeStories([s], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask,
    });
    expect(ask.mock.calls[0]![0]).toEqual({
      title: "Voxtral 3",
      description: "Mistral's speech model",
      site: "example.com",
    });
    expect(topics.get(s.id)).toBe("models");
    expect(judgment.nextCache?.items[s.id]).toMatchObject({ answers: answers("models"), decided: DATE });
  });

  // Data and AI have equal standing (M-26): the off-page topics do not assume a story is about AI.
  it("asks the policy and other topics for data and AI alike", async () => {
    const ask = vi.fn(answer("other"));
    await routeStories([story("q", "Anything")], { apiKey: "k", cache: { items: {} }, dateStr: DATE, ask });
    const { criteria } = (
      ask.mock.calls[0]![1] as {
        topic: { criteria: Record<string, { what: string; examples: string[] }> };
      }
    ).topic;
    const text = (key: string) => [criteria[key]!.what, ...criteria[key]!.examples].join(" | ");
    expect(text("policy")).toMatch(/data/i);
    expect(text("other")).toMatch(/data/i);
    expect(criteria["other"]!.examples).toContain("a story only loosely about data or AI");
  });

  // An opening names tools in passing; the topic is the story's, from its title and description.
  it("does not send a story's article opening", async () => {
    const ask = vi.fn(answer("agents"));
    const s = { ...story("o", "Multiagent coding is the future"), opening: "A month with Claude Code." };
    await routeStories([s], { apiKey: "k", cache: { items: {} }, dateStr: DATE, ask });
    expect(ask.mock.calls[0]![0]).toEqual({ title: "Multiagent coding is the future", site: "example.com" });
  });

  it("reuses a saved topic without asking", async () => {
    const ask = vi.fn(answer("models"));
    const s = story("2", "Anything");
    const cache = {
      items: {
        [s.id]: { title: "Anything", answers: answers("models"), pinned: true as const, lastSeen: DATE },
      },
    };
    const { topics } = await routeStories([s], { apiKey: "k", cache, dateStr: DATE, ask });
    expect(ask).not.toHaveBeenCalled();
    expect(topics.get(s.id)).toBe("models");
  });

  it("routes a data verdict saved before the split without error or a new question", async () => {
    const ask = vi.fn(answer("models"));
    const [platform, stack] = [story("p", "Snowflake Cortex adds agents"), story("s", "Polars 2.0")];
    const saved = (title: string) => ({
      title,
      answers: answers("data"),
      lastSeen: DATE,
      decided: "2026-11-30",
    });
    const cache = { items: { [platform.id]: saved(platform.title), [stack.id]: saved(stack.title) } };
    const { topics, judgment } = await routeStories([platform, stack], {
      apiKey: "k",
      cache,
      dateStr: DATE,
      ask,
    });
    expect(ask).not.toHaveBeenCalled();
    expect(judgment.rankedBy).toBe("jev");
    expect(topics.get(platform.id)).toBe("data_platforms");
    expect(topics.get(stack.id)).toBe("data_stack");
    expect(PAGE_OF_TOPIC[topics.get(platform.id)!]).toBe("data");
    expect(PAGE_OF_TOPIC[topics.get(stack.id)!]).toBe("stack");
  });

  it("falls back to keywords without a key, and when Jev answers outside the list", async () => {
    const s = story("3", "Postgres 19 released");
    expect((await routeStories([s], { cache: { items: {} }, dateStr: DATE })).topics.get(s.id)).toBe(
      "data_stack",
    );
    const routed = await routeStories([s], {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: answer("science"),
    });
    expect(routed.judgment.rankedBy).toBe("keywords");
    expect(routed.topics.get(s.id)).toBe("data_stack");
  });
});

describe("popularOnTopic", () => {
  const topics: Record<string, [string, number]> = {
    "Judge bans Meta glasses in the Netherlands": ["policy", 0.9],
    "Neutrino-2: Frontier 26B Reasoning in 4.8 GB": ["models", 0.95],
    "Internet Friends": ["other", 0.97],
    "Everything Is Shit Now": ["models", 0.4],
  };
  const ask: AskJev = async (state) => {
    const [topic, p] = topics[(state as { title: string }).title]!;
    return {
      model: MODEL,
      answers: { topic: { choice: topic, confidence: p, probabilities: { [topic]: p } } },
    };
  };

  it("keeps the stories that are about AI, data or their law after all, and saves every verdict", async () => {
    const stories = Object.keys(topics).map((title, i) => story(String(i), title));
    const { kept, offTopic, routing } = await popularOnTopic(stories, {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask,
    });
    expect(kept.map((s) => s.title)).toEqual([
      "Judge bans Meta glasses in the Netherlands",
      "Neutrino-2: Frontier 26B Reasoning in 4.8 GB",
    ]);
    expect(offTopic.map((s) => s.title)).toEqual(["Internet Friends", "Everything Is Shit Now"]);
    expect(Object.keys(routing.judgment.nextCache?.items ?? {})).toHaveLength(4);
  });

  it("decides by keywords without Jev", async () => {
    const stories = [story("1", "Judge bans Meta glasses in the Netherlands"), story("2", "Shellvetica")];
    const { kept } = await popularOnTopic(stories, { cache: null, dateStr: DATE });
    expect(kept.map((s) => s.id)).toEqual(["hn:1"]);
  });

  it("lists an off-topic one in the trace", async () => {
    const popular = await popularOnTopic([story("9", "Internet Friends")], {
      apiKey: "k",
      cache: null,
      dateStr: DATE,
      ask,
    });
    const routing = await routeStories([], { cache: null, dateStr: DATE });
    const trace = JSON.parse(
      spottedTraceFile([], routing, new Set(), { rows: [], dropped: new Map(), popular, sources: {} }),
    ) as { items: Record<string, unknown>[] };
    expect(trace.items).toEqual([
      expect.objectContaining({
        id: "hn:9",
        topic: expect.objectContaining({ choice: "other" }),
        shown: false,
        dropped_reason: "routing",
      }),
    ]);
  });
});

describe("spottedTraceFile", () => {
  it("marks a talked-about story talked_about, with no drop reason", async () => {
    const [row, talked, other] = [story("1", "a"), story("2", "b"), story("3", "c")];
    const routing = await routeStories([row, talked, other], {
      cache: null,
      dateStr: DATE,
      ask: answer("agents"),
      apiKey: "k",
    });
    const trace = JSON.parse(
      spottedTraceFile([row, talked, other], routing, new Set([row.id, talked.id]), {
        rows: [{ id: row.id, n: 1 }],
        dropped: new Map([
          [talked.id, "routing"],
          [other.id, "routing"],
        ]),
        talkedAbout: new Set([talked.id]),
        sources: {},
      }),
    ) as { items: Record<string, unknown>[] };
    const byId = (id: string) => trace.items.find((i) => i["id"] === id)!;
    expect(byId(row.id)).toMatchObject({ rendered: true, rank: 1 });
    expect(byId(talked.id)).toMatchObject({ shown: true, rendered: false, talked_about: true });
    expect(byId(talked.id)).not.toHaveProperty("dropped_reason");
    expect(byId(other.id)).toMatchObject({ shown: false, dropped_reason: "routing" });
  });
});
