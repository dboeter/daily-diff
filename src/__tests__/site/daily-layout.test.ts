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

it("shows every Coming up date without a fold", () => {
  const root = document.createElement("article");
  const dates = Array.from({ length: 7 }, (_, i) => `2026-12-2${i}`);
  root.innerHTML = `<h2>${COMING_UP.heading}</h2><p>Deadlines and dates in the next 30 days.</p>
    <div class="table-wrap"><table class="stack"><thead><tr><th>Date</th><th>Item</th></tr></thead>
    <tbody>${dates.map((d) => `<tr><td>${d}</td><td>Item</td></tr>`).join("")}</tbody></table></div>`;
  runInNewContext(`${readFileSync("site/daily.js", "utf8")} presentDaily(root, "2026-12-20");`, {
    document,
    Node,
    root,
    HIGHLIGHTS_HEADING: SECTIONS.highlights,
    COMING_UP_HEADING: COMING_UP.heading,
  });
  expect([...root.querySelectorAll("tbody tr td:first-child")].map((td) => td.textContent)).toEqual(dates);
  expect(root.querySelectorAll("table")).toHaveLength(1);
  expect(root.querySelector("details")).toBeNull();
});

it("opens concise summaries by default, marks CSS-only signal badges, and supports filtering/reset", () => {
  const root = document.createElement("article");
  root.className = "md daily";
  const longSummary = "Detailed explanation sentence. ".repeat(15);
  root.innerHTML = `<h1>Data Platforms</h1>
    <h2>Databricks</h2>
    <div class="table-wrap"><table class="stack">
      <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead>
      <tbody>
        <tr data-entry="brk"><td class="date"><time datetime="2026-12-18">18 Dec</time></td><td class="title"><a href="https://example.com/1">⚠️ TLS 1.0 disabled</a></td><td class="prose">Confirm TLS 1.2+ before upgrading.</td></tr>
        <tr data-entry="ai"><td class="date"><time datetime="2026-12-18">18 Dec</time></td><td class="title"><a href="https://example.com/2">🤖 Genie Agents update</a></td><td class="prose">${longSummary}</td></tr>
      </tbody>
    </table></div>`;
  const titleTextBefore = root.querySelector('tr[data-entry="brk"] td.title')!.textContent;
  const ctx: {
    document: Document;
    Node: typeof Node;
    root: HTMLElement;
    HIGHLIGHTS_HEADING: string;
    COMING_UP_HEADING: string;
    resetDailyFilter?: (r: HTMLElement) => void;
  } = {
    document,
    Node,
    root,
    HIGHLIGHTS_HEADING: SECTIONS.highlights,
    COMING_UP_HEADING: COMING_UP.heading,
  };
  runInNewContext(`${readFileSync("site/daily.js", "utf8")} presentDaily(root, "2026-12-19");`, ctx);

  // CSS-only badges: no inline text nodes added to td.title.
  expect(root.querySelector('tr[data-entry="brk"] td.title')!.textContent).toBe(titleTextBefore);
  expect(root.querySelector('tr[data-entry="brk"] td.title')?.getAttribute("data-signals")).toBe("Breaking");
  expect(root.querySelector('tr[data-entry="ai"] td.title')?.getAttribute("data-signals")).toBe("AI");

  // Concise summary opens by default; long (>320 chars) starts collapsed.
  expect(root.querySelector<HTMLDetailsElement>('tr[data-entry="brk"] details.detail')?.open).toBe(true);
  expect(root.querySelector<HTMLDetailsElement>('tr[data-entry="ai"] details.detail')?.open).toBe(false);

  // Toolbar toggles summaries and filters rows without changing DOM text.
  const toolbar = root.querySelector(".daily-toolbar[data-ui]")!;
  expect(toolbar).not.toBeNull();
  (toolbar.querySelector('[data-dt-filter="breaking"]') as HTMLButtonElement).click();
  expect(root.querySelector('tr[data-entry="brk"]')?.classList.contains("filter-hidden")).toBe(false);
  expect(root.querySelector('tr[data-entry="ai"]')?.classList.contains("filter-hidden")).toBe(true);

  ctx.resetDailyFilter!(root);
  expect(root.querySelector('tr[data-entry="ai"]')?.classList.contains("filter-hidden")).toBe(false);

  // Compact toggle collapses open details.detail.
  (toolbar.querySelector(".dt-summaries") as HTMLButtonElement).click();
  expect(root.querySelector<HTMLDetailsElement>('tr[data-entry="brk"] details.detail')?.open).toBe(false);
});

it("clears active daily filters before jumping from addToc links in #rail and details.toc", () => {
  document.body.innerHTML = '<div id="rail"></div>';
  const root = document.createElement("article");
  root.className = "md daily";
  root.innerHTML = `<h1>Data Platforms</h1>
    <h2>Databricks</h2>
    <div class="table-wrap"><table class="stack">
      <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead>
      <tbody>
        <tr data-entry="brk"><td class="date"><time datetime="2026-12-18">18 Dec</time></td><td class="title"><a href="https://example.com/1">⚠️ TLS 1.0 disabled</a></td><td class="prose">Confirm TLS 1.2+.</td></tr>
      </tbody>
    </table></div>
    <h2>Snowflake</h2>
    <div class="table-wrap"><table class="stack">
      <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead>
      <tbody>
        <tr data-entry="sf"><td class="date"><time datetime="2026-12-18">18 Dec</time></td><td class="title"><a href="https://example.com/2">UUIDv7 support</a></td><td class="prose">Generally available.</td></tr>
      </tbody>
    </table></div>`;
  document.body.append(root);

  const html = readFileSync("site/index.html", "utf8");
  const addTocSource = html.slice(
    html.indexOf("function addToc(root)"),
    html.indexOf("window.addEventListener('scroll', () => tocSpy?.()"),
  );
  let scrolledTo: Element | null = null;
  Element.prototype.scrollIntoView = function () {};
  runInNewContext(
    `${readFileSync("site/daily.js", "utf8")}
    ${addTocSource}
    presentDaily(root, "2026-12-19");
    addToc(root);`,
    {
      document,
      Node,
      root,
      window,
      HIGHLIGHTS_HEADING: SECTIONS.highlights,
      COMING_UP_HEADING: COMING_UP.heading,
      reducedMotion: { matches: true },
      reveal: () => {},
      focusHeading: (h: Element) => {
        scrolledTo = h;
      },
      pinToc: () => {},
      tocSpy: null,
      tocPin: null,
    },
  );

  // Filter to Breaking so Snowflake section is hidden with .filter-hidden.
  (root.querySelector('[data-dt-filter="breaking"]') as HTMLButtonElement).click();
  const snowflakeHeading = [...root.querySelectorAll("h3")].find((h) => h.textContent === "Snowflake")!;
  expect(snowflakeHeading.classList.contains("filter-hidden")).toBe(true);

  // Clicking the Snowflake link in #rail resets the filter and scrolls to the heading.
  const railLink = [...document.querySelectorAll<HTMLAnchorElement>("#rail a")].find(
    (a) => a.textContent === "Snowflake",
  )!;
  railLink.click();
  expect(snowflakeHeading.classList.contains("filter-hidden")).toBe(false);
  expect(scrolledTo).toBe(snowflakeHeading);

  // Re-filter and verify mobile details.toc link also resets the filter.
  (root.querySelector('[data-dt-filter="breaking"]') as HTMLButtonElement).click();
  expect(snowflakeHeading.classList.contains("filter-hidden")).toBe(true);
  const tocLink = [...root.querySelectorAll<HTMLAnchorElement>("details.toc a")].find(
    (a) => a.textContent === "Snowflake",
  )!;
  tocLink.click();
  expect(snowflakeHeading.classList.contains("filter-hidden")).toBe(false);
});

it("includes Releases this week table rows in the Releases filter count and results", () => {
  const root = document.createElement("article");
  root.className = "md daily";
  root.innerHTML = `<h1>Data Platforms</h1>
    <h2>Databricks</h2>
    <div class="table-wrap"><table class="stack">
      <thead><tr><th>Date</th><th>Item</th><th>Summary</th></tr></thead>
      <tbody>
        <tr data-entry="vnd"><td class="date"><time datetime="2026-12-03">3 Dec</time></td><td class="title"><a href="https://example.com/vendor">External knowledge sources GA</a></td><td class="prose">Lineage support added.</td></tr>
      </tbody>
    </table></div>
    <h2>Open-source stack</h2>
    <h3>dbt Core</h3>
    <ul>
      <li data-entry="dbt"><strong>Release:</strong> <a href="https://example.com/dbt">v2.0.15</a> masks secrets in output.</li>
    </ul>
    <h2>Releases this week</h2>
    <div class="table-wrap"><table class="stack">
      <thead><tr><th>Date</th><th>Project</th><th>Version</th><th>Summary</th></tr></thead>
      <tbody>
        <tr data-entry="dlt"><td class="date"><time datetime="2026-12-02">2 Dec</time></td><td class="title"><a href="https://example.com/dlt">dlt</a></td><td><a href="https://example.com/dlt/v1.33.0">1.33.0</a></td><td class="prose">Follow-up SQL jobs run in a transaction.</td></tr>
      </tbody>
    </table></div>`;

  runInNewContext(`${readFileSync("site/daily.js", "utf8")} presentDaily(root, "2026-12-04");`, {
    document,
    Node,
    root,
    HIGHLIGHTS_HEADING: SECTIONS.highlights,
    COMING_UP_HEADING: COMING_UP.heading,
    reducedMotion: { matches: true },
    focusHeading: () => {},
  });

  const releasesBtn = root.querySelector<HTMLButtonElement>('[data-dt-filter="releases"]')!;
  expect(releasesBtn.textContent).toBe("Releases (2)");

  releasesBtn.click();
  expect(root.querySelector('li[data-entry="dbt"]')?.classList.contains("filter-hidden")).toBe(false);
  expect(root.querySelector('tr[data-entry="dlt"]')?.classList.contains("filter-hidden")).toBe(false);
  const releasesHeading = [...root.querySelectorAll("h3")].find(
    (h) => h.textContent === "Releases this week",
  )!;
  expect(releasesHeading.classList.contains("filter-hidden")).toBe(false);
  expect(root.querySelector('tr[data-entry="vnd"]')?.classList.contains("filter-hidden")).toBe(true);
});
