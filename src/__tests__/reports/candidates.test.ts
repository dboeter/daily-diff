import { describe, it, expect } from "vitest";
import { buildCandidates, candidatesFile, type CandidateSources } from "../../reports/candidates.ts";
import type { GitHubRelease, RepoConfig } from "../../core/github.ts";
import type { HotIssue } from "../../core/hot-issues.ts";
import type { Story } from "../../spotted/pool.ts";
import type { LabsFetchResult } from "../../sources/labs.ts";
import type { ModelCatalog } from "../../sources/openrouter.ts";
import type { TrendingRepo } from "../../trending/compose.ts";
import type { Advisory } from "../../data/advisories.ts";
import type { CommunityPost } from "../../data/community.ts";
import type { PolicyItem } from "../../policy/items.ts";
import type { VendorItem } from "../../data/vendors.ts";

const claude: RepoConfig = { id: "claude-code", repo: "anthropics/claude-code", name: "Claude Code" };
const duckdb: RepoConfig = { id: "duckdb", repo: "duckdb/duckdb", name: "DuckDB" };

const release = (tag: string, name: string, body: string | null): GitHubRelease => ({
  tag_name: tag,
  name,
  body,
  published_at: "2026-11-05T10:00:00Z",
  prerelease: false,
});

const hotIssue: HotIssue = {
  number: 7,
  title: "Crash on resume",
  state: "open",
  user: { login: "someone" },
  labels: [],
  created_at: "2026-11-04T08:00:00Z",
  updated_at: "2026-11-05T08:00:00Z",
  comments: 40,
  html_url: "https://github.com/anthropics/claude-code/issues/7",
  body: "It   crashes\n\nwhen resuming.",
  gain: 55,
};

const story: Story = {
  id: "lobsters:abc",
  source: "lobsters",
  title: "A story",
  url: "https://example.com/story",
  discussionUrl: "https://lobste.rs/s/abc",
  points: 120,
  comments: 30,
  description: "About a thing.",
  published: "2026-11-05T06:00:00Z",
};

const labs: LabsFetchResult[] = [
  {
    site: "anthropic",
    isFirstRun: false,
    newItems: [
      {
        url: "https://www.anthropic.com/news/new-model",
        title: "A new model",
        lastmod: "2026-11-05",
        content: "The   model\nis here.",
        site: "anthropic",
      },
    ],
    totalDiscovered: 400,
    fetchSuccess: true,
  },
];

const catalog: ModelCatalog = {
  newModels: [
    {
      id: "acme/foo-1",
      name: "Foo 1",
      description: "A model.",
      created: "2026-11-04",
      contextLength: 128000,
      base: null,
    },
  ],
  stealth: [{ id: "openrouter/bunny", name: "Bunny Alpha", created: "2026-11-03", expires: "2026-11-20" }],
};

const trendingRepo: TrendingRepo = {
  fullName: "someone/agent-kit",
  description: "A kit for agents.",
  language: "TypeScript",
  periodStars: 300,
  totalStars: 5000,
  forks: 40,
  url: "https://github.com/someone/agent-kit",
};

const post: CommunityPost = {
  id: "post:x",
  source: "DuckDB blog",
  kind: "blog",
  title: "Why we did it",
  url: "https://duckdb.org/2026/11/04/why",
  published: "2026-11-04T09:00:00Z",
  date: "2026-11-04",
  description: "A post about a thing.",
};

const policyItem: PolicyItem = {
  id: "eu:1",
  source: "European Commission",
  jurisdiction: "eu",
  jevOnly: true,
  title: "Guidelines on AI",
  link: "https://ec.europa.eu/guidelines",
  published: "2026-11-05T09:00:00Z",
  description: "The guidelines.",
  stage: "Adopted",
};

const vendorItem: VendorItem = {
  id: "dbx:1",
  vendor: "databricks",
  source: "Databricks release notes",
  title: "Genie file upload",
  link: "https://docs.databricks.com/genie",
  date: "2026-11-05",
  description: "Upload a file.",
};

const sources: CandidateSources = {
  agents: [
    {
      config: claude,
      releases: [release("v2.1.0", "Claude Code 2.1.0", "Fixes\n\n- one")],
      previews: [release("v2.2.0-rc1", "", null)],
      hotIssues: [hotIssue],
    },
  ],
  data: [
    {
      config: duckdb,
      releases: [release("v2.0.0", "", "Big release")],
      previews: [],
      hotIssues: [],
      page: "data-stack",
    },
  ],
  stories: [story],
  labs,
  catalog,
  trending: [trendingRepo],
  posts: [post],
  pageOfPost: () => "data-stack",
  policy: [policyItem],
  vendor: [vendorItem],
  actions: {},
  advisories: [],
  modelsState: null,
  dateStr: "2026-11-05",
};

const nothing: CandidateSources = {
  agents: [],
  data: [],
  stories: [],
  labs: [],
  catalog: null,
  trending: [],
  posts: [],
  pageOfPost: () => "data-stack",
  policy: [],
  vendor: [],
  actions: {},
  advisories: [],
  modelsState: null,
  dateStr: "2026-11-05",
};

describe("buildCandidates", () => {
  it("lists a new security advisory on its data page, with what to do as its text", () => {
    const advisory: Advisory = {
      id: "advisory:GHSA-1",
      page: "data-stack",
      title: "Airflow leaks secrets",
      url: "https://github.com/advisories/GHSA-1",
      number: "CVE-2026-1",
      date: "2026-11-05",
      severity: "high",
      step: "Update apache-airflow to 3.2.2.",
    };
    expect(buildCandidates({ ...nothing, advisories: [advisory] })).toEqual([
      {
        page: "data-stack",
        kind: "advisory",
        source: "GitHub Advisory Database",
        title: "Airflow leaks secrets (CVE-2026-1, high)",
        url: "https://github.com/advisories/GHSA-1",
        published: "2026-11-05",
        text: "Update apache-airflow to 3.2.2.",
      },
    ]);
  });

  it("lists one candidate per fetched item, each kind on its page", () => {
    expect(buildCandidates(sources)).toEqual([
      {
        page: "ai-agents",
        kind: "release",
        source: "anthropics/claude-code",
        title: "Claude Code Claude Code 2.1.0",
        url: "https://github.com/anthropics/claude-code/releases/tag/v2.1.0",
        published: "2026-11-05T10:00:00Z",
        text: "Fixes - one",
      },
      {
        page: "ai-agents",
        kind: "release",
        source: "anthropics/claude-code",
        title: "Claude Code v2.2.0-rc1",
        url: "https://github.com/anthropics/claude-code/releases/tag/v2.2.0-rc1",
        published: "2026-11-05T10:00:00Z",
        text: "",
      },
      {
        page: "ai-agents",
        kind: "hot-issue",
        source: "anthropics/claude-code",
        title: "Crash on resume",
        url: "https://github.com/anthropics/claude-code/issues/7",
        published: "2026-11-04T08:00:00Z",
        text: "It crashes when resuming.",
      },
      {
        page: "data-stack",
        kind: "release",
        source: "duckdb/duckdb",
        title: "DuckDB v2.0.0",
        url: "https://github.com/duckdb/duckdb/releases/tag/v2.0.0",
        published: "2026-11-05T10:00:00Z",
        text: "Big release",
      },
      {
        page: "spotted",
        kind: "story",
        source: "Lobste.rs",
        title: "A story",
        url: "https://example.com/story",
        discussion: "https://lobste.rs/s/abc",
        published: "2026-11-05T06:00:00Z",
        text: "About a thing.",
      },
      {
        page: "ai-models",
        kind: "lab-post",
        source: "anthropic",
        title: "A new model",
        url: "https://www.anthropic.com/news/new-model",
        published: "2026-11-05",
        text: "The model is here.",
      },
      {
        page: "ai-models",
        kind: "model",
        source: "OpenRouter",
        title: "Foo 1",
        url: "https://openrouter.ai/acme/foo-1",
        published: "2026-11-04",
        text: "A model.",
      },
      {
        page: "ai-models",
        kind: "model",
        source: "OpenRouter",
        title: "Bunny Alpha",
        url: "https://openrouter.ai/openrouter/bunny",
        published: "2026-11-03",
        text: "",
      },
      {
        page: "ai-agents",
        kind: "trending-repo",
        source: "GitHub Trending",
        title: "someone/agent-kit",
        url: "https://github.com/someone/agent-kit",
        published: "2026-11-05",
        text: "A kit for agents.",
      },
      {
        page: "data-stack",
        kind: "community-post",
        source: "DuckDB blog",
        title: "Why we did it",
        url: "https://duckdb.org/2026/11/04/why",
        published: "2026-11-04T09:00:00Z",
        text: "A post about a thing.",
      },
      {
        page: "policy",
        kind: "policy-item",
        source: "European Commission",
        title: "Guidelines on AI",
        url: "https://ec.europa.eu/guidelines",
        published: "2026-11-05T09:00:00Z",
        text: "The guidelines.",
      },
      {
        page: "data-platforms",
        kind: "vendor-note",
        source: "Databricks release notes",
        title: "Genie file upload",
        url: "https://docs.databricks.com/genie",
        published: "2026-11-05",
        text: "Upload a file.",
      },
    ]);
  });

  it("lists the models the page shows: a variant on its base's row, a Pro mode of a reported base alone", () => {
    const model = (id: string, base: string | null) => ({
      id,
      name: id,
      description: "",
      created: "2026-11-05",
      contextLength: 1,
      base,
    });
    const newModels = [
      model("o/a", null),
      model("o/a-pro", "o/a"),
      model("o/a:batch", "o/a"),
      model("o/b", null),
      model("o/b-pro", "o/b"),
      model("o/b:batch", "o/b"),
    ];
    const out = buildCandidates({
      ...nothing,
      catalog: { newModels, stealth: [] },
      // o/a was shown yesterday; o/b today, so a same-day re-run lists it again.
      modelsState: { reported: { "o/a": "2026-11-04", "o/b": "2026-11-05" } },
    });
    expect(out.map((c) => c.url)).toEqual(["https://openrouter.ai/o/a-pro", "https://openrouter.ai/o/b"]);
  });

  it("gives a story with only an article opening that opening as its text, as its summary was written from it", () => {
    const opened: Story = { ...story, description: undefined, opening: "The first lines." };
    const [candidate] = buildCandidates({ ...sources, agents: [], data: [], stories: [opened] }).filter(
      (c) => c.kind === "story",
    );
    expect(candidate!.text).toBe("The first lines.");
  });

  it("collapses whitespace and cuts the text to 1500 characters", () => {
    const body = `${"word  ".repeat(500)}\n\n${"x".repeat(1000)}`;
    const out = buildCandidates({
      ...nothing,
      agents: [{ config: claude, releases: [release("v1", "", body)], previews: [], hotIssues: [] }],
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.text).toBe("word ".repeat(300));
    expect(out[0]?.text).toHaveLength(1500);
  });

  it("lists a data project's releases of the week once each, the day's included", () => {
    const today = release("v2.0.1", "", "Patch");
    const out = buildCandidates({
      ...nothing,
      data: [
        {
          config: duckdb,
          releases: [today],
          previews: [],
          hotIssues: [],
          weekReleases: [today, release("v2.0.0", "", "Big release")],
          page: "data-stack",
        },
      ],
    });
    expect(out.map((c) => c.url)).toEqual([
      "https://github.com/duckdb/duckdb/releases/tag/v2.0.1",
      "https://github.com/duckdb/duckdb/releases/tag/v2.0.0",
    ]);
  });

  it("gives every candidate the same seven fields, a story also its discussion, with no score, verdict or count", () => {
    const out = buildCandidates(sources);
    expect(out).toHaveLength(12);
    for (const c of out) {
      const fields = ["kind", "page", "published", "source", "text", "title", "url"];
      expect(Object.keys(c).sort()).toEqual(c.kind === "story" ? [...fields, "discussion"].sort() : fields);
    }
  });

  it("lists an Action required row an earlier report opened, not the one of a note fetched today", () => {
    const out = buildCandidates({
      ...nothing,
      vendor: [vendorItem],
      actions: {
        "dbx:1": {
          date: "2026-12-01",
          title: vendorItem.title,
          link: vendorItem.link,
          source: vendorItem.source,
        },
        "dbx:0": {
          date: "2026-11-30",
          title: "End of life for the Genie MCP endpoint",
          link: "https://docs.databricks.com/whats-coming#genie-mcp",
          source: "Databricks release notes",
          summary: "Requests fail after November 30;\n migrate to Unity Gateway.",
        },
      },
    });
    expect(out.filter((c) => c.kind === "open-action")).toEqual([
      {
        page: "data-platforms",
        kind: "open-action",
        source: "Databricks release notes",
        title: "End of life for the Genie MCP endpoint",
        url: "https://docs.databricks.com/whats-coming#genie-mcp",
        published: "",
        ends: "2026-11-30",
        text: "Requests fail after November 30; migrate to Unity Gateway.",
      },
    ]);
  });

  it("is empty when nothing was fetched", () => {
    expect(buildCandidates(nothing)).toEqual([]);
  });

  it("lists no post of a lab on its first crawl: those are its back catalogue, not the day's news", () => {
    expect(buildCandidates({ ...nothing, labs: [{ ...labs[0]!, isFirstRun: true }] })).toEqual([]);
  });
});

describe("candidatesFile", () => {
  it("writes a top-level array with one candidate per line", () => {
    const candidates = buildCandidates(sources);
    const file = candidatesFile(candidates);
    expect(JSON.parse(file)).toEqual(candidates);
    expect(file.split("\n")).toHaveLength(candidates.length + 3);
  });

  it("writes an empty array as []", () => {
    expect(candidatesFile([])).toBe("[]\n");
  });
});
