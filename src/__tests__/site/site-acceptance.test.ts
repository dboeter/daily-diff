import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { type EntryIndex, numberEntries } from "../../reports/entries.ts";
import { type OverviewData } from "../../reports/overview-data.ts";
import { siteData } from "../../reports/site-data.ts";
import { daysBetween } from "../../core/date.ts";

interface ManifestDate {
  date: string;
  reports: string[];
  daily?: boolean;
}

interface Manifest {
  dates: ManifestDate[];
  aliases?: Record<string, string>;
  weekly: string[];
  feeds: Record<string, string>;
}

const TARGET_DATES = [
  "2026-12-19",
  "2026-12-17",
  "2026-12-15",
  "2026-12-14",
  "2026-12-10",
  "2026-11-17",
] as const;

function readManifest(): Manifest {
  return JSON.parse(readFileSync("site/manifest.json", "utf8")) as Manifest;
}

function markdownEntryAnchors(markdown: string): Set<string> {
  const index: EntryIndex = new Map();
  numberEntries(markdown, index);
  return new Set(index.values());
}

describe("site acceptance invariants", () => {
  it("resolves every representative manifest date and report Markdown file on disk", () => {
    const manifest = readManifest();
    const byDate = new Map(manifest.dates.map((entry) => [entry.date, entry]));

    for (const date of TARGET_DATES) {
      const entry = byDate.get(date);
      expect(entry, `manifest entry for ${date}`).toBeDefined();
      for (const report of entry?.reports ?? []) {
        const mdPath = join("digests", date, `${report}.md`);
        expect(existsSync(mdPath), `missing ${mdPath}`).toBe(true);
      }
      if (entry?.daily) {
        expect(existsSync(join("digests", date, "daily.md")), `missing daily.md for ${date}`).toBe(true);
        expect(existsSync(join("digests", date, "daily.json")), `missing daily.json for ${date}`).toBe(true);
      }
    }
  });

  it("matches highlight-entries.json and daily.json coverage links to Markdown entry anchors", () => {
    for (const date of ["2026-12-19", "2026-12-17", "2026-12-15", "2026-12-14"]) {
      const entriesPath = join("digests", date, "highlight-entries.json");
      const highlightEntries = JSON.parse(readFileSync(entriesPath, "utf8")) as Record<
        string,
        { text: string; entry: string | null }[]
      >;

      const anchorsByPage = new Map<string, Set<string>>();
      for (const [page, links] of Object.entries(highlightEntries)) {
        const mdPath = join("digests", date, `${page}.md`);
        expect(existsSync(mdPath), `missing ${mdPath}`).toBe(true);
        const anchors = markdownEntryAnchors(readFileSync(mdPath, "utf8"));
        anchorsByPage.set(page, anchors);
        for (const item of links) {
          if (item.entry) {
            expect(anchors.has(item.entry), `${date}/${page} highlight anchor ${item.entry}`).toBe(true);
          }
        }
      }

      const dailyPath = join("digests", date, "daily.json");
      if (existsSync(dailyPath)) {
        const daily = JSON.parse(readFileSync(dailyPath, "utf8")) as {
          entries?: { page: string; coverage?: string }[];
        };
        for (const item of daily.entries ?? []) {
          if (!item.coverage) continue;
          const match = /^#(\d{4}-\d{2}-\d{2})\/([a-z0-9-]+)\/(e[0-9a-z]+)$/.exec(item.coverage);
          expect(match, `valid coverage format: ${item.coverage}`).not.toBeNull();
          if (!match) continue;
          const [, covDate, covPage, covAnchor] = match;
          expect(covDate).toBe(date);
          const mdPath = join("digests", date, `${covPage}.md`);
          const anchors = anchorsByPage.get(covPage!) ?? markdownEntryAnchors(readFileSync(mdPath, "utf8"));
          anchorsByPage.set(covPage!, anchors);
          expect(anchors.has(covAnchor!), `${item.coverage} exists in ${mdPath}`).toBe(true);
        }
      }
    }
  });

  it("compiles all site scripts in one shared scope and preserves test-sliced contracts", () => {
    const html = readFileSync("site/index.html", "utf8");
    const scripts = [...html.matchAll(/<script src="\.\/([\w-]+\.js)"><\/script>/g)].map((m) => m[1]!);
    expect(scripts).toContain("overview.js");
    expect(scripts).toContain("daily.js");
    expect(scripts).toContain("trends.js");
    expect(scripts).toContain("report-data.js");

    const inline = /\n<script>\n([\s\S]*?)\n<\/script>/.exec(html);
    expect(inline).not.toBeNull();
    const combined = [...scripts.map((file) => readFileSync(join("site", file), "utf8")), inline![1]!].join(
      "\n",
    );
    expect(() => new vm.Script(combined)).not.toThrow();

    expect(html).toContain("const BANNER_MARKER = '🚨';");
    expect(html).toContain("const BANNER_KEY = 'banner';");
    expect(html).toContain("function searchLines(md, report)");
    expect(html).toContain("function snippetHtml(");
    expect(html).toContain("const BARE_URL =");
    expect(html).toContain("function entryAnchor(links)");
    expect(html).toContain("function highlightsSection(");
    expect(html).toContain("let entryHitTimer");
  });

  it("runs site-data.ts cleanly on a subset of repository digests without mutating digests/", ({
    onTestFinished,
  }) => {
    const root = mkdtempSync(join(tmpdir(), "site-accept-"));
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));

    const manifest = readManifest();
    const subsetDates = manifest.dates.filter((d) => (TARGET_DATES as readonly string[]).includes(d.date));
    writeFileSync(join(root, "manifest.json"), JSON.stringify({ ...manifest, dates: subsetDates }));

    for (const entry of subsetDates) {
      cpSync(join("digests", entry.date), join(root, "digests", entry.date), { recursive: true });
    }

    const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/site-data.ts", root], {
      encoding: "utf8",
    });
    expect(result.status, result.stderr).toBe(0);

    for (const entry of subsetDates) {
      const folder = join(root, "digests", entry.date);
      if (entry.date < "2026-11-18") {
        expect(existsSync(join(folder, "ai-data.page.json"))).toBe(false);
        expect(existsSync(join(folder, "overview.json"))).toBe(false);
        continue;
      }
      for (const report of entry.reports) {
        const canonical = manifest.aliases?.[report] ?? report;
        if (!manifest.feeds[canonical] || manifest.weekly.includes(canonical)) continue;
        const pageJson = JSON.parse(readFileSync(join(folder, `${report}.page.json`), "utf8")) as ReturnType<
          typeof siteData
        >;
        expect(pageJson.version).toBe(1);
        expect(pageJson.title.length).toBeGreaterThan(0);
      }
      if (entry.daily) {
        const dailyPage = JSON.parse(readFileSync(join(folder, "daily.page.json"), "utf8")) as ReturnType<
          typeof siteData
        >;
        expect(dailyPage.version).toBe(1);
        expect(dailyPage.title.length).toBeGreaterThan(0);
      }

      const ovPath = join(folder, "overview.json");
      expect(existsSync(ovPath), `missing ${ovPath}`).toBe(true);
      const ov = JSON.parse(readFileSync(ovPath, "utf8")) as OverviewData;
      expect(ov.version).toBe(1);
      expect(ov.date).toBe(entry.date);
      expect(ov.pages.length).toBe(entry.reports.length);

      const ids = ov.items.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);

      // Every item's coverage anchor resolves to a real entry in its canonical/file report.
      const fileByPage = new Map(ov.pages.map((p) => [p.id, p.file]));
      const anchorsCache = new Map<string, Set<string>>();
      for (const item of ov.items) {
        expect(item.page).not.toMatch(/^ai-(data|policy|trends|weekly)$/);
        const match = /^#(\d{4}-\d{2}-\d{2})\/([a-z0-9-]+)(?:\/(e[0-9a-z]+))?$/.exec(item.coverage);
        expect(match, `invalid coverage ${item.coverage}`).not.toBeNull();
        if (!match) continue;
        const [, covDate, covPage, covAnchor] = match;
        expect(covDate).toBe(entry.date);
        expect(covPage).toBe(item.page);
        if (covAnchor) {
          const fileId = fileByPage.get(item.page) ?? item.page;
          if (!anchorsCache.has(fileId)) {
            anchorsCache.set(
              fileId,
              markdownEntryAnchors(readFileSync(join(folder, `${fileId}.md`), "utf8")),
            );
          }
          expect(anchorsCache.get(fileId)!.has(covAnchor), `${item.coverage} in ${fileId}.md`).toBe(true);
        }
      }

      for (const c of ov.comingUp) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(c.date)) {
          expect(c.daysAway).toBe(daysBetween(entry.date, c.date));
        }
      }

      if (entry.date === "2026-12-17") {
        expect(ov.banner.length).toBeGreaterThan(0);
      }
      if (entry.date === "2026-12-14") {
        expect(ov.pages.some((p) => p.id === "weekly" && p.domain === "weekly")).toBe(true);
        expect(ov.pages.some((p) => p.id === "trends" && p.domain === "weekly")).toBe(true);
        expect(
          ov.items.some((it) => (it.page as string) === "weekly" || (it.page as string) === "trends"),
        ).toBe(false);
      }
      if (entry.date === "2026-12-10") {
        expect(ov.pages.some((p) => p.id === "data-platforms" && p.file === "ai-data")).toBe(true);
        expect(ov.pages.some((p) => p.id === "policy" && p.file === "ai-policy")).toBe(true);
      }
    }
  });

  it("verifies assembled dist/site artifacts when dist/site is present", () => {
    if (!existsSync("dist/site/index.html")) return;

    for (const asset of [
      "index.html",
      "overview.js",
      "daily.js",
      "trends.js",
      "report-data.js",
      "manifest.json",
    ]) {
      expect(existsSync(join("dist/site", asset)), `missing dist/site/${asset}`).toBe(true);
    }
    for (const date of ["2026-12-19", "2026-12-17", "2026-12-15", "2026-12-14", "2026-12-10"]) {
      const p = join("dist/site/digests", date, "overview.json");
      expect(existsSync(p), `missing ${p}`).toBe(true);
      const data = JSON.parse(readFileSync(p, "utf8")) as OverviewData;
      expect(data.version).toBe(1);
      expect(data.date).toBe(date);
      expect(data.pages.length).toBeGreaterThan(0);
      const ids = data.items.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
