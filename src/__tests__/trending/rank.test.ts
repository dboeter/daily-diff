import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buildRadarCandidates,
  lastWeekFigures,
  lastWeekKeys,
  loadStarHistory,
  mergeRows,
  MIN_STARS,
  NEW_REPO_MIN_STARS,
  nextStarHistory,
  radarPool,
  rankGithubRepos,
  reachesReport,
  selectTrendingReport,
  saveStarHistory,
  starBaseline,
  summaryRows,
  urlMerge,
  type GithubRow,
  type RadarRow,
  type StarHistory,
} from "../../trending/rank.ts";
import type { AskJev, DroppedReason } from "../../core/jev.ts";
import type { Classification } from "../../trending/classify.ts";
import { GitHubApiError } from "../../core/github.ts";
import {
  composeTrendingReport,
  EMPTY_NPM,
  EMPTY_OPENROUTER,
  type SearchRepo,
  type TrendingRepo,
} from "../../trending/compose.ts";
import type { OpenRouterApp } from "../../sources/openrouter.ts";
import type { NpmData, NpmPackage } from "../../trending/npm.ts";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const DATE = "2026-10-05";
/** A creation date 4 days before DATE: a new repo whose stars are all this week's. */
const NEW = "2026-10-01T00:00:00Z";

function trending(fullName: string, o: Partial<TrendingRepo> = {}): TrendingRepo {
  return {
    fullName,
    description: "",
    language: "",
    periodStars: 0,
    totalStars: 0,
    forks: 0,
    url: `https://github.com/${fullName}`,
    ...o,
  };
}

function search(fullName: string, o: Partial<SearchRepo> = {}): SearchRepo {
  return {
    fullName,
    description: "A coding tool",
    language: null,
    stargazersCount: 0,
    pushedAt: "2026-10-04T00:00:00Z",
    createdAt: "2024-01-01T00:00:00Z",
    url: `https://github.com/${fullName}`,
    topic: "coding-agent",
    ...o,
  };
}

function app(appId: number, o: Partial<OpenRouterApp> = {}): OpenRouterApp {
  return {
    appId,
    title: `App ${appId}`,
    description: "",
    url: "",
    categories: [],
    createdAt: "2025-01-01T00:00:00Z",
    weekTokens: 0,
    dayRank: null,
    weekRank: 10,
    monthRank: 20,
    growthPercent: null,
    ...o,
  };
}

/** weekly 1,000 / monthly 4,000 = momentum 1.1x (not new). */
function pkg(name: string, o: Partial<NpmPackage> = {}): NpmPackage {
  return {
    name,
    description: "",
    weekly: 1000,
    monthly: 4000,
    url: `https://www.npmjs.com/package/${name}`,
    lastPublish: "2026-10-01",
    ...o,
  };
}

const npmData = (rising: NpmPackage[], top: NpmPackage[] = []): NpmData => ({
  rising,
  top,
  fetchSuccess: true,
});
const NO_NPM = npmData([]);
/** `count` OpenRouter apps listed this week (🆕), ids 0…count-1. */
const newApps = (count: number) => Array.from({ length: count }, (_, i) => app(i, { createdAt: NEW }));
const IN_SCOPE: Classification = { category: null, standalone: null };

/** Classify every candidate in scope. */
const allInScope = (rows: { keys: string[] }[]) => new Map(rows.map((r) => [r.keys[0]!, IN_SCOPE]));

// ---------------------------------------------------------------------------
// rankGithubRepos
// ---------------------------------------------------------------------------

describe("rankGithubRepos", () => {
  it("merges by fullName: trending numbers, search topic and creation date", () => {
    const rows = rankGithubRepos(
      [
        trending("a/x", {
          periodStars: 50,
          totalStars: 1000,
          language: "Rust",
          description: "from trending",
        }),
        trending("b/y", { periodStars: 10 }),
      ],
      [
        search("A/X", { stargazersCount: 999, topic: "harness", language: "Go", description: "s" }),
        search("b/y", { stargazersCount: 500, language: "Go", description: "from search" }),
      ],
      DATE,
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      key: "github:a/x",
      totalStars: 1000,
      language: "Rust",
      description: "from trending",
      topic: "harness",
      gain: 50,
      starsCell: "1,000 (+50, +5.3%)",
    });
    // Trending total missing (0) → search total; empty trending fields fall back too.
    expect(rows[1]).toMatchObject({
      totalStars: 500,
      language: "Go",
      description: "from search",
      starsCell: "500 (+10, +2%)",
    });
  });

  it("takes the gain from the trending page, the star history, the age, then the history API", () => {
    const rows = rankGithubRepos(
      [trending("t/week", { periodStars: 300, totalStars: 86_392 })],
      [
        search("s/old-small", { stargazersCount: 100 }),
        search("s/old-big", { stargazersCount: 86_392 }),
        search("s/snap", { stargazersCount: 1200 }),
        // Created 5 days ago: every star is this week's.
        search("s/new", { stargazersCount: 900, createdAt: "2026-09-30T00:00:00Z" }),
        // A week old: some stars may predate the window, so it needs the API.
        search("s/week-old", { stargazersCount: 800, createdAt: "2026-09-28T00:00:00Z" }),
        search("s/fetched", { stargazersCount: 5000 }),
        // New and on the trending page: GitHub's own count wins.
        search("t/week", { createdAt: "2026-10-01T00:00:00Z" }),
      ],
      DATE,
      hist({ "s/snap": [["2026-09-28", 1000]], "t/week": [["2026-09-28", 1]] }),
      new Map([
        ["s/fetched", 120],
        ["s/snap", 1],
      ]),
    );
    expect(rows.map((r) => [r.fullName, r.gain, r.gainFrom])).toEqual([
      ["s/new", 900, "age"],
      ["t/week", 300, "trending"],
      ["s/snap", 200, "snapshot"],
      ["s/fetched", 120, "api"],
      ["s/old-big", null, null],
      ["s/week-old", null, null],
      ["s/old-small", null, null],
    ]);
  });

  it("computes a relative gain only over a baseline of at least 100 stars", () => {
    const rows = rankGithubRepos(
      [],
      [
        search("s/big", { stargazersCount: 10_000 }),
        search("s/edge", { stargazersCount: 150 }),
        search("s/under", { stargazersCount: 149 }),
        search("s/new", { stargazersCount: 300, createdAt: "2026-10-03T00:00:00Z" }),
      ],
      DATE,
      undefined,
      new Map([
        ["s/big", 812],
        ["s/edge", 50],
        ["s/under", 50],
      ]),
    );
    const row = (name: string) => rows.find((r) => r.fullName === name)!;
    expect(row("s/big").relative).toBeCloseTo(812 / 9188);
    expect(row("s/edge").relative).toBe(0.5);
    expect(row("s/under").relative).toBeNull();
    expect(row("s/new").relative).toBeNull();
  });

  it("formats each stars cell", () => {
    const rows = rankGithubRepos(
      [
        trending("t/full", { periodStars: 1851, totalStars: 86_392 }),
        trending("t/no-total", { periodStars: 1851 }),
      ],
      [
        search("s/new", { stargazersCount: 1240, createdAt: "2026-10-01T12:00:00Z" }),
        search("s/fast", { stargazersCount: 400 }),
        search("s/down", { stargazersCount: 1000 }),
        search("s/flat", { stargazersCount: 100_000 }),
        search("s/old", { stargazersCount: 86_392 }),
      ],
      DATE,
      undefined,
      new Map([
        ["s/fast", 200],
        ["s/down", -3],
        ["s/flat", 0],
      ]),
    );
    const cell = (name: string) => rows.find((r) => r.fullName === name)!.starsCell;
    expect(cell("t/full")).toBe("86,392 (+1,851, +2.2%)");
    expect(cell("t/no-total")).toBe("(+1,851)");
    expect(cell("s/new")).toBe("1,240 (+1,240)");
    expect(cell("s/fast")).toBe("400 (+200, +100%)");
    expect(cell("s/down")).toBe("1,000 (-3, -0.3%)");
    expect(cell("s/flat")).toBe("100,000 (+0, 0%)");
    expect(cell("s/old")).toBe("86,392");
  });

  it("dates creation in UTC and flags repos up to 14 days old", () => {
    const rows = rankGithubRepos(
      [],
      [
        // 2026-09-21 is 14 days before DATE; a minute before its start is 15.
        search("s/edge", { createdAt: "2026-09-21T00:00:00Z" }),
        search("s/old", { createdAt: "2026-09-20T23:59:00Z" }),
      ],
      DATE,
    );
    const row = (name: string) => rows.find((r) => r.fullName === name)!;
    expect(row("s/edge")).toMatchObject({ isNew: true, gain: null, starsCell: "0" });
    expect(row("s/old").isNew).toBe(false);
  });

  it("leaves topic unset for trending-page-only repos", () => {
    const [row] = rankGithubRepos([trending("t/only", { periodStars: 5 })], [], DATE);
    expect(row).not.toHaveProperty("topic");
    expect(row!.isNew).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// buildRadarCandidates
// ---------------------------------------------------------------------------

describe("buildRadarCandidates", () => {
  const signal = (rows: RadarRow[], key: string) => rows.find((r) => r.keys[0] === key)!.signals[0];

  it("drops a new app with neither description nor usage, and keeps an older one", () => {
    const rows = buildRadarCandidates(
      [
        app(1, { createdAt: "2026-09-21T10:00:00Z", weekRank: null, monthRank: null, description: "" }),
        app(2, {
          createdAt: "2026-09-21T10:00:00Z",
          weekRank: null,
          monthRank: null,
          description: "A CLI agent.",
        }),
        app(3, { createdAt: "2026-01-01T10:00:00Z", weekRank: null, monthRank: null, description: "" }),
      ],
      NO_NPM,
      [],
      DATE,
    );
    expect(rows.map((r) => r.keys[0])).toEqual(["openrouter:2", "openrouter:3"]);
  });

  it("formats OpenRouter signals and flags apps listed in the last 14 days as new", () => {
    const rows = buildRadarCandidates(
      [
        app(1, { weekRank: 12, monthRank: null, weekTokens: 2_640_000_000_000, growthPercent: 776 }),
        app(2, { weekRank: 3, monthRank: 5, growthPercent: -12 }),
        app(3, { createdAt: "2026-09-21T10:00:00Z" }),
        app(4, { createdAt: "2026-09-20T10:00:00Z" }),
        app(5, { weekRank: null, monthRank: null }),
      ],
      NO_NPM,
      [],
      DATE,
    );
    // Ranked this week but not this month is Rising, not New.
    // OpenRouter's own growth figure is not shown: its baseline is not last week's page (T15).
    expect(signal(rows, "openrouter:1")).toBe("week #12 / month —, 2.64T tokens/week");
    expect(signal(rows, "openrouter:2")).toBe("week #3 / month #5");
    // Listed 14 days ago: new; 15 days: not.
    expect(signal(rows, "openrouter:3")).toBe("🆕 week #10 / month #20");
    expect(signal(rows, "openrouter:4")).toBe("week #10 / month #20");
    expect(signal(rows, "openrouter:5")).toBe("week — / month —");
    expect(rows.find((r) => r.keys[0] === "openrouter:3")).toMatchObject({
      sources: ["OpenRouter"],
      isNew: true,
    });
  });

  it("shows each figure against the one last week's page saved, and none without one", () => {
    // 2026-10-19 → 10-26: Claude Code 9.92T → 12.67T is +28%, @reason-machines/cli 22,777 → 30,245 is +33%;
    // the page showed OpenRouter's "+34%" and npm's "2.3x" (T15).
    const previous = lastWeekFigures(
      {
        repos: {},
        figures: { "2026-10-19": { "openrouter:1": 9.92e12, "npm:@reason-machines/cli": 22_777 } },
      },
      "2026-10-26",
    );
    const rows = buildRadarCandidates(
      [app(1, { weekRank: 2, monthRank: 2, weekTokens: 12.67e12 }), app(2, { weekTokens: 1e9 })],
      npmData([], [pkg("@reason-machines/cli", { weekly: 30_245, monthly: 60_000 })]),
      [],
      "2026-10-26",
      previous,
    );
    expect(signal(rows, "openrouter:1")).toBe(
      "week #2 / month #2, 12.67T tokens/week (+28% vs previous week)",
    );
    expect(signal(rows, "npm:@reason-machines/cli")).toBe("30,245 downloads/week (+33% vs previous week)");
    expect(signal(rows, "openrouter:2")).toBe("week #10 / month #20, 1.0B tokens/week");
    // The previous run is "last week" whatever its distance: 6 days back here.
    expect(
      lastWeekFigures({ repos: {}, figures: { "2026-10-20": { "openrouter:1": 1 } } }, "2026-10-26").get(
        "openrouter:1",
      ),
    ).toBe(1);
  });

  it("gives an app without a description its GitHub repo's description", () => {
    const github = rankGithubRepos(
      [],
      [
        {
          fullName: "deepseek-ai/deepseek-harness",
          description: "A harness for DeepSeek models.",
          language: "Rust",
          stargazersCount: 5000,
          pushedAt: "2026-10-04T00:00:00Z",
          createdAt: "2026-01-01T00:00:00Z",
          url: "https://github.com/deepseek-ai/deepseek-harness",
          topic: "agent-harness",
        },
      ],
      DATE,
    );
    const rows = buildRadarCandidates(
      [
        app(1, { description: "", url: "https://github.com/deepseek-ai/deepseek-harness" }),
        app(2, { description: "" }),
      ],
      NO_NPM,
      github,
      DATE,
    );
    expect(rows.find((r) => r.keys[0] === "openrouter:1")!.description).toBe(
      "A harness for DeepSeek models.",
    );
    expect(rows.find((r) => r.keys[0] === "openrouter:2")!.description).toBe("");
  });

  it("formats npm signals and never flags a package as new, whatever its momentum", () => {
    const rows = buildRadarCandidates(
      [],
      npmData(
        [pkg("at-three", { weekly: 700, monthly: 1000 })],
        [pkg("steady", { weekly: 12_560, monthly: 100_000 })],
      ),
      [],
      DATE,
    );
    expect(signal(rows, "npm:at-three")).toBe("700 downloads/week");
    expect(signal(rows, "npm:steady")).toBe("12,560 downloads/week");
    expect(rows.find((r) => r.keys[0] === "npm:steady")).toMatchObject({ sources: ["npm"], isNew: false });
  });

  it("takes only new GitHub rows, always 🆕, with the stars cell as signal", () => {
    const github = rankGithubRepos(
      [],
      [search("s/new", { stargazersCount: 1240, createdAt: "2026-09-26T00:00:00Z" }), search("s/old")],
      DATE,
      undefined,
      new Map([["s/new", 1000]]),
    );
    const rows = buildRadarCandidates([], NO_NPM, github, DATE);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      keys: ["github:s/new"],
      name: "s/new",
      sources: ["GitHub"],
      signals: ["🆕 1,240 (+1,000, +417%)"],
      isNew: true,
    });
  });

  it("leaves new GitHub repos under 500 stars off the Radar", () => {
    const github = rankGithubRepos(
      [],
      [
        search("s/small", { createdAt: NEW, stargazersCount: NEW_REPO_MIN_STARS - 1 }),
        search("s/big", { createdAt: NEW, stargazersCount: NEW_REPO_MIN_STARS }),
      ],
      DATE,
    );
    expect(buildRadarCandidates([], NO_NPM, github, DATE).map((r) => r.keys[0])).toEqual(["github:s/big"]);
  });

  it("orders 🆕 first, then by relative position, ties OpenRouter > npm > GitHub", () => {
    const github = rankGithubRepos([], [search("g/new", { createdAt: NEW, stargazersCount: 1030 })], DATE);
    const rows = buildRadarCandidates(
      [app(3, { createdAt: NEW }), app(1), app(2)],
      npmData([pkg("p1")], [pkg("p2"), pkg("p3")]),
      github,
      DATE,
    );
    expect(rows.map((r) => r.keys[0])).toEqual([
      "openrouter:3", // 🆕, position 0, OpenRouter before GitHub
      "github:g/new", // 🆕, position 0
      "npm:p1", // 0
      "openrouter:1", // 0.33, OpenRouter before npm
      "npm:p2", // 0.33
      "openrouter:2", // 0.67
      "npm:p3", // 0.67
    ]);
  });
});

// ---------------------------------------------------------------------------
// Merging
// ---------------------------------------------------------------------------

describe("urlMerge", () => {
  it("merges an npm package with the GitHub repo its repository URL names", () => {
    const github = rankGithubRepos(
      [],
      [search("Kilo-Org/kilocode", { createdAt: NEW, stargazersCount: 1030 })],
      DATE,
    );
    const rows = urlMerge(
      buildRadarCandidates(
        [],
        npmData([], [pkg("@kilocode/cli", { repository: "git+https://github.com/Kilo-Org/kilocode.git" })]),
        github,
        DATE,
      ),
    );
    expect(rows).toHaveLength(1);
    // The GitHub row is 🆕 and sorts first, so it gives the name.
    expect(rows[0]).toMatchObject({
      keys: ["github:Kilo-Org/kilocode", "npm:@kilocode/cli"],
      name: "Kilo-Org/kilocode",
      sources: ["GitHub", "npm"],
      signals: ["🆕 1,030 (+1,030)", "1,000 downloads/week"],
      isNew: true,
    });
  });

  it("parses git@ and https repository URLs alike", () => {
    const rows = urlMerge(
      buildRadarCandidates(
        [app(1, { url: "https://github.com/acme/agent#readme" })],
        npmData([], [pkg("acme-agent", { repository: "git@github.com:Acme/Agent.git" })]),
        [],
        DATE,
      ),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.sources).toEqual(["OpenRouter", "npm"]);
  });

  it("merges an OpenRouter site root with an npm homepage on the same host", () => {
    const rows = urlMerge(
      buildRadarCandidates(
        [app(1, { url: "https://www.kilo.ai/" })],
        npmData([], [pkg("kilo", { homepage: "https://kilo.ai" })]),
        [],
        DATE,
      ),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.links).toContain("host:kilo.ai");
  });

  it("does not host-merge a URL with a path", () => {
    const rows = urlMerge(
      buildRadarCandidates(
        [app(1, { url: "https://openai.com/codex/" })],
        npmData([], [pkg("other-openai-tool", { homepage: "https://openai.com" })]),
        [],
        DATE,
      ),
    );
    expect(rows).toHaveLength(2);
  });

  it("merges transitively, at the earliest member's position, joining sources and signals", () => {
    const github = rankGithubRepos(
      [],
      [search("kilo-org/kilocode", { createdAt: NEW, stargazersCount: 1030, description: null })],
      DATE,
    );
    const rows = urlMerge(
      buildRadarCandidates(
        [app(1), app(2, { title: "Kilo Code", url: "https://kilo.ai/", description: "VS Code agent" })],
        npmData(
          [],
          [
            pkg("kilo", {
              homepage: "https://kilo.ai",
              repository: "https://github.com/Kilo-Org/kilocode",
            }),
          ],
        ),
        github,
        DATE,
      ),
    );
    // Candidates: github (🆕), openrouter:1, npm:kilo, openrouter:2 → github absorbs npm, npm absorbs openrouter:2.
    expect(rows.map((r) => r.keys)).toEqual([
      ["github:kilo-org/kilocode", "npm:kilo", "openrouter:2"],
      ["openrouter:1"],
    ]);
    expect(rows[0]).toMatchObject({
      name: "kilo-org/kilocode",
      description: "VS Code agent",
      sources: ["GitHub", "npm", "OpenRouter"],
    });
    expect(rows[0]!.signals).toHaveLength(3);
  });
});

describe("mergeRows", () => {
  const row = (key: string, o: Partial<RadarRow> = {}): RadarRow => ({
    keys: [key],
    name: key,
    url: `https://${key}.example`,
    description: "",
    sources: ["npm"],
    signals: [key],
    isNew: false,
    links: [],
    ...o,
  });

  it("places a merged row at its earliest member and takes its name and url", () => {
    const merged = mergeRows(
      [row("a"), row("b"), row("c", { description: "from c", isNew: true, sources: ["GitHub"] })],
      [["c", "a"]],
    );
    expect(merged.map((r) => r.keys)).toEqual([["a", "c"], ["b"]]);
    expect(merged[0]).toMatchObject({
      name: "a",
      url: "https://a.example",
      description: "from c",
      sources: ["npm", "GitHub"],
      signals: ["a", "c"],
      isNew: true,
    });
  });

  it("follows pairs that name any member key and ignores unknown keys", () => {
    const merged = mergeRows(
      [row("a"), row("b"), row("c"), row("d")],
      [
        ["b", "c"],
        ["d", "c"],
        ["x", "a"],
      ],
    );
    expect(merged.map((r) => r.keys)).toEqual([["a"], ["b", "c", "d"]]);
  });
});

// ---------------------------------------------------------------------------
// selectTrendingReport
// ---------------------------------------------------------------------------

describe("selectTrendingReport", () => {
  /** n distinct npm candidates; extra homepages create merges. */
  const npmCandidates = (n: number, homepages: Record<number, string> = {}) =>
    buildRadarCandidates(
      [],
      npmData(
        [],
        Array.from({ length: n }, (_, i) => pkg(`p${i}`, homepages[i] ? { homepage: homepages[i] } : {})),
      ),
      [],
      DATE,
    );

  it("caps the Radar at 12 rows numbered 1..12", () => {
    const candidates = npmCandidates(20);
    const report = selectTrendingReport([], candidates, allInScope(candidates), "topics");
    expect(report.radar.map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(report.radar.at(-1)!.keys).toEqual(["npm:p11"]);
    expect(report.classifiedBy).toBe("topics");
  });

  it("merges before the 12-row cap, so a merged tool takes one slot", () => {
    const candidates = npmCandidates(13, { 1: "https://x.dev", 12: "https://x.dev/" });
    const report = selectTrendingReport([], candidates, allInScope(candidates), "topics");
    expect(report.radar).toHaveLength(12);
    expect(report.radar[1]!.keys).toEqual(["npm:p1", "npm:p12"]);
  });

  it("only merges within the first 30 in-scope candidates", () => {
    const candidates = npmCandidates(32, { 0: "https://x.dev", 30: "https://x.dev" });
    const report = selectTrendingReport([], candidates, allInScope(candidates), "topics");
    expect(report.radar[0]!.keys).toEqual(["npm:p0"]);
  });

  // 2026-10-19: emo-xiaoyu/harness-mix, no description, was summarized as "a TypeScript project".
  it("keeps a repo without a description out of the category tables", () => {
    const github = rankGithubRepos(
      [
        trending("a/empty", { periodStars: 90, description: " " }),
        trending("a/tool", { periodStars: 80, description: "A coding agent" }),
      ],
      [search("a/empty", { stargazersCount: MIN_STARS }), search("a/tool", { stargazersCount: MIN_STARS })],
      DATE,
    );
    const inScope = { category: "coding_agent", standalone: 0.9 } as const;
    const report = selectTrendingReport(
      github,
      [],
      new Map<string, Classification>([
        ["github:a/empty", inScope],
        ["github:a/tool", inScope],
      ]),
      "jev",
    );
    expect(report.categories.flatMap((g) => g.rows.map((r) => r.fullName))).toEqual(["a/tool"]);
  });

  it("keeps an established repo under 1,000 stars out of the category tables", () => {
    const github = rankGithubRepos(
      [],
      [
        search("a/small", { stargazersCount: MIN_STARS - 1 }),
        search("a/big", { stargazersCount: MIN_STARS }),
      ],
      DATE,
    );
    const coding: Classification = { category: "coding_agent", standalone: null };
    const report = selectTrendingReport(github, [], new Map(github.map((r) => [r.key, coding])), "topics");
    expect(report.categories.flatMap((g) => g.rows.map((r) => r.fullName))).toEqual(["a/big"]);
  });

  it("drops unclassified, out-of-scope and non-standalone candidates from the Radar", () => {
    const candidates = npmCandidates(4);
    const classifications = new Map<string, Classification>([
      ["npm:p0", { category: "out_of_scope", standalone: null }],
      ["npm:p1", { category: null, standalone: 0.2 }],
      ["npm:p2", { category: null, standalone: 0.9 }],
    ]);
    const report = selectTrendingReport([], candidates, classifications, "jev");
    expect(report.radar.map((r) => r.keys[0])).toEqual(["npm:p2"]);
  });

  it("applies cross-source links after the URL merge", () => {
    const candidates = npmCandidates(4);
    const report = selectTrendingReport([], candidates, allInScope(candidates), "jev", [
      ["npm:p0", "npm:p3"],
    ]);
    expect(report.radar.map((r) => r.keys)).toEqual([["npm:p0", "npm:p3"], ["npm:p1"], ["npm:p2"]]);
  });

  it("groups category rows in fixed order, caps them at 8 and omits empty categories", () => {
    const github = rankGithubRepos(
      [],
      Array.from({ length: 12 }, (_, i) => search(`c/r${i}`, { stargazersCount: 1100 - i })),
      DATE,
    );
    const classifications = new Map<string, Classification>(
      github.map((r, i) => [
        r.key,
        { category: i === 0 ? "multi_agent" : i === 1 ? "out_of_scope" : "coding_agent", standalone: null },
      ]),
    );
    const report = selectTrendingReport(github, [], classifications, "topics");
    expect(report.categories.map((c) => [c.category, c.rows.length])).toEqual([
      ["coding_agent", 8],
      ["multi_agent", 1],
    ]);
    expect(report.categories[0]!.rows.map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(report.categories[1]!.rows[0]!.n).toBe(9);
  });

  it("tells why an established repo got no category row: over the cap, or out of scope", () => {
    const github = rankGithubRepos(
      [],
      Array.from({ length: 11 }, (_, i) => search(`c/r${i}`, { stargazersCount: 1100 - i })),
      DATE,
    );
    const classifications = new Map<string, Classification>(
      github.map((r, i) => [
        r.key,
        { category: i === 0 ? "out_of_scope" : "coding_agent", standalone: null },
      ]),
    );
    const dropped = new Map<string, DroppedReason>();
    const report = selectTrendingReport(github, [], classifications, "topics", [], new Set(), dropped);
    const shown = new Set(report.categories.flatMap((g) => g.rows.map((r) => r.key)));
    const cut = github.slice(1).filter((r) => !shown.has(r.key));
    expect(cut).toHaveLength(2);
    expect(Object.fromEntries(dropped)).toEqual({
      [github[0]!.key]: "routing",
      ...Object.fromEntries(cut.map((r) => [r.key, "cap"])),
    });
  });

  it("alternates the top absolute and the top relative gains in a category", () => {
    // Absolute: big1 > big2 > big3 > mid > small1 > small2; relative: small1 > small2 > mid > the bigs.
    const sizes: [string, number, number][] = [
      ["big1", 100_000, 900],
      ["big2", 90_000, 800],
      ["big3", 80_000, 700],
      ["mid", 5_000, 400],
      ["small1", 1_300, 300],
      ["small2", 1_200, 200],
      ["none", 50_000, -1],
    ];
    const github = rankGithubRepos(
      [],
      sizes.map(([name, stars]) => search(`c/${name}`, { stargazersCount: stars })),
      DATE,
      undefined,
      new Map(sizes.filter(([, , gain]) => gain >= 0).map(([name, , gain]) => [`c/${name}`, gain])),
    );
    const coding: Classification = { category: "coding_agent", standalone: null };
    const report = selectTrendingReport(github, [], new Map(github.map((r) => [r.key, coding])), "jev");
    // Picked alternately, shown by the displayed gain.
    expect(report.categories[0]!.rows.map((r) => r.fullName)).toEqual([
      "c/big1",
      "c/big2",
      "c/big3",
      "c/mid",
      "c/small1",
      "c/small2",
      "c/none",
    ]);
  });

  it("needs a gain of at least 50 stars for a relative pick", () => {
    const gains: [string, number, number][] = [
      ...Array.from({ length: 8 }, (_, i): [string, number, number] => [
        `big${i + 1}`,
        100_000,
        900 - i * 100,
      ]),
      // +5% and +4%, both above every big repo's relative gain.
      ["fifty", 1_050, 50],
      ["tiny", 1_040, 40],
    ];
    const github = rankGithubRepos(
      [],
      gains.map(([name, stars]) => search(`c/${name}`, { stargazersCount: stars })),
      DATE,
      undefined,
      new Map(gains.map(([name, , gain]) => [`c/${name}`, gain])),
    );
    const coding: Classification = { category: "coding_agent", standalone: null };
    const report = selectTrendingReport(github, [], new Map(github.map((r) => [r.key, coding])), "jev");
    expect(report.categories[0]!.rows.map((r) => r.fullName)).toEqual([
      ...Array.from({ length: 7 }, (_, i) => `c/big${i + 1}`),
      "c/fifty",
    ]);
  });

  /** `count` established npm candidates named `${prefix}${i}`. */
  const npmRun = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, i) => pkg(`${prefix}${i}`));

  it("keeps at most 8 🆕 rows when established tools can fill the rest", () => {
    const candidates = buildRadarCandidates(newApps(15), npmData(npmRun("old", 15)), [], DATE);
    const report = selectTrendingReport([], candidates, allInScope(candidates), "topics");
    expect(report.radar.map((r) => r.keys[0])).toEqual([
      ...Array.from({ length: 8 }, (_, i) => `openrouter:${i}`),
      ...Array.from({ length: 4 }, (_, i) => `npm:old${i}`),
    ]);
  });

  it("backfills either side when the other runs short", () => {
    const fewOld = buildRadarCandidates(newApps(15), npmData(npmRun("old", 2)), [], DATE);
    const a = selectTrendingReport([], fewOld, allInScope(fewOld), "topics");
    expect(a.radar.filter((r) => r.isNew)).toHaveLength(10);
    expect(a.radar).toHaveLength(12);

    const fewNew = buildRadarCandidates(newApps(2), npmData(npmRun("old", 15)), [], DATE);
    const b = selectTrendingReport([], fewNew, allInScope(fewNew), "topics");
    expect(b.radar.filter((r) => r.isNew)).toHaveLength(2);
    expect(b.radar).toHaveLength(12);
  });

  it("caps 🆕 rows in the pool at 20, so established tools reach it", () => {
    // 25 🆕 rows, then an established row that would merge with 🆕 row 22 if both were pooled.
    const candidates = buildRadarCandidates(
      newApps(25).map((a, i) => (i === 22 ? { ...a, url: "https://x.dev" } : a)),
      npmData(
        npmRun("old", 1).map((p) => ({ ...p, homepage: "https://x.dev" })),
        npmRun("top", 10),
      ),
      [],
      DATE,
    );
    const report = selectTrendingReport([], candidates, allInScope(candidates), "topics");
    // old0 is pooled (unmerged, established); app 22 is not, as the 23rd 🆕 row.
    expect(report.radar.find((r) => r.keys.includes("npm:old0"))?.keys).toEqual(["npm:old0"]);
  });

  it("keeps new repos off the category tables and numbers the categories after the Radar", () => {
    const github = rankGithubRepos(
      [],
      [
        search("g/new", { stargazersCount: 1050, createdAt: "2026-10-01T00:00:00Z" }),
        search("g/old", { stargazersCount: 1010 }),
      ],
      DATE,
    );
    const candidates = buildRadarCandidates([], npmData([], [pkg("p0")]), github, DATE);
    const coding: Classification = { category: "coding_agent", standalone: null };
    const classifications = new Map<string, Classification>([
      ["npm:p0", IN_SCOPE],
      ["github:g/new", coding],
      ["github:g/old", coding],
    ]);
    const report = selectTrendingReport(github, candidates, classifications, "topics");
    expect(report.radar.map((r) => [r.keys[0], r.n])).toEqual([
      ["github:g/new", 1],
      ["npm:p0", 2],
    ]);
    expect(report.categories[0]!.rows.map((r) => [r.fullName, r.n])).toEqual([["g/old", 3]]);

    const summaries = summaryRows(report);
    expect(summaries.map((s) => s.n)).toEqual([1, 2, 3]);
    expect(summaries[0]!.facts).toBe("Source: GitHub | New: created or listed in the last 14 days");
    expect(summaries[2]).toEqual({ n: 3, name: "g/old", description: "A coding tool", facts: "" });
  });

  it("shows exactly the GitHub rows reachesReport accepts, the ones the history API is asked about", () => {
    const github = rankGithubRepos(
      [],
      [
        search("g/radar", { stargazersCount: 1050, createdAt: NEW }),
        // New and in scope, but under 500 stars.
        search("g/tiny", { stargazersCount: 10, createdAt: NEW }),
        // New and in scope, but not a standalone tool.
        search("g/plugin", { stargazersCount: 1060, createdAt: NEW }),
        search("g/table", { stargazersCount: 1500 }),
        search("g/off", { stargazersCount: 1900 }),
      ],
      DATE,
      hist({}),
      new Map([
        ["g/table", 80],
        ["g/off", 90],
      ]),
    );
    const coding: Classification = { category: "coding_agent", standalone: null };
    const classifications = new Map<string, Classification>([
      ["github:g/radar", coding],
      ["github:g/tiny", coding],
      ["github:g/plugin", { category: "coding_agent", standalone: 0.1 }],
      ["github:g/table", coding],
      ["github:g/off", { category: "out_of_scope", standalone: null }],
    ]);
    const candidates = buildRadarCandidates([], NO_NPM, github, DATE);
    const report = selectTrendingReport(github, candidates, classifications, "jev");
    const shown = [
      ...report.radar.flatMap((r) => r.keys),
      ...report.categories.flatMap((c) => c.rows.map((r) => r.key)),
    ];
    expect(shown.sort()).toEqual(["github:g/radar", "github:g/table"]);
    expect(
      github
        .filter((r) => reachesReport(r, classifications.get(r.key)))
        .map((r) => r.key)
        .sort(),
    ).toEqual(shown);
  });
});

describe("selectTrendingReport: the data radar", () => {
  it("puts data repos in the data tables, new ones too, never on the Radar, after the agent tables", () => {
    const github = rankGithubRepos(
      [],
      [
        search("d/engine", { stargazersCount: 40_000, topic: "olap" }),
        // New, but with MIN_STARS: the data half has no Radar, so its table takes it.
        search("d/fresh", { stargazersCount: MIN_STARS, createdAt: NEW, topic: "lakehouse" }),
        // New and under MIN_STARS: no table, and not the Radar either.
        search("d/small", { stargazersCount: NEW_REPO_MIN_STARS, createdAt: NEW, topic: "dbt" }),
        search("a/agent", { stargazersCount: 2000 }),
      ],
      DATE,
      hist({}),
      new Map([
        ["d/engine", 300],
        ["a/agent", 50],
      ]),
    );
    const classifications = new Map<string, Classification>([
      ["github:d/engine", { category: "data_engines", standalone: 0.9 }],
      ["github:d/fresh", { category: "data_lakehouse", standalone: 0.9 }],
      ["github:d/small", { category: "data_pipelines", standalone: 0.9 }],
      ["github:a/agent", { category: "coding_agent", standalone: 0.9 }],
    ]);
    const dropped = new Map<string, DroppedReason>();
    const candidates = buildRadarCandidates([], NO_NPM, github, DATE);
    const report = selectTrendingReport(github, candidates, classifications, "jev", [], new Set(), dropped);
    expect(report.radar).toEqual([]);
    expect(report.categories.map((c) => [c.category, c.rows.map((r) => [r.fullName, r.n])])).toEqual([
      ["coding_agent", [["a/agent", 1]]],
      ["data_engines", [["d/engine", 2]]],
      ["data_lakehouse", [["d/fresh", 3]]],
    ]);
    expect(dropped.get("github:d/small")).toBe("threshold");
    expect(
      github
        .filter((r) => reachesReport(r, classifications.get(r.key)))
        .map((r) => r.key)
        .sort(),
    ).toEqual(["github:a/agent", "github:d/engine", "github:d/fresh"]);
  });

  it("leaves out a data row that gained under DATA_MIN_GAIN, but keeps it for the facts", () => {
    // Gains of 2026-12-21, and one no source measured.
    const gains = { "apache/gravitino": 35, "duckdb/duckdb": 190, "apache/spark": 35, "a/agent": 12 };
    const github = rankGithubRepos(
      [],
      [...Object.keys(gains), "d/unmeasured"].map((name) => search(name, { stargazersCount: 40_000 })),
      DATE,
      hist({}),
      new Map(Object.entries(gains)),
    );
    const classifications = new Map<string, Classification>([
      ["github:apache/gravitino", { category: "data_lakehouse", standalone: 0.9 }],
      ["github:duckdb/duckdb", { category: "data_engines", standalone: 0.9 }],
      ["github:apache/spark", { category: "data_engines", standalone: 0.9 }],
      ["github:d/unmeasured", { category: "data_engines", standalone: 0.9 }],
      ["github:a/agent", { category: "coding_agent", standalone: 0.9 }],
    ]);
    const dropped = new Map<string, DroppedReason>();
    const report = selectTrendingReport(github, [], classifications, "jev", [], new Set(), dropped);
    expect(report.categories.map((c) => [c.category, c.rows.map((r) => [r.fullName, r.n])])).toEqual([
      ["coding_agent", [["a/agent", 1]]],
      [
        "data_engines",
        [
          ["duckdb/duckdb", 2],
          ["d/unmeasured", 3],
        ],
      ],
    ]);
    expect(report.slow?.map((c) => [c.category, c.rows.map((r) => r.fullName)])).toEqual([
      ["data_engines", ["apache/spark"]],
      ["data_lakehouse", ["apache/gravitino"]],
    ]);
    expect(dropped.get("github:apache/spark")).toBe("threshold");
  });

  it("gives a data row under DATA_MIN_GAIN no slot of its table", () => {
    const small = Array.from({ length: 8 }, (_, i) => `d/small-${i}`);
    const github = rankGithubRepos(
      [],
      [...small, "d/unmeasured"].map((name) => search(name, { stargazersCount: 40_000 })),
      DATE,
      hist({}),
      new Map(small.map((name, i) => [name, 33 + i])),
    );
    const classifications = new Map<string, Classification>(
      github.map((r) => [r.key, { category: "data_engines", standalone: 0.9 }]),
    );
    const dropped = new Map<string, DroppedReason>();
    const report = selectTrendingReport(github, [], classifications, "jev", [], new Set(), dropped);
    expect(report.categories.map((c) => c.rows.map((r) => r.fullName))).toEqual([["d/unmeasured"]]);
    expect(report.slow?.[0]?.rows).toHaveLength(8);
    expect([...dropped.values()]).toEqual(small.map(() => "threshold"));
  });

  it("lists a 🔥 data repo among the candidates with its data category", () => {
    const github = rankGithubRepos([], [search("d/engine", { stargazersCount: 5000, topic: "olap" })], DATE);
    const report = selectTrendingReport(
      github,
      [],
      new Map([["github:d/engine", { category: "data_engines", standalone: null }]]),
      "topics",
      [],
      new Set(["github:d/engine"]),
    );
    expect(report.onFire).toEqual([{ fullName: "d/engine", category: "data_engines" }]);
  });
});

describe("selectTrendingReport 🔥", () => {
  it("marks a Radar row 🔥 when any merged member was in last week's report", () => {
    const candidates = buildRadarCandidates(
      [app(1, { url: "https://x.dev" }), app(2)],
      npmData([pkg("p", { homepage: "https://x.dev" })]),
      [],
      DATE,
    );
    const report = selectTrendingReport(
      [],
      candidates,
      allInScope(candidates),
      "topics",
      [],
      new Set(["npm:p"]),
    );
    expect(report.radar.map((r) => [r.keys, r.onFire])).toEqual([
      [["openrouter:1", "npm:p"], true],
      [["openrouter:2"], false],
    ]);
  });
});

describe("radarPool", () => {
  it("keeps eligible candidates unmerged, 🆕 first and capped at 20, the pool at 30", () => {
    const fresh = buildRadarCandidates(newApps(25), NO_NPM, [], DATE);
    const established = buildRadarCandidates([], npmData([], [pkg("e0"), pkg("e1")]), [], DATE);
    const candidates = [...fresh, ...established];
    const classifications = allInScope(candidates);
    classifications.set("openrouter:0", { category: null, standalone: 0.1 });
    const pool = radarPool(candidates, classifications);
    expect(pool).toHaveLength(26);
    expect(pool.map((r) => r.keys[0]).slice(19, 22)).toEqual(["openrouter:20", "npm:e0", "npm:e1"]);
    expect(pool.at(-1)!.keys).toEqual(["openrouter:24"]);
  });
});

describe("summaryRows", () => {
  // 2026-10-19: summaries repeated the Stars column, and "week #16 / month #19" read as a date.
  it("omits figures and implementation languages but keeps Radar sources and newness", () => {
    const github: GithubRow[] = rankGithubRepos(
      [trending("t/x", { periodStars: 7, totalStars: 1070, language: "Rust", description: "Desc" })],
      [search("t/x", { topic: "harness" })],
      DATE,
    );
    const merged = mergeRows(
      buildRadarCandidates([app(1, { title: "Tool" })], npmData([], [pkg("tool")]), [], DATE),
      [["openrouter:1", "npm:tool"]],
    );
    const classifications = new Map<string, Classification>([
      ["openrouter:1", IN_SCOPE],
      ["github:t/x", { category: "harness_framework", standalone: null }],
    ]);
    const report = selectTrendingReport(github, merged, classifications, "topics");
    expect(summaryRows(report)).toEqual([
      {
        n: 1,
        name: "Tool",
        description: "",
        facts: "Source: OpenRouter; npm",
      },
      { n: 2, name: "t/x", description: "Desc", facts: "" },
    ]);
  });
});

// ---------------------------------------------------------------------------
// Star history
// ---------------------------------------------------------------------------

/** DATE is 2026-10-05: one week back is 2026-09-28, four days back 2026-10-01. */
const hist = (repos: StarHistory["repos"]): StarHistory => ({ repos });

describe("starBaseline", () => {
  const h = hist({
    "a/x": [
      ["2026-09-27", 100],
      ["2026-09-28", 200],
      ["2026-10-01", 250],
      [DATE, 300],
    ],
  });

  it("takes the point from exactly a week ago, ignoring newer ones", () => {
    expect(starBaseline(h, "A/X", DATE)).toBe(200);
  });

  it("is null without a point from exactly a week ago", () => {
    expect(starBaseline(h, "b/y", DATE)).toBeNull();
    expect(starBaseline(hist({ "a/x": [["2026-10-01", 250]] }), "a/x", DATE)).toBeNull();
  });
});

describe("rankGithubRepos with star history", () => {
  const h = hist({ "a/x": [["2026-09-28", 85_580]], "b/y": [["2026-10-01", 85_580]] });

  it("uses the delta over exactly a week", () => {
    const [row] = rankGithubRepos([], [search("a/x", { stargazersCount: 86_392 })], DATE, h);
    expect(row).toMatchObject({ starsCell: "86,392 (+812, +0.9%)", gain: 812 });
  });

  it("ignores a point from another span", () => {
    const [row] = rankGithubRepos([], [search("b/y", { stargazersCount: 86_392 })], DATE, h);
    expect(row).toMatchObject({ starsCell: "86,392", gain: null });
  });

  it("looks the repo up case-insensitively", () => {
    const [row] = rankGithubRepos([], [search("A/X", { stargazersCount: 86_392 })], DATE, h);
    expect(row!.gain).toBe(812);
  });

  it("shows a negative delta with its sign", () => {
    const [row] = rankGithubRepos([], [search("a/x", { stargazersCount: 85_568 })], DATE, h);
    expect(row).toMatchObject({ starsCell: "85,568 (-12, 0%)", gain: -12 });
  });

  it("prefers trending periodStars over the delta", () => {
    const [row] = rankGithubRepos(
      [trending("a/x", { periodStars: 50, totalStars: 86_392 })],
      [search("a/x", { stargazersCount: 86_392 })],
      DATE,
      h,
    );
    expect(row).toMatchObject({ starsCell: "86,392 (+50, +0.1%)", gain: 50 });
  });

  it("computes no delta when the star count is unknown", () => {
    const [row] = rankGithubRepos([trending("a/x", { totalStars: 0 })], [], DATE, h);
    expect(row).toMatchObject({ starsCell: "0", gain: null });
  });
});

describe("nextStarHistory", () => {
  const row = (fullName: string, totalStars: number) =>
    rankGithubRepos([], [search(fullName, { stargazersCount: totalStars })], DATE)[0]!;

  it("records rows with stars and skips a missed count", () => {
    const next = nextStarHistory(hist({}), [row("A/X", 10), row("b/y", 0)], DATE);
    expect(next).toEqual(hist({ "a/x": [[DATE, 10]] }));
  });

  it("replaces today's point, so a same-day re-run is idempotent", () => {
    const h = hist({ "a/x": [["2026-09-28", 85_580]] });
    const repos = [search("a/x", { stargazersCount: 86_392 })];
    const first = nextStarHistory(h, rankGithubRepos([], repos, DATE, h), DATE);
    const rerunRows = rankGithubRepos([], repos, DATE, first);
    expect(rerunRows[0]!.gain).toBe(812);
    expect(nextStarHistory(first, rerunRows, DATE)).toEqual(first);
    expect(first.repos["a/x"]).toEqual([
      ["2026-09-28", 85_580],
      [DATE, 86_392],
    ]);
  });

  it("carries forward unseen repos and prunes points older than 7 days", () => {
    const h = hist({
      "old/gone": [["2026-09-27", 5]],
      "a/x": [
        ["2026-09-27", 1],
        ["2026-09-28", 2],
      ],
      "b/y": [["2026-10-01", 7]],
    });
    expect(nextStarHistory(h, [], DATE)).toEqual(
      hist({ "a/x": [["2026-09-28", 2]], "b/y": [["2026-10-01", 7]] }),
    );
  });

  it("records today's report keys, replaces them on a re-run and prunes reports older than 7 days but the previous run", () => {
    const h = {
      repos: {},
      // 2026-09-26 is 9 days back but the previous run (a missed Monday): a same-day re-run must still read it.
      reported: { "2026-09-25": ["npm:gone"], "2026-09-26": ["npm:last"], [DATE]: ["npm:x"] },
    };
    expect(nextStarHistory(h, [], DATE, ["npm:y"]).reported).toEqual({
      "2026-09-26": ["npm:last"],
      [DATE]: ["npm:y"],
    });
    // A forced run keeps the Monday before it, so the next Monday still reads its run 7 days back.
    const forced = nextStarHistory(
      { repos: {}, reported: { "2026-09-28": ["npm:monday"] } },
      [],
      "2026-10-01",
      ["npm:forced"],
    );
    expect(nextStarHistory(forced, [], "2026-10-02", ["npm:again"]).reported?.["2026-09-28"]).toEqual([
      "npm:monday",
    ]);
    // Without a report (no keys given) today's entry is left as it was.
    expect(nextStarHistory(h, [], DATE).reported?.[DATE]).toEqual(["npm:x"]);
  });
});

describe("lastWeekKeys", () => {
  it("reads the report 7 days back over a later forced run, else the newest earlier one", () => {
    const h = {
      repos: {},
      reported: { "2026-09-27": ["npm:a"], "2026-09-28": ["npm:b"], [DATE]: ["npm:today"] },
    };
    // 2026-10-01 was a forced mid-week run: the Monday 7 days back still wins.
    expect([
      ...lastWeekKeys({ ...h, reported: { ...h.reported, "2026-10-01": ["npm:forced"] } }, "2026-10-05"),
    ]).toEqual(["npm:b"]);
    // No run 7 days back: 8 days back (a missed Monday), and a same-day re-run skips today's own entry.
    expect([...lastWeekKeys(h, DATE)]).toEqual(["npm:b"]);
    expect([...lastWeekKeys(h, "2026-09-28")]).toEqual(["npm:a"]);
    expect(lastWeekKeys(h, "2026-09-27").size).toBe(0);
    expect(lastWeekKeys(hist({}), DATE).size).toBe(0);
  });
});

describe("loadStarHistory / saveStarHistory", () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "trending-state-"));

  it("reads back what saveStarHistory wrote, one repo per line", () => {
    const file = path.join(tmp(), "sub", "s.json");
    const h = hist({
      "a/x": [
        ["2026-09-28", 1],
        [DATE, 2],
      ],
      "b/y": [[DATE, 3]],
    });
    saveStarHistory(h, file);
    const text = fs.readFileSync(file, "utf-8");
    expect(text.split("\n")).toHaveLength(7);
    expect(text).toContain('"a/x": [["2026-09-28",1],["2026-10-05",2]],');
    expect(loadStarHistory(file)).toEqual(h);
    saveStarHistory(hist({}), file);
    expect(loadStarHistory(file)).toEqual(hist({}));
    const withReported = { ...h, reported: { [DATE]: ["github:a/x", "npm:p"] } };
    saveStarHistory(withReported, file);
    expect(fs.readFileSync(file, "utf-8")).toContain(`"${DATE}": ["github:a/x","npm:p"]`);
    expect(loadStarHistory(file)).toEqual(withReported);
  });

  it("saves and prunes the Radar figures and the usage ranking by date, like `reported`", () => {
    const file = path.join(tmp(), "s.json");
    const h = {
      ...hist({}),
      figures: { [DATE]: { "openrouter:1": 9.92e12, "npm:p": 22_777 } },
      modelRanking: { [DATE]: ["a/one", "b/two"] },
    };
    saveStarHistory(h, file);
    expect(fs.readFileSync(file, "utf-8")).toContain(`"${DATE}": ["a/one","b/two"]`);
    expect(loadStarHistory(file)).toEqual(h);
    const next = nextStarHistory(h, [], "2026-10-12", [], {
      figures: { "openrouter:1": 12.67e12 },
      modelRanking: ["b/two"],
    });
    expect(next.figures).toEqual({ [DATE]: h.figures[DATE], "2026-10-12": { "openrouter:1": 12.67e12 } });
    expect(next.modelRanking).toEqual({ [DATE]: ["a/one", "b/two"], "2026-10-12": ["b/two"] });
    // Eight days on, the 2026-10-05 entries are pruned: 2026-10-12 is the previous run.
    expect(nextStarHistory(next, [], "2026-10-13").figures).toEqual({
      "2026-10-12": { "openrouter:1": 12.67e12 },
    });
    // A malformed field costs its comparison only.
    fs.writeFileSync(file, JSON.stringify({ repos: {}, figures: { [DATE]: { x: "1" } }, modelRanking: [] }));
    expect(loadStarHistory(file)).toEqual(hist({}));
  });

  it("saves each ranked repo's star gain and the models' tokens for next week, and drops a malformed field", () => {
    const file = path.join(tmp(), "s.json");
    const usage = { date: "2026-10-04", tokens: { "a/one": 2e12 } };
    const h = { ...hist({}), gains: { [DATE]: { "a/x": 7 } }, modelUsage: { [DATE]: usage } };
    saveStarHistory(h, file);
    expect(loadStarHistory(file)).toEqual(h);
    const row = (fullName: string, gain: number | null) =>
      ({ fullName, gain, totalStars: 5000 }) as Parameters<typeof nextStarHistory>[1][number];
    const later = { date: "2026-10-11", tokens: { "a/one": 3e12 } };
    const next = nextStarHistory(h, [row("A/X", 722), row("b/unknown", null)], "2026-10-12", [], {
      modelUsage: later,
    });
    expect(next.gains).toEqual({ [DATE]: { "a/x": 7 }, "2026-10-12": { "a/x": 722 } });
    expect(next.modelUsage).toEqual({ [DATE]: usage, "2026-10-12": later });
    fs.writeFileSync(
      file,
      JSON.stringify({ repos: {}, gains: { [DATE]: { x: "1" } }, modelUsage: { [DATE]: { tokens: {} } } }),
    );
    expect(loadStarHistory(file)).toEqual(hist({}));
  });

  // Promotion stopped in October 2026: the committed `promoted` field is ignored, and the next save drops it.
  it("ignores a saved `promoted` record", () => {
    const file = path.join(tmp(), "s.json");
    fs.writeFileSync(
      file,
      JSON.stringify({
        repos: { "a/x": [[DATE, 1]] },
        promoted: { date: DATE, repos: [["a/x", "coding_agent"]] },
      }),
    );
    expect(loadStarHistory(file)).toEqual(hist({ "a/x": [[DATE, 1]] }));
    saveStarHistory(loadStarHistory(file), file);
    expect(fs.readFileSync(file, "utf-8")).not.toContain("promoted");
  });

  it("keeps the star points when `reported` is malformed", () => {
    const file = path.join(tmp(), "s.json");
    fs.writeFileSync(file, JSON.stringify({ repos: { "a/x": [[DATE, 1]] }, reported: { [DATE]: "npm:p" } }));
    expect(loadStarHistory(file)).toEqual(hist({ "a/x": [[DATE, 1]] }));
  });

  it("returns an empty history for a missing, invalid or repos-less file", () => {
    const dir = tmp();
    expect(loadStarHistory(path.join(dir, "none.json"))).toEqual(hist({}));
    const file = path.join(dir, "s.json");
    fs.writeFileSync(file, "{ not json");
    expect(loadStarHistory(file)).toEqual(hist({}));
    fs.writeFileSync(file, "{}");
    expect(loadStarHistory(file)).toEqual(hist({}));
  });
});

describe("composeTrendingReport with star history", () => {
  const notCalled: AskJev = async () => {
    throw new Error("Jev called without a key");
  };
  const noFetch = async (): Promise<number> => {
    throw new Error("history API called");
  };
  const data = (searchRepos: SearchRepo[]) => ({
    trendingRepos: [],
    searchRepos,
    trendingFetchSuccess: true,
    openrouter: EMPTY_OPENROUTER,
    npm: EMPTY_NPM,
  });
  const cells = (report: { categories: { rows: GithubRow[] }[] }) =>
    report.categories.flatMap((c) => c.rows.map((r) => [r.fullName, r.starsCell]));

  it("ranks search repos by their deltas and returns the next history", async () => {
    const h = hist({ "big/agent": [["2026-09-28", 8_990]], "small/agent": [["2026-09-28", 1_000]] });
    const report = await composeTrendingReport(
      data([
        search("big/agent", { stargazersCount: 9_000 }),
        search("small/agent", { stargazersCount: 1_500 }),
      ]),
      DATE,
      {
        apiKey: "",
        matchState: null,
        ask: notCalled,
        history: h,
        trendingVerdicts: { items: {} },
        fetchGain: noFetch,
        fetchDescription: async () => "",
      },
    );
    expect(cells(report)).toEqual([
      ["small/agent", "1,500 (+500, +50%)"],
      ["big/agent", "9,000 (+10, +0.1%)"],
    ]);
    expect(report.nextStarHistory?.repos["small/agent"]).toEqual([
      ["2026-09-28", 1_000],
      [DATE, 1_500],
    ]);
  });

  it("shows Radar figures vs last week's saved ones and saves the shown rows' figures and the usage ranking", async () => {
    const h = { ...hist({}), figures: { "2026-09-28": { "openrouter:1": 1e12 } } };
    const report = await composeTrendingReport(
      {
        ...data([]),
        openrouter: {
          ...EMPTY_OPENROUTER,
          apps: [
            app(1, { categories: ["cli-agent"], weekTokens: 1.5e12, description: "A CLI agent." }),
            // No figure saved last week: no comparison.
            app(2, { weekTokens: 2e12, description: "A chat app." }),
          ],
          topModels: [
            { slug: "a/one", tokens: 2e12 },
            { slug: "b/two", tokens: 1e12 },
          ],
          fetchSuccess: true,
        },
      },
      DATE,
      {
        apiKey: "",
        matchState: null,
        ask: notCalled,
        history: h,
        trendingVerdicts: { items: {} },
        fetchGain: noFetch,
        fetchDescription: async () => "",
      },
    );
    expect(report.radar.map((r) => r.signals[0])).toEqual([
      "week #10 / month #20, 1.50T tokens/week (+50% vs previous week)",
      "week #10 / month #20, 2.00T tokens/week",
    ]);
    expect(report.nextStarHistory?.figures?.[DATE]).toEqual({ "openrouter:1": 1.5e12, "openrouter:2": 2e12 });
    expect(report.nextStarHistory?.modelRanking?.[DATE]).toEqual(["a/one", "b/two"]);
  });

  it("marks 🔥 the rows last week's report showed and records this week's", async () => {
    const h = {
      ...hist({ "big/agent": [["2026-09-28", 8_990]], "small/agent": [["2026-09-28", 1_000]] }),
      reported: { "2026-09-28": ["github:small/agent"] },
    };
    const report = await composeTrendingReport(
      data([
        search("big/agent", { stargazersCount: 9_000 }),
        search("Small/Agent", { stargazersCount: 1_500 }),
      ]),
      DATE,
      {
        apiKey: "",
        matchState: null,
        ask: notCalled,
        history: h,
        trendingVerdicts: { items: {} },
        fetchGain: noFetch,
        fetchDescription: async () => "",
      },
    );
    const rows = report.categories.flatMap((c) => c.rows);
    expect(rows.map((r) => [r.fullName, r.onFire])).toEqual([
      ["Small/Agent", true],
      ["big/agent", false],
    ]);
    expect(report.nextStarHistory?.reported).toEqual({
      "2026-09-28": ["github:small/agent"],
      [DATE]: ["github:small/agent", "github:big/agent"],
    });
  });

  it("asks the history API only about rows that could reach the report, new ones first", async () => {
    const asked: string[] = [];
    const gains: Record<string, number> = { "big/agent": 50, "small/agent": 150, "new/agent": 30 };
    const fetchGain = async (repo: string) => {
      asked.push(repo);
      return gains[repo]!;
    };
    const report = await composeTrendingReport(
      data([
        search("snap/agent", { stargazersCount: 9_000 }),
        search("big/agent", { stargazersCount: 5_000 }),
        search("small/agent", { stargazersCount: 1_150 }),
        // The topic fallback puts an unknown label out of scope.
        search("off/topic", { stargazersCount: 7_000, topic: "llm" }),
        // Ten days old: too old to count every star, so it needs the API.
        search("new/agent", { stargazersCount: 1_040, createdAt: "2026-09-25T00:00:00Z" }),
        // Under NEW_REPO_MIN_STARS: never on the Radar.
        search("tiny/new", { stargazersCount: 10, createdAt: "2026-09-25T00:00:00Z" }),
      ]),
      DATE,
      {
        apiKey: "",
        matchState: null,
        ask: notCalled,
        history: hist({ "snap/agent": [["2026-09-28", 8_000]] }),
        trendingVerdicts: { items: {} },
        fetchGain,
        fetchDescription: async () => "",
      },
    );
    expect(asked).toEqual(["new/agent", "big/agent", "small/agent"]);
    expect(cells(report)).toEqual([
      ["snap/agent", "9,000 (+1,000, +13%)"],
      ["small/agent", "1,150 (+150, +15%)"],
      ["big/agent", "5,000 (+50, +1%)"],
    ]);
    expect(report.radar.map((r) => r.signals)).toEqual([["🆕 1,040 (+30, +3%)"]]);
  });

  it("skips a failed repo, and stops at a rate limit", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const logs = vi.spyOn(console, "log").mockImplementation(() => {});
    const repos = [
      search("a/agent", { stargazersCount: 3_000 }),
      search("b/agent", { stargazersCount: 2_000 }),
      search("c/agent", { stargazersCount: 1_000 }),
    ];
    const fetchGain = vi.fn(async (repo: string) => {
      if (repo === "a/agent") throw new GitHubApiError(404, "gone");
      if (repo === "b/agent") throw new GitHubApiError(403, "rate limited");
      return 10;
    });
    const report = await composeTrendingReport(data(repos), DATE, {
      apiKey: "",
      matchState: null,
      ask: notCalled,
      history: hist({}),
      trendingVerdicts: { items: {} },
      fetchGain,
      fetchDescription: async () => "",
    });
    expect(fetchGain.mock.calls.map(([repo]) => repo)).toEqual(["a/agent", "b/agent"]);
    expect(logs).toHaveBeenCalledWith(
      "  [trending] Star gains: 0 trending page, 0 snapshot, 0 created this week; history API: 2 calls, " +
        "2 failed, 0 over the cap, 1 skipped after a rate limit; 0 cannot reach the report",
    );
    expect(cells(report)).toEqual([
      ["a/agent", "3,000"],
      ["b/agent", "2,000"],
      ["c/agent", "1,000"],
    ]);
    vi.restoreAllMocks();
  });
});
