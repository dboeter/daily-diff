import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { callLlm, markLlmFallback } = vi.hoisted(() => ({
  callLlm: vi.fn<(prompt: string, maxTokens?: number, label?: string) => Promise<string>>(),
  markLlmFallback: vi.fn(),
}));
vi.mock("../../core/llm.ts", () => ({ callLlm, markLlmFallback, LLM_TOKENS_LISTING: 16384 }));

import { buildDaily, type DailyInput } from "../../daily/digest.ts";
import { composeEdition, parseAnswer } from "../../daily/article.ts";
import { type EditorialPlan, readPlan } from "../../daily/editor.ts";
import { type DailyEntry, dailyEntries, plainText } from "../../daily/entries.ts";
import { SECURITY } from "../../core/strings.ts";
import { renderBanner } from "../../security/banner.ts";

const DATE = "2026-12-15";
const UNCONFIRMED = "*Not confirmed by the vendor, a researcher or the press.*";

const platforms = `# Data Platforms ${DATE}

[⬛ Overview](https://example.org/#${DATE}) · **🟨 Data Platforms**

> Vendor items: 2 | Generated: ${DATE} 20:37 UTC

---

## Highlights

- A highlight that [restates](https://example.org/highlight) a row.

---

## Action required

| Date | Item | Platform | What to do |
| :--- | :--- | :--- | :--- |
| 2027-01-01 | [Lakewatch Explorations](https://docs.example/lakewatch) | Azure Databricks | Migrate your queries. |
| 2026-12-17 | [Old tokens](https://docs.example/tokens) | Azure Databricks | Rotate the tokens. The old tokens expire. |
| 2027-08-31 | [Storage API v1beta1](https://docs.example/storage) | BigQuery | Move to v1. |

---

## Databricks

| Date | Item | Summary |
| :--- | :--- | :--- |
| 2026-12-11 | ⚠️ [Lakewatch Explorations](https://docs.example/lakewatch) | Migrate your queries before January 1, 2027: the page is retired. |
| 2026-12-15 | 🤖 [ai_mask v2 (Beta)](https://docs.example/mask_(v2)) | The \`ai_mask\` function takes a \\| b. |

*Also new:* [Minor note](https://docs.example/minor)

**Quiet today:** [Delta Lake](https://github.com/delta-io/delta)
`;

const agents = `# AI Agents ${DATE}

## Coding agents & assistants

### Claude Code

- **Release:** [v2.1.348](https://github.com/a/b/releases/tag/v2.1.348) fixes messages failing behind a gateway.
- **Hot issue:** [#116934](https://github.com/a/b/issues/116934): An issue reports results 3–7× larger.

Also on [Hacker News](https://news.example/1).

---

## Spotted

| Date | Story | Source | Discussion | Summary |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-14 | 🔓 [Secret upsell](https://claims.example/upsell) | Hacker News | [54 points, 2 comments](https://news.example/2) | ${UNCONFIRMED} A user says it happened. |
| 2026-12-14 | [Title only](https://claims.example/title) | Hacker News | [54 points, 2 comments](https://news.example/3) | — |
| 2026-12-14 | [Go binaries](https://blog.example/go) · also on [Lobste.rs](https://lobste.example/4) | Hacker News | [54 points, 2 comments](https://news.example/4) | The author reports 75 MB more. |
`;

const entriesOf = (pages: Record<string, string>, previous: string[] = []) =>
  dailyEntries(DATE, pages, previous);
const PAGES = { "ai-agents": agents, "data-platforms": platforms };
const idOf = (title: string): number => {
  const entry = entriesOf(PAGES).find((e) => e.title.includes(title));
  if (!entry) throw new Error(`no entry ${title}`);
  return entry.id;
};

const input = (over: Partial<DailyInput> = {}): DailyInput => ({
  date: DATE,
  pages: PAGES,
  previous: [],
  comingUp: [],
  ...over,
});
const assignment = (ids: number[], section = "ai") => ({
  ids,
  section,
  subject: "Change",
  audience: "Admins",
  reason: "Affects existing deployments",
  ...(section === "attention" ? { action: "Rotate the tokens", consequence: "The old tokens expire" } : {}),
});
function answerWith(answer: {
  lead?: { ids: number[]; headline: string; text: string } | null;
  stories: { ids: number[]; section: string; text: string }[];
}) {
  const plan = {
    lead: answer.lead ? assignment(answer.lead.ids, "data") : null,
    stories: answer.stories.map((s) => assignment(s.ids, s.section)),
  };
  callLlm.mockResolvedValueOnce(JSON.stringify(plan)).mockResolvedValueOnce(JSON.stringify(answer));
}
function render(answer: unknown, pages: Record<string, string> = PAGES) {
  const parsed = parseAnswer(JSON.stringify(answer));
  if (!parsed) throw new Error("invalid fixture");
  return composeEdition(parsed, entriesOf(pages), [], DATE);
}
const story = (text: string, ids: number[], section = "ai") => ({ section, text, ids });

beforeEach(() => {
  vi.resetAllMocks();
  for (const level of ["log", "warn", "error"] as const)
    vi.spyOn(console, level).mockImplementation(() => {});
});

describe("dailyEntries", () => {
  it("keeps fresh vendor news after a full page of distant actions", () => {
    const actions = Array.from(
      { length: 60 },
      (_, i) => `| 2027-08-31 | [Old ${i}](https://docs.example/old-${i}) | BigQuery | Migrate. |`,
    );
    const page = platforms.replace("| 2027-01-01 |", actions.join("\n") + "\n| 2027-01-01 |");
    expect(entriesOf({ "data-platforms": page }).map((e) => e.title)).toEqual([
      "Lakewatch Explorations",
      "ai_mask v2 (Beta)",
      "Old tokens",
    ]);
  });

  it("offers a security advisory for Needs attention: it names the package to update", () => {
    const page =
      "## Security advisories\n\n| Date | Item | Severity | What to do |\n| :--- | :--- | :--- | :--- |\n" +
      "| 2026-12-22 | 🔓 [Attestation sent to any host](https://github.com/advisories/GHSA-q57w) (CVE-2026-86600) | High | " +
      "Update snowflake-connector-python to 4.7.3 (affected: `< 4.7.3`). An attacker can replay the token. |";
    expect(entriesOf({ "data-platforms": page })).toMatchObject([
      {
        title: "Attestation sent to any host (CVE-2026-86600)",
        text: "Update snowflake-connector-python to 4.7.3 (affected: `< 4.7.3`). An attacker can replay the token.",
        url: "https://github.com/advisories/GHSA-q57w",
        section: "data",
        basis: "official notice",
        attention: true,
      },
    ]);
  });

  it("caps eligible rows per page and numbers the remaining entries without gaps", () => {
    const rows = Array.from(
      { length: 61 },
      (_, i) => `| ${DATE} | [Item ${i}](https://docs.example/${i}) | Fresh news. |`,
    );
    const page = `## Databricks\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n${rows.join("\n")}`;
    const entries = entriesOf({ "data-platforms": page, "ai-agents": agents });
    expect(entries[59]).toMatchObject({ id: 60, title: "Item 59" });
    expect(entries[60]).toMatchObject({ id: 61, page: "ai-agents" });
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("data-platforms: 1 entries"));
  });

  it("keeps the rows and bullets with a summary in page order, then the actions an earlier day opened, whatever the order of the input", () => {
    expect(entriesOf(PAGES).map((e) => e.title)).toEqual([
      "Lakewatch Explorations",
      "ai_mask v2 (Beta)",
      "Claude Code v2.1.348",
      "Claude Code #116934",
      "Go binaries",
      "Old tokens",
    ]);
    expect(entriesOf(PAGES)[1]).toMatchObject({
      url: "https://docs.example/mask_%28v2%29",
      text: "The `ai_mask` function takes a | b.",
    });
  });

  it("joins an action with its row and keeps another open action only near its date", () => {
    const [lakewatch] = entriesOf(PAGES);
    expect(lakewatch).toMatchObject({ due: "2027-01-01", attention: true, section: "data" });
    expect(entriesOf(PAGES).some((e) => e.title === "Storage API v1beta1")).toBe(false);
  });

  it("reads the name of a new action without its marker", () => {
    const page = `## Action required\n\n| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |\n| 2026-12-18 | 🆕 [Old tokens](https://docs.example/tokens) | Azure Databricks | Rotate the tokens. |\n`;
    expect(entriesOf({ "data-platforms": page })).toMatchObject([{ title: "Old tokens", attention: true }]);
  });

  it("offers an action again 60, 30 and 3 days before its date", () => {
    const page = `## Action required\n\n| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |\n| 2027-03-15 | [14-day tokens](https://docs.example/tokens) | Azure Databricks | Check the pipelines: new tokens will expire. |\n`;
    const on = (date: string) => dailyEntries(date, { "data-platforms": page }, []);
    for (const date of ["2027-01-14", "2027-01-16", "2027-02-13", "2027-03-12", "2027-03-15"])
      expect(on(date), date).toMatchObject([{ title: "14-day tokens", attention: true, reminder: true }]);
    for (const date of ["2027-01-13", "2027-01-17", "2027-02-12", "2027-03-11"])
      expect(on(date), date).toEqual([]);
  });

  it("marks nothing as needing attention that is over or meant for another country's rules", () => {
    const row = (date: string, title: string, text: string) =>
      `| ${date} | ⚠️ [${title}](https://docs.example/${title.length}) | ${text} |`;
    const page = `## Databricks\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n${[
      row("2026-12-04", "GPT-5 is retired", "Migrate to Sol; GPT-5 is retired and no longer available."),
      row("2026-12-14", "TLS 1.0", "Check your servers: Runtime 20 will reject TLS 1.0."),
      row("2026-12-14", "Web search on by default", "HIPAA-only workspaces must update the setting."),
    ].join("\n")}\n`;
    expect(entriesOf({ "data-platforms": page }).map((e) => [e.title, e.attention])).toEqual([
      ["GPT-5 is retired", false],
      ["TLS 1.0", true],
      ["Web search on by default", false],
    ]);
  });

  it("leaves out a near action an earlier edition linked", () => {
    const previous = ["Rotate [the tokens](https://docs.example/tokens)."];
    expect(entriesOf(PAGES, previous).some((e) => e.title === "Old tokens")).toBe(false);
  });

  it("keeps a near action an earlier edition only listed under Coming up", () => {
    const previous = [
      "# Daily Diff\n\n## Coming up\n\n**17 December:** [Old tokens](https://docs.example/tokens).",
    ];
    expect(entriesOf(PAGES, previous).find((e) => e.title === "Old tokens")).toMatchObject({
      covered: false,
    });
  });

  it("marks what an earlier edition linked, but not notes that share their link", () => {
    const row = (title: string) => `| 2026-12-14 | [${title}](https://docs.example/day) | ${title} text. |`;
    const shared = `## Databricks\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n${row("One")}\n${row("Two")}`;
    const previous = ["[Go](https://blog.example/go) and [one](https://docs.example/day)"];
    const covered = entriesOf({ "ai-agents": agents, "data-platforms": shared }, previous);
    expect(covered.filter((e) => e.covered).map((e) => e.title)).toEqual(["Go binaries"]);
  });

  it("drops an unconfirmed security claim on every page that links it", () => {
    const other = `## Open-source stack\n\n### Polars\n\n- **News:** [Upsell](https://claims.example/upsell) says so.`;
    const entries = entriesOf({ "ai-agents": agents, "data-stack": other });
    expect(entries.some((e) => e.url.includes("upsell"))).toBe(false);
  });

  // Six editions of December credited a vendor's own page to "a Hacker News report".
  it("credits a linked page to its own site and a text post to the forum", () => {
    const row = (title: string, url: string, source: string) =>
      `| 2026-12-14 | [${title}](${url}) | ${source} | [9 points, 2 comments](https://news.example/9) | Text on it. |`;
    const page = `## Spotted\n\n| Date | Story | Source | Discussion | Summary |\n| :--- | :--- | :--- | :--- | :--- |\n${[
      row("Muse Glimmer 1.5", "https://dev.meta.ai/models/muse-glimmer", "Hacker News"),
      row("Junie Local", "https://www.jetbrains.example/junie", "Lobste.rs"),
      row("Ask HN", "https://news.ycombinator.com/item?id=1", "Hacker News"),
      row("An essay", "https://dev.to/author/essay", "Dev.to"),
      row("Dory", "https://huggingface.co/nvidia/Dory2.0-4B-GGUF", "Hacker News"),
      row("GitHub's blog", "https://github.com/", "Hacker News"),
    ].join(
      "\n",
    )}\n\n## Coding agents\n\n### Codex\n\n- **News:** [A review](https://review.example/codex) compares it.\n`;
    expect(entriesOf({ "ai-models": page }).map((e) => [e.source, e.basis])).toEqual([
      ["dev.meta.ai", "company announcement"],
      ["jetbrains.example", "published report"],
      ["Hacker News", "published report"],
      // "huggingface.co highlights Nvidia's model" named the host for Nvidia's own page (28 December).
      ["author on dev.to", "published report"],
      ["nvidia on huggingface.co", "published report"],
      ["github.com", "published report"],
      ["review.example", "published report"],
    ]);
  });

  it("takes a security banner line once, and joins it with the story's row", () => {
    const banner = (url: string) => `> 🚨 [Package hijacked](${url}) · socket.dev · ${DATE}\n\n`;
    const alone = entriesOf({
      "ai-agents": banner("https://s.example/x") + agents,
      "data-platforms": banner("https://s.example/x") + platforms,
    }).filter((e) => e.title === "Package hijacked");
    expect(alone).toMatchObject([{ section: "attention", attention: true, source: "socket.dev" }]);
    const joined = entriesOf({ "ai-agents": banner("https://blog.example/go") + agents });
    expect(joined.filter((e) => e.url === "https://blog.example/go")).toMatchObject([
      { title: "Package hijacked", attention: true },
    ]);
  });

  // 17 December: Redis' row had no summary, so the editor got a headline and could name no step.
  it("gives the editor what the banner says to do, with or without a row of the story's own", () => {
    const advice = "What to do: “Remove the old key \\`redis.asc\\` before your next install.”";
    const text = "What to do: “Remove the old key `redis.asc` before your next install.”";
    const banner = (url: string) =>
      `> 🚨 [8,000 keys leaked](${url}) · socket.dev · ${DATE}<br>${advice}\n\n`;
    // Every page carries the banner, and each repeated the advice in the entry's text.
    const [alone] = entriesOf({
      "ai-agents": banner("https://s.example/x") + agents,
      "data-platforms": banner("https://s.example/x") + platforms,
    }).filter((e) => e.url === "https://s.example/x");
    expect(alone).toMatchObject({
      title: "8,000 keys leaked",
      text: `8,000 keys leaked. ${text}`,
      source: "socket.dev",
      date: DATE,
    });
    // The banner's title replaces the submitted one: 22 December had "4k" here and "8,000" in the text.
    const [row] = entriesOf({ "ai-agents": agents }).filter((e) => e.url === "https://blog.example/go");
    const [joined] = entriesOf({
      "ai-agents": banner("https://blog.example/go") + agents,
      "data-platforms": banner("https://blog.example/go") + platforms,
    }).filter((e) => e.url === "https://blog.example/go");
    expect(joined).toMatchObject({
      title: "8,000 keys leaked",
      text: `${row!.text} ${text}`,
      attention: true,
    });
  });

  it.each([
    "Remove the skills installed from *.surge.sh.",
    "Delete `*.py` and **all** hooks in <home>/.agents [sic].",
    "Turn off TLS_RSA_* ciphers, or set a|b.",
    "Delete the __pycache__ folder, C:\\.data\\*.exe and ~~/old~~.",
    "Search your logs with grep 'evil\\|malware'.",
    "Remove every <br> tag and set arr[0], not a[1 or b]. [pdf]",
  ])("gives the editor an alert's title and quote as the source wrote them: %s", (sentence) => {
    const advice = SECURITY.step(sentence);
    const alert = { id: "hn:1", title: sentence, url: "https://s.example/x", source: "socket.dev" };
    const banner = renderBanner([{ ...alert, date: DATE, about: "data_tool", advice }]);
    const [entry] = entriesOf({ "ai-agents": `${banner}\n\n${agents}` }).filter((e) => e.url === alert.url);
    expect(entry).toMatchObject({ title: sentence, text: `${sentence}. ${advice}` });
  });
});

describe("plainText", () => {
  it.each([
    ["**Bold**, *italic text* and ***both***.", "Bold, italic text and both."],
    ["Drops `TLS_RSA_*`, `dir/**` and `SELECT *`.", "Drops `TLS_RSA_*`, `dir/**` and `SELECT *`."],
    ["Blocks *.surge.sh and *.vercel.app.", "Blocks *.surge.sh and *.vercel.app."],
    ["Drops TLS_RSA_* and ECDHE_* ciphers.", "Drops TLS_RSA_* and ECDHE_* ciphers."],
    ["Five \\*stars\\* in \\[brackets\\](x), a\\|b.", "Five *stars* in [brackets](x), a|b."],
    ["A table's `a\\|b` and *c\\|d*.", "A table's `a|b` and c|d."],
    ["[A `link`](https://a.example/x) and https://b.example.", "A `link` and"],
    ["Read <https://a.example/x_(y)> first.", "Read first."],
    // Databricks' notice of the Genie One endpoint, 2026-10-29.
    ["Uses `https://<workspace-hostname>/api/2.0/mcp/genie`.", "Uses `/api/2.0/mcp/genie`."],
  ])("takes out Markdown, and no star that is text: %s", (markdown, text) => {
    expect(plainText(markdown)).toBe(text);
  });
});

describe("buildDaily", () => {
  it("renders the lead, the sections in order and the near dates, with links from the entries", async () => {
    answerWith({
      lead: {
        headline: "Lakewatch Explorations retires.",
        text: `Databricks retires [the query page](E${idOf("Lakewatch")}) on 1 January 2027.`,
        ids: [idOf("Lakewatch")],
      },
      stories: [
        story(`An issue reports [results 3–7× larger](E${idOf("#116934")}).`, [idOf("#116934")]),
        story("The old tokens end on 17 December.", [idOf("Old tokens")], "attention"),
      ],
    });
    const comingUp = [
      { date: "2026-12-17", title: "Old tokens", link: "https://docs.example/tokens" },
      { date: "2026-12-21", title: "EHDS rules", link: "https://eu.example/ehds" },
      { date: "2027-01-12", title: "Too far", link: "https://eu.example/far" },
      { date: "2026-12-18", title: "Bad link", link: "javascript:alert(1)" },
      null,
    ];
    const edition = await buildDaily(input({ comingUp }));
    expect(edition?.markdown).toBe(`# Lakewatch Explorations retires

Databricks retires [the query page](https://docs.example/lakewatch) on 1 January 2027.

## Needs attention

The old tokens end on 17 December. ([Azure Databricks](https://docs.example/tokens))

## AI

An issue reports [results 3–7× larger](https://github.com/a/b/issues/116934).

## Coming up

**21 December:** [EHDS rules](https://eu.example/ehds).
`);
    expect(callLlm).toHaveBeenCalledTimes(2);
  });

  it("tells the editor who the reader is", async () => {
    callLlm.mockResolvedValueOnce("{}");
    await buildDaily(input({ reader: "A data engineer in the Netherlands." }));
    expect(callLlm.mock.calls[0]?.[0]).toContain("The reader: A data engineer in the Netherlands.");
  });

  it("never shows the model an unconfirmed security claim", async () => {
    answerWith({ lead: null, stories: [] });
    await buildDaily(input());
    const prompt = callLlm.mock.calls[0]?.[0] ?? "";
    expect(prompt).toContain("Go binaries");
    expect(prompt).not.toMatch(/upsell/i);
  });

  it("removes a URL or heading the model wrote", async () => {
    const id = idOf("v2.1.348");
    answerWith({
      lead: null,
      stories: [
        story(
          `## Claude Code [fixes](https://evil.example) [messages](E${id}) https://evil.example now [E${id}]`,
          [id],
        ),
      ],
    });
    const edition = await buildDaily(input());
    expect(edition?.markdown).toContain(
      "\n\nClaude Code fixes [messages](https://github.com/a/b/releases/tag/v2.1.348) now\n",
    );
    expect(edition?.markdown).not.toContain("evil");
  });

  // 18, 22, 23, 24 and 27 December printed the editor's first choice after lower-ranked stories, under
  // a title that was only the date.
  it("prints the editor's first story first, with its subject as headline when the writer gives none", async () => {
    const [mask, go, tokens] = [idOf("ai_mask"), idOf("Go binaries"), idOf("Old tokens")];
    callLlm
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: null,
          stories: [
            { ...assignment([go]), subject: "Go SDKs add 75 MB to a binary" },
            assignment([tokens], "attention"),
            assignment([mask], "data"),
          ],
        }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          stories: [
            story("Rotate the tokens before 17 December.", [tokens], "attention"),
            story("The author reports 75 MB more.", [go]),
            story("A masking function is in beta.", [mask], "data"),
          ],
        }),
      );
    const edition = await buildDaily(input());
    expect(edition?.plan.lead?.ids).toEqual([go]);
    expect(edition?.markdown.split("\n\n").slice(0, 3)).toEqual([
      "# Go SDKs add 75 MB to a binary",
      "The author reports 75 MB more. ([blog.example](https://blog.example/go))",
      "## Needs attention",
    ]);
  });

  it.each([
    ["is too long", "A headline of far more than the twelve words that fit in the title of a message"],
    ["has a figure its entries lack", "Go SDKs add 80 MB"],
  ])("uses the editor's subject when the writer's headline %s", async (_why, headline) => {
    const go = idOf("Go binaries");
    callLlm
      .mockResolvedValueOnce(
        JSON.stringify({ lead: { ...assignment([go]), subject: "Go SDKs grow a binary" }, stories: [] }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: { headline, text: "The author reports 75 MB more.", ids: [go] },
          stories: [],
        }),
      );
    expect((await buildDaily(input()))?.markdown).toMatch(/^# Go SDKs grow a binary\n\nThe author/);
  });

  it("moves the next story up when the first one fails its checks", () => {
    const [mask, go] = [idOf("ai_mask"), idOf("Go binaries")];
    const edition = render({
      lead: { headline: "Larger binaries", text: "The SDKs add 80 MB.", ids: [go] },
      stories: [story("A masking function is in beta.", [mask], "data")],
    });
    expect(edition?.markdown.split("\n\n").slice(0, 2)).toEqual([
      `# Daily Diff ${DATE}`,
      "A masking function is in beta. ([Databricks](https://docs.example/mask_%28v2%29))",
    ]);
    expect(edition?.stories).toMatchObject([
      { role: "lead", dropped_reason: "unsupported_figure" },
      { role: "story", ids: [mask] },
    ]);
  });

  it("drops a story without a known entry, with an unsupported figure or with used entries only", () => {
    const go = idOf("Go binaries");
    const edition = render({
      lead: null,
      stories: [
        story("Invented.", [99]),
        story("The SDKs add 80 MB, the author reports.", [go]),
        story("The SDKs add 75 MB, the author reports.", [go]),
        story("The same again.", [go]),
      ],
    });

    expect(edition).toMatchObject({
      stories: [
        { dropped_reason: "no_entry" },
        { dropped_reason: "unsupported_figure" },
        { section: "ai", ids: [go] },
        { dropped_reason: "repeat" },
      ],
    });
    expect(edition?.markdown.match(/SDKs/g)).toHaveLength(1);
  });

  it("moves a story out of Needs attention when no entry supports it, and out of a section of another page", () => {
    const edition = render({
      lead: null,
      stories: [
        story("Messages no longer fail behind a gateway.", [idOf("v2.1.348")]),
        story("The author reports larger binaries.", [idOf("Go binaries")], "attention"),
        story("A masking function is in beta.", [idOf("ai_mask")], "policy"),
      ],
    });
    const headings = edition?.markdown.match(/^## .+$/gm);
    expect(headings).toEqual(["## Data", "## AI", "## Coming up"]);
  });

  it("cuts the lowest-ranked stories over 500 words and records them", () => {
    const rows = Array.from(
      { length: 8 },
      (_, i) => `| ${DATE} | [Item ${i}](https://docs.example/${i}) | Text. |`,
    );
    const pages = {
      "data-platforms": `## Databricks\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n${rows.join("\n")}`,
    };
    const long = Array.from({ length: 90 }, () => "word").join(" ");
    const edition = render({ lead: null, stories: rows.map((_, i) => story(long, [i + 1], "data")) }, pages);

    expect(edition).toMatchObject({
      stories: [
        {},
        {},
        {},
        {},
        {},
        ...Array(2).fill({ dropped_reason: "over_word_limit" }),
        { dropped_reason: "over_story_limit" },
      ],
    });
    expect(edition?.markdown.match(/docs\.example/g)).toHaveLength(5);
  });

  it("reads an answer inside a code fence", async () => {
    const answer = { lead: null, stories: [story("The author reports it.", [idOf("Go binaries")])] };
    callLlm.mockResolvedValueOnce(JSON.stringify({ stories: [assignment([idOf("Go binaries")])] }));
    callLlm.mockResolvedValueOnce(`Here it is:\n\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``);
    expect((await buildDaily(input()))?.markdown).toContain("# Change\n\nThe author reports it.");
  });

  it("returns null without a call on a day without entries", async () => {
    expect(await buildDaily(input({ pages: {} }))).toBeNull();
    expect(callLlm).not.toHaveBeenCalled();
  });

  it.each(["no JSON", "{}", '{"stories": [null, 3]}', '{"lead": null, "stories": []}'])(
    "returns null on the unusable answer %s",
    async (answer) => {
      callLlm.mockResolvedValue(answer);
      expect(await buildDaily(input())).toBeNull();
    },
  );

  it("returns null when the call fails", async () => {
    callLlm.mockRejectedValue(new Error("provider down"));
    expect(await buildDaily(input())).toBeNull();
    expect(markLlmFallback).toHaveBeenCalledWith("daily-editor");
  });
});

it("rejects raw HTML, missing sources and partial repeats without losing a valid story", () => {
  const id = idOf("Go binaries");
  const other = idOf("Lakewatch");
  const edition = render({
    stories: [
      story("<img src=x> Invalid.", [id]),
      story("Unsupported.", [id, 999]),
      story("Valid report.", [id]),
      story("Recycled.", [id, other]),
    ],
  });

  expect(edition?.markdown).toContain("Valid report.");
  expect(edition?.markdown).not.toMatch(/Invalid|Unsupported|Recycled/);
});

it("does not repeat yesterday's calendar, but reminds readers on the due date", async () => {
  answerWith({ stories: [story("A release.", [idOf("ai_mask")])] });
  const previous = [
    "# Edition\n\n## Coming up\n\n[Today](https://a.example/now) [Later](https://a.example/later)",
  ];
  const comingUp = [
    { date: DATE, title: "Today", link: "https://a.example/now" },
    { date: "2026-12-17", title: "Later", link: "https://a.example/later" },
  ];
  const edition = await buildDaily(input({ previous, comingUp }));
  expect(edition?.markdown).toContain("[Today]");
  expect(edition?.markdown).not.toContain("[Later]");
});

it("names the site to the writer, and puts it where the writer credits a forum or nobody", async () => {
  const go = idOf("Go binaries");
  callLlm
    .mockResolvedValueOnce(JSON.stringify({ lead: assignment([go]), stories: [] }))
    .mockResolvedValueOnce(
      JSON.stringify({
        lead: {
          headline: "Larger binaries",
          text:
            "According to a Hacker News report, [the SDKs](E" +
            go +
            ") add 75 MB. A published report says more.",
          ids: [go],
        },
        stories: [],
      }),
    );
  const edition = await buildDaily(input());
  const writer = callLlm.mock.calls[1]?.[0] ?? "";
  expect(writer).toContain("basis: report by blog.example");
  expect(writer).not.toMatch(/basis: published report|Hacker News/);
  expect(edition?.markdown).toContain(
    "According to blog.example, [the SDKs](https://blog.example/go) add 75 MB. blog.example says more.",
  );
});

describe("Monday's opening", () => {
  const opening = {
    headline: "Tokens expire after 14 days",
    markdown: "New tokens [expire](https://docs.example/new). [Read the Weekly Diff](#2026-12-15/weekly)",
  };

  it("stands first, with the day's top story leading the sections below it", async () => {
    answerWith({
      lead: {
        ids: [idOf("Go binaries")],
        headline: "Larger binaries",
        text: "The author reports 75 MB more.",
      },
      stories: [story("A masking function is in beta.", [idOf("ai_mask")], "data")],
    });
    const edition = await buildDaily(input({ opening }));
    expect(edition?.markdown.trimEnd().split("\n\n")).toEqual([
      "# Tokens expire after 14 days",
      opening.markdown,
      "## AI",
      "The author reports 75 MB more. ([blog.example](https://blog.example/go))",
      "## Data",
      "A masking function is in beta. ([Databricks](https://docs.example/mask_%28v2%29))",
      "## Coming up",
      "**17 December:** [Old tokens](https://docs.example/tokens): Rotate the tokens.",
    ]);
  });

  it("counts as told: its links are covered and the editor sees it", async () => {
    answerWith({ stories: [story("A release.", [idOf("ai_mask")])] });
    const markdown = opening.markdown.replace("docs.example/new", "docs.example/tokens");
    const edition = await buildDaily(input({ opening: { ...opening, markdown } }));
    const editor = callLlm.mock.calls[0]?.[0] ?? "";
    expect(editor).toContain("New tokens expire. Read the Weekly Diff");
    expect(editor).not.toContain("Old tokens");
    expect(edition?.markdown).not.toContain("## Coming up");
  });

  it("is the whole edition on a day without entries or a usable answer", async () => {
    const alone = `# ${opening.headline}\n\n${opening.markdown}\n`;
    expect((await buildDaily(input({ pages: {}, opening })))?.markdown).toBe(alone);
    expect(callLlm).not.toHaveBeenCalled();
    callLlm.mockResolvedValue("no JSON");
    expect((await buildDaily(input({ opening })))?.markdown).toBe(alone);
    callLlm.mockRejectedValue(new Error("provider down"));
    expect((await buildDaily(input({ opening })))?.markdown).toBe(alone);
  });
});

describe("a theme over several days", () => {
  const talk = (n: number, date: string, over: object = {}) => ({
    title: `Backlash ${n}`,
    url: `https://posts.example/${n}`,
    date,
    section: "ai" as const,
    ...over,
  });
  /** The maker's own page on what the posts are about. */
  const NOTICE = "https://claude.com/changelog/limits";
  const WEEK = [
    talk(1, "2026-12-10"),
    talk(2, "2026-12-11"),
    talk(3, "2026-12-11"),
    talk(4, "2026-12-13", { url: NOTICE }),
  ];
  const weekEntries = () =>
    dailyEntries(DATE, PAGES, [], WEEK).filter((e) => e.place === "Discussed this week");

  it("shows the editor the week's most discussed stories as titles, after today's entries", async () => {
    expect(weekEntries().map((e) => e.title)).toEqual([
      "Backlash 1",
      "Backlash 2",
      "Backlash 3",
      "Backlash 4",
    ]);
    expect(weekEntries()[0]).toMatchObject({
      source: "posts.example",
      basis: "published report",
      attention: false,
    });
    callLlm.mockResolvedValueOnce("{}");
    await buildDaily(input({ discussed: WEEK }));
    expect(callLlm.mock.calls[0]?.[0]).toContain(
      "| ai | Discussed this week | 2026-12-10 | basis: report by posts.example\nBacklash 1: (title only)",
    );
  });

  it("leaves out a story today's pages show", () => {
    const entries = dailyEntries(
      DATE,
      PAGES,
      [],
      [talk(1, "2026-12-10", { url: "https://blog.example/go" })],
    );
    expect(entries.filter((e) => e.url === "https://blog.example/go").map((e) => e.title)).toEqual([
      "Go binaries",
    ]);
  });

  it("takes them as one story with the maker's page or a notice of today, never as posts or reports alone", async () => {
    const [one, two, three, four] = weekEntries().map((e) => e.id);
    const theme = (ids: (number | undefined)[]) => ({
      ...assignment(ids.filter((id) => id !== undefined)),
      connection: "Posts against one vendor's new limits",
    });
    const planOf = async (stories: object[]) => {
      callLlm.mockReset();
      callLlm.mockResolvedValueOnce(JSON.stringify({ stories })).mockResolvedValueOnce('{"stories":[]}');
      await buildDaily(input({ discussed: WEEK }));
      return callLlm.mock.calls.length === 2;
    };
    expect(await planOf([theme([one])])).toBe(false);
    expect(await planOf([theme([one, two])])).toBe(false);
    expect(await planOf([theme([one, two, three])])).toBe(false);
    expect(await planOf([theme([one, two, four])])).toBe(true);
    const notice = dailyEntries(DATE, PAGES, [], WEEK).find((e) => e.basis === "official notice")?.id;
    expect(await planOf([theme([three, notice])])).toBe(true);
    // A report of today is told alone: code cannot tell it from an opinion piece.
    expect(await planOf([theme([three, idOf("Go binaries")])])).toBe(false);
    // One user's issue is one more complaint.
    expect(await planOf([theme([one, two, three, idOf("Claude Code #116934")])])).toBe(false);
  });

  it("counts a post of today as no source, and says why the group is left out", () => {
    const page = agents.replace("https://blog.example/go", "https://x.com/someone/status/1");
    const entries = dailyEntries(DATE, { "ai-agents": page }, [], WEEK);
    const ids = entries.filter((e) => /Backlash [123]|Go binaries/.test(e.title)).map((e) => e.id);
    expect(ids).toHaveLength(4);
    const group = { ...assignment(ids), connection: "Posts against new limits" };
    const plan = readPlan(JSON.stringify({ stories: [group] }), entries);
    expect(plan?.lead).toBeNull();
    expect(plan?.excluded).toContainEqual({ id: ids[0], reason: "posts without a source that backs them" });
  });

  // The "Past week" stories as the editor planned them: 29 December had Anthropic's own changelog entry.
  it.each([
    ["2026-12-29", true],
    ["2026-12-30", false],
    ["2027-01-01", false],
  ])("judges the theme of %s by its sources", (date, isTold) => {
    const read = (file: string): unknown =>
      JSON.parse(fs.readFileSync(`digests/${date}/${file}`, "utf8")) as unknown;
    const { entries } = read("daily.json") as { entries: DailyEntry[] };
    const plan = read("editorial-plan.json") as EditorialPlan;
    const isTitle = (id: number) => entries.find((e) => e.id === id)?.place === "Discussed this week";
    const theme = [...(plan.lead ? [plan.lead] : []), ...plan.stories].find((s) => s.ids.every(isTitle));
    expect(theme?.ids).toHaveLength(3);
    expect(readPlan(JSON.stringify({ stories: [theme] }), entries)?.lead?.ids).toEqual(
      isTold ? theme?.ids : undefined,
    );
  });

  it("does not take an opinion piece of today for the change behind a theme", () => {
    const { entries } = JSON.parse(fs.readFileSync("digests/2026-12-30/daily.json", "utf8")) as {
      entries: DailyEntry[];
    };
    const isWeek = (e: DailyEntry) => e.place === "Discussed this week";
    const titles = entries.filter(isWeek).slice(0, 2);
    const opinion = entries.find((e) => !isWeek(e) && e.title === "Why Anthropic is a bad company");
    const notice = entries.find((e) => !isWeek(e) && e.basis === "official notice");
    const lead = (backing: DailyEntry | undefined) => {
      const ids = [...titles, backing].flatMap((e) => e?.id ?? []);
      expect(ids).toHaveLength(3);
      const group = { ...assignment(ids), connection: "Posts about one maker" };
      return readPlan(JSON.stringify({ stories: [group] }), entries)?.lead;
    };
    expect(lead(opinion)).toBeNull();
    expect(lead(notice)?.ids).toHaveLength(3);
  });

  // On 2026-12-28 a story strung seven links to posts of 21 to 26 December together, as if of that day.
  it("gives the writer the editor's first three titles, and tells the reader they are of the past week", async () => {
    const go = idOf("Go binaries");
    const [one, two, three, four] = weekEntries().map((e) => e.id) as [number, number, number, number];
    const ids = [four, go, one, three, two];
    const kept = [four, go, one, three];
    callLlm
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: { ...assignment(ids), connection: "Posts against one vendor's new limits" },
          stories: [assignment([idOf("ai_mask")], "data")],
        }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: { headline: "Developers object", text: `They [object](E${four}).`, ids: kept },
          stories: [story("A masking function is in beta.", [idOf("ai_mask")], "data")],
        }),
      );
    const edition = await buildDaily(input({ discussed: WEEK }));
    expect(edition?.plan.lead?.ids).toEqual(kept);
    expect(edition?.plan.excluded).toContainEqual({ id: two, reason: "over theme limit" });
    expect(callLlm.mock.calls[1]?.[0]).not.toContain("Backlash 2");
    expect(edition?.markdown).toContain(`# Developers object\n\n**Past week:** They [object](${NOTICE}).`);
    expect(edition?.markdown).toContain("\n\nA masking function is in beta.");
  });

  it("keeps the source that backs the posts among the three, whatever its place", () => {
    const entries = dailyEntries(DATE, PAGES, [], WEEK);
    const ids = entries.filter((e) => e.place === "Discussed this week").map((e) => e.id);
    const planned = (order: number[]) =>
      readPlan(JSON.stringify({ stories: [{ ...assignment(order), connection: "New limits" }] }), entries)
        ?.lead?.ids;
    const [one, two, three, notice] = ids as [number, number, number, number];
    expect(planned([one, two, three, notice])).toEqual([one, two, notice]);
    expect(planned([two, three, notice, one])).toEqual([two, three, notice]);
  });

  it("keeps a post of another day among the three, and lets no later story take the ones left out", async () => {
    const discussed = [
      talk(1, "2026-12-10", { url: NOTICE }),
      ...[2, 3].map((n) => talk(n, "2026-12-10")),
      ...[4, 5].map((n) => talk(n, "2026-12-12")),
    ];
    const [one, two, three, four, five] = dailyEntries(DATE, PAGES, [], discussed)
      .filter((e) => e.place === "Discussed this week")
      .map((e) => e.id) as [number, number, number, number, number];
    const theme = (ids: number[]) => ({ ...assignment(ids), connection: "Posts against new limits" });
    callLlm
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: theme([one, two, three, four, five]),
          stories: [theme([three, idOf("Go binaries")])],
        }),
      )
      .mockResolvedValueOnce(
        JSON.stringify({
          lead: { headline: "Developers object", text: "They object.", ids: [one, two, four] },
          stories: [],
        }),
      );
    const plan = (await buildDaily(input({ discussed })))?.plan;
    expect(plan?.lead?.ids).toEqual([one, two, four]);
    expect(plan?.stories).toEqual([]);
    expect(plan?.excluded.map((e) => e.id)).toEqual(expect.arrayContaining([three, five]));
  });
});

describe("a plan without a valid lead", () => {
  const rows = (n: number, row: (i: number) => string) =>
    Array.from({ length: n }, (_, i) => row(i + 1)).join("\n");
  const entries = entriesOf({
    "data-platforms":
      `## Action required\n\n| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |\n` +
      rows(
        4,
        (i) =>
          `| 2026-12-17 | [Tokens ${i}](https://docs.example/t${i}) | Platform ${i} | Rotate the tokens. The old tokens expire. |`,
      ),
    "ai-agents": `## Coding agents\n\n${rows(8, (i) => `### Tool ${i}\n\n- **Release:** [v${i}](https://tool.example/${i}) adds a mode.\n`)}`,
  });

  it.each([
    ["seven other stories", "Tool", "ai", 8],
    ["three alerts", "Tokens", "attention", 4],
  ])("makes the first story the lead and keeps room for %s", (_name, title, section, count) => {
    const ids = entries.filter((e) => e.title.startsWith(title)).map((e) => e.id);
    expect(ids).toHaveLength(count);
    const stories = ids.map((id) => assignment([id], section));
    const plan = readPlan(JSON.stringify({ lead: null, stories }), entries);
    expect(plan?.lead?.ids).toEqual(ids.slice(0, 1));
    expect(plan?.stories.map((s) => s.ids[0])).toEqual(ids.slice(1));
  });
});

describe("the limit per vendor", () => {
  const row = (n: number) => `| ${DATE} | [Feature ${n}](https://docs.example/f${n}) | Text ${n}. |`;
  const table = (heading: string, rows: string[]) =>
    `## ${heading}\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n${rows.join("\n")}\n`;
  const action = `| 2026-12-17 | [Old tokens](https://docs.example/tokens) | Azure Databricks | Rotate the tokens. The old tokens expire. |`;
  /** Features 1 to 3 are Databricks', 4 and 5 Snowflake's. */
  const pages = {
    "data-platforms":
      `## Action required\n\n| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |\n${action}\n\n` +
      table("Databricks", [row(1), row(2), row(3)]) +
      table("Snowflake", [row(4), row(5)]),
  };
  const entries = dailyEntries(DATE, pages, []);
  const id = (title: string) => entries.find((e) => e.title === title)!.id;
  const feature = (n: number) => assignment([id(`Feature ${n}`)], "data");
  const both = (...ns: number[]) => ({
    ...assignment(
      ns.map((n) => id(`Feature ${n}`)),
      "data",
    ),
    connection: "Both read one table format.",
  });
  /** The titles of each group the writer gets for this plan. */
  const taken = async (lead: object, stories: object[], given: Record<string, string> = pages) => {
    callLlm.mockResolvedValueOnce(JSON.stringify({ lead, stories })).mockResolvedValueOnce('{"stories":[]}');
    await buildDaily(input({ pages: given }));
    const plan = JSON.parse(callLlm.mock.calls[1]![0].split("\n").at(-1)!) as { ids: number[] }[];
    const titles = new Map(dailyEntries(DATE, given, []).map((e) => [e.id, e.title]));
    return plan.map((g) => g.ids.map((n) => titles.get(n)).join(" + "));
  };

  it("is two stories of the data half, the lead included and alerts apart", async () => {
    const alert = assignment([id("Old tokens")], "attention");
    expect(await taken(feature(1), [feature(2), feature(3), feature(4), alert])).toEqual([
      "Feature 1",
      "Feature 2",
      "Feature 4",
      "Old tokens",
    ]);
  });

  it("counts every platform of a story, and refuses one only when all of its platforms are full", async () => {
    // Listed second, Databricks counts as well.
    expect(await taken(both(4, 1), [feature(2), feature(3), feature(5)])).toEqual([
      "Feature 4 + Feature 1",
      "Feature 2",
      "Feature 5",
    ]);
  });

  describe("with security advisories", () => {
    const names = [
      "Snowflake drivers leak tokens",
      "MLflow skips a check",
      "orjson overflows",
      "Kafka crashes",
    ];
    const advisories =
      `## Security advisories\n\n| Date | Item | Severity | What to do |\n| :--- | :--- | :--- | :--- |\n` +
      names
        .map((n, i) => `| ${DATE} | 🔓 [${n}](https://a.example/${i}) (CVE-${i}) | High | Update it. |\n`)
        .join("");
    const all = { ...pages, "data-stack": advisories };
    const [drivers, ...others] = dailyEntries(DATE, all, []).filter((e) => e.place === "Security advisories");
    const story = (e?: { id: number }) => assignment([e!.id], "data");

    it("counts a platform's own for it, and three of other packages for no vendor", async () => {
      expect(await taken(feature(4), [feature(5), story(drivers), ...others.map(story)], all)).toEqual([
        "Feature 4",
        "Feature 5",
        ...others.map((e) => e.title),
      ]);
    });

    it("gives a full platform no room for being grouped with a package", async () => {
      const [mlflow, orjson] = others;
      const withPackage = (n: number, e?: { id: number }) => ({
        ...assignment([id(`Feature ${n}`), e!.id], "data"),
        connection: "The platform ships the package.",
      });
      const stories = [feature(2), withPackage(3, orjson), withPackage(4, mlflow)];
      expect(await taken(feature(1), stories, all)).toEqual([
        "Feature 1",
        "Feature 2",
        `Feature 4 + ${mlflow!.title}`,
      ]);
    });
  });

  describe("with stories of others", () => {
    const site = (n: number) => `https://reporter.example/${n}`;
    const spotted =
      `## Spotted\n\n| Date | Story | Source | Discussion | Summary |\n| :--- | :--- | :--- | :--- | :--- |\n` +
      [1, 2, 3]
        .map(
          (n) =>
            `| ${DATE} | [Story ${n}](${site(n)}) | Hacker News | [50 points](${site(n)}/hn) | Told. |\n`,
        )
        .join("");
    const dagster =
      `## Open-source stack\n\n### Dagster\n\n- **Release:** [1.13](https://dagster.example/1.13) adds a sensor.\n` +
      `- **Hot issue:** [#1](https://dagster.example/1): Runs hang.\n- **News:** [A test](${site(4)}) compares it.\n\n`;
    const all = { ...pages, "data-stack": dagster + spotted };
    const entries = dailyEntries(DATE, all, []);
    const story = (title: string) => assignment([entries.find((e) => e.title === title)!.id], "data");
    const grouped = (n: number, title: string) => ({
      ...assignment([...feature(n).ids, ...story(title).ids], "data"),
      connection: "The reporter tested the feature.",
    });

    it("gives a full platform no room for being grouped with a site that reports", async () => {
      const stories = [feature(2), grouped(3, "Story 1"), grouped(4, "Story 2")];
      expect(await taken(feature(1), stories, all)).toEqual([
        "Feature 1",
        "Feature 2",
        "Feature 4 + Story 2",
      ]);
    });

    it("gives it none for a title of the week either", () => {
      const talk = { title: "Backlash", url: site(5), date: "2026-12-11", section: "data" as const };
      const week = dailyEntries(DATE, pages, [], [talk]);
      const withTalk = {
        ...assignment([...feature(3).ids, week.at(-1)!.id], "data"),
        connection: "One backlash.",
      };
      const plan = readPlan(JSON.stringify({ lead: feature(1), stories: [feature(2), withTalk] }), week);
      expect(plan?.stories.map((s) => s.ids)).toEqual([feature(2).ids]);
    });

    it("takes three stories one site reports", async () => {
      const reports = ["Story 1", "Story 2", "Story 3"];
      expect(await taken(feature(1), reports.map(story), all)).toEqual(["Feature 1", ...reports]);
    });

    it("counts a project's news for the project, not for the site that reports it", async () => {
      const [release, issue, news] = entries.filter((e) => e.place.endsWith("Dagster")).map((e) => e.title);
      expect(await taken(story(release!), [story(issue!), story(news!), feature(1)], all)).toEqual([
        release,
        issue,
        "Feature 1",
      ]);
    });
  });

  it("holds for a table whose rows share one source, which it does not name", async () => {
    const azure = [6, 7, 8].map(row);
    const all = { "data-platforms": pages["data-platforms"] + table("Azure / Fabric, AWS & GCP", azure) };
    const entries = dailyEntries(DATE, all, []);
    const cloud = (n: number) => assignment([entries.find((e) => e.title === `Feature ${n}`)!.id], "data");
    expect(await taken(cloud(6), [cloud(7), cloud(8), feature(1)], all)).toEqual([
      "Feature 6",
      "Feature 7",
      "Feature 1",
    ]);
  });
});

describe("an action told as a story", () => {
  const limited = platforms.replace(
    "Rotate the tokens. The old tokens expire.",
    "Rotate the tokens. The old tokens expire. Service principals on Runtime 19 and above need no change.",
  );
  const told = async (text: string) => {
    const pages = { ...PAGES, "data-platforms": limited };
    const id = entriesOf(pages).find((e) => e.title === "Old tokens")?.id ?? 0;
    answerWith({ stories: [story(text, [id], "attention")] });
    return buildDaily(input({ pages }));
  };

  it("gets the exception its writer left out, in the source's words", async () => {
    const edition = await told("Admins must rotate the tokens, which expire.");
    expect(edition?.markdown).toContain(
      "Admins must rotate the tokens, which expire. Service principals on Runtime 19 and above need no change.",
    );
    expect(edition?.trace).toMatchObject({
      stories: [{ limits: ["Service principals on Runtime 19 and above need no change"] }],
    });
  });

  it("is left as it is when it tells the exception", async () => {
    const edition = await told("Rotate the tokens, except for service principals on Runtime 19 and up.");
    expect(edition?.markdown).not.toContain("need no change");
  });
});

describe("the calendar", () => {
  const dated = (title: string, over: object = {}) => ({
    date: "2026-12-18",
    title,
    link: `https://dates.example/${title.length}`,
    source: "Azure Databricks",
    page: "data-platforms",
    ...over,
  });
  const noReminder = platforms.replace(/^\| 2026-12-17 .*\n/m, "");
  const calendarOf = async (comingUp: unknown[]) => {
    answerWith({ stories: [story("A release.", [idOf("ai_mask")])] });
    const edition = await buildDaily(input({ comingUp, pages: { ...PAGES, "data-platforms": noReminder } }));
    return edition?.markdown.split("## Coming up\n\n")[1] ?? "";
  };

  // Four editions of December listed consultations on health data that closed for comments.
  it("leaves out closing consultations and rules of other countries", async () => {
    const shown = await calendarOf([
      dated("EHR systems (EHDS)", { source: "Have your say", page: "policy" }),
      dated("COA", { source: "Internetconsultatie", page: "policy" }),
      dated("Semiconductors", { source: "Federal Register", page: "policy" }),
      dated("Web search for HIPAA-only workspaces"),
      dated("Data Act: no more switching charges", { source: "Calendar", page: "policy" }),
    ]);
    expect(shown).toBe("**18 December:** [Data Act: no more switching charges](https://dates.example/35).\n");
  });

  it("says what to do when the date comes from an action", async () => {
    const action = "Migrate any queries you want to keep before then: the page is retired and replaced.";
    expect(await calendarOf([dated("Lakewatch Explorations", { action })])).toBe(
      "**18 December:** [Lakewatch Explorations](https://dates.example/22): Migrate any queries you want to keep before then.\n",
    );
    // Two of December's fifteen open actions open with this label: the line read "…: Recommended."
    const labelled = "Recommended: rotate these tokens before February 25, 2027: they expire on that day.";
    expect(await calendarOf([dated("OpenSharing tokens", { action: labelled })])).toContain(
      "): Rotate these tokens before February 25, 2027.",
    );
  });

  // The edition of 2027-01-01 told everyone to rename the key.
  it("never gives a step without whom it does not concern", async () => {
    const action =
      "Rename the `text` or `path` row key in each JSONL input line to `content` before January 31, 2027. " +
      "The AI Functions Asynchronous API will no longer accept `text` for `ai_classify` and `ai_extract` or " +
      "`path` for `ai_parse_document`, though `ai_parse_document` batches reading a volume directory need no changes.";
    expect(await calendarOf([dated("AI Functions row keys", { action })])).toBe(
      "**18 December:** [AI Functions row keys](https://dates.example/21): Rename the `text` or `path` row key " +
        "in each JSONL input line to `content` before January 31, 2027. `ai_parse_document` batches reading a " +
        "volume directory need no changes.\n",
    );
  });

  it("gives the link alone when the step and its limits are too long for a line", async () => {
    const action = `Rotate the tokens: only for accounts created before 1 May, ${"with a rather long list of conditions ".repeat(7)}.`;
    expect(await calendarOf([dated("Old tokens", { action })])).toBe(
      "**18 December:** [Old tokens](https://dates.example/10).\n",
    );
  });

  it("keeps two actions of one day apart when one has a limit", async () => {
    const rows = [
      dated("Tokens", {
        action: "Rotate the tokens. Accounts on the free tier do not need to: they are unaffected.",
      }),
      dated("Endpoint", { action: "Move to v2." }),
    ];
    expect(await calendarOf(rows)).toBe(
      "**18 December:** [Tokens](https://dates.example/6): Rotate the tokens. " +
        "Accounts on the free tier do not need to: they are unaffected. " +
        "[Endpoint](https://dates.example/8): Move to v2.\n",
    );
  });

  it("lists a reminder no story took, beyond the coming week", async () => {
    const reminder = platforms.replace(
      "| 2027-08-31 | [Storage API v1beta1]",
      "| 2027-02-13 | [Storage API v1beta1]",
    );
    answerWith({ stories: [story("A release.", [idOf("ai_mask")])] });
    const edition = await buildDaily(input({ pages: { ...PAGES, "data-platforms": reminder } }));
    expect(edition?.markdown).toContain(
      "**13 February:** [Storage API v1beta1](https://docs.example/storage): Move to v1.",
    );
  });
});

describe("editorial assignments", () => {
  it("keeps a cosmetic rename out of alerts even with a warning marker", () => {
    const page = platforms
      .replace(
        "Migrate your queries before January 1, 2027: the page is retired.",
        "Genie Ontology is now Unity Ontology. No stop-working date or migration action is stated.",
      )
      .replace("## Action required", "## Highlights");
    expect(entriesOf({ "data-platforms": page })[0]?.attention).toBe(false);
  });

  it("sends only approved groups to the writer and enforces the editor's order, sources and sections", async () => {
    const lake = idOf("Lakewatch"),
      go = idOf("Go binaries"),
      mask = idOf("ai_mask"),
      issue = idOf("#116934");
    const plan = {
      lead: null,
      stories: [
        { ...assignment([lake, issue], "data"), connection: "Same incident across two pages" },
        assignment([lake], "data"),
        assignment([go]),
        assignment([mask], "data"),
      ],
      excluded: [{ id: idOf("Old tokens"), reason: "Already covered" }],
    };
    callLlm.mockResolvedValueOnce(JSON.stringify(plan)).mockResolvedValueOnce(
      JSON.stringify({
        lead: { ids: [mask], headline: "Invented", text: "Invented." },
        stories: [
          story("Second.", [go], "attention"),
          story("Split.", [lake]),
          story("Unassigned.", [idOf("Old tokens")]),
          story(`Extra [link](E${go})`, [mask]),
          story("First.", [issue, lake], "attention"),
        ],
      }),
    );
    const result = await buildDaily(input());
    expect(callLlm.mock.calls.map((c) => c[2])).toEqual(["daily-editor", "daily-writer"]);
    const editor = callLlm.mock.calls[0]?.[0];
    expect(editor).toContain(
      "When an official notice and a report cover the same event, omit the report unless it adds a concrete operational fact the official notice lacks",
    );
    // 28 December: an export Oh My Pi removed was an alert.
    expect(editor).toMatch(
      /ATTENTION means eligible[^\n]*stays out, and so does an export, flag or setting that only developers building on one small tool use/,
    );
    const writer = callLlm.mock.calls[1]?.[0];
    expect(writer).toContain("110 words");
    expect(writer).toContain(
      "state the event once using the primary source's exact figures, and cite the report only for the additional facts it contributes",
    );
    expect(writer).not.toContain("Old tokens");
    expect(writer).not.toContain("Already covered");
    expect(result?.markdown).toMatch(/^# Change\n\nFirst\.[\s\S]*## AI[\s\S]*Second\./);
    expect(result?.markdown).not.toMatch(/Invented|Split|Unassigned|Extra|Needs attention/);
    expect(result?.trace).toMatchObject({
      stories: [{}, {}, { ids: [mask], dropped_reason: "unmatched_assignment" }],
    });
    expect(result?.plan.lead?.ids).toEqual([lake, issue]);
    expect(result?.plan.stories).toHaveLength(2);
    expect(result?.plan.excluded).toContainEqual({ id: idOf("Old tokens"), reason: "Already covered" });
  });

  it("skips the writer for invalid or unsupported assignments", async () => {
    const id = idOf("Old tokens");
    callLlm.mockResolvedValueOnce(
      JSON.stringify({
        stories: [
          assignment([999]),
          assignment([id, id]),
          assignment([id, idOf("ai_mask")]),
          { ...assignment([id], "attention"), consequence: "A made up outage" },
          { ...assignment([id], "attention"), audience: "" },
          { ...assignment([idOf("Go binaries")], "attention"), action: "author", consequence: "reports" },
        ],
      }),
    );
    expect(await buildDaily(input())).toBeNull();
    expect(callLlm).toHaveBeenCalledTimes(1);
  });

  it("falls back on failure of the writer after a valid plan", async () => {
    callLlm
      .mockResolvedValueOnce(JSON.stringify({ stories: [assignment([idOf("Go binaries")])] }))
      .mockRejectedValueOnce(new Error("down"));
    expect(await buildDaily(input())).toBeNull();
    expect(markLlmFallback).toHaveBeenCalledWith("daily-writer");
  });
});

it("records why a group was rejected while publishing valid stories", async () => {
  const go = idOf("Go binaries"),
    mask = idOf("ai_mask"),
    tokens = idOf("Old tokens");
  callLlm
    .mockResolvedValueOnce(
      JSON.stringify({
        stories: [
          assignment([mask, go]),
          { ...assignment([tokens], "attention"), consequence: "An unsupported consequence" },
          assignment([go]),
        ],
      }),
    )
    .mockResolvedValueOnce(JSON.stringify({ stories: [story("The author reports larger binaries.", [go])] }));
  const result = await buildDaily(input());
  expect(result?.plan.excluded).toEqual(
    expect.arrayContaining([
      { id: mask, reason: "missing connection" },
      { id: tokens, reason: "unsupported alert" },
    ]),
  );
  expect(result?.plan.excluded.map((e) => e.id)).not.toContain(go);
});

it("normalizes editor and writer entry labels without accepting a partial or duplicate group", async () => {
  const go = idOf("Go binaries"),
    mask = idOf("ai_mask"),
    lake = idOf("Lakewatch"),
    tokens = idOf("Old tokens");
  const task = assignment([go]);
  callLlm
    .mockResolvedValueOnce(
      JSON.stringify({
        lead: { ...task, ids: [`E${go}`] },
        stories: [
          { ...task, ids: [lake, `E${lake}`], connection: "duplicate" },
          { ...task, ids: [String(tokens), "bad"], connection: "invalid" },
        ],
        excluded: [
          { id: String(mask), reason: "Minor" },
          { id: `E${idOf("#116934")}`, reason: "Unconfirmed" },
        ],
      }),
    )
    .mockResolvedValueOnce(
      JSON.stringify({
        lead: { headline: "Larger binaries", text: "The author reports larger binaries.", ids: [String(go)] },
        stories: [],
      }),
    );
  const result = await buildDaily(input());
  expect(result?.plan.lead?.ids).toEqual([go]);
  expect(result?.plan.stories).toEqual([]);
  expect(result?.plan.excluded).toEqual(
    expect.arrayContaining([
      { id: mask, reason: "Minor" },
      { id: idOf("#116934"), reason: "Unconfirmed" },
      { id: tokens, reason: "unknown or repeated source" },
    ]),
  );
  expect(result?.markdown).toContain("Larger binaries");
});
