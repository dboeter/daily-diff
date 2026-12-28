// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { COMING_UP, DATA_REPORT, SECTIONS } from "../../core/strings.ts";

it("keeps every entry and links prose Highlights while folding repeats, later deadlines, and only long summaries", () => {
  // Start after decorateReport and markEntries, before linkHighlights and presentDaily.
  const root = document.createElement("article");
  root.className = "md daily";
  const table = (rows: string) => `<div class="table-wrap"><table class="stack">
    <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const longSummary = "Detailed explanation sentence. ".repeat(15);
  const row = (
    id: string,
    date: string,
    summary = "Move before the deadline.",
    mark = "",
  ) => `<tr data-entry="${id}">
    <td class="date"><time datetime="${date}">${date}</time></td>
    <td class="title">${mark}<a href="/${id}">The ${id} service retires</a></td>
    <td class="prose">${summary}</td></tr>`;
  const first = "The first service retires.";
  const second = "The second follows.";
  // 316-char summary (325 chars with "Release: " label) must stay inline without Details.
  const borderlineSummary = "First sentence of release. " + "Word ".repeat(56) + "end.";
  root.innerHTML = `<h2>Highlights</h2><p>${first} ${second}</p>
    <h2>Action required</h2>${table(row("soon", "2026-12-05", longSummary) + row("near", "2026-12-31", longSummary) + row("far", "2027-01-01") + row("new", "2027-03-15", longSummary, "🆕 "))}
    <h2>Platforms</h2>${table(row("near", "2026-12-01") + row("far", "2026-12-01") + row("long", "2026-12-01", longSummary))}
    <h3>Project</h3><ul>
      <li data-entry="short-rel"><strong>Release:</strong> <a href="/short">v1</a> fixes retries.</li>
      <li data-entry="borderline-rel"><strong>Release:</strong> <a href="/border">v1.5</a> ${borderlineSummary}</li>
      <li data-entry="long-rel"><strong>Release:</strong> <a href="/long">v2</a> fixes retries. ${"Additional context. ".repeat(20)}</li>
    </ul>`;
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
    presentDaily(root, "2026-12-01", "2026-12-01");`,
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
      (r) => r.closest("details")?.querySelector("summary")?.textContent ?? "visible",
    );
  expect(fold("near")).toEqual(["visible", "1 already under Action required"]);
  expect(fold("far")).toEqual(["1 beyond 30 days", "visible"]);
  // A row the page shows for the first time stands in sight, whatever its date.
  expect(fold("new")).toEqual(["visible"]);
  expect(root.querySelector('.act-now tr[data-entry="new"] details')).toBeNull();
  // Imminent Action required rows (<=7 days) stay inline; farther ones fold compactly behind Details.
  expect(root.querySelector('.act-now tr[data-entry="soon"] details')).toBeNull();
  expect(root.querySelector<HTMLDetailsElement>('.act-now tr[data-entry="near"] details')?.open).toBe(false);
  // Concise and <=320-char summaries (excluding Release: label) stay inline at one uniform style.
  expect(root.querySelector('li[data-entry="short-rel"] details')).toBeNull();
  expect(root.querySelector('li[data-entry="short-rel"] .headline')).toBeNull();
  expect(root.querySelector('li[data-entry="borderline-rel"] details')).toBeNull();
  const platformFar = [...root.querySelectorAll('tr[data-entry="far"]')].find(
    (tr) => !tr.closest(".act-now"),
  );
  expect(platformFar?.querySelector("td.prose details")).toBeNull();
  // Long summaries (>320 chars) fold behind a collapsed Details toggle.
  expect(root.querySelector<HTMLDetailsElement>('li[data-entry="long-rel"] details')?.open).toBe(false);
  expect(root.querySelector<HTMLDetailsElement>('tr[data-entry="long"] td.prose details')?.open).toBe(false);
});

// Three critical Kafka advisories of 23 December 2026 showed no step until a reader opened Details.
it("keeps what to do about an advisory in sight and folds the rest of a long one", () => {
  const root = document.createElement("article");
  const step = "Update kafka-clients to 4.2.2 (affected: <code>&gt;= 3.3.0, &lt; 4.2.2</code>).";
  const row = (id: string, rest: string) => `<tr data-entry="${id}"><td class="date">2026-12-23</td>
    <td class="title">🔓 <a href="/${id}">Kafka readers allow excessive preallocation</a> (CVE-2026-1)</td>
    <td>Critical</td><td class="prose">${step} ${rest}</td></tr>`;
  root.innerHTML = `<h2>${DATA_REPORT.advisoryHeading}</h2><div class="table-wrap"><table class="stack">
    <thead><tr><th>Date</th><th>Item</th><th>Severity</th><th>What to do</th></tr></thead>
    <tbody>${row("long", "The count is checked against the bytes left. ".repeat(9))}${row("short", "The count is unchecked.")}</tbody></table></div>`;
  runInNewContext(
    `${readFileSync("site/daily.js", "utf8")} presentDaily(root, "2026-12-28", "2026-12-28");`,
    {
      document,
      Node,
      root,
      HIGHLIGHTS_HEADING: SECTIONS.highlights,
      COMING_UP_HEADING: COMING_UP.heading,
    },
  );
  const inSight = (id: string) => {
    const prose = root.querySelector(`tr[data-entry="${id}"] td.prose`)!.cloneNode(true) as Element;
    prose.querySelector("details")?.remove();
    return prose.textContent.trim();
  };
  expect(inSight("long")).toBe("Update kafka-clients to 4.2.2 (affected: >= 3.3.0, < 4.2.2).");
  expect(root.querySelector('tr[data-entry="long"] details')?.textContent).toContain("The count is checked");
  expect(inSight("short")).toContain("The count is unchecked.");
  // Never a headline over the advisory's own title.
  expect(root.querySelector("tr.lead")).toBeNull();
});

it("shows every Coming up date without a fold and marks urgency without countdown labels", () => {
  const root = document.createElement("article");
  const dates = ["2026-12-19", "2026-12-21", "2026-12-22", "2027-01-01"];
  root.innerHTML = `<h2>${COMING_UP.heading}</h2><p>Deadlines and dates in the next 30 days.</p>
    <div class="table-wrap"><table class="stack"><thead><tr><th>Date</th><th>Item</th></tr></thead>
    <tbody>${dates.map((d) => `<tr><td class="date"><time datetime="${d}">${d}</time></td><td class="title">Item</td></tr>`).join("")}</tbody></table></div>`;
  runInNewContext(
    `${readFileSync("site/daily.js", "utf8")} presentDaily(root, "2026-12-20", "2026-12-21");`,
    {
      document,
      Node,
      root,
      HIGHLIGHTS_HEADING: SECTIONS.highlights,
      COMING_UP_HEADING: COMING_UP.heading,
    },
  );
  expect(root.querySelector("[data-countdown]")).toBeNull();
  expect([...root.querySelectorAll("tbody tr")].map((tr) => tr.getAttribute("data-urgency"))).toEqual([
    "past",
    "soon",
    "soon",
    "upcoming",
  ]);
  expect(root.querySelector("details")).toBeNull();
});
