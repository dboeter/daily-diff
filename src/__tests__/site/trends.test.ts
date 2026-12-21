// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { marked } from "marked";
import { expect, it } from "vitest";
import { renderTrendingTables } from "../../reports/markdown.ts";
import type { TrendingReportData } from "../../trending/rank.ts";

function present(markdown: string) {
  const root = document.createElement("article");
  root.innerHTML = marked.parse(markdown, { async: false });
  runInNewContext(readFileSync("site/trends.js", "utf8") + "\npresentTrends(root)", { root, document });
  return root;
}

it("upgrades archived weekly tables and preserves searchable names and links", () => {
  const root = present(`*New tools (🆕: created or listed in the last 14 days) first.*

| Tool | Source | Signal | Summary |
| --- | --- | --- | --- |
| 🔥 [Tool](/tool) | OpenRouter | week #2 / month #3, 20.74T tokens/week (+22% vs previous week) | Tool is Anthropic's coding assistant. |

| Project | Lang | Stars (total / this week, %) | Summary |
| --- | --- | ---: | --- |
| 🔥 [org/tool](/repo) | Rust | 8,910 (+3,362, +61%) | org/tool is a local editor written in Rust. |
| [org/other](/other) | Go | 5,000 (+1,681) | Another editor. |`);
  expect(root.querySelector("details summary")?.textContent).toBe("How to read this");
  expect(root.textContent).not.toMatch(/🔥|Lang|Rust|Tool is|org\/tool is/);
  expect(root.querySelector(".ranks")?.textContent?.trim()).toBe("#2 this week · #3 this month");
  const rows = root.querySelectorAll<HTMLTableRowElement>(".projects tbody tr");
  expect(rows[0]!.querySelector("a")?.getAttribute("href")).toBe("/repo");
  expect([...rows[0]!.cells].map((c) => c.textContent)).toEqual([
    "org/tool",
    "+3,362",
    "+61%",
    "8,910",
    "A local editor.",
  ]);
  expect(rows[1]!.style.getPropertyValue("--share")).toBe("50%");
});

it("scales generated Radar figures by unit and keeps missing changes distinct from losses", () => {
  const report: TrendingReportData = {
    categories: [],
    onFire: [],
    classifiedBy: "jev",
    radar: [
      {
        n: 1,
        keys: [],
        links: [],
        name: "One",
        url: "",
        isNew: true,
        description: "One is a coding agent.",
        sources: ["OpenRouter", "npm", "GitHub"],
        signals: [
          "🆕 week #1 / month #2, 1.00T tokens/week (+12% vs previous week)",
          "500 downloads/week (-10% vs previous week)",
          "1,250 (+250, +25%)",
        ],
      },
      {
        n: 2,
        keys: [],
        links: [],
        name: "Two",
        url: "",
        isNew: false,
        description: "",
        sources: ["OpenRouter", "npm"],
        signals: ["week #3 / month —, 500.0B tokens/week", "1,250 downloads/week"],
      },
    ],
  };
  const md = renderTrendingTables(report, new Map());
  expect(md).toContain("**+250** stars · +25% · 1,250 total");
  expect(md).toContain("🆕 One | **1.00T** tokens (+12% vs previous week)");
  expect(md).not.toMatch(/One is|🔥/);
  const root = present(md);
  expect(
    [...root.querySelectorAll<HTMLElement>(".measured")].map((el) => el.style.getPropertyValue("--share")),
  ).toEqual(["100%", "40%", "100%", "50%", "100%"]);
  expect(root.querySelector(".loss")?.textContent).toBe("-10%");
  expect(root.querySelector("tr:last-child td .loss")).toBeNull();
});

it("keeps the download unit in the first weekly Radar, which had no legend", () => {
  const root = present(`### 🚀 Agent & Coding Tool Radar

| Tool | Source | Signal | Summary |
| --- | --- | --- | --- |
| [CLI](/cli) | npm | 30,245/week, 2.3x | CLI is an editor. |`);
  expect(root.querySelector(".radar .measured")?.textContent).toBe("30,245 downloads, 2.3x");
});

it("styles a rank without token usage and treats zero as flat", () => {
  const root = present(`| Tool | Last 7 days | Summary |
| --- | ---: | --- |
| [App](/app) | OpenRouter · week #3 / month — | — |

| Project | Stars gained (7 days) | Growth | Total stars | Summary |
| --- | ---: | ---: | ---: | --- |
| [Org/App](/org) | **+0** | 0% | 1,000 | — |`);
  expect(root.querySelector(".radar strong")?.textContent).toBe("#3");
  expect(root.querySelector(".radar td:nth-child(2)")?.textContent).toBe(
    "OpenRouter · #3 this week · — this month",
  );
  expect(root.querySelector(".gain.steady")?.textContent).toBe("+0");
  expect(root.querySelector(".rise, .measured")).toBeNull();
});

it("indexes the text readers see, with separate figures and no stale archive labels", () => {
  const html = readFileSync("site/index.html", "utf8");
  const source = html.slice(html.indexOf("function searchLines("), html.indexOf("function snippetHtml("));
  const search = runInNewContext(readFileSync("site/trends.js", "utf8") + "\n" + source + "\nsearchLines", {
    document,
    renderMarkdown: (md: string) => marked.parse(md, { async: false }),
  }) as (md: string, id: string) => { text: string }[];
  const md = `| Tool | Last 7 days | Summary |
| --- | ---: | --- |
| App | **1T** tokens (+5% vs previous week) · week #2 / month #11<br>**411,134** downloads | — |

| Project | Lang | Stars (total / this week, %) | Summary |
| --- | --- | ---: | --- |
| [org/editor](/editor) | TypeScript | 1,000 (+50) | org/editor runs locally. |`;
  const lines = search(md, "trends").map((l) => l.text);
  expect(lines).toContain("1T tokens (+5%) #2 this week · #11 this month 411,134 downloads");
  expect(lines).toContain("Runs locally.");
  expect(lines.join(" ")).not.toMatch(/TypeScript|vs previous week|org\/editor runs/);
});

it("mounts section filter toolbar via enhanceTrendsView without affecting presentTrends", () => {
  const root = document.createElement("article");
  root.innerHTML = marked.parse(
    `## Highlights\n\n- Highlight one.\n\n## Agents & coding tools\n\nBody A.\n\n## Data tools\n\nBody B.\n\n## Signals\n\nBody C.`,
    { async: false },
  );
  const ctx: {
    root: HTMLElement;
    document: Document;
    resetTrendsFilter?: (r: HTMLElement) => void;
  } = { root, document };
  runInNewContext(
    readFileSync("site/trends.js", "utf8") + "\npresentTrends(root); enhanceTrendsView(root);",
    ctx,
  );
  const toolbar = root.querySelector(".trends-toolbar[data-ui]");
  expect(toolbar).not.toBeNull();
  expect(toolbar?.querySelector(".tr-jump")?.textContent).toBe("Jump to Signals ↓");

  // Filter to Data tools
  const dataBtn = [...toolbar!.querySelectorAll<HTMLButtonElement>(".tr-filter")].find(
    (b) => b.textContent === "Data tools",
  )!;
  dataBtn.click();
  const headings = [...root.querySelectorAll(":scope > h2")];
  expect(headings.find((h) => h.textContent === "Highlights")?.classList.contains("filter-hidden")).toBe(
    false,
  );
  expect(
    headings.find((h) => h.textContent === "Agents & coding tools")?.classList.contains("filter-hidden"),
  ).toBe(true);
  expect(headings.find((h) => h.textContent === "Data tools")?.classList.contains("filter-hidden")).toBe(
    false,
  );

  ctx.resetTrendsFilter!(root);
  expect(
    headings.find((h) => h.textContent === "Agents & coding tools")?.classList.contains("filter-hidden"),
  ).toBe(false);
});
