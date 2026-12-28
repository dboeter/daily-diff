import { beforeEach, describe, expect, it, vi } from "vitest";

const { callLlm, markLlmFallback } = vi.hoisted(() => ({
  callLlm: vi.fn<(prompt: string, maxTokens?: number, label?: string) => Promise<string>>(),
  markLlmFallback: vi.fn(),
}));
vi.mock("../../core/llm.ts", () => ({ callLlm, markLlmFallback, LLM_TOKENS_LISTING: 16384 }));

import { buildDaily, type DailyInput } from "../../daily/digest.ts";
import { composeEdition, parseAnswer } from "../../daily/article.ts";
import { dailyEntries } from "../../daily/entries.ts";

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
    const [alone] = entriesOf({ "data-platforms": banner("https://s.example/x") + platforms }).filter(
      (e) => e.url === "https://s.example/x",
    );
    expect(alone).toMatchObject({
      title: "8,000 keys leaked",
      text: `8,000 keys leaked. ${text}`,
      source: "socket.dev",
      date: DATE,
    });
    // The banner's title replaces the submitted one: 22 December had "4k" here and "8,000" in the text.
    const [row] = entriesOf({ "ai-agents": agents }).filter((e) => e.url === "https://blog.example/go");
    const [joined] = entriesOf({ "ai-agents": banner("https://blog.example/go") + agents }).filter(
      (e) => e.url === "https://blog.example/go",
    );
    expect(joined).toMatchObject({
      title: "8,000 keys leaked",
      text: `${row!.text} ${text}`,
      attention: true,
    });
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
        story("The author reports larger binaries.", [idOf("Go binaries")], "attention"),
        story("A masking function is in beta.", [idOf("ai_mask")], "policy"),
      ],
    });
    const headings = edition?.markdown.match(/^## .+$/gm);
    expect(headings).toEqual(["## Data", "## AI"]);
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
    expect((await buildDaily(input()))?.markdown).toContain("## AI\n\nThe author reports it.");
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
      "When an official notice and a published report cover the same event, omit the published report unless it adds a concrete operational fact the official notice lacks",
    );
    const writer = callLlm.mock.calls[1]?.[0];
    expect(writer).toContain("110 words");
    expect(writer).toContain(
      "state the event once using the primary source's exact figures, and cite the published report only for the additional facts it contributes",
    );
    expect(writer).not.toContain("Old tokens");
    expect(writer).not.toContain("Already covered");
    expect(result?.markdown).toMatch(/## Data[\s\S]*First\.[\s\S]*## AI[\s\S]*Second\./);
    expect(result?.markdown).not.toMatch(/Invented|Split|Unassigned|Extra|Needs attention/);
    expect(result?.trace).toMatchObject({
      stories: [{}, {}, { ids: [mask], dropped_reason: "unmatched_assignment" }],
    });
    expect(result?.plan.stories).toHaveLength(3);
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
