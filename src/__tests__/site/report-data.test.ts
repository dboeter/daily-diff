import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { siteData } from "../../reports/site-data.ts";

const source = readFileSync("site/report-data.js", "utf8");

function client(data: unknown) {
  const sanitizeReport = vi.fn((html: string) => html);
  const reportText = vi.fn(async () => "fallback");
  const dayFile = vi.fn(async () => data);
  const render = runInNewContext(source + "\nreportHtml", {
    sanitizeReport,
    reportText,
    dayFile,
    isDailyView: () => true,
    fileOf: () => "ai-data",
    renderMarkdown: (s: string) => s,
  }) as (date: string, page: string) => Promise<string>;
  return { render: () => render("2026-12-10", "data-platforms"), sanitizeReport, reportText, dayFile };
}

describe("the daily report data contract", () => {
  it("preserves lists, table alignment, rich text, banners and entry order without fetching Markdown", async () => {
    const data = siteData(`# Data Platforms

> 🚨 Notice

## Highlights

- One
- Two

---

## Updates

### Product

| Title | Count |
| --- | ---: |
| [A](https://example.com) | 2 |
| B | 3 |`);
    expect(data.sections[1]?.blocks[1]).toMatchObject({
      kind: "table",
      columns: ["Title", "Count"],
      align: [null, "right"],
      rows: [
        ['<a href="https://example.com">A</a>', "2"],
        ["B", "3"],
      ],
    });
    const page = client(JSON.parse(JSON.stringify(data)));
    const html = await page.render();
    expect(page.dayFile).toHaveBeenCalledWith("2026-12-10", "ai-data.page.json");
    expect(page.reportText).not.toHaveBeenCalled();
    expect(page.sanitizeReport).toHaveBeenCalledWith(html);
    expect(html).toContain("🚨 Notice");
    expect(html).toContain("<ul><li>One</li><li>Two</li></ul>");
    expect(html).toContain("<h3>Product</h3><table>");
    expect(html).toContain('<td align="right">2</td>');
  });

  it.each([
    null,
    { version: 2 },
    { version: 1, title: "x", header: [], sections: [{ heading: "y", blocks: [{ kind: "unknown" }] }] },
  ])("falls back on missing or incompatible data %j", async (data) => {
    expect(await client(data).render()).toBe("fallback");
  });
});
