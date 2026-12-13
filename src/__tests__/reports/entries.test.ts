import fs from "node:fs";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import {
  addEntry,
  entryAnchor,
  entryOf,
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
      entryAnchor("https://github.com/o/codex/releases/tag/v1"),
      entryAnchor("https://github.com/o/codex/issues/12"),
      entryAnchor("https://example.com/tool"),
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
    expect(addEntry(again, "https://a.example")).toBe(1);
    expect(addEntry(again, "https://c.example")).toBe(3);
  });
});

describe("entryAnchor", () => {
  it("is the same for a link and its encoded form, and differs between links", () => {
    expect(entryAnchor("https://example.com/a b")).toBe(entryAnchor("https://example.com/a%20b"));
    expect(entryAnchor(" https://example.com/x ")).toBe(entryAnchor("https://example.com/x"));
    expect(entryAnchor("https://example.com/x")).not.toBe(entryAnchor("https://example.com/y"));
    expect(entryAnchor("https://example.com/x")).toMatch(/^e[0-9a-z]+$/);
  });

  it("is what the web UI computes from an entry's link", () => {
    const html = fs.readFileSync("site/index.html", "utf8");
    const source = /\nfunction entryAnchor\(url\) \{[\s\S]*?\n\}\n/.exec(html)?.[0];
    expect(source).toBeDefined();
    const context: { anchor?: (url: string) => string } = {};
    vm.runInNewContext(`${source}\nanchor = entryAnchor;`, context);
    for (const url of [
      "https://github.com/o/codex/releases/tag/v1",
      "https://learn.microsoft.com/azure/databricks/release-notes/whats-coming#upcoming-change",
      "https://www.tweedekamer.nl/kamerstukken/detail?id=2026Z28193&did=2026D65275",
      "https://example.com/caf%C3%A9",
      "https://example.com/%E0%A4%A",
    ])
      expect(context.anchor?.(url), url).toBe(entryAnchor(url));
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
    // A link's text is no marker.
    expect(entryOf("- See [E1](https://x).", index)).toEqual({ missing: true });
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
    expect(entries.get(2)).toBe(entryAnchor("https://v.example/end"));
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
