import { describe, it, expect } from "vitest";
import type { Candidate } from "../../reports/candidates.ts";
import { MAX_TEXT_CHARS } from "../../reports/candidates.ts";
import { buildWeekSource, CUT_MARK, pageRows, type WeekDay } from "../../weekly/source.ts";
import { TRENDS_REPORT } from "../../core/strings.ts";
import { markSecurityBullets, renderSpottedTable } from "../../reports/markdown.ts";
import { renderBanner } from "../../security/banner.ts";

const candidate = (over: Partial<Candidate>): Candidate => ({
  page: "ai-agents",
  kind: "story",
  source: "Hacker News",
  title: "A story",
  url: "https://example.com/story",
  published: "2026-11-10T08:00:00Z",
  text: "The story's own description.",
  ...over,
});

const day = (date: string, candidates: Candidate[], pages: Record<string, string>): WeekDay => ({
  date,
  candidates,
  pages,
});

/** No GitHub object: every item keeps its saved text. */
const noGitHub = () => Promise.resolve(undefined);

describe("buildWeekSource", () => {
  it("lists a shown item with its link, the row's section and counts, and its own text", async () => {
    const story = candidate({ discussion: "https://news.ycombinator.com/item?id=1" });
    const page = [
      "## Spotted",
      "",
      "| Story | Summary |",
      "| [A story](https://example.com/story) · [335 points, 242 comments](https://news.ycombinator.com/item?id=1) | A model's summary. |",
    ].join("\n");

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [story], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(items).toBe(1);
    expect(text).toBe(
      [
        "===== 2026-11-10 · AI Agents =====",
        "",
        "### A story",
        "",
        "kind: story · source: Hacker News · published: 2026-11-10 · link: https://example.com/story · discussion: https://news.ycombinator.com/item?id=1",
        "digest: shown under AI Agents › Spotted · 335 points, 242 comments",
        "text: The story's own description.",
      ].join("\n"),
    );
    // The row's summary is a model's text: it never reaches the writer.
    expect(text).not.toContain("A model's summary");
  });

  it("names the banner as what showed a story only it shows, and the row for one with a row", async () => {
    const breach = candidate({ title: "A breach", url: "https://wiz.io/breach" });
    const leak = candidate({ title: "A leak", url: "https://example.com/leak" });
    const page = [
      "> 🚨 [A breach](https://wiz.io/breach) · wiz.io · 2026-11-10",
      ">",
      "> 🚨 [A leak](https://example.com/leak) · example.com · 2026-11-10",
      "",
      "## Spotted",
      "",
      "| 🔓 [A leak](https://example.com/leak) | A summary. |",
    ].join("\n");

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [breach, leak], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(items).toBe(2);
    expect(text).toContain("digest: shown under AI Agents › Security banner");
    expect(text).toMatch(/### A leak\n\n[^\n]*\ndigest: shown under AI Agents › Spotted · 🔓/);
  });

  it("finds a banner story whose URL has parentheses, which the banner encodes", async () => {
    const url = "https://example.com/incident_(report)";
    const incident = candidate({ title: "An incident", url });
    const banner = renderBanner([
      { id: "hn:1", title: "An incident", url, source: "example.com", date: "2026-11-10", about: "ai_tool" },
    ]);

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [incident], { "ai-agents": `${banner}\n\n## Highlights\n\n- A highlight.` })],
      [],
      noGitHub,
    );

    expect(banner).toContain("%28report%29");
    expect(items).toBe(1);
    expect(text).toContain("digest: shown under AI Agents › Security banner");
  });

  it("credits a story to its row on a later page, not to the banner on an earlier one", async () => {
    const breach = candidate({
      page: "data-platforms",
      title: "Snowflake breach",
      url: "https://wiz.io/breach",
    });
    const banner = "> 🚨 [Snowflake breach](https://wiz.io/breach) · wiz.io · 2026-11-10";

    const { text } = await buildWeekSource(
      [
        day("2026-11-10", [breach], {
          "ai-agents": `${banner}\n\n## Highlights\n\n- An agents highlight.`,
          "data-platforms": `${banner}\n\n## Spotted\n\n| 🔓 [Snowflake breach](https://wiz.io/breach) | A summary. |`,
        }),
      ],
      [],
      noGitHub,
    );

    expect(text).toContain("digest: shown under Data Platforms › Spotted · 🔓");
    expect(text).not.toContain("Security banner");
  });

  // The article of the replayed 2026-12-28 left out 8,000 fake agent skills, marked 🔓 among 213 items.
  it("names the week's security events that their source backs, once each", async () => {
    const skills = candidate({ title: "Malicious agent skills", url: "https://research.jfrog.com/skills" });
    const claim = candidate({ title: "My agent went for prod", url: "https://dev.to/prod" });
    const breach = candidate({ title: "A breach", url: "https://wiz.io/breach" });
    const advisory = candidate({
      kind: "advisory",
      title: "Trino: RCE",
      url: "https://github.com/advisories/1",
    });
    const plain = candidate({ title: "A story", url: "https://example.com/story" });
    // Two sites' stories on one article are one event.
    const copy = candidate({ title: "Fake skills found", url: skills.url, source: "Lobste.rs" });
    const page = [
      "> 🚨 [A breach](https://wiz.io/breach) · wiz.io · 2026-11-10",
      "",
      "## Spotted",
      "",
      "| 🔓 [Malicious agent skills](https://research.jfrog.com/skills) | A summary. |",
      "| 🔓 [Fake skills found](https://research.jfrog.com/skills) | A summary. |",
      "| 🔓 [My agent went for prod](https://dev.to/prod) | *Not confirmed by the vendor, a researcher or the press.* A summary. |",
      "| [A story](https://example.com/story) | A summary. |",
      "| [Trino: RCE](https://github.com/advisories/1) | High |",
    ].join("\n");
    const week = [skills, copy, claim, breach, advisory, plain];

    const { security } = await buildWeekSource(
      [day("2026-11-10", week, { "ai-agents": page }), day("2026-11-11", week, { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(security).toEqual([skills, breach, advisory].map(({ title, url }) => ({ title, url })));
  });

  // Two forms put the marker away from the link: a project's news bullet, and a story that links a repo.
  it("names an event whose bullet or cell opens with the marker", async () => {
    const leak = candidate({ title: "Claude Code put passwords on GitHub", url: "https://example.com/leak" });
    const claim = candidate({ title: "Codex ate my key", url: "https://dev.to/key" });
    const worm = candidate({ title: "Worm in an agent kit", url: "https://github.com/acme/agent-kit" });
    const other = candidate({ title: "Show HN: A kit", url: "https://github.com/acme/kit" });
    const news = markSecurityBullets(
      `- **News:** [${leak.title}](${leak.url}) counts 1,122 files.\n- **News:** [${claim.title}](${claim.url}) tells how.`,
      [
        { url: leak.url, security: { confirmed: true } },
        { url: claim.url, security: { confirmed: false } },
      ],
    );
    const row = (n: number, { title, url }: Candidate) => {
      const discussionUrl = `https://news.ycombinator.com/item?id=${n}`;
      return { n, id: `hn:${n}`, source: "hn" as const, title, url, discussionUrl, points: 30, comments: 9 };
    };
    const spotted = renderSpottedTable(
      [{ ...row(1, worm), security: { confirmed: true } }, row(2, other)],
      new Map(),
    );

    const { text, security } = await buildWeekSource(
      [
        day("2026-11-10", [leak, claim, worm, other], {
          "ai-agents": `## Claude Code\n\n${news}\n\n${spotted}`,
        }),
      ],
      [],
      noGitHub,
    );

    expect(security).toEqual([leak, worm].map(({ title, url }) => ({ title, url })));
    expect(text).toMatch(/### Codex ate my key\n\n[^\n]*\ndigest: [^\n]* · 🔓 · not confirmed by/);
    expect(text).toMatch(/### Show HN: A kit\n\n[^\n]*\ndigest: shown under AI Agents › Spotted · 30 points/);
  });

  it("names a banner story whose link also stands on a row without the marker", async () => {
    // The vendor's own bulletin: its row on Data Platforms is a note like any other.
    const url = "https://docs.snowflake.com/bulletin";
    const note = candidate({ page: "data-platforms", kind: "vendor-note", title: "Security bulletin", url });
    const page = `> 🚨 [Snowflake drivers leak tokens](${url}) · docs.snowflake.com · 2026-11-10\n\n## Snowflake\n\n| 2026-11-10 | [Security bulletin](${url}) | A summary. |`;

    const { security } = await buildWeekSource(
      [day("2026-11-10", [note], { "data-platforms": page })],
      [],
      noGitHub,
    );

    expect(security).toEqual([{ title: "Security bulletin", url }]);
  });

  it("leaves out a candidate no page showed, and one only a Highlight links", async () => {
    const unshown = candidate({ title: "Unshown", url: "https://example.com/unshown" });
    const highlighted = candidate({ title: "Highlighted", url: "https://example.com/highlighted" });
    const page =
      "## Highlights\n\n- [Highlighted](https://example.com/highlighted) changed.\n\n## Spotted\n\nNothing.";

    const { items } = await buildWeekSource(
      [day("2026-11-10", [unshown, highlighted], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(items).toBe(0);
  });

  it("lists the day's most discussed stories that stood on no page, with the Overview list and their counts", async () => {
    // Two of 2026-12-24 and 12-21: the week's reaction against Anthropic was in these lists only.
    const quit = candidate({
      page: "spotted",
      title: "Tell HN: Claude is stopping my everything",
      url: "https://news.ycombinator.com/item?id=51019938",
      discussion: "https://news.ycombinator.com/item?id=51019938",
      text: "Claude has gotten out of control. I too am quitting it.",
    });
    const chats = candidate({
      page: "spotted",
      title: "I got a live feed of everyone's Gemini chat titles",
      url: "https://paul.koeck.dev/writeups/gemini-chat-titles",
      discussion: "https://news.ycombinator.com/item?id=50980867",
    });
    // The same article on another site, on neither a page nor the lists.
    const copy = candidate({ ...chats, source: "Lobste.rs", discussion: "https://lobste.rs/s/abc" });
    // On a quiet day the lists hold small stories too.
    const small = candidate({ title: "Go in the LLM era", discussion: "https://lobste.rs/s/go" });
    const talked = [
      {
        title: quit.title,
        url: quit.url,
        discussionUrl: quit.url,
        topic: "models",
        points: 1595,
        counts: "1595 points, 721 comments",
      },
      {
        title: `🔓 ${chats.title} (not confirmed)`,
        url: chats.url,
        discussionUrl: "https://news.ycombinator.com/item?id=50980867",
        topic: "policy",
        points: 587,
        counts: "587 points, 173 comments",
      },
      {
        title: small.title,
        url: small.url,
        discussionUrl: "https://lobste.rs/s/go",
        topic: "other",
        points: 199,
        counts: "199 points, 43 comments",
      },
    ];

    const { text, items } = await buildWeekSource(
      [{ ...day("2026-12-24", [quit, chats, copy, small], {}), talked }],
      [],
      noGitHub,
    );

    expect(items).toBe(2);
    expect(text).toContain(
      [
        "===== 2026-12-24 · Community stories =====",
        "",
        "### Tell HN: Claude is stopping my everything",
        "",
        "kind: story · source: Hacker News · published: 2026-11-10 · link: https://news.ycombinator.com/item?id=51019938 · discussion: https://news.ycombinator.com/item?id=51019938",
        "digest: shown under Overview › Also talked about · 1595 points, 721 comments",
        "text: Claude has gotten out of control. I too am quitting it.",
      ].join("\n"),
    );
    // Its claim is one person's: the writer must not read the marker as a fact.
    expect(text).toContain(
      "digest: shown under Overview › Policy talk · 🔓 · not confirmed by the vendor, a researcher or the press · 587 points, 173 comments",
    );
  });

  it("credits a talked-about story to its row when a page shows it too", async () => {
    const story = candidate({ page: "ai-agents", discussion: "https://news.ycombinator.com/item?id=1" });
    const row = `| 🔓 [A story](https://example.com/story) · [335 points, 242 comments](https://news.ycombinator.com/item?id=1) | *Not confirmed by the vendor, a researcher or the press.* A summary. |`;
    const talked = [
      {
        title: "A story",
        url: story.url,
        discussionUrl: story.discussion!,
        topic: "agents",
        points: 900,
        counts: "900 points",
      },
    ];
    const { text, items } = await buildWeekSource(
      [{ ...day("2026-11-10", [story], { "ai-agents": `## Spotted\n\n${row}` }), talked }],
      [],
      noGitHub,
    );
    expect(items).toBe(1);
    expect(text).toContain(
      "digest: shown under AI Agents › Spotted · 🔓 · not confirmed by the vendor, a researcher or the press · 335 points, 242 comments",
    );
  });

  it("reads an 'also on' link as a reference: the row's own story is the one item, with its counts", async () => {
    const hn = candidate({ discussion: "https://news.ycombinator.com/item?id=1" });
    const lobsters = candidate({
      source: "Lobste.rs",
      title: "A story, again",
      url: "https://example.com/story-again",
      discussion: "https://lobste.rs/s/abc",
    });
    const page = [
      "## Spotted",
      "",
      "| [A story](https://example.com/story) · also on [Lobste.rs](https://lobste.rs/s/abc) · [900 points, 100 comments](https://news.ycombinator.com/item?id=1) | A summary. |",
      "",
      "## Claude Code",
      "",
      "- A release.",
      "",
      "Also on [Lobste.rs](https://lobste.rs/s/abc).",
    ].join("\n");

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [hn, lobsters], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(items).toBe(1);
    expect(text).toContain("digest: shown under AI Agents › Spotted · 900 points, 100 comments");
    expect(text).not.toContain("A story, again");
  });

  it("lists an item once, on the first day a page showed it", async () => {
    const story = candidate({});
    const page = "## Spotted\n\n| [A story](https://example.com/story) |";

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [story], { "ai-agents": page }), day("2026-11-11", [story], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(items).toBe(1);
    expect(text).toContain("===== 2026-11-10 · AI Agents =====");
    expect(text).not.toContain("2026-11-11");
  });

  it("tells apart two notes that share a link by the title on their row", async () => {
    const link = "https://docs.cloud.google.com/bigquery/docs/release-notes#November_11_2026";
    const note = (title: string, text: string) =>
      candidate({ page: "data-platforms", kind: "vendor-note", source: "BigQuery", title, url: link, text });
    const page = [
      "## Azure / Fabric & GCP",
      "",
      `| 2026-11-11 | [Project caps are generally available](${link}) | Summary. |`,
    ].join("\n");

    const { text, items } = await buildWeekSource(
      [
        day(
          "2026-11-11",
          [note("Project caps are generally available", "Caps."), note("Another note of that day", "Other.")],
          { "data-platforms": page },
        ),
      ],
      [],
      noGitHub,
    );

    expect(items).toBe(1);
    expect(text).toContain("text: Caps.");
    expect(text).not.toContain("Another note of that day");
  });

  it("puts the row's marker in the digest line: a deprecation and an AI feature", async () => {
    const note = candidate({ page: "data-platforms", kind: "vendor-note", source: "Azure Databricks" });
    const page = "## Databricks\n\n| 2026-11-10 | ⚠️ 🤖 [A story](https://example.com/story) | Summary. |";

    const { text } = await buildWeekSource(
      [day("2026-11-10", [note], { "data-platforms": page })],
      [],
      noGitHub,
    );

    expect(text).toContain("digest: shown under Data Platforms › Databricks · ⚠️ · 🤖");
  });

  it("lists a note that is also an open Action required row once, as the note, with the end date", async () => {
    const note = candidate({
      page: "data-platforms",
      kind: "vendor-note",
      source: "Azure Databricks",
      title: "Gemini 3.6 Flash will be retired",
      url: "https://example.com/retire",
      text: "The vendor's own text.",
    });
    const action = {
      ...note,
      kind: "open-action" as const,
      published: "",
      ends: "2026-11-19",
      text: "Row summary.",
    };
    const page = [
      "## Action required",
      "",
      "| 2026-11-19 | Databricks | [Gemini 3.6 Flash will be retired](https://example.com/retire) | Migrate. |",
      "",
      "## Databricks",
      "",
      "| 2026-11-10 | [Gemini 3.6 Flash will be retired](https://example.com/retire) | Summary. |",
    ].join("\n");

    const { text, items } = await buildWeekSource(
      [day("2026-11-10", [note, action], { "data-platforms": page })],
      [note],
      noGitHub,
    );

    expect(items).toBe(1);
    expect(text).toContain("kind: vendor-note");
    expect(text).toContain("ends: 2026-11-19");
    expect(text).toContain("text: The vendor's own text.");
    expect(text).not.toContain("Row summary.");
  });

  it("gives a carried Action required row the text of the note an earlier week saved", async () => {
    const note = candidate({
      page: "data-platforms",
      kind: "vendor-note",
      source: "Azure Databricks",
      title: "Genie endpoint end of life",
      url: "https://example.com/genie",
      text: "The vendor's own text.",
    });
    const action = {
      ...note,
      kind: "open-action" as const,
      published: "",
      ends: "2026-11-30",
      text: "Row summary.",
    };
    const page =
      "## Action required\n\n| 2026-11-30 | Databricks | [Genie endpoint end of life](https://example.com/genie) | Migrate. |";
    const week = [day("2026-11-10", [action], { "data-platforms": page })];

    const withNote = await buildWeekSource(week, [note], noGitHub);
    expect(withNote.text).toContain("text: The vendor's own text.");

    // No saved note (it predates candidates.json): the row summary, labelled as the digest's.
    const without = await buildWeekSource(week, [], noGitHub);
    expect(without.text).toContain(
      "text: (the digest's own summary of this note; the vendor's text is not saved) Row summary.",
    );
  });

  it("takes a release's notes whole from GitHub, on one line, and marks a cut text", async () => {
    const release = candidate({
      kind: "release",
      source: "owner/repo",
      title: "repo v1.2.0",
      url: "https://github.com/owner/repo/releases/tag/v1.2.0",
      text: "Saved, cut notes.",
    });
    const page =
      "## Coding Agents\n\n- **Release:** [v1.2.0](https://github.com/owner/repo/releases/tag/v1.2.0)";
    const week = [day("2026-11-10", [release], { "ai-agents": page })];
    const asked: string[] = [];
    const github = (body: string) => (apiPath: string) => {
      asked.push(apiPath);
      return Promise.resolve({ body });
    };

    const short = await buildWeekSource(week, [], github("## Changes\n\n- Added a flag.\n- Fixed a crash."));
    expect(asked).toEqual(["repos/owner/repo/releases/tags/v1.2.0"]);
    expect(short.text).toMatch(/\ntext: .*Added a flag\. .*Fixed a crash\.$/);
    expect(short.text).not.toContain(CUT_MARK);

    const long = await buildWeekSource(
      week,
      [],
      github(Array.from({ length: 400 }, (_, i) => `- Change number ${i} of this release.`).join("\n")),
    );
    expect(long.text.endsWith(CUT_MARK)).toBe(true);
    expect(long.text.length).toBeLessThan(7000);

    // A failed call: the text the day saved.
    const failed = await buildWeekSource(week, [], noGitHub);
    expect(failed.text).toContain("text: Saved, cut notes.");
  });

  it("keeps the saved text when GitHub answers with something that is no release or issue", async () => {
    const release = candidate({
      kind: "release",
      source: "owner/repo",
      title: "repo v1.2.0",
      url: "https://github.com/owner/repo/releases/tag/v1.2.0",
      text: "Saved notes.",
    });
    const issue = candidate({
      kind: "hot-issue",
      source: "owner/repo",
      title: "A bug",
      url: "https://github.com/owner/repo/issues/5",
      text: "Saved body.",
    });
    const page = [
      "## Coding Agents",
      "",
      "- **Release:** [v1.2.0](https://github.com/owner/repo/releases/tag/v1.2.0)",
      "- [#5](https://github.com/owner/repo/issues/5): A bug.",
    ].join("\n");
    const week = [day("2026-11-10", [release, issue], { "ai-agents": page })];

    for (const answer of [{ message: "Moved Permanently" }, { body: 5 }, "text", null, []]) {
      const { text } = await buildWeekSource(week, [], () => Promise.resolve(answer));
      expect(text).toContain("text: Saved notes.");
      expect(text).toContain("text: Saved body.");
    }
  });

  it("takes a hot issue's body whole from GitHub, without its template lines", async () => {
    const issue = candidate({
      kind: "hot-issue",
      source: "owner/repo",
      title: "A bug",
      url: "https://github.com/owner/repo/issues/5",
      text: "Saved body.",
    });
    const page =
      "## Coding Agents\n\n- [#5](https://github.com/owner/repo/issues/5): A bug. (12 comments, 3 👍)";
    const asked: string[] = [];

    const { text } = await buildWeekSource(
      [day("2026-11-10", [issue], { "ai-agents": page })],
      [],
      (apiPath) => {
        asked.push(apiPath);
        return Promise.resolve({ body: "<!-- template -->\nThe agent loops.\n\nSummary: it never stops." });
      },
    );

    expect(asked).toEqual(["repos/owner/repo/issues/5"]);
    expect(text).toMatch(/\ntext: The agent loops\. Summary: it never stops\.$/);
    // Pages before 2026-11-21 carry the totals; the article gets no hot-issue counts.
    expect(text).toMatch(/\ndigest: shown under AI Agents › Coding Agents\n/);
  });

  it("marks a saved text of the cap's length as cut, and an empty one as no text", async () => {
    const full = candidate({ text: "x".repeat(MAX_TEXT_CHARS) });
    const empty = candidate({ title: "No text", url: "https://example.com/none", text: "" });
    const page =
      "## Spotted\n\n| [A story](https://example.com/story) |\n| [No text](https://example.com/none) |";

    const { text } = await buildWeekSource(
      [day("2026-11-10", [full, empty], { "ai-agents": page })],
      [],
      noGitHub,
    );

    expect(text).toContain(`${"x".repeat(MAX_TEXT_CHARS)}${CUT_MARK}`);
    expect(text).toContain("text: (the source gave no text)");
  });

  it("ends with the Trends tables and Data & AI Policy's latest Coming up, without the model's prose", async () => {
    const trends = [
      "# Trends 2026-11-16",
      "",
      "> Sources: GitHub | Generated: 01:00 UTC",
      "",
      "---",
      "",
      "## Highlights",
      "",
      "- A model's highlight.",
      "",
      "## Models",
      "",
      "| # | Model | Tokens |",
      "| 1 | [a/model](https://openrouter.ai/a/model) | 2.55T |",
      "",
      "## Signals",
      "",
      "- A model's signal.",
    ].join("\n");
    const policy = (row: string) => `## Coming up\n\n| Date | Source | Item |\n${row}\n\n---\n*footer*`;

    const { text } = await buildWeekSource(
      [
        day("2026-11-15", [], { policy: policy("| 2026-12-01 | EU | An older row |") }),
        day("2026-11-16", [], {
          trends: trends,
          policy: policy("| 2026-12-02 | EU | Art. 50(2) transition ends |"),
        }),
      ],
      [],
      noGitHub,
    );

    expect(text).toBe(
      [
        "===== 2026-11-16 · Trends (weekly tables) =====",
        "",
        "## Models",
        "",
        "| # | Model | Tokens |",
        "| 1 | [a/model](https://openrouter.ai/a/model) | 2.55T |",
        "",
        "===== 2026-11-16 · Data & AI Policy: dates (code-rendered) =====",
        "",
        "## Coming up",
        "",
        "| Date | Source | Item |",
        "| 2026-12-02 | EU | Art. 50(2) transition ends |",
      ].join("\n"),
    );
  });

  // On 2026-12-28 it told two such days as "carry dates", without what happens on them.
  it("leaves out the days on which a round of comments closes", async () => {
    const rows = (...sources: string[]) =>
      ["## Coming up", "", "| Date | Item | Source |", "| :--- | :--- | :--- |"]
        .concat(sources.map((s) => `| 2027-01-12 | [A date](https://example.com/${s.length}) | ${s} |`))
        .join("\n");
    const comments = ["Have your say", "Internetconsultatie", "Federal Register"];
    const source = async (policy: string) =>
      (await buildWeekSource([day("2026-12-28", [], { policy })], [], noGitHub)).text;

    expect(await source(rows(...comments, "Calendar"))).toBe(
      `===== 2026-12-28 · Data & AI Policy: dates (code-rendered) =====\n\n${rows("Calendar")}`,
    );
    expect(await source(rows(...comments))).toBe("");
    // The pages up to 2026-11-18 had the source before the item.
    expect(await source("## Coming up\n\n| 2026-12-01 | Have your say | [A date](https://e.eu/1) |")).toBe(
      "",
    );
  });
});

describe("pageRows", () => {
  it("drops the page's head, the report bar, the footer and the Skills Takeaway", () => {
    const page = [
      "# Trends 2026-11-16",
      "",
      "[⬛ Overview](https://example.com/#2026-11-16) · **🟫 Trends**",
      "",
      "> Sources: GitHub | Generated: 01:00 UTC",
      "",
      "---",
      "",
      "## Skills: PRs and requests this week",
      "",
      "### Open",
      "",
      "- A pull request.",
      "",
      "### Takeaway",
      "",
      "A model's conclusion.",
      "",
      "---",
      "*This digest is auto-generated by [Daily Diff](https://github.com/owner/repo).*",
    ].join("\n");

    expect(pageRows(page)).toBe("## Skills: PRs and requests this week\n\n### Open\n\n- A pull request.");
  });

  it("keeps both halves of the Trends tables, the data tools too, and cuts the prose and candidates", () => {
    const page = [
      "## Highlights",
      "",
      "- A highlight.",
      "",
      `## ${TRENDS_REPORT.agentsHeading}`,
      "",
      "| [o/agent](https://github.com/o/agent) | Rust | 1,000 (+50) | An agent. |",
      "",
      `## ${TRENDS_REPORT.dataHeading}`,
      "",
      `### ${TRENDS_REPORT.categoryTitles.data_engines}`,
      "",
      "| [d/engine](https://github.com/d/engine) | C++ | 40,000 (+300) | An engine. |",
      "",
      `## ${TRENDS_REPORT.candidatesHeading}`,
      "",
      "- `data_stack.repos`: [d/engine](https://github.com/d/engine)",
      "",
      "## Signals",
      "",
      "A signal.",
    ].join("\n");
    const rows = pageRows(page);
    expect(rows).toContain(`## ${TRENDS_REPORT.dataHeading}`);
    expect(rows).toContain("| [d/engine](https://github.com/d/engine) | C++ | 40,000 (+300) | An engine. |");
    expect(rows).toContain("| [o/agent]");
    expect(rows).not.toContain("A highlight.");
    expect(rows).not.toContain("data_stack.repos");
    expect(rows).not.toContain("A signal.");
  });
});
