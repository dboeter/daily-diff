/** Read-only archive evaluation. Only --generate calls the provider, with outputs under dist/. */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { currentReportId, WEEKLY_REPORT_IDS } from "../src/core/strings.ts";
import { evaluateEdition } from "../src/daily/evaluation.ts";

const { values } = parseArgs({
  options: {
    from: { type: "string", default: "2026-12-10" },
    to: { type: "string", default: "2026-12-16" },
    generate: { type: "boolean" },
    candidate: { type: "string" },
  },
});
if (values.generate && values.candidate) throw new Error("Choose --generate or --candidate <directory>");
const dates = fs
  .readdirSync("digests")
  .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= values.from && d <= values.to)
  .sort();
if (!dates.length) throw new Error("No archive dates in range");
const daily = (id: string) => !WEEKLY_REPORT_IDS.some((w) => w === currentReportId(id));
function baseline(dir: string) {
  const file = path.join(dir, "daily.md");
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8");
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, "highlights.json"), "utf8"));
  if (!raw || typeof raw !== "object") throw new Error("Missing highlights in " + dir);
  return Object.entries(raw).flatMap(([id, items]) =>
    daily(id) && Array.isArray(items) ? items.filter((x): x is string => typeof x === "string") : [],
  );
}

async function generate(date: string, dir: string) {
  const { buildDaily } = await import("../src/daily/digest.ts");
  const { recentCoverage } = await import("../src/daily/edition.ts");
  const { weeklyOpening } = await import("../src/daily/opening.ts");
  const { loadConfig } = await import("../src/core/config.ts");
  const { llmTraceFile, resetLlmStats } = await import("../src/core/llm.ts");
  resetLlmStats();
  const pages = Object.fromEntries(
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".md") && f !== "daily.md" && daily(f.slice(0, -3)))
      .map((f) => [currentReportId(f.slice(0, -3)), fs.readFileSync(path.join(dir, f), "utf8")]),
  );
  const calendar = path.join(dir, "coming-up.json");
  const comingUp: unknown = fs.existsSync(calendar) ? JSON.parse(fs.readFileSync(calendar, "utf8")) : [];
  const weekly = path.join(dir, "weekly.md");
  const opening = fs.existsSync(weekly) ? weeklyOpening(fs.readFileSync(weekly, "utf8"), date) : undefined;
  // Without the week's discussed stories: the story log of an earlier day is not kept.
  const result = await buildDaily({
    date,
    pages,
    previous: recentCoverage(date),
    comingUp: Array.isArray(comingUp) ? comingUp : [],
    reader: loadConfig().policy.readerProfile,
    ...(opening ? { opening } : {}),
  });

  const out = path.join("dist/editorial", date);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, "llm-trace.json"), llmTraceFile());
  if (!result) {
    for (const file of ["daily.md", "daily.json", "editorial-plan.json"])
      fs.rmSync(path.join(out, file), { force: true });
    return null;
  }
  fs.writeFileSync(path.join(out, "daily.md"), result.markdown);
  fs.writeFileSync(path.join(out, "daily.json"), JSON.stringify(result.trace, null, 2));
  fs.writeFileSync(path.join(out, "editorial-plan.json"), JSON.stringify(result.plan, null, 2));
  return result.markdown;
}

function report(date: string, label: string, article: string | string[]) {
  const checks = evaluateEdition(date, article);
  const scored = checks.filter((c) => c.pass !== null);
  const misses = scored.filter((c) => !c.pass);
  console.log(
    `${date} ${label}  ${scored.length - misses.length}/${scored.length} passed, ${checks.length - scored.length} inapplicable`,
  );
  for (const c of misses) console.log(`  Review (${c.decision}) ${c.reason}`);
}
for (const date of dates) {
  const dir = path.join("digests", date);
  const published = baseline(dir);
  report(date, typeof published === "string" ? "edition" : "highlights", published);
  if (!values.generate && !values.candidate) continue;
  const file = path.join(values.candidate ?? "", date, "daily.md");
  const candidate = values.generate
    ? await generate(date, dir)
    : fs.existsSync(file)
      ? fs.readFileSync(file, "utf8")
      : null;
  if (candidate) report(date, "candidate", candidate);
  else {
    console.warn(`${date} no candidate, skipping comparison`);
    process.exitCode = 1;
  }
}
