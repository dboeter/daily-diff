import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

it("builds the remaining daily pages after a missing or untitled report", ({ onTestFinished }) => {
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
    writeFileSync(join(folder(date), "ai-data.md"), "# Data Platforms");
  }
  writeFileSync(join(folder(cutoff), "ai-models.md"), "No heading");
  writeFileSync(join(folder(cutoff), "weekly.md"), "# Weekly Diff");
  writeFileSync(join(folder(cutoff), "daily.md"), "# Morning edition");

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
});
