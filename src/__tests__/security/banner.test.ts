import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { parse } from "marked";
import { describe, expect, it, vi } from "vitest";
import { SECURITY } from "../../core/strings.ts";
import type { AskJev } from "../../core/jev.ts";
import type { SpottedLog, Story } from "../../spotted/pool.ts";
import type { SecurityDecision } from "../../security/stories.ts";
import {
  bannerLine,
  bannerLines,
  bannerOf,
  bannerStories,
  publishedBanner,
  renderBanner,
  withBanner,
  type BannerLine,
} from "../../security/banner.ts";

const DATE = "2026-11-22";

const story = (id: string, over: Partial<Story> = {}): Story => ({
  id,
  source: "hn",
  title: `Story ${id}`,
  url: `https://example.com/${id}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
  points: 100,
  comments: 10,
  published: `${DATE}T08:00:00Z`,
  ...over,
});

const banner: SecurityDecision = { flagged: true, banner: true, confirmed: true, about: "ai_tool" };
const marked: SecurityDecision = { flagged: true, banner: false, confirmed: true, about: "ai_tool" };
const decisionsOf = (entries: [string, SecurityDecision][]) => new Map(entries);
const emptyLog: SpottedLog = { items: {} };
const decisionsFor = (stories: Story[]) =>
  new Map(stories.map((s): [string, SecurityDecision] => [s.id, banner]));

const page = (title: string, body: string) =>
  `# ${title} ${DATE}\n\n[⬛ Overview](https://x/#${DATE}) · **${title}**\n\n> Generated: ${DATE} 06:00 UTC\n\n---\n\n${body}`;

describe("bannerStories", () => {
  it("takes the banner-grade stories first seen today, one per link", () => {
    const togetherHn = story("hn:1", { url: "https://together.ai/leak" });
    const togetherLobsters = story("lobsters:a", { source: "lobsters", url: "https://together.ai/leak/" });
    const plain = story("hn:2");
    const picked = bannerStories(
      [togetherLobsters, togetherHn, plain],
      decisionsOf([
        ["hn:1", banner],
        ["lobsters:a", banner],
        ["hn:2", marked],
      ]),
      emptyLog,
      DATE,
    );
    expect(picked.map((s) => s.id)).toEqual(["hn:1"]);
  });

  it("gives no banner to a story first seen on an earlier day, nor to another copy of its link", () => {
    const s = story("hn:1", { url: "https://wiz.io/blog/backdoor" });
    const copy = story("lobsters:b", { source: "lobsters", url: "https://wiz.io/blog/backdoor" });
    const log: SpottedLog = {
      items: {
        "hn:1": {
          source: "hn",
          title: s.title,
          url: s.url,
          discussionUrl: s.discussionUrl,
          points: 50,
          comments: 3,
          firstSeen: "2026-11-21",
          lastSeen: "2026-11-21",
        },
      },
    };
    const decisions = decisionsOf([
      ["hn:1", banner],
      ["lobsters:b", banner],
    ]);
    expect(bannerStories([s, copy], decisions, log, DATE)).toEqual([]);
    // A same-day re-run shows it again: its first-seen day is today.
    const today: SpottedLog = { items: { "hn:1": { ...log.items["hn:1"]!, firstSeen: DATE } } };
    expect(bannerStories([s], decisions, today, DATE).map((x) => x.id)).toEqual(["hn:1"]);
  });

  it("leaves out a carried story and one whose detail call failed", () => {
    const carried = story("hn:3", { carried: true });
    const failed = story("hn:4");
    expect(
      bannerStories(
        [carried, failed],
        decisionsOf([
          ["hn:3", banner],
          ["hn:4", { ...banner, banner: null }],
        ]),
        emptyLog,
        DATE,
      ),
    ).toEqual([]);
  });
});

describe("bannerLines", () => {
  const leak = [
    story("hn:10", {
      title: "Together.ai: Prompt Leakage for Requests",
      url: "https://together.ai/blog/leak",
    }),
    story("hn:11", {
      title: "Data Processing Incidents on Inference Providers",
      url: "https://status.example.com/incident",
      points: 50,
    }),
    story("hn:12", {
      title: "Prompt Canaries Detect Prompt Leaks at AI Providers",
      url: "https://canary.dev/x",
      points: 20,
    }),
  ];
  const postgres = story("hn:13", { title: "CVE-2026-6460 in Postgres", url: "https://postgresql.org/cve" });
  const LEAK_TITLES = new Set(leak.map((s) => s.title));
  /** A stub Jev: a leak story repeats when its list holds another leak story. */
  const truth: AskJev = async (state) => {
    const { title, earlier } = state as { title: string; earlier: { title: string }[] };
    const at = LEAK_TITLES.has(title) ? earlier.findIndex((e) => LEAK_TITLES.has(e.title)) : -1;
    const picked = (choice: string) => ({ choice, confidence: 0.9, probabilities: { [choice]: 0.9 } });
    return {
      model: "jev-test",
      answers: {
        same_event: picked(at < 0 ? "new_event" : "same_event_no_development"),
        repeated_item: picked(at < 0 ? "none" : `item_${at + 1}`),
      },
    };
  };

  it("makes one line of one event and keeps the highest-ranked story", async () => {
    const ask = vi.fn(truth);
    const result = await bannerLines([...leak, postgres], decisionsFor([...leak, postgres]), {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask,
    });
    expect(result.lines.map((l) => l.title)).toEqual([
      "Together.ai: Prompt Leakage for Requests",
      "CVE-2026-6460 in Postgres",
    ]);
    expect(Object.keys(result.nextCache!.items).every((k) => k.endsWith("#banner"))).toBe(true);
    // The dropped stories reach the same-event trace, with what each was compared with.
    expect(result.drops.map((d) => [d.step, d.story.title])).toEqual([
      ["banner", "Data Processing Incidents on Inference Providers"],
      ["banner", "Prompt Canaries Detect Prompt Leaks at AI Providers"],
    ]);
    expect(result.drops[0]!.fields).toMatchObject({
      earlier: [
        `Together.ai: Prompt Leakage for Requests (spotted_story, ${DATE})`,
        `CVE-2026-6460 in Postgres (spotted_story, ${DATE})`,
      ],
      same_event: { choice: "same_event_no_development" },
    });
  });

  it("asks nothing for a single banner story", async () => {
    const ask = vi.fn(truth);
    const result = await bannerLines([postgres], decisionsFor([postgres]), {
      apiKey: "k",
      cache: { items: {} },
      dateStr: DATE,
      ask,
    });
    expect(result.lines.map((l) => l.about)).toEqual(["ai_tool"]);
    expect(ask).not.toHaveBeenCalled();
  });
});

describe("bannerLine", () => {
  it("names the article's site, or the post for a text post, and the publish date", () => {
    expect(
      bannerLine(
        story("hn:1", { url: "https://www.wiz.io/blog/x", published: "2026-11-18T23:00:00Z" }),
        "ai_tool",
      ),
    ).toEqual({
      id: "hn:1",
      title: "Story hn:1",
      url: "https://www.wiz.io/blog/x",
      source: "wiz.io",
      date: "2026-11-18",
      about: "ai_tool",
    });
    const text = story("hn:2", {
      url: "https://news.ycombinator.com/item?id=2",
      discussionUrl: "https://news.ycombinator.com/item?id=2",
    });
    expect(bannerLine(text, "ai_lab").source).toBe("a Hacker News post");
  });
});

describe("withBanner", () => {
  const lines = [
    bannerLine(
      story("hn:1", { title: "Agent [framework] | backdoored", url: "https://wiz.io/b" }),
      "ai_tool",
    ),
  ];

  it("puts one banner line above the title of every published page", () => {
    const pages = [
      page("AI Agents", "## Highlights\n\n- One.\n\n---\n\n## Coding agents\n"),
      page("Data Stack", "## Highlights\n\n- Two.\n"),
      page("Weekly Diff", "A lede above any heading.\n\n## The week\n"),
    ];
    for (const p of pages.map((c) => withBanner(c, renderBanner(lines)))) {
      expect(p).toMatch(/^> 🚨 .+\n\n# /);
      expect(p.match(/🚨/g)).toHaveLength(1);
      expect(p).toContain("[Agent \\[framework\\] \\| backdoored](https://wiz.io/b) · wiz.io · 2026-11-22");
    }
  });

  it("keeps a link whose URL has parentheses whole", () => {
    const md = renderBanner([
      bannerLine(story("hn:9", { url: "https://en.wikipedia.org/wiki/XZ_(software)" }), "ai_tool"),
    ]);
    expect(md).toContain("](https://en.wikipedia.org/wiki/XZ_%28software%29) · ");
  });

  it("puts the advice under the line's facts, its quote as the source wrote it", () => {
    const advice = SECURITY.step("Remove [skills] with a `node_modules` folder | check <host>.");
    const md = renderBanner([{ ...lines[0]!, advice }]);
    expect(md).toBe(
      "> 🚨 [Agent \\[framework\\] \\| backdoored](https://wiz.io/b) · wiz.io · 2026-11-22<br>" +
        "What to do: “Remove \\[skills\\] with a \\`node_modules\\` folder \\| check \\<host>.”",
    );
    const html = parse(md, { async: false });
    expect(html).toContain(
      "2026-11-22<br>What to do: “Remove [skills] with a `node_modules` folder | check &lt;host&gt;.”",
    );
  });

  /** A page's text as a reader sees it. */
  const shownText = (md: string): string =>
    parse(md, { async: false })
      .replace(/<[^>]+>/g, "")
      .replace(/&(lt|gt|quot|#39|amp);/g, (e) => ENTITIES[e] ?? e);
  const ENTITIES: Record<string, string> = {
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
    "&amp;": "&",
  };

  it.each([
    "Delete the __pycache__ folder and check __init__.py for _hidden_ code.",
    "Delete C:\\.data\\*.exe, \\\\share\\_run and ~~/old~~.",
    "Remove `*.py` for <host> | **all** hosts.",
    "Set arr[0] of [acme/cli](x) to $HOME/_a_/$USER, not to a[1 or b]. [pdf]",
    "Replace every <br> and &le; tag & check a &amp; b.",
  ])("shows a title and a quote as the source wrote them: %s", (text) => {
    const md = renderBanner([{ ...lines[0]!, title: text, advice: SECURITY.step(text) }]);
    expect(shownText(md).trim()).toBe(`🚨 ${text} · wiz.io · 2026-11-22${SECURITY.step(text)}`);
  });

  it("links an address in a quote without the marks around it", () => {
    const advice =
      "Run `curl https://get.example/~team/_fix_.sh`, then read <https://docs.example/a?b=1&c=2>, " +
      "https://wiki.example/XZ_(software) (or https://a.example/x)|https://b.example. " +
      SECURITY.step("Set $HOME, not https://c.example/&lt;x, as in https://d.example/y.");
    const md = renderBanner([{ ...lines[0]!, advice }]);
    expect(shownText(md)).toContain(advice);
    // GitHub reads text between two dollar signs as a formula.
    expect(md).toContain("\\$HOME");
    const targets = [...parse(md, { async: false }).matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    expect(targets.slice(1)).toEqual([
      "https://get.example/~team/_fix_.sh",
      "https://docs.example/a?b=1&c=2",
      "https://wiki.example/XZ_(software)",
      "https://a.example/x",
      "https://b.example",
      "https://c.example/",
      "https://d.example/y",
    ]);
  });

  it("leaves an underscore inside a name as it is", () => {
    // `acme/my_repo#12` would else pass `neutralizeGitHubRefs` and link that repository's issue.
    const advice = "Update to the fix for acme/my_repo#12.";
    expect(renderBanner([{ ...lines[0]!, advice }])).toContain(advice);
  });

  it("leaves a page as it is without a banner line", () => {
    const p = page("AI Agents", "## Highlights\n\n- One.\n");
    expect(renderBanner([])).toBe("");
    expect(withBanner(p, "")).toBe(p);
  });
});

describe("the web UI's banner", () => {
  it("reads the marker and the highlights.json key the pages and the run write", () => {
    const html = fs.readFileSync("site/index.html", "utf8");
    expect(/\nconst BANNER_MARKER = '([^']*)';/.exec(html)?.[1]).toBe(SECURITY.bannerMarker.trim());
    expect(/\nconst BANNER_KEY = '([^']*)';/.exec(html)?.[1]).toBe(SECURITY.bannerKey);
  });
});

describe("the web UI's search", () => {
  const html = fs.readFileSync("site/index.html", "utf8");
  const source = /\nfunction searchLines\(md, report\) \{[\s\S]*?\n\}\n/.exec(html)?.[0];
  const context: { lines?: (md: string) => { text: string }[] } = {};
  vm.runInNewContext(`const BANNER_MARKER = "🚨";\n${source ?? ""}\nlines = searchLines;`, context);

  it("finds a banner line, and still skips the meta line", () => {
    expect(source).toBeDefined();
    const md = withBanner(
      page("AI Agents", "## Highlights\n\n- One.\n"),
      renderBanner([bannerLine(story("hn:1", { title: "Unique security breach" }), "ai_tool")]),
    );
    const texts = context.lines!(md).map((l) => l.text);
    expect(texts.some((t) => t.includes("Unique security breach"))).toBe(true);
    expect(texts.some((t) => t.includes("Generated"))).toBe(false);
    // Two lines: the separator between them is no search line.
    const two = withBanner(
      page("AI Agents", "## Highlights\n\n- One.\n"),
      renderBanner([
        bannerLine(story("hn:1", { title: "First breach" }), "ai_tool"),
        bannerLine(story("hn:2", { title: "Second breach" }), "ai_tool"),
      ]),
    );
    expect(context.lines!(two).map((l) => l.text)).not.toContain(">");
    expect(context.lines!(two).filter((l) => /(First|Second) breach/.test(l.text))).toHaveLength(2);
  });

  it("finds the banner line of an older file, under the meta line's rule", () => {
    const old = page(
      "AI Agents",
      `${renderBanner([bannerLine(story("hn:1", { title: "Old breach" }), "ai_tool")])}\n\n## Highlights\n\n- One.\n`,
    );
    expect(context.lines!(old).filter((l) => l.text.includes("Old breach"))).toHaveLength(1);
  });

  it("finds a quote as the page shows it", () => {
    const quote =
      "Delete __pycache__, *.pyc and `node_modules` for <host> in C:\\_run\\, a[0] and <br>: see https://a.example/_b_.";
    const line = { ...bannerLine(story("hn:1"), "ai_tool"), advice: quote };
    const md = withBanner(page("AI Agents", "## Highlights\n\n- One.\n"), renderBanner([line]));
    expect(context.lines!(md).map((l) => l.text)).toContainEqual(expect.stringContaining(quote));
  });
});

describe("the banner lines in highlights.json", () => {
  const postgres: BannerLine = {
    id: "hn:1",
    title: "CVE-2026-6460 in Postgres",
    url: "https://postgresql.org/support/security/CVE-2026-6460/",
    source: "postgresql.org",
    date: DATE,
    about: "data_tool",
  };
  const advised: BannerLine = { ...postgres, id: "hn:2", advice: "What to do: “Update.”" };

  it("are read without a malformed one", () => {
    const banner = [postgres, { title: 1 }, null, { ...postgres, advice: 1 }, advised];
    expect(bannerOf({ "ai-agents": ["x"], banner })).toEqual([postgres, advised]);
    expect(bannerOf({ "ai-agents": ["x"] })).toEqual([]);
    expect(bannerOf(null)).toEqual([]);
    expect(bannerOf({ banner: "nope" })).toEqual([]);
  });

  it("are the day's own on a second run, and none on the first or from a broken file", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "banner-"));
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(publishedBanner(DATE, dir)).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
    fs.mkdirSync(path.join(dir, DATE));
    const file = path.join(dir, DATE, "highlights.json");
    fs.writeFileSync(file, JSON.stringify({ banner: [advised] }));
    expect(publishedBanner(DATE, dir)).toEqual([advised]);
    fs.writeFileSync(file, "{");
    expect(publishedBanner(DATE, dir)).toEqual([]);
    expect(errors).toHaveBeenCalled();
    fs.rmSync(dir, { recursive: true });
    errors.mockRestore();
  });
});
