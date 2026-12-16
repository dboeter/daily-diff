import fs from "node:fs";
import vm from "node:vm";
import { marked } from "marked";
import { describe, expect, it, vi } from "vitest";
import { dropInvisible } from "../../core/regex.ts";
import {
  addEntry,
  entryAnchor,
  entryOf,
  lineLinks,
  numberEntries,
  proseSegments,
  stripEntryMarkers,
  type EntryIndex,
} from "../../reports/entries.ts";
import {
  buildDataProsePrompt,
  buildPolicyProsePrompt,
  highlightEntriesFile,
  pageHighlights,
  takeEntryMarkers,
} from "../../reports/prompts-pages.ts";
import { buildPageHighlightsPrompt } from "../../reports/prompts.ts";
import { NO_HIGHLIGHT_NOTE } from "../../core/strings.ts";
import { renderDeadlines, upcomingDeadlines } from "../../policy/deadlines.ts";

const BODY = [
  "## Coding agents",
  "",
  "### Codex",
  "",
  "- **Release:** [v1](https://github.com/o/codex/releases/tag/v1) — adds a flag.",
  "- **Hot issue:** [#12](https://github.com/o/codex/issues/12): a crash.",
  "",
  "**Quiet today:** [Pi](https://github.com/o/pi)",
  "",
  "## Spotted",
  "",
  "| Date | Story | Source |",
  "| :--- | :--- | :--- |",
  "| 2026-12-11 | [A tool](https://example.com/tool) | Hacker News |",
  "| 2026-12-10 | No link | Lobste.rs |",
  "",
  "```",
  "- [in a fence](https://example.com/fence)",
  "```",
  "",
  "- ![an image](https://example.com/img.png)",
].join("\n");

describe("numberEntries", () => {
  const index: EntryIndex = new Map();
  const numbered = numberEntries(BODY, index);

  it("numbers each list item and table body row with a link, in order", () => {
    expect(numbered).toContain(
      "- [E1] **Release:** [v1](https://github.com/o/codex/releases/tag/v1) — adds a flag.",
    );
    expect(numbered).toContain("- [E2] **Hot issue:** [#12](https://github.com/o/codex/issues/12): a crash.");
    expect(numbered).toContain("| [E3] 2026-12-11 | [A tool](https://example.com/tool) | Hacker News |");
    expect([...index.values()]).toEqual([
      entryAnchor([{ url: "https://github.com/o/codex/releases/tag/v1", text: "v1" }]),
      entryAnchor([{ url: "https://github.com/o/codex/issues/12", text: "#12" }]),
      entryAnchor([{ url: "https://example.com/tool", text: "A tool" }]),
    ]);
  });

  it("leaves headings, header and separator rows, rows and lines without a link, fences and images alone", () => {
    for (const line of [
      "### Codex",
      "**Quiet today:** [Pi](https://github.com/o/pi)",
      "| Date | Story | Source |",
      "| :--- | :--- | :--- |",
      "| 2026-12-10 | No link | Lobste.rs |",
      "- [in a fence](https://example.com/fence)",
      "- ![an image](https://example.com/img.png)",
    ])
      expect(numbered.split("\n")).toContain(line);
  });

  it("gives a link already numbered its first number", () => {
    const again: EntryIndex = new Map();
    numberEntries("- [A](https://a.example)\n- [B](https://b.example)", again);
    expect(addEntry(again, [{ url: "https://a.example", label: "A" }])).toBe(1);
    expect(addEntry(again, [{ url: "https://c.example", label: "C" }])).toBe(3);
  });

  it("numbers rows sharing a URL apart, by their link's text", () => {
    const shared: EntryIndex = new Map();
    numberEntries(
      "| Date | Item |\n| :--- | :--- |\n| 1 | [Graph measures (GA)](https://bq.example/notes#Nov_10) |\n| 2 | 🤖 [Gemini in AI functions](https://bq.example/notes#Nov_10) |",
      shared,
    );
    expect(shared.size).toBe(2);
    expect(new Set(shared.values()).size).toBe(2);
  });

  it("takes a label with brackets in it whole, as the renderer does, and every link of the line", () => {
    expect(
      lineLinks("| [Θ(n^2.25) [pdf]](https://x.example/p.pdf) | [9 points](https://hn.example/1) |"),
    ).toEqual([
      { label: "Θ(n^2.25) [pdf]", url: "https://x.example/p.pdf" },
      { label: "9 points", url: "https://hn.example/1" },
    ]);
    expect(lineLinks("- ![img](https://i.example) [A (b)](https://a.example/x_(y))")).toEqual([
      { label: "A (b)", url: "https://a.example/x_(y)" },
    ]);
    expect(lineLinks("[not a link] and text")).toEqual([]);
  });

  it("numbers apart the releases of one project, whose rows open with its link", () => {
    const releases: EntryIndex = new Map();
    numberEntries(
      [
        "| Date | Project | Release | Summary |",
        "| :--- | :--- | :--- | :--- |",
        "| 2026-11-25 | [OpenMetadata](https://github.com/o/om) | [1.12.15](https://github.com/o/om/releases/tag/1.12.15) | — |",
        "| 2026-11-25 | [OpenMetadata](https://github.com/o/om) | [1.13.7](https://github.com/o/om/releases/tag/1.13.7) | Fixes. |",
      ].join("\n"),
      releases,
    );
    expect(new Set(releases.values()).size).toBe(2);
  });
});

describe("entryAnchor", () => {
  it("is the same for a link and its encoded form, and differs between links and between texts", () => {
    expect(entryAnchor([{ url: "https://example.com/a b", text: "A" }])).toBe(
      entryAnchor([{ url: "https://example.com/a%20b", text: "A" }]),
    );
    expect(entryAnchor([{ url: " https://example.com/x ", text: " A  b " }])).toBe(
      entryAnchor([{ url: "https://example.com/x", text: "A b" }]),
    );
    expect(entryAnchor([{ url: "https://example.com/x", text: "A" }])).not.toBe(
      entryAnchor([{ url: "https://example.com/y", text: "A" }]),
    );
    expect(entryAnchor([{ url: "https://example.com/x", text: "A" }])).not.toBe(
      entryAnchor([{ url: "https://example.com/x", text: "B" }]),
    );
    expect(entryAnchor([{ url: "https://example.com/x", text: "A" }])).toMatch(/^e[0-9a-z]+$/);
  });

  // The web UI's anchor of an entry, from marked's HTML of its line: its first link's href and text.
  const html = fs.readFileSync("site/index.html", "utf8");
  const source = /\nconst BARE_URL = [\s\S]*?\nfunction entryAnchor\(links\) \{[\s\S]*?\n\}\n/.exec(
    html,
  )?.[0];
  const context: { anchor?: (links: { url: string; text: string }[]) => string } = {};
  vm.runInNewContext(`${source ?? ""}\nanchor = entryAnchor;`, context);
  const decode = (s: string) =>
    s.replace(
      /&(amp|lt|gt|quot|#39);/g,
      (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? "",
    );
  const webAnchor = (line: string) => {
    const html = marked.parse(line.startsWith("|") ? `| a | b | c | d |\n| - | - | - | - |\n${line}` : line, {
      async: false,
      gfm: true,
    });
    const links = [...html.matchAll(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((a) => ({
      url: decode(a[1] ?? ""),
      text: decode((a[2] ?? "").replace(/<[^>]+>/g, "")),
    }));
    return context.anchor?.(links);
  };

  it("is what the web UI computes from the rendered entry", () => {
    expect(source).toBeDefined();
    for (const line of [
      "- **Release:** [v1](https://github.com/o/codex/releases/tag/v1) — adds a flag.",
      "- [Fix `--x` & \\*stars\\*](https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change)",
      "- [Motie](https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28193&did=2026D65275)",
      "- [Café](https://example.com/café)",
      "- [Bad escape](https://example.com/%E0%A4%A)",
      "- [Matrix Multiplication is Θ(n^2.25) [pdf]](https://x.example/p.pdf) · [539 points](https://hn.example/1)",
      "- 🤖 [BigQuery **generative** AI functions](https://bq.example/notes#November_10_2026)",
      "- [An *emphasized* _word_](https://e.example/1) — see https://bare.example/x or www.bare.example",
      "- **Release:** [process-daemon-v0.4.0](https://github.com/o/opencode/releases/tag/pd-v0.4.0) publishes it as @opencode/pty@0.4.0, mail dev@example.com.",
      "- [Postgres Weekly #\u200B677 \u{1F469}\u200D\u{1F4BB}](https://p.example/\u200Bissues/677)",
      "| 2026-11-25 | [OpenMetadata](https://github.com/o/om) | [1.13.7](https://github.com/o/om/releases/tag/1.13.7) | — |",
    ]) {
      const index: EntryIndex = new Map();
      numberEntries(line, index);
      // The web UI reads the saved page, which saveFile writes without invisible characters.
      expect(webAnchor(dropInvisible(line)), line).toBe(index.get(1));
    }
  });
});

describe("entry markers in a reply", () => {
  const index: EntryIndex = new Map([
    [1, "eaaa"],
    [2, "ebbb"],
  ]);

  it("names the entry of its first number, a missing one or an unknown one", () => {
    expect(entryOf("- Codex shipped v1. [E2]", index)).toEqual({ anchor: "ebbb" });
    expect(entryOf("- Both. [E1, E2]", index)).toEqual({ anchor: "eaaa" });
    expect(entryOf("- Codex shipped v1.", index)).toEqual({ missing: true });
    expect(entryOf("- Codex shipped v1. [E9]", index)).toEqual({ unknown: 9 });
    // Written as a link, against the rule, it still names its entry, and goes with its target.
    expect(entryOf("- See this. [E1](https://x)", index)).toEqual({ anchor: "eaaa" });
    expect(stripEntryMarkers("- See this. [E1](https://x)")).toBe("- See this.");
  });

  it("are removed, a line of only markers too, and links stay", () => {
    expect(stripEntryMarkers("- One. [E1]\n- Two [E2, E3].\n  [E4]\n- [#12](https://x) [E1]")).toBe(
      "- One.\n- Two.\n- [#12](https://x)",
    );
  });

  it("cut prose after each marker, with the punctuation after it", () => {
    expect(proseSegments("The [Act](https://a) passed [E1]. A motion asks more. [E2] Unnumbered.")).toEqual([
      "The [Act](https://a) passed [E1].",
      "A motion asks more. [E2]",
      "Unnumbered.",
    ]);
  });
});

describe("takeEntryMarkers", () => {
  const index: EntryIndex = new Map([
    [1, "eaaa"],
    [2, "ebbb"],
  ]);

  it("links each bullet to its entry and logs one without a number or with an unknown one", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { section, links } = takeEntryMarkers(
      "## Highlights\n\n- − Codex drops `--x`. [E2]\n- Pi ships v2.\n- A tool. [E7]",
      index,
      "agents",
    );
    expect(section).toBe("## Highlights\n\n- − Codex drops `--x`.\n- Pi ships v2.\n- A tool.");
    expect(links).toEqual([
      { text: "− Codex drops --x.", entry: "ebbb" },
      { text: "Pi ships v2.", entry: null },
      { text: "A tool.", entry: null },
    ]);
    const lines = log.mock.calls.map((c) => String(c[0]));
    expect(lines).toContain("  [agents] Highlight without an entry number: Pi ships v2.");
    expect(lines).toContain("  [agents] Highlight with an unknown entry number 7: A tool.");
    log.mockRestore();
  });

  it("gives a bullet the text highlights.json shows for it", () => {
    const { section, links } = takeEntryMarkers(
      "## Highlights\n\n- **Codex** ships [v1](https://x). [E1]\n  It adds a flag.",
      index,
      "agents",
    );
    expect(pageHighlights({ "ai-agents": `# P\n\n${section}\n\n---\n` })["ai-agents"]).toEqual([
      links[0]?.text,
    ]);
  });

  it("neither links nor logs the note that nothing stands out", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { links } = takeEntryMarkers(`## Highlights\n\n- ${NO_HIGHLIGHT_NOTE}`, index, "data");
    expect(links).toEqual([]);
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("links each sentence group of a prose section", () => {
    const { section, links } = takeEntryMarkers(
      "## Highlights\n\nThe Commission designated [AWS](https://a) [E1]. A motion asks for sovereignty [E2]. A third.",
      index,
      "policy",
    );
    expect(section).toBe(
      "## Highlights\n\nThe Commission designated [AWS](https://a). A motion asks for sovereignty. A third.",
    );
    expect(links).toEqual([
      { text: "The Commission designated AWS.", entry: "eaaa" },
      { text: "A motion asks for sovereignty.", entry: "ebbb" },
      { text: "A third.", entry: null },
    ]);
  });
});

describe("highlightEntriesFile", () => {
  it("keys each page's links by its id, one Highlight per line, and leaves out a page without them", () => {
    const file = highlightEntriesFile([
      {
        id: "ai-agents",
        highlightLinks: [
          { text: "A.", entry: "eaaa" },
          { text: "B.", entry: null },
        ],
      },
      { id: "ai-models", highlightLinks: [] },
      { id: "weekly" },
    ]);
    expect(file).toBe(
      '{\n  "ai-agents": [\n    {"text":"A.","entry":"eaaa"},\n    {"text":"B.","entry":null}\n  ]\n}\n',
    );
    expect(JSON.parse(file)).toEqual({
      "ai-agents": [
        { text: "A.", entry: "eaaa" },
        { text: "B.", entry: null },
      ],
    });
    expect(highlightEntriesFile([{ id: "weekly" }])).toBe("{}\n");
  });
});

describe("the Highlights prompts", () => {
  it("number the page's entries and ask for the number per bullet", () => {
    const entries: EntryIndex = new Map();
    const prompt = buildPageHighlightsPrompt(
      "AI Agents",
      BODY,
      "a release",
      "2026-12-13",
      undefined,
      entries,
    );
    expect(prompt).toContain("Each entry opens with its number ([E1]).");
    expect(prompt).toContain("- [E1] **Release:**");
    expect(prompt).toContain("End each bullet with the number of the entry it is based on");
    expect(entries.size).toBe(3);
  });

  it("number the data page's urgent Action required rows after its sections", () => {
    const entries: EntryIndex = new Map();
    const prompt = buildDataProsePrompt(
      "| Date | Item |\n| :--- | :--- |\n| 2026-12-12 | [Note](https://v.example/n) |",
      "2026-12-13",
      [],
      [],
      [],
      [
        {
          date: "2026-12-20",
          title: "Ends",
          link: "https://v.example/end",
          source: "Snowflake",
          summary: "Migrate.",
        },
      ],
      "data-platforms",
      entries,
    );
    expect(prompt).toContain("| [E1] 2026-12-12 | [Note](https://v.example/n) |");
    expect(prompt).toContain('  - [E2] 2026-12-20, Snowflake: "Ends" (https://v.example/end): Migrate.');
    expect(entries.get(2)).toBe(entryAnchor([{ url: "https://v.example/end", text: "Ends" }]));
  });

  it("number an open deadline with the title the Coming up table shows, so a long one links too", () => {
    const entries: EntryIndex = new Map();
    const title = `Commission Implementing Regulation ${"on detailed rules ".repeat(20)}`;
    buildPolicyProsePrompt(
      "| Date |",
      "2026-12-13",
      "A reader.",
      [{ date: "2026-12-20", title, link: "https://d.example/1", source: "EUR-Lex" }],
      entries,
    );
    const pageRow = renderDeadlines([
      { date: "2026-12-20", title, link: "https://d.example/1", source: "EUR-Lex" },
    ])
      .split("\n")
      .find((l) => l.includes("https://d.example/1"));
    const page: EntryIndex = new Map();
    numberEntries(pageRow ?? "", page);
    expect(entries.get(1)).toBe(page.get(1));
  });

  it("number an open deadline whose title Coming up shortens as the page shows it", () => {
    const entries: EntryIndex = new Map();
    const deadlines = upcomingDeadlines(
      {
        "hys:1": {
          date: "2026-12-21",
          title: "European Health Data Space – Data Quality and Utility Label",
          link: "https://d.example/1",
          source: "Have your say",
        },
      },
      [],
      "2026-12-15",
    );
    buildPolicyProsePrompt("| Date |", "2026-12-15", "A reader.", deadlines, entries);
    const page: EntryIndex = new Map();
    const pageRow = renderDeadlines(deadlines)
      .split("\n")
      .find((l) => l.includes("https://d.example/1"));
    numberEntries(pageRow ?? "", page);
    expect(pageRow).toContain("[Data Quality and Utility Label (EHDS)]");
    expect(entries.get(1)).toBe(page.get(1));
  });

  it("ask the policy call for the number per sentence", () => {
    const prompt = buildPolicyProsePrompt(
      "| Date |\n| :--- |\n| [A](https://p.example) |",
      "2026-12-13",
      "A reader.",
    );
    expect(prompt).toContain("| [E1] [A](https://p.example) |");
    expect(prompt).toContain("End each sentence with the number of the entry it is based on");
  });
});
