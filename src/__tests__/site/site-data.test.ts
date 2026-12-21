import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

it("builds the remaining daily pages and overview.json after a missing or untitled report", ({
  onTestFinished,
}) => {
  const root = mkdtempSync(join(tmpdir(), "site-data-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  const before = "2026-11-17";
  const cutoff = "2026-11-18";
  const manifest = {
    feeds: {
      "data-platforms": "data.xml",
      weekly: "weekly.xml",
      policy: "policy.xml",
      "ai-models": "models.xml",
    },
    aliases: { "ai-data": "data-platforms" },
    weekly: ["weekly"],
    dates: [
      { date: cutoff, reports: ["policy", "ai-models", "ai-data", "weekly"], daily: true },
      { date: before, reports: ["ai-data"] },
    ],
  };
  writeFileSync(join(root, "manifest.json"), JSON.stringify(manifest));
  const folder = (date: string) => join(root, "digests", date);
  for (const date of [before, cutoff]) {
    mkdirSync(folder(date), { recursive: true });
    writeFileSync(
      join(folder(date), "ai-data.md"),
      "# Data Platforms\n\n## Databricks\n\n| Date | Item | Summary |\n| :--- | :--- | :--- |\n| 2026-11-18 | [Note](https://example.com/note) | Summary. |\n",
    );
  }
  writeFileSync(join(folder(cutoff), "ai-models.md"), "No heading");
  writeFileSync(join(folder(cutoff), "weekly.md"), "# Weekly Diff\n\nLede.\n");
  writeFileSync(join(folder(cutoff), "daily.md"), "# Morning edition\n\nLead.\n");
  writeFileSync(
    join(folder(cutoff), "highlights.json"),
    JSON.stringify({ "ai-data": ["Databricks note."], weekly: ["Weekly lede."] }),
  );
  writeFileSync(
    join(folder(cutoff), "coming-up.json"),
    JSON.stringify([
      {
        date: "2026-11-20",
        title: "Deadline",
        link: "https://example.com/deadline",
        source: "Calendar",
        page: "ai-data",
      },
    ]),
  );

  const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/site-data.ts", root], {
    encoding: "utf8",
  });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).toContain("policy.md");
  expect(result.stderr).toContain("ai-models.md");
  const pages = (date: string) =>
    readdirSync(folder(date))
      .filter((name) => name.endsWith(".page.json"))
      .sort();
  expect(pages(before)).toEqual([]);
  expect(pages(cutoff)).toEqual(["ai-data.page.json", "daily.page.json"]);
  expect(existsSync(join(folder(before), "overview.json"))).toBe(false);
  expect(existsSync(join(folder(cutoff), "overview.json"))).toBe(true);

  const overview = JSON.parse(readFileSync(join(folder(cutoff), "overview.json"), "utf8")) as {
    version: number;
    date: string;
    pages: { id: string; file: string; domain: string }[];
    items: { page: string; title: string }[];
    comingUp: { page: string; daysAway: number }[];
  };
  expect(overview.version).toBe(1);
  expect(overview.date).toBe(cutoff);
  expect(overview.pages.map((p) => ({ id: p.id, file: p.file, domain: p.domain }))).toEqual([
    { id: "data-platforms", file: "ai-data", domain: "data" },
    { id: "weekly", file: "weekly", domain: "weekly" },
  ]);
  expect(overview.items).toHaveLength(1);
  expect(overview.items[0]?.page).toBe("data-platforms");
  expect(overview.comingUp[0]).toMatchObject({ page: "data-platforms", daysAway: 2 });
});
