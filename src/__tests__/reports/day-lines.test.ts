import { describe, expect, it } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import type { HotIssue } from "../../core/hot-issues.ts";
import type { GitHubRelease } from "../../core/github.ts";
import type { AlsoLink } from "../../core/lines.ts";
import type { PolicyData } from "../../policy/items.ts";
import type { VendorData } from "../../data/vendors.ts";
import type { LabsFetchResult } from "../../sources/labs.ts";
import type { ModelCatalog } from "../../sources/openrouter.ts";
import type { KeptVendorItem } from "../../data/relevance.ts";
import type { ProjectActivity } from "../../reports/prompts.ts";
import type { Story } from "../../spotted/pool.ts";
import {
  applyLineCheck,
  attachAlso,
  candidateProjects,
  lineAlso,
  storyAlso,
  trackedLines,
  type ProjectFetch,
  type Tracked,
} from "../../reports/day-lines.ts";
import {
  buildProjectReportContent,
  renderLabPostsTable,
  renderNewModelsTable,
  renderPolicyTable,
  renderSpottedTable,
  renderVendorTables,
} from "../../reports/markdown.ts";
import { dropLineRepeats } from "../../spotted/same-event.ts";
import { numberRows } from "../../reports/summarized-table.ts";
import { withPairAnswer } from "../spotted/answer-pairs.ts";

const DATE = "2026-12-06";

const hot = (number: number, title: string, gain: number): HotIssue => ({
  number,
  title,
  state: "open",
  user: { login: "alice" },
  labels: [],
  created_at: "2026-12-05T00:00:00Z",
  updated_at: "2026-12-06T00:00:00Z",
  comments: 16,
  reactions: { "+1": 2 },
  html_url: `https://github.com/anthropics/claude-code/issues/${number}`,
  gain,
});

const release = (tag: string): GitHubRelease => ({
  tag_name: tag,
  name: tag,
  body: "- fixes the todo timestamps",
  published_at: `${DATE}T06:00:00Z`,
  prerelease: false,
});

const project = (repo: string, name: string, o: Partial<ProjectFetch> = {}): ProjectFetch => ({
  config: { id: name.toLowerCase(), repo, name },
  releases: [],
  previews: [],
  prereleaseCount: 0,
  hotIssues: [],
  ...o,
});

const vendorItem = (id: string, title: string): KeptVendorItem => ({
  id,
  vendor: "databricks",
  source: "Azure Databricks",
  title,
  link: `https://learn.microsoft.com/${id}`,
  date: DATE,
  description: "",
  deprecation: false,
  aiInData: false,
});

const day = (): Tracked => ({
  agents: [
    project("anthropics/claude-code", "Claude Code", {
      hotIssues: [
        hot(114273, "Claude in Chrome blocking amazon.com since 12-05", 5),
        hot(114233, "Claude in Chrome has blocked all amazon.com URLs since 2026-12-05", 12),
      ],
    }),
  ],
  agentTooling: [project("1jehuang/jcode", "jcode", { releases: [release("v1.1.7")] })],
  data: [[project("pola-rs/polars", "Polars", { weekReleases: [release("polars-cli-0.10.0")] })]],
  labs: [
    {
      site: "anthropic",
      isFirstRun: false,
      newItems: [
        {
          url: "https://www.anthropic.com/news/chrome",
          title: "Claude for Chrome",
          lastmod: DATE,
          content: "",
          site: "anthropic",
        },
      ],
      totalDiscovered: 1,
      fetchSuccess: true,
      missed: [],
    } satisfies LabsFetchResult,
  ],
  catalog: {
    stealth: [],
    newModels: [
      {
        id: "minimax/minimax-m4",
        name: "MiniMax: MiniMax M4",
        description: "",
        created: DATE,
        contextLength: 1e6,
        base: null,
      },
    ],
  } satisfies ModelCatalog,
  policy: {
    items: numberRows([
      {
        id: "a",
        title: "EU ban on AI nudification apps",
        link: "https://ec/a",
        published: DATE,
        description: "",
        source: "European Commission",
        jurisdiction: "eu",
        jevOnly: false,
      },
      {
        id: "b",
        title: "AI Act guidelines",
        link: "https://ec/b",
        published: DATE,
        description: "",
        source: "European Commission",
        jurisdiction: "eu",
        jevOnly: false,
      },
    ]),
    fetchSuccess: true,
    nextState: { reported: {} },
    observedState: { reported: {} },
    deadlines: [],
    readerProfile: "",
  } satisfies PolicyData,
  vendor: {
    items: numberRows([vendorItem("v1", "CREATE OR REPLACE VIEW now preserves grants")]),
    fetchSuccess: true,
    nextState: { reported: {} },
    observedState: { reported: {} },
  } satisfies VendorData,
});

describe("trackedLines", () => {
  it("lists every Tracked line in page order, a project's hot issues by gain", () => {
    const lines = trackedLines(day(), null, DATE);
    expect(lines.map((l) => [l.id, l.kind, l.page])).toEqual([
      ["issue:anthropics/claude-code#114233", "hot_issue", "ai-agents"],
      ["issue:anthropics/claude-code#114273", "hot_issue", "ai-agents"],
      ["release:1jehuang/jcode@v1.1.7", "release", "ai-agents"],
      ["lab:anthropic.com/news/chrome", "lab_post", "ai-models"],
      ["openrouter:minimax/minimax-m4", "openrouter_model", "ai-models"],
      ["policy:a", "policy_item", "policy"],
      ["policy:b", "policy_item", "policy"],
      ["vendor:v1", "vendor_note", "data-platforms"],
      ["release:pola-rs/polars@polars-cli-0.10.0", "release", "data-platforms"],
    ]);
    expect(lines[0]).toMatchObject({
      title: "Claude Code: Claude in Chrome has blocked all amazon.com URLs since 2026-12-05",
      label: "Claude Code #114233",
    });
  });

  it("marks policy news items as policy_news and official ones as policy_item, and drops and links policy_news by id", () => {
    const t = day();
    t.policy.items.push({
      n: 3,
      id: "c",
      title: "Press report on AI Act guidelines",
      link: "https://news.example/c",
      published: DATE,
      description: "",
      source: "Politico Europe",
      jurisdiction: "eu",
      jevOnly: false,
      news: true,
    });
    const lines = trackedLines(t, null, DATE);
    expect(lines.find((l) => l.id === "policy:b")?.kind).toBe("policy_item");
    expect(lines.find((l) => l.id === "policy:c")?.kind).toBe("policy_news");
    const shown = applyLineCheck(t, new Set(["policy:c"]), DATE);
    expect(shown.policy.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(Object.keys(shown.policy.observedState.reported)).toEqual(["c"]);
    attachAlso(new Map([["policy:b", [{ label: "Politico Europe", url: "https://news.example/c" }]]]), {
      activities: [],
      labs: [],
      catalog: null,
      policy: shown.policy,
      vendor: shown.vendor,
      stories: [],
    });
    expect(renderPolicyTable(shown.policy.items, new Map())).toContain(
      "(https://ec/b) · also on [Politico Europe](https://news.example/c) |",
    );
  });
});

describe("applyLineCheck", () => {
  it("removes each dropped line from what the builders get, renumbers the rows and flags a dropped model", () => {
    const t = applyLineCheck(
      day(),
      new Set([
        "issue:anthropics/claude-code#114273",
        "release:1jehuang/jcode@v1.1.7",
        "lab:anthropic.com/news/chrome",
        "openrouter:minimax/minimax-m4",
        "policy:a",
        "vendor:v1",
        "release:pola-rs/polars@polars-cli-0.10.0",
      ]),
      DATE,
    );
    expect(t.agents[0]!.hotIssues.map((i) => i.number)).toEqual([114233]);
    expect(t.agentTooling[0]!.releases).toEqual([]);
    expect(t.data[0]![0]!.weekReleases).toEqual([]);
    expect(t.labs[0]!.newItems).toEqual([]);
    // Saved as listed by the models page, never shown.
    expect(t.catalog!.newModels[0]!.repeat).toBe(true);
    expect(t.policy.items.map((i) => [i.id, i.n])).toEqual([["b", 1]]);
    expect(t.vendor.items).toEqual([]);
  });
});

describe("candidateProjects", () => {
  it("gives candidates.json the lines the same-event check drops: from the Tracked before applyLineCheck", () => {
    const drop = new Set(["release:1jehuang/jcode@v1.1.7", "issue:anthropics/claude-code#114273"]);
    const fetched = day();
    const shown = applyLineCheck(fetched, drop, DATE);
    expect(shown.agentTooling[0]!.releases).toEqual([]);
    const projects = candidateProjects(fetched);
    // The agents and agent tooling projects, all on ai-agents; each data section on its own page.
    expect(projects.agents.map((p) => p.config.repo)).toEqual(["anthropics/claude-code", "1jehuang/jcode"]);
    expect(projects.agents[1]!.releases.map((r) => r.tag_name)).toEqual(["v1.1.7"]);
    expect(projects.agents[0]!.hotIssues.map((i) => i.number)).toContain(114273);
    expect(projects.data.map((p) => [p.config.repo, p.page])).toEqual([["pola-rs/polars", "data-platforms"]]);
  });
});

describe("applyLineCheck: review fixes", () => {
  it("compares the over-cap vendor notes, which show as Also new links, and drops them like the rest", () => {
    const t = day();
    t.vendor.alsoNew = [vendorItem("v2", "TabFM is the default model for AI.PREDICT")];
    expect(trackedLines(t, null, DATE).map((l) => l.id)).toContain("vendor:v2");
    const shown = applyLineCheck(t, new Set(["vendor:v2"]), DATE);
    expect(shown.vendor.alsoNew).toEqual([]);
    expect(Object.keys(shown.vendor.observedState.reported)).toHaveLength(1);
  });

  it("records a dropped policy item and vendor note in the observed state, which a skipped page saves", () => {
    const t = applyLineCheck(day(), new Set(["policy:a", "policy:b", "vendor:v1"]), DATE);
    expect(t.policy.items).toEqual([]);
    expect(Object.keys(t.policy.observedState.reported).sort()).toEqual(["a", "b"]);
    expect(Object.values(t.vendor.observedState.reported)).toEqual([DATE]);
  });

  it("checks every new lab post, so one past the page's 15 that moves up was checked too", () => {
    const t = day();
    const post = (i: number) => ({
      url: `https://www.anthropic.com/news/p${i}`,
      title: `Post ${i}`,
      lastmod: `${DATE}T${String(i).padStart(2, "0")}:00:00Z`,
      content: "",
      site: "anthropic" as const,
    });
    t.labs[0]!.newItems = Array.from({ length: 16 }, (_, i) => post(i));
    expect(trackedLines(t, null, DATE).filter((l) => l.kind === "lab_post")).toHaveLength(16);
  });
});

describe("the kept line links the dropped one", () => {
  const link: AlsoLink = { label: "Hacker News", url: "https://news.ycombinator.com/item?id=1" };

  it("two hot issues on one bug: the larger gain stays, its project section links the other", async () => {
    const t = day();
    const lines = trackedLines(t, null, DATE);
    const [kept, dup] = [lines[0]!, lines[1]!];
    const ask: AskJev = async (state) => {
      const { title, earlier } = state as { title: string; earlier: { title: string }[] };
      const at = title === dup.title ? earlier.findIndex((e) => e.title === kept.title) : -1;
      const answer = (choice: string) => ({ choice, confidence: 1, probabilities: { [choice]: 1 } });
      return {
        model: "m",
        answers: {
          same_event: answer(at < 0 ? "new_event" : "same_event_no_development"),
          repeated_item: answer(at < 0 ? "none" : `item_${at + 1}`),
        },
      };
    };
    const check = await dropLineRepeats(lines, {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask: withPairAnswer(ask),
      earlierDays: [],
    });
    expect(check.repeats.map((l) => l.id)).toEqual([dup.id]);
    const also = new Map([[check.of.get(dup.id)!.id, [lineAlso(dup)]]]);
    const shown = applyLineCheck(t, new Set([dup.id]), DATE);
    const activities: ProjectActivity[] = shown.agents.map((p) => ({ ...p, news: [] }));
    attachAlso(also, { ...shown, activities, stories: [] });
    expect(activities[0]!.also).toEqual([
      { label: "Claude Code #114273", url: "https://github.com/anthropics/claude-code/issues/114273" },
    ]);
    const page = buildProjectReportContent({
      heading: "# AI Agents",
      utcStr: "x",
      groups: [
        {
          title: "Coding agents",
          activities,
          summary: "## Claude Code\n\n- **Hot issue:** #114233: amazon.com blocked in Claude in Chrome",
        },
      ],
      period: "today",
      footer: "",
    });
    expect(page).toContain(
      "amazon.com blocked in Claude in Chrome\n\nAlso on [Claude Code #114273](https://github.com/anthropics/claude-code/issues/114273).",
    );
  });

  it("a code-written section (the model covered nothing) carries the line too", () => {
    const activities: ProjectActivity[] = [{ ...day().agents[0]!, news: [], also: [link] }];
    const page = buildProjectReportContent({
      heading: "# AI Agents",
      utcStr: "x",
      groups: [{ title: "Coding agents", activities, summary: "" }],
      period: "today",
      footer: "",
    });
    expect(page).toContain("Also on [Hacker News](https://news.ycombinator.com/item?id=1).");
  });

  it("each table row shows its links after its title", () => {
    const t = day();
    attachAlso(
      new Map([
        ["lab:anthropic.com/news/chrome", [link]],
        ["openrouter:minimax/minimax-m4", [link]],
        ["policy:a", [link]],
        ["vendor:v1", [link]],
        ["hn:5", [{ label: "Lobste.rs", url: "https://lobste.rs/s/x" }]],
        ["release:pola-rs/polars@polars-cli-0.10.0", [link]],
      ]),
      {
        activities: t.data[0]!.map((p) => ({ ...p, news: [] })),
        labs: t.labs,
        catalog: t.catalog,
        policy: t.policy,
        vendor: t.vendor,
        stories: [],
      },
    );
    const also = " · also on [Hacker News](https://news.ycombinator.com/item?id=1)";
    expect(renderLabPostsTable(numberRows(t.labs[0]!.newItems), new Map())).toContain(
      `(https://www.anthropic.com/news/chrome)${also} |`,
    );
    expect(
      renderNewModelsTable(numberRows(t.catalog!.newModels.map((m) => ({ ...m, variants: [] }))), new Map()),
    ).toContain(`\`minimax/minimax-m4\`${also} |`);
    expect(renderPolicyTable(t.policy.items, new Map())).toContain(`(https://ec/a)${also} |`);
    expect(renderVendorTables(t.vendor.items, new Map()).databricks).toContain(
      `(https://learn.microsoft.com/v1)${also} |`,
    );
    expect(t.data[0]![0]!.weekReleases![0]!.also).toEqual([link]);

    const row: Story = {
      id: "hn:5",
      source: "hn",
      title: "MiniMax M4 is out",
      url: "https://minimax.io/m4",
      discussionUrl: "https://news.ycombinator.com/item?id=5",
      points: 300,
      comments: 50,
      published: `${DATE}T01:00:00Z`,
    };
    attachAlso(
      new Map([
        [
          "hn:5",
          [
            storyAlso({
              ...row,
              id: "lobsters:x",
              source: "lobsters",
              discussionUrl: "https://lobste.rs/s/x",
            }),
          ],
        ],
      ]),
      {
        activities: [],
        labs: [],
        catalog: null,
        policy: t.policy,
        vendor: t.vendor,
        stories: [row],
      },
    );
    expect(renderSpottedTable([{ ...row, n: 1 }], new Map())).toContain(
      "[MiniMax M4 is out](https://minimax.io/m4) · also on [Lobste.rs](https://lobste.rs/s/x) |",
    );
  });
});
