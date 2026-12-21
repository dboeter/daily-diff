import { describe, expect, it } from "vitest";
import { buildOverviewData } from "../../reports/overview-data.ts";

describe("buildOverviewData", () => {
  it("counts only new items, requires designated security markers, and bounds deadline urgency", () => {
    const dataPlatformsMd = [
      "# Data Platforms 2026-12-20",
      "",
      "## Highlights",
      "",
      "- Highlight bullet that should not count as an item.",
      "",
      "## Action required",
      "",
      "| Date | Platform | Item | What to do |",
      "| :--- | :--- | :--- | :--- |",
      "| 2025-01-15 | Azure Databricks | [Expired change](https://example.com/expired) | Past date must not count. |",
      "| 2026-12-24 | Azure Databricks | [Soon change](https://example.com/soon) | Migrate soon. |",
      "| 2027-01-15 | Azure Databricks | [Far change](https://example.com/far) | Migrate later. |",
      "",
      "## Databricks",
      "",
      "| Date | Item | Summary |",
      "| :--- | :--- | :--- |",
      "| 2026-12-20 | [Normal feature](https://example.com/normal) | Summary mentions 🔓 lock emoji in prose. |",
      "",
      "### MLflow",
      "",
      "- **News:** [MLflow post](https://example.com/mlflow) explains tracing.",
      "",
      "## EU data law",
      "",
      "- [DPA notice](https://example.com/dpa) — Data & AI Policy",
      "",
      "**Quiet projects:** [Spark](https://example.com/spark).",
    ].join("\n");

    const aiModelsMd = [
      "# AI Models & Labs 2026-12-20",
      "",
      "## Spotted",
      "",
      "| Story | Source | Discussion | Summary |",
      "| :--- | :--- | :--- | :--- |",
      "| 🔓 [Confirmed breach](https://example.com/breach) | HN | [100 pts](https://news.ycombinator.com/item?id=1) | Vendor confirmed leak. |",
      "| 🔓 [Unconfirmed claim](https://example.com/rumor) | HN | [50 pts](https://news.ycombinator.com/item?id=2) | *Not confirmed by the vendor, a researcher or the press.* |",
      "",
      "## Stealth models on OpenRouter",
      "",
      "| Listed | Model | Expires | Status |",
      "| :--- | :--- | :--- | :--- |",
      "| 2026-12-19 | [Fresh Alpha](https://openrouter.ai/stealth/fresh-alpha) `stealth/fresh-alpha` | — | 🆕 new |",
      "| 2026-12-04 | [Tinsel Alpha](https://openrouter.ai/stealth/tinsel-alpha) `stealth/tinsel-alpha` | — | live |",
      "| 2026-12-01 | [Old Beta](https://openrouter.ai/stealth/old-beta) `stealth/old-beta` | 2026-12-21 | ⏳ expires in 1d |",
    ].join("\n");

    const policyMd = [
      "# Data & AI Policy 2026-12-20",
      "",
      "## Netherlands",
      "",
      "| Date | Item | Source | Summary |",
      "| :--- | :--- | :--- | :--- |",
      "| 2026-12-18 | [DPA notice](https://example.com/dpa) | AP | Notice text. |",
      "",
      "## Coming up",
      "",
      "| Date | Item | Source |",
      "| :--- | :--- | :--- |",
      "| 2026-12-21 | [EHDS deadline](https://example.com/ehds) | EU |",
    ].join("\n");

    const result = buildOverviewData({
      date: "2026-12-20",
      reports: [
        { file: "data-platforms", markdown: dataPlatformsMd },
        { file: "ai-models", markdown: aiModelsMd },
        { file: "policy", markdown: policyMd },
        { file: "weekly", markdown: "# Weekly Diff\n\nArticle.\n" },
      ],
      comingUp: [
        // Policy deadline within 2 days -> counts.
        {
          date: "2026-12-21",
          title: "EHDS deadline",
          link: "https://example.com/ehds",
          source: "EU",
          page: "policy",
        },
        // Policy consultation 5 days out -> outside 2-day window, does not light dot.
        {
          date: "2026-12-25",
          title: "Later consultation",
          link: "https://example.com/later-policy",
          source: "EU",
          page: "policy",
        },
        // Stealth-model expiry on ai-models -> ignored for urgency.
        {
          date: "2026-12-21",
          title: "Stealth model expires",
          link: "https://example.com/stealth",
          source: "OpenRouter",
          page: "ai-models",
        },
      ],
    });

    expect(result.version).toBe(1);
    expect(result.date).toBe("2026-12-20");
    // data-platforms: 2 new items (Action required + EU data law excluded); 0 security (prose emoji ignored); 1 deadline (only 2026-12-24).
    // ai-models: 3 items (2 Spotted + the 🆕 stealth row; live and expiring stealth rows are carried); 1 confirmed security (unconfirmed excluded); 0 deadlines (stealth expiry ignored).
    // policy: 1 item; 0 security; 1 deadline (only 2026-12-21 within 2 days).
    expect(result.pages).toEqual([
      { id: "data-platforms", itemCount: 2, securityCount: 0, deadlines: ["2026-12-24"] },
      { id: "ai-models", itemCount: 3, securityCount: 1, deadlines: [] },
      { id: "policy", itemCount: 1, securityCount: 0, deadlines: ["2026-12-21"] },
    ]);
  });

  it("prefers rendered daily.json stories and degrades ambiguous multi-entry URLs to the page root", () => {
    const dataPlatformsMd = [
      "# Data Platforms 2026-12-17",
      "",
      "## BigQuery",
      "",
      "| Date | Item | Summary |",
      "| :--- | :--- | :--- |",
      "| 2026-12-17 | [First note](https://cloud.google.com/bq#day) | First update. |",
      "| 2026-12-17 | [Second note](https://cloud.google.com/bq#day) | Second update. |",
    ].join("\n");

    const result = buildOverviewData({
      date: "2026-12-17",
      reports: [{ file: "ai-data", markdown: dataPlatformsMd }],
      daily: {
        entries: [
          {
            page: "ai-data",
            url: "https://cloud.google.com/bq#shared",
            coverage: "#2026-12-17/ai-data/eunrendered",
            rendered: false,
          },
          {
            page: "ai-data",
            url: "https://cloud.google.com/bq#shared",
            coverage: "#2026-12-17/ai-data/erendered",
            rendered: true,
          },
        ],
      },
    });

    // Rendered story wins over unrendered story sharing the same URL.
    expect(result.editionLinks["https://cloud.google.com/bq#shared"]).toEqual([
      { coverage: "#2026-12-17/data-platforms/erendered", page: "data-platforms" },
    ]);
    // Ambiguous fallback URL on the same page drops the entry anchor instead of picking the wrong row.
    expect(result.editionLinks["https://cloud.google.com/bq#day"]).toEqual([
      { coverage: "#2026-12-17/data-platforms", page: "data-platforms" },
    ]);
  });
});
