// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { COMING_UP, SECTIONS } from "../../core/strings.ts";

it("keeps every entry and links prose Highlights while folding repeats and later deadlines", () => {
  // Start after decorateReport and markEntries, before linkHighlights and presentDaily.
  const root = document.createElement("article");
  root.className = "md daily";
  const table = (rows: string) => `<div class="table-wrap"><table class="stack">
    <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const row = (id: string, date: string) => `<tr data-entry="${id}">
    <td class="date"><time datetime="${date}">${date}</time></td>
    <td class="title"><a href="/${id}">The ${id} service retires</a></td>
    <td class="prose">Move before the deadline.</td></tr>`;
  const first = "The first service retires.";
  const second = "The second follows.";
  root.innerHTML = `<h2>Highlights</h2><p>${first} ${second}</p>
    <h2>Action required</h2>${table(row("near", "2026-12-31") + row("far", "2027-01-01"))}
    <h2>Platforms</h2>${table(row("near", "2026-12-01") + row("far", "2026-12-01"))}
    <h3>Project</h3><ul><li data-entry="release"><strong>Release:</strong> <a href="/release">v2</a> fixes retries. ${"Additional context. ".repeat(10)}</li></ul>`;
  const entries = () =>
    [...root.querySelectorAll("[data-entry]")]
      .map((el) => [
        el.getAttribute("data-entry"),
        el.textContent,
        el.querySelector("a")?.getAttribute("href"),
      ])
      .sort();
  const before = entries();
  const html = readFileSync("site/index.html", "utf8");
  const highlights = html.slice(
    html.indexOf("function highlightsSection("),
    html.indexOf("let entryHitTimer"),
  );
  runInNewContext(
    `${readFileSync("site/daily.js", "utf8")}
    ${highlights}
    linkHighlights(root, "2026-12-01", "policy", links);
    presentDaily(root, "2026-12-01");`,
    {
      document,
      Node,
      NodeFilter,
      root,
      HIGHLIGHTS_HEADING: SECTIONS.highlights,
      COMING_UP_HEADING: COMING_UP.heading,
      entryHref: (_date: string, _page: string, id: string) => "#" + id,
      links: [
        { text: first, entry: "near" },
        { text: second, entry: "far" },
      ],
    },
  );

  expect(entries()).toEqual(before);
  expect(
    [...root.querySelectorAll(".headlines li a")].map((a) => [a.textContent, a.getAttribute("href")]),
  ).toEqual([
    [first, "#near"],
    [second, "#far"],
  ]);
  const fold = (id: string) =>
    [...root.querySelectorAll(`tr[data-entry="${id}"]`)].map(
      (row) => row.closest("details")?.querySelector("summary")?.textContent ?? "visible",
    );
  expect(fold("near")).toEqual(["visible", "1 already under Action required"]);
  expect(fold("far")).toEqual(["1 beyond 30 days", "visible"]);
  expect(root.querySelector("li[data-entry] details")?.textContent).toContain("Additional context.");
  expect(root.querySelector('tr[data-entry="far"]:last-child td.prose details')).not.toBeNull();
});
