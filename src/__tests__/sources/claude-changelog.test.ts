import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { changelogPost } from "../../sources/claude-changelog.ts";
import {
  emptyState,
  fetchSiteContent,
  isMakerPage,
  nextLabsState,
  type LabsState,
} from "../../sources/labs.ts";

// Six entries of the week of 15 to 21 December 2026, their pages cut to what the parser reads.
const { feed, pages } = JSON.parse(
  fs.readFileSync(new URL("../fixtures/claude-changelog.json", import.meta.url), "utf-8"),
) as { feed: string; pages: Record<string, string> };

const entryUrl = (slug: string) => `https://claude.com/changelog/${slug}`;
const post = (slug: string, published = "2026-12-21T20:25:48.000Z") =>
  changelogPost(pages[slug]!, { title: "From the feed", link: entryUrl(slug), published });

describe("changelogPost", () => {
  it("keeps a change to the API, with what the entry says to do", () => {
    const kept = post("structured-outputs-v2");
    expect(kept).toMatchObject({
      url: entryUrl("structured-outputs-v2"),
      lastmod: "2026-12-21T20:25:48.000Z",
    });
    expect(kept?.content).toContain("update your app before you switch models");
    expect(kept?.content).toContain("schema_enforcement_failed");
    // The page goes on with other entries.
    expect(kept?.content).not.toContain("Thinking summaries");
  });

  it("keeps the data retention terms of a model", () => {
    expect(post("claude-opus-5-6-data-retention")?.content).toContain("Data is stored for 30 days");
  });

  it("keeps a dated change to Claude Code or to what administrators manage", () => {
    const published = "2026-12-18T18:54:06.000Z";
    expect(post("auto-mode-changes-february-16", published)).toBeDefined();
    expect(post("web-search-on-by-default", published)).toBeDefined();
    // Once the date has passed, it is no change ahead.
    expect(post("web-search-on-by-default", "2027-01-20T00:00:00.000Z")).toBeUndefined();
  });

  it("leaves out the chat apps' features and Claude Code news without a date ahead", () => {
    expect(post("claude-finds-verification-codes", "2026-12-18T12:00:00.000Z")).toBeUndefined();
    expect(post("buddy-is-now-available-in-claude-code", "2026-12-15T21:04:35.000Z")).toBeUndefined();
  });
});

describe("Anthropic's launch pages and changelog", () => {
  const LAUNCH = "/claude-opus-5-6-and-sonnet-5-6";
  const site = (path: string) => `https://www.anthropic.com${path}`;
  let sitemap: string[];
  let failing: Set<string>;

  beforeEach(() => {
    sitemap = ["/news/a", "/claude-opus-5-5", "/careers", "/claude-corps"];
    failing = new Set();
    // The delay between two pages passes at once.
    vi.useFakeTimers({ toFake: ["setTimeout"] }).setTimerTickMode("nextTimerAsync");
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (failing.has(url)) return new Response("", { status: 503 });
      if (url.endsWith("/sitemap.xml")) {
        const urls = sitemap.map((p) => `<url><loc>${site(p)}</loc><lastmod>2026-12-21</lastmod></url>`);
        return new Response(`<urlset>${urls.join("")}</urlset>`);
      }
      if (url === "https://claude.com/changelog/rss.xml") return new Response(feed);
      return new Response(pages[url.split("/").at(-1)!] ?? "<title>A post</title><main>Its text.</main>");
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** The state before launch pages and the changelog were read, last checked at `lastChecked`. */
  const before = (lastChecked: string): LabsState => {
    const state = emptyState();
    state.anthropic = { lastChecked, seenUrls: { [site("/news/a")]: "2026-12-20" } };
    return state;
  };
  /** What a run lists; `saved` when its page replaces the day's earlier one. */
  const run = async (state: LabsState, date: string, { saved } = { saved: true }) => {
    const result = await fetchSiteContent("anthropic", state, date);
    if (saved) Object.assign(state, nextLabsState(state, [result]));
    return result.newItems.map((i) => i.url);
  };

  it("does not report the pages online before it read them", async () => {
    const state = before("2026-12-27T05:30:00.000Z");
    expect(await run(state, "2026-12-28")).toEqual([]);
    expect(state.anthropic.seenUrls).toHaveProperty([site("/claude-opus-5-5")]);
    expect(state.anthropic.seenUrls).toHaveProperty([entryUrl("structured-outputs-v2")]);
    // Root pages that launch no model are not read.
    expect(state.anthropic.seenUrls).not.toHaveProperty([site("/careers")]);
    expect(state.anthropic.seenUrls).not.toHaveProperty([site("/claude-corps")]);
  });

  it("reports the next launch page, once", async () => {
    const state = before("2026-12-27T05:30:00.000Z");
    await run(state, "2026-12-28");
    sitemap.push(LAUNCH);
    expect(await run(state, "2026-12-29")).toEqual([site(LAUNCH)]);
    // A same-day re-run lists it again, the next day does not.
    expect(await run(state, "2026-12-29")).toEqual([site(LAUNCH)]);
    expect(await run(state, "2026-12-30")).toEqual([]);
  });

  it("reports the changelog entries since the last run that a developer may have to act on", async () => {
    const state = before("2026-12-21T06:00:00.000Z");
    const kept = [entryUrl("structured-outputs-v2"), entryUrl("claude-opus-5-6-data-retention")];
    expect(await run(state, "2026-12-22")).toEqual(kept);
    expect(await run(state, "2026-12-22")).toEqual(kept);
    expect(await run(state, "2026-12-23")).toEqual([]);
  });

  it("asks again about an entry whose page failed", async () => {
    const state = before("2026-12-21T06:00:00.000Z");
    failing.add(entryUrl("structured-outputs-v2"));
    expect(await run(state, "2026-12-22")).toEqual([entryUrl("claude-opus-5-6-data-retention")]);
    failing.clear();
    expect(await run(state, "2026-12-23")).toEqual([entryUrl("structured-outputs-v2")]);
  });

  it.each([
    ["an entry's page", entryUrl("structured-outputs-v2"), [entryUrl("claude-opus-5-6-data-retention")]],
    ["the changelog", "https://claude.com/changelog/rss.xml", []],
    ["the sitemap", "https://www.anthropic.com/sitemap.xml", []],
  ])("lists an entry again after a re-run of the day on which %s failed", async (_name, url, left) => {
    const kept = [entryUrl("structured-outputs-v2"), entryUrl("claude-opus-5-6-data-retention")];
    for (const next of ["2026-12-22", "2026-12-23"]) {
      const state = before("2026-12-21T06:00:00.000Z");
      expect(await run(state, "2026-12-22")).toEqual(kept);
      failing.add(url);
      expect(await run(state, "2026-12-22")).toEqual(left);
      failing.clear();
      // The re-run's page replaced the one that listed them. The next day lists only those it lacked.
      const missed = next === "2026-12-22" ? kept : kept.filter((u) => !left.includes(u));
      expect(await run(state, next)).toEqual(missed);
    }
  });

  it.each([
    ["the changelog", "https://claude.com/changelog/rss.xml"],
    ["the sitemap", "https://www.anthropic.com/sitemap.xml"],
  ])("lists an entry once when a re-run on which %s failed had no page", async (_name, url) => {
    const kept = [entryUrl("structured-outputs-v2"), entryUrl("claude-opus-5-6-data-retention")];
    const state = before("2026-12-21T06:00:00.000Z");
    expect(await run(state, "2026-12-22")).toEqual(kept);
    failing.add(url);
    expect(await run(state, "2026-12-22", { saved: false })).toEqual([]);
    failing.clear();
    const nextDay = structuredClone(state);
    expect(await run(nextDay, "2026-12-23")).toEqual([]);
    // A third run of the day has them: its page replaces the first one's.
    expect(await run(state, "2026-12-22")).toEqual(kept);
  });

  it("misses no entry when the changelog's first reading fails", async () => {
    const state = before("2026-12-21T06:00:00.000Z");
    failing.add("https://claude.com/changelog/rss.xml");
    expect(await run(state, "2026-12-22")).toEqual([]);
    failing.clear();
    const kept = [entryUrl("structured-outputs-v2"), entryUrl("claude-opus-5-6-data-retention")];
    expect(await run(state, "2026-12-23")).toEqual(kept);
  });

  it("keeps the lab's posts when the changelog cannot be read", async () => {
    const state = before("2026-12-21T06:00:00.000Z");
    failing.add("https://claude.com/changelog/rss.xml");
    sitemap.push("/news/b");
    expect(await run(state, "2026-12-22")).toEqual([site("/news/b")]);
  });

  it("says that the changelog could not be read, and only then", async () => {
    const fetched = () => fetchSiteContent("anthropic", before("2026-12-21T06:00:00.000Z"), "2026-12-22");
    expect(await fetched()).not.toHaveProperty("changelogFailed");
    failing.add("https://claude.com/changelog/rss.xml");
    expect(await fetched()).toMatchObject({ fetchSuccess: true, changelogFailed: true });
  });
});

describe("isMakerPage", () => {
  it.each([
    ["https://www.anthropic.com/claude-opus-5-6", true],
    ["https://api-docs.deepseek.com/zh-cn/updates/", true],
    ["https://mistral.ai/news/mistral-5/", true],
    // Makers' pages on Hacker News in December 2026 that the list missed.
    ["https://docs.cloud.google.com/gemini/platform/models/gemini/helium", true],
    ["https://aistudio.google.com/docs/whats-new-gemini-helium", true],
    ["https://www.primeintellect.ai/pretraining", true],
    ["https://hy.tencent.ai/research/hymath?langVersion=en", true],
    ["https://thinkingmachines.ai/news/inkling-interaction/", true],
    // A maker's forum holds its users' posts.
    ["https://community.openai.com/t/chatgpt-passes-data-between-connectors/1", false],
    ["https://discuss.ai.google.dev/t/gemini-api/1", false],
    ["https://notmistral.ai/news", false],
    ["https://openrouter.ai/mistralai/mistral-5-flash", false],
    ["not a url", false],
  ])("%s: %s", (url, expected) => {
    expect(isMakerPage(url)).toBe(expected);
  });
});
