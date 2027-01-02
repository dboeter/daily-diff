/** Read-only archive evaluation. Only --generate calls the provider, with outputs under dist/ (or --out). */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { currentReportId, WEEKLY_REPORT_IDS } from "../src/core/strings.ts";
import { recentCoverage } from "../src/daily/edition.ts";
import { evaluateEdition, hasCases, isHeldOut } from "../src/daily/evaluation.ts";
import { CATEGORIES, type Category, discussedIn, evidenceFindings } from "../src/daily/evidence.ts";

const { values } = parseArgs({
  options: {
    from: { type: "string", default: "2026-11-12" },
    to: { type: "string", default: "9999-12-31" },
    "held-out": { type: "boolean" },
    generate: { type: "boolean" },
    candidate: { type: "string" },
    out: { type: "string", default: "dist/editorial" },
  },
});
// Every day costs two model calls, so the whole archive is never the default.
if (values.generate && !values["held-out"] && process.argv.every((a) => !a.startsWith("--to")))
  throw new Error("Give --generate the days: --from and --to, or --held-out");
if (values.generate && values.candidate) throw new Error("Choose --generate or --candidate <directory>");
const dates = fs
  .readdirSync("digests")
  .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= values.from && d <= values.to)
  .filter((d) =>
    values["held-out"] ? isHeldOut(d) : hasCases(d) || fs.existsSync(`digests/${d}/daily.json`),
  )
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
  const result = await buildDaily({
    date,
    pages,
    previous: recentCoverage(date),
    comingUp: Array.isArray(comingUp) ? comingUp : [],
    discussed: discussedIn(readJson(path.join(dir, "daily.json"))),
    reader: loadConfig().policy.readerProfile,
    ...(opening ? { opening } : {}),
  });

  const out = path.join(values.out, date);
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

const readJson = (file: string): unknown =>
  fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;

interface Tokens {
  output: number;
  reasoning: number;
}

/** What the edition's own calls (`daily-editor`, `daily-writer`) wrote, from the run's `llm-trace.json`. */
function editionTokens(dir: string): Tokens | null {
  const trace = readJson(path.join(dir, "llm-trace.json"));
  const calls = trace && typeof trace === "object" && "calls" in trace ? trace.calls : null;
  if (!Array.isArray(calls)) return null;
  const own = calls.filter((c: { label?: unknown }) => String(c.label).startsWith("daily-"));
  if (!own.length) return null;
  const sum = (field: string) =>
    own.reduce((n: number, c: Record<string, unknown>) => n + (Number(c[field]) || 0), 0);
  return { output: sum("output_tokens"), reasoning: sum("reasoning_tokens") };
}

const figure = (n: number): string => n.toLocaleString("en-US");

type Score = Record<Category, { passed: number; scored: number; findings: number }>;
const emptyScore = (): Score =>
  Object.fromEntries(CATEGORIES.map((c) => [c, { passed: 0, scored: 0, findings: 0 }])) as Score;
/** Per label: the days the fixes were made for apart from the held-out ones, and what the calls cost. */
const totals = new Map<string, { tuned: Score; heldOut: Score; days: number; tokens: number }>();

function report(date: string, label: string, article: string | string[], dir: string) {
  const checks = evaluateEdition(date, article);
  const scored = checks.filter((c) => c.pass !== null);
  const misses = scored.filter((c) => !c.pass);
  const source = path.join("digests", date);
  const comingUp = readJson(path.join(source, "coming-up.json"));
  const findings =
    typeof article === "string"
      ? (evidenceFindings(readJson(path.join(dir, "daily.json")), {
          markdown: article,
          comingUp: Array.isArray(comingUp) ? comingUp : [],
          earlier: recentCoverage(date),
        }) ?? [])
      : [];
  const tokens = editionTokens(dir);
  console.log(
    `${date} ${label}${isHeldOut(date) ? " (held out)" : ""}  ${scored.length - misses.length}/${scored.length} passed, ${checks.length - scored.length} inapplicable, ${findings.length} findings` +
      (tokens ? `, ${figure(tokens.output)} output tokens (${figure(tokens.reasoning)} reasoning)` : ""),
  );
  for (const c of misses) console.log(`  Review ${c.category} (${c.decision}) ${c.reason}`);
  for (const f of findings) console.log(`  Finding ${f.category}: ${f.text}`);

  const total = totals.get(label) ?? { tuned: emptyScore(), heldOut: emptyScore(), days: 0, tokens: 0 };
  totals.set(label, total);
  const score = isHeldOut(date) ? total.heldOut : total.tuned;
  for (const c of scored) {
    score[c.category].scored++;
    if (c.pass) score[c.category].passed++;
  }
  for (const f of findings) score[f.category].findings++;
  if (tokens) {
    total.days++;
    total.tokens += tokens.output;
  }
}

function printTotals() {
  const cell = (s: Score[Category]) => `${s.passed}/${s.scored} passed, ${s.findings} findings`;
  for (const [label, { tuned, heldOut, days, tokens }] of totals) {
    console.log(
      `\n${label}` +
        (days ? `: ${figure(Math.round(tokens / days))} output tokens per edition over ${days} days` : ""),
    );
    console.log(`  ${"".padEnd(18)}${"other days".padEnd(28)}held-out days`);
    for (const c of CATEGORIES)
      console.log(`  ${c.padEnd(18)}${cell(tuned[c]).padEnd(28)}${cell(heldOut[c])}`);
  }
}

for (const date of dates) {
  const dir = path.join("digests", date);
  const published = baseline(dir);
  report(date, typeof published === "string" ? "edition" : "highlights", published, dir);
  if (!values.generate && !values.candidate) continue;
  const drafts = path.join(values.candidate ?? values.out, date);
  const file = path.join(drafts, "daily.md");
  const candidate = values.generate
    ? await generate(date, dir)
    : fs.existsSync(file)
      ? fs.readFileSync(file, "utf8")
      : null;
  if (candidate) report(date, "candidate", candidate, drafts);
  else {
    console.warn(`${date} no candidate, skipping comparison`);
    process.exitCode = 1;
  }
}
printTotals();
