// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import type { OverviewData } from "../../reports/overview-data.ts";

function loadOverviewModule() {
  const source = readFileSync("site/overview.js", "utf8");
  const ctx: {
    document: Document;
    renderStructuredOverview?: (arg: Record<string, unknown>) => string;
    bindOverviewInteractions?: (
      container: HTMLElement,
      overview: OverviewData,
      date: string,
      opts?: Record<string, unknown>,
    ) => void;
  } = { document };
  runInNewContext(source, ctx);
  return {
    renderStructuredOverview: ctx.renderStructuredOverview!,
    bindOverviewInteractions: ctx.bindOverviewInteractions!,
  };
}

const LABELS: Record<string, string> = {
  "data-platforms": "Data Platforms",
  "data-stack": "Data Stack",
  "ai-agents": "AI Agents",
  "ai-models": "AI Models & Labs",
  policy: "Data & AI Policy",
  weekly: "Weekly Diff",
  trends: "Trends",
};

function makeSampleOverview(): OverviewData {
  const items: OverviewData["items"] = [
    {
      id: "data-platforms:e1a",
      page: "data-platforms",
      domain: "data",
      section: "Action required",
      subsection: "",
      kind: "action",
      title: "Databricks Runtime 20 TLS changes",
      summary: "Confirm TLS 1.2+ before upgrading.",
      url: "https://learn.microsoft.com/databricks/tls",
      coverage: "#2026-12-19/data-platforms/e1a",
      source: "Azure Databricks",
      date: "2026-12-14",
      due: "2026-12-22",
      flags: { breaking: true, urgent: true, highlight: true },
    },
    {
      id: "ai-agents:e2b",
      page: "ai-agents",
      domain: "ai",
      section: "Coding agents",
      subsection: "Claude Code",
      kind: "release",
      title: "v2.1.353",
      summary: "Fixes macOS sandbox regression.",
      url: "https://github.com/anthropics/claude-code/releases/tag/v2.1.353",
      coverage: "#2026-12-19/ai-agents/e2b",
      source: "Claude Code",
      date: "2026-12-19",
      flags: { highlight: true },
    },
    {
      id: "ai-models:e3c",
      page: "ai-models",
      domain: "ai",
      section: "Lab announcements",
      subsection: "",
      kind: "lab",
      title: "GPT-Live-1.2",
      summary: "Full-duplex video in ChatGPT and API.",
      url: "https://openai.com/index/gpt-live",
      coverage: "#2026-12-19/ai-models/e3c",
      source: "OpenAI",
      date: "2026-12-19",
      flags: { highlight: true },
    },
    {
      id: "policy:e4d",
      page: "policy",
      domain: "policy",
      section: "EU",
      subsection: "",
      kind: "policy",
      title: "LED second report",
      summary: "Commission report on EU 2016/680.",
      url: "https://eur-lex.europa.eu/led",
      coverage: "#2026-12-19/policy/e4d",
      source: "EUR-Lex",
      date: "2026-12-16",
      stage: "Commission communication",
      flags: {},
    },
    {
      id: "ai-agents:e5e",
      page: "ai-agents",
      domain: "ai",
      section: "Spotted",
      subsection: "",
      kind: "spotted",
      title: "Security issue in MCP server",
      summary: "Unconfirmed report on prompt injection.",
      url: "https://example.com/sec",
      coverage: "#2026-12-19/ai-agents/e5e",
      source: "Hacker News",
      date: "2026-12-19",
      flags: { security: true, unconfirmed: true, urgent: true },
    },
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `data-stack:ex${i}`,
      page: "data-stack" as const,
      domain: "data" as const,
      section: "Releases",
      subsection: "DuckDB",
      kind: "release" as const,
      title: `DuckDB patch ${i + 1}`,
      summary: `Patch summary ${i + 1}.`,
      url: `https://github.com/duckdb/duckdb/releases/tag/v${i + 1}`,
      coverage: `#2026-12-19/data-stack/ex${i}`,
      source: "DuckDB",
      date: "2026-12-19",
      flags: {},
    })),
  ];

  return {
    version: 1,
    date: "2026-12-19",
    pages: [
      {
        id: "data-platforms",
        file: "data-platforms",
        label: "Data Platforms",
        domain: "data",
        itemCount: 1,
        urgentCount: 1,
        quietCount: 4,
        highlights: [{ text: "Confirm TLS 1.2+ before Runtime 20.", entry: "e1a", gone: false }],
      },
      {
        id: "data-stack",
        file: "data-stack",
        label: "Data Stack",
        domain: "data",
        itemCount: 6,
        urgentCount: 0,
        quietCount: 0,
        highlights: [{ text: "DuckDB retires legacy mode.", entry: "ex0", gone: true }],
      },
      {
        id: "ai-agents",
        file: "ai-agents",
        label: "AI Agents",
        domain: "ai",
        itemCount: 2,
        urgentCount: 1,
        quietCount: 5,
        highlights: [{ text: "Claude Code fixes macOS sandbox.", entry: "e2b", gone: false }],
      },
      {
        id: "policy",
        file: "policy",
        label: "Data & AI Policy",
        domain: "policy",
        itemCount: 1,
        urgentCount: 0,
        quietCount: 0,
        highlights: [],
      },
    ],
    banner: [
      {
        id: "hn:1",
        title: "Vendor breach disclosed",
        url: "https://vendor.example/breach",
        source: "vendor.example",
        date: "2026-12-18",
      },
    ],
    items,
    comingUp: [
      {
        date: "2026-12-21",
        title: "EHDS deadline",
        link: "https://ec.europa.eu/ehds",
        source: "Have your say",
        page: "policy",
        daysAway: 2,
      },
      ...Array.from({ length: 7 }, (_, i) => ({
        date: `2027-01-${String(10 + i).padStart(2, "0")}`,
        title: `Later deadline ${i + 1}`,
        link: `https://example.com/later-${i + 1}`,
        source: "Databricks",
        page: "data-platforms",
        daysAway: 22 + i,
      })),
    ],
    talkedAbout: [
      {
        source: "hn",
        title: "General thread",
        url: "https://news.ycombinator.com/item?id=1",
        discussionUrl: "https://news.ycombinator.com/item?id=1",
        topic: "other",
        counts: "120 points, 40 comments",
      },
      {
        source: "lobsters",
        title: "EU AI licensing debate",
        url: "https://example.com/ai-law",
        discussionUrl: "https://lobste.rs/s/abc",
        topic: "policy",
        counts: "45 points, 12 comments",
        also: [{ label: "Hacker News", url: "https://news.ycombinator.com/item?id=2" }],
      },
    ],
    editionLinks: {
      "https://openai.com/index/gpt-live": [
        { coverage: "#2026-12-19/ai-models/e3c", page: "ai-models", title: "GPT-Live-1.2", urgent: false },
      ],
      "https://learn.microsoft.com/databricks/tls": [
        {
          coverage: "#2026-12-19/data-platforms/e1a",
          page: "data-platforms",
          title: "TLS changes",
          urgent: true,
        },
      ],
    },
  };
}

function renderToDom(over?: Partial<Record<string, unknown>>) {
  const { renderStructuredOverview, bindOverviewInteractions } = loadOverviewModule();
  const overview = makeSampleOverview();
  const entry = {
    date: "2026-12-19",
    daily: true,
    reports: ["data-platforms", "data-stack", "ai-agents", "policy"],
    files: {
      "data-platforms": "data-platforms",
      "data-stack": "data-stack",
      "ai-agents": "ai-agents",
      policy: "policy",
    },
  };
  const html = renderStructuredOverview({
    date: "2026-12-19",
    entry,
    overview,
    edition: {
      title: "GPT-Live-1.2 ships",
      hasBanner: false,
      body: `<p>OpenAI announced <a href="https://openai.com/index/gpt-live">GPT-Live-1.2</a> today.</p>
        <h2>Needs attention</h2>
        <p><a href="https://learn.microsoft.com/databricks/tls">Databricks Runtime 20</a> disables TLS 1.0 (<a href="https://learn.microsoft.com/databricks/tls">details</a>).</p>
        <h2>Coming up</h2>
        <p><strong>21 December:</strong> <a href="https://learn.microsoft.com/databricks/tls">Should not get edition chips</a>.</p>`,
    },
    labels: LABELS,
    pageKey: (d: string, id: string | null) => (id ? `${d}/${id}` : d),
    entryHref: (d: string, id: string, e?: string | null) => `#${d}/${id}${e ? `/${e}` : ""}`,
    splitSign: (t: string) => ({ gone: false, text: t }),
    ...over,
  });
  const container = document.createElement("div");
  container.className = "overview";
  container.innerHTML = html;
  bindOverviewInteractions(container, overview, "2026-12-19", { labels: LABELS });
  return { container, overview };
}

describe("site/overview.js", () => {
  it("enriches Morning Briefing paragraphs with deduplicated internal links and skips Coming up", () => {
    const { container } = renderToDom();
    const briefing = container.querySelector(".ov-briefing")!;
    const chipBars = [...briefing.querySelectorAll(".ed-links[data-ui]")];
    expect(chipBars).toHaveLength(2);
    expect(chipBars[0]!.textContent).toContain("In AI Models & Labs →");
    expect(chipBars[0]!.querySelector("a")?.getAttribute("href")).toBe("#2026-12-19/ai-models/e3c");
    // Deduplicated repeated link in the same paragraph:
    expect(chipBars[1]!.querySelectorAll("a")).toHaveLength(1);
    expect(chipBars[1]!.querySelector("a")?.classList.contains("is-urgent")).toBe(true);
    // Coming up section has no .ed-links after it:
    const comingUpP = briefing.querySelectorAll("p")[2]!;
    expect(comingUpP.nextElementSibling).toBeNull();
  });

  it("renders Security Banner, Needs Attention strip, Domain Snapshot, and right rail on both edition and non-edition days", () => {
    for (const edition of [undefined, null]) {
      const { container } = renderToDom(edition === null ? { edition: null } : {});
      expect(container.querySelector(".ov-banner")?.textContent).toContain("Vendor breach disclosed");
      expect(container.querySelectorAll(".ov-att-row")).toHaveLength(2);
      expect(container.querySelector(".ov-domains")?.textContent).toContain("Data Platforms");
      expect(container.querySelector(".ov-page-card.is-quiet")?.textContent).toContain("Quiet today");
      expect(container.querySelector(".ov-page-card li.gone")?.textContent).toContain("DuckDB retires");
      expect(container.querySelector(".ov-rail .ov-up-bucket.is-near")?.textContent).toContain("In 2 days");
      // 7 later dates -> 5 visible + 2 hidden behind toggle
      expect(container.querySelectorAll(".ov-later-extra[hidden]")).toHaveLength(2);
      // Policy items sorted first in Also talked about
      const talkedItems = [...container.querySelectorAll(".ov-talk .items > li")];
      expect(talkedItems[0]!.textContent).toContain("Policy");
      expect(talkedItems[0]!.textContent).toContain("EU AI licensing debate");
    }
  });

  it("filters Explore Today's Updates by chip, urgent jump, keyword search, and show-all toggle", () => {
    const { container } = renderToDom();
    // 11 items total -> top 8 shown initially
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(8);

    // Click "See all 2 urgent items" in Needs Attention Today
    (container.querySelector("[data-ov-urgent-all]") as HTMLButtonElement).click();
    expect(container.querySelector('[data-ov-filter="urgent"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(2);

    // Filter by Policy
    (container.querySelector('[data-ov-filter="policy"]') as HTMLButtonElement).click();
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(1);
    expect(container.querySelector("[data-ov-feed]")?.textContent).toContain("LED second report");

    // Reset to All and search by keyword
    (container.querySelector('[data-ov-filter="all"]') as HTMLButtonElement).click();
    const input = container.querySelector("[data-ov-query]") as HTMLInputElement;
    input.value = "claude";
    input.dispatchEvent(new Event("input"));
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(1);
    expect(container.querySelector("[data-ov-feed]")?.textContent).toContain("v2.1.353");

    // Clear query and expand all 11
    (container.querySelector("[data-ov-clear]") as HTMLButtonElement).click();
    (container.querySelector("[data-ov-expand]") as HTMLButtonElement).click();
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(11);

    // Toggle Coming up later dates
    (container.querySelector("[data-ov-later-toggle]") as HTMLButtonElement).click();
    expect(container.querySelectorAll(".ov-later-extra[hidden]")).toHaveLength(0);
  });

  it("escapes untrusted text and strips unsafe URLs", () => {
    const overview = makeSampleOverview();
    overview.banner = [
      {
        title: "<img src=x onerror=alert(1)>",
        url: "javascript:alert(1)",
        source: "bad",
        date: "2026-12-19",
      },
    ];
    overview.items[0]!.title = '<script>alert("xss")</script>';
    overview.items[0]!.url = "javascript:alert(2)";
    overview.items[0]!.coverage = "javascript:alert(3)";
    const { container } = renderToDom({ overview });
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.innerHTML).not.toContain("javascript:");
    expect(container.textContent).toContain('<script>alert("xss")</script>');
  });

  it("hoists Security Banner above Needs Attention Today when edition.hasBanner is true and strips duplicate from briefing", () => {
    const { container } = renderToDom({
      edition: {
        title: "Security incident edition",
        hasBanner: true,
        body: `<blockquote class="ov-banner"><p>🚨 <a href="https://vendor.example/breach">Vendor breach disclosed</a> · vendor.example · 2026-12-18</p></blockquote>
          <p>Briefing paragraph.</p>`,
      },
    });
    const head = container.querySelector(".ov-head")!;
    const children = [...head.children];
    const bannerIdx = children.findIndex((el) => el.classList.contains("ov-banner"));
    const urgentIdx = children.findIndex((el) => el.classList.contains("ov-urgent"));
    expect(bannerIdx).toBeGreaterThan(-1);
    expect(urgentIdx).toBeGreaterThan(bannerIdx);
    expect(container.querySelectorAll(".ov-banner")).toHaveLength(1);
    expect(container.querySelector(".ov-briefing .ov-banner")).toBeNull();
  });

  it("deduplicates multiple editionLinks targeting the same page in one paragraph and deduplicates identical source/section metadata", () => {
    const overview = makeSampleOverview();
    overview.editionLinks["https://bq.example/notes"] = [
      { coverage: "#2026-12-19/data-platforms/ea1", page: "data-platforms", title: "Note 1", urgent: false },
      { coverage: "#2026-12-19/data-platforms/ea2", page: "data-platforms", title: "Note 2", urgent: true },
      { coverage: "#2026-12-19/data-platforms/ea3", page: "data-platforms", title: "Note 3", urgent: false },
    ];
    overview.items[0]!.source = "Databricks";
    overview.items[0]!.section = "Databricks";
    overview.items[0]!.subsection = "";
    const { container } = renderToDom({
      overview,
      edition: {
        title: "Notes",
        hasBanner: false,
        body: `<p>See <a href="https://bq.example/notes">BigQuery release notes</a>.</p>`,
      },
    });
    const chips = [...container.querySelectorAll(".ov-briefing .ed-links a")];
    expect(chips).toHaveLength(1);
    expect(chips[0]!.getAttribute("href")).toBe("#2026-12-19/data-platforms/ea2");
    expect(chips[0]!.classList.contains("is-urgent")).toBe(true);

    const firstMeta = container.querySelector('.ov-item[data-ov-id="data-platforms:e1a"] .ov-item-meta')!;
    expect([...firstMeta.querySelectorAll("span")].map((s) => s.textContent)).toEqual(["Databricks"]);
  });

  it("labels unconfirmed security stories in Needs Attention Today and ranks confirmed security first", () => {
    const overview = makeSampleOverview();
    overview.items.push({
      id: "data-stack:sec-confirmed",
      page: "data-stack",
      domain: "data",
      section: "Spotted",
      subsection: "",
      kind: "spotted",
      title: "Confirmed database breach",
      summary: "Confirmed by the vendor.",
      url: "https://example.com/breach",
      coverage: "#2026-12-19/data-stack/esec",
      source: "Vendor blog",
      date: "2026-12-19",
      flags: { security: true, urgent: true },
    });
    const { container } = renderToDom({ overview });
    const rows = [...container.querySelectorAll(".ov-urgent .ov-att-row")];
    expect(rows[0]!.querySelector(".ov-pill-alert")?.textContent).toBe("Security");
    expect(rows[0]!.textContent).toContain("Confirmed database breach");
    expect(rows[1]!.querySelector(".ov-pill-alert")?.textContent).toBe("Security (unconfirmed)");
    expect(rows[1]!.textContent).toContain("Security issue in MCP server");
  });

  it("clears the Explore keyword filter when clicking See all urgent items", () => {
    const { container } = renderToDom();
    const input = container.querySelector("[data-ov-query]") as HTMLInputElement;
    const clearBtn = container.querySelector("[data-ov-clear]") as HTMLButtonElement;
    input.value = "claude";
    input.dispatchEvent(new Event("input"));
    expect(clearBtn.hidden).toBe(false);
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(1);

    (container.querySelector("[data-ov-urgent-all]") as HTMLButtonElement).click();
    expect(input.value).toBe("");
    expect(clearBtn.hidden).toBe(true);
    expect(container.querySelector('[data-ov-filter="urgent"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(container.querySelectorAll("[data-ov-feed] .ov-item")).toHaveLength(2);
  });
});
