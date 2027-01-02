// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { marked } from "marked";
import { expect, it } from "vitest";

const html = readFileSync("site/index.html", "utf8");
const source = html.slice(
  html.indexOf("const BANNER_MARKER"),
  html.indexOf('/** "17 Nov 2026": a date in running text'),
);

const decorate = runInNewContext(`${source}\ndecorateReport`, {
  document,
  Node,
  ARTICLE_REPORT: "weekly",
  isDailyView: () => false,
  hideEmptyHighlights: () => {},
  highlightsList: () => null,
  isReportBar: (p: Element) => p.textContent.includes("Overview"),
  splitMeta: () => null,
  reportFooter: () => null,
}) as (root: Element, date: string, report: string) => void;

const DATE = "2027-01-02";
const alert = "> 🚨 [Chat data leaked](https://a.example/leak)";
const head = `# AI Agents ${DATE}`;
const meta = "[Overview](https://x.example) · **AI Agents**\n\n> Generated: 05:52 UTC\n\n---";

it.each([
  ["a file with it above the title", `${alert}\n\n${head}\n\n${meta}\n\n## Highlights`],
  ["an older file with it under the rule", `${head}\n\n${meta}\n\n${alert}\n\n## Highlights`],
  ["page data, which has it under the title", `${head}\n\n${alert}\n\n${meta}\n\n## Highlights`],
])("shows the security banner above a page's title for %s", (_file, markdown) => {
  const root = document.createElement("div");
  root.innerHTML = marked.parse(markdown, { async: false });
  decorate(root, DATE, "ai-agents");
  expect([...root.children].map((el) => el.tagName)).toEqual(["BLOCKQUOTE", "H1", "HR", "H2"]);
  expect(root.firstElementChild?.className).toBe("banner");
  // The title loses its date, and the report bar and the meta line leave the top.
  expect(root.querySelector("h1")?.textContent).toBe("AI Agents");
});

it.each([
  [
    "a report's banner",
    '<div class="md"><blockquote class="banner">🚨</blockquote><h1>T</h1></div>',
    "BLOCKQUOTE",
  ],
  ["the Overview's banner", '<div class="overview"><ul class="ov-banner"></ul><h1>T</h1></div>', "UL"],
  ["the title without a banner", '<div class="md"><h1>T</h1></div>', "H1"],
])("starts the keyboard focus at %s", (_what, content, tag) => {
  document.body.innerHTML = `<main id="content">${content}</main>`;
  const fn = /\nfunction pageStart\(\) \{[\s\S]*?\n\}\n/.exec(html)![0];
  const start = runInNewContext(`${fn}\npageStart`, { document }) as () => Element | null;
  expect(start()?.tagName).toBe(tag);
});
