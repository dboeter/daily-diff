// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const html = readFileSync("site/index.html", "utf8");
const helperSlice = html.slice(
  html.indexOf("const SAFE_INTERNAL_ROUTE"),
  html.indexOf("/**\n * The day's page:"),
);

function makeCtx() {
  const escapeHtml = (s: string) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
    );
  const ctx: {
    document: Document;
    LABELS: Record<string, string>;
    COMING_UP_HEADING: string;
    escapeHtml: typeof escapeHtml;
    enrichEditionBody?: (
      bodyHtml: string,
      links: Record<string, { coverage: string; page: string }[]>,
      stripComingUp?: boolean,
    ) => string;
    renderComingUpAside?: (
      ups: { date: string; title: string; link: string; page: string }[],
      date: string,
      when: (c: { date: string }) => string,
      link: (url: string, text: string) => string,
      todayIso?: string,
    ) => string;
  } = {
    document,
    LABELS: { "data-platforms": "Data Platforms", policy: "Data & AI Policy" },
    COMING_UP_HEADING: "Coming up",
    escapeHtml,
  };
  runInNewContext(helperSlice, ctx);
  return ctx;
}

describe("Overview helpers", () => {
  it("appends subtle page links and strips the redundant Coming up section when the rail renders", () => {
    const ctx = makeCtx();
    const body =
      '<h2>Data</h2><p>Read <a href="https://example.com/mcp">MCP tools</a>.</p>' +
      '<h2>Coming up</h2><p><strong>22 Dec:</strong> <a href="https://example.com/nis2">NIS2</a>.</p>';
    const out = ctx.enrichEditionBody!(
      body,
      {
        "https://example.com/mcp": [{ coverage: "#2026-12-20/data-platforms/e123", page: "data-platforms" }],
        "https://example.com/nis2": [{ coverage: "#2026-12-20/policy/e456", page: "policy" }],
      },
      true,
    );
    const host = document.createElement("div");
    host.innerHTML = out;
    const links = [...host.querySelectorAll(".ed-links a")];
    expect(links).toHaveLength(1);
    expect(links[0]?.textContent).toBe("In Data Platforms →");
    expect(links[0]?.getAttribute("href")).toBe("#2026-12-20/data-platforms/e123");
    expect(host.textContent).not.toContain("Coming up");
    expect(host.textContent).not.toContain("NIS2");
  });

  it("buckets Coming up relative to today, puts past and unparseable dates out of Next 7 days, and labels the toggle accurately", () => {
    const ctx = makeCtx();
    const ups = [
      { date: "2026-12-19", title: "Passed item", link: "https://example.com/past", page: "policy" },
      { date: "2026-12-21", title: "Today item", link: "https://example.com/today", page: "policy" },
      { date: "2026-12-22", title: "Tomorrow item", link: "https://example.com/tmrw", page: "policy" },
      { date: "Q1 2027", title: "Unparseable date", link: "https://example.com/tbd", page: "policy" },
      ...Array.from({ length: 6 }, (_, i) => ({
        date: `2027-01-0${i + 1}`,
        title: `Later item ${i + 1}`,
        link: `https://example.com/later-${i + 1}`,
        page: "data-platforms",
      })),
    ];
    const aside = ctx.renderComingUpAside!(
      ups,
      "2026-12-20",
      (c) => `<time datetime="${c.date}">${c.date}</time>`,
      (url, text) => `<a href="${url}">${text}</a>`,
      "2026-12-21",
    );
    const host = document.createElement("div");
    host.innerHTML = aside;
    const nearItems = [...host.querySelectorAll(".ov-up-bucket.is-near .item-title")].map(
      (el) => el.textContent,
    );
    expect(nearItems).toEqual(["Today item", "Tomorrow item"]);
    expect(host.querySelector(".ov-rel")).toBeNull();
    expect(host.querySelectorAll(".ov-later-extra[hidden]")).toHaveLength(2);
    const btn = host.querySelector("[data-ov-later-toggle]");
    expect(btn?.textContent).toBe("Show 2 more dates");
    expect(btn?.getAttribute("aria-expanded")).toBe("false");
    expect(btn?.getAttribute("aria-controls")).toBe("comingUpLater");
    expect(host.textContent).toContain("Passed");
  });
});

describe("the security banner on the Overview", () => {
  const DATE = "2027-01-02";
  const line = { title: "Chat data leaked", url: "https://a.example/leak", source: "a.example", date: DATE };
  const headline = "<h1>A model is out</h1>";
  const quote = '<blockquote><p>🚨 <a href="https://a.example/leak">Chat data leaked</a></p></blockquote>';

  /** The Overview of a day with this edition as HTML (null: none) and a banner line in `highlights.json`. */
  async function overviewOf(edition: string | null): Promise<Element[]> {
    const { escapeHtml } = makeCtx();
    const source = html.slice(
      html.indexOf("/** The edition as `{ title, body, banner }`"),
      html.indexOf("/**\n * The section of a report a highlight is about"),
    );
    const render = runInNewContext(`${source}\nrenderOverview`, {
      document,
      escapeHtml,
      BANNER_MARKER: "🚨",
      BANNER_KEY: "banner",
      HIGHLIGHT_ENTRIES: "highlight-entries.json",
      TALKED_ABOUT_HEADING: "Also talked about",
      COMING_UP_HEADING: "Coming up",
      LABELS: {},
      SIDEBAR_GROUPS: [],
      WEEKLY: [],
      DATES: [{ date: DATE, daily: edition !== null, reports: [], files: {} }],
      dayLabel: () => "Sat 2 Jan 2027",
      dayFile: async (_date: string, name: string) =>
        name === "highlights.json" ? { banner: [line] } : null,
      editionHtml: async () => edition,
    }) as (date: string) => Promise<{ html: string }>;
    const host = document.createElement("div");
    host.innerHTML = (await render(DATE)).html;
    return [...host.children];
  }

  it.each([
    ["an edition that carries it", `${headline}${quote}<p>Lead.</p>`],
    ["an edition without it", `${headline}<p>Lead.</p>`],
    ["no edition", null],
  ])("comes once, before the header, on a day with %s", async (_day, edition) => {
    const [first, second, ...rest] = await overviewOf(edition);
    expect(first?.className).toBe("ov-banner");
    expect(first?.textContent).toContain("Chat data leaked");
    expect(second?.className).toMatch(/^ov-head/);
    expect([second, ...rest].some((el) => el?.textContent?.includes("Chat data leaked"))).toBe(false);
  });
});
