/**
 * LLM calls: `callLlm` (limiter, retries), token budgets, the health gate and
 * JSON parsing. `saveFile` and the report footer live here too.
 */

import fs from "node:fs";
import path from "node:path";
import { FOOTER } from "./strings.ts";
import { sleep } from "./date.ts";
import { dropInvisible } from "./regex.ts";
import { stripModelTitle, unwrapCodeLinks } from "../reports/markdown.ts";

// ---------------------------------------------------------------------------
// LLM token budget constants
// ---------------------------------------------------------------------------

// Ceilings, not targets: the prompts cap the length. They are high because the
// daily run's free OpenRouter reasoning model spends part of max_tokens on
// reasoning (on 2026-10-11 the HN report was cut off at the old 6144). 16384 is
// the output cap of gpt-4o, the OpenAI and Copilot default; higher budgets would
// make those providers reject the request.
export const LLM_TOKENS_DEFAULT = 8192;
/** The agents-report sections, the pages' row-summaries and Highlights calls and
 *  the Trends calls: multi-row tables plus 2-sentence summaries,
 *  and the reasoning that counts against the budget. */
export const LLM_TOKENS_LISTING = 16384;
import {
  type LlmProvider,
  type LlmUsage,
  createProvider,
  EmptyResponseError,
  TruncatedResponseError,
} from "../providers/index.ts";

/**
 * The run's own provider, and the one that takes over when it fails (`LLM_FALLBACK_PROVIDER`,
 * optional). A provider without its key cannot be made: a missing fallback leaves the run without
 * one, and a missing own provider (a failed OpenCode sign-in) leaves the fallback as the run's own.
 */
function runProviders(): { provider: LlmProvider; fallback?: LlmProvider } {
  const fallbackName = process.env["LLM_FALLBACK_PROVIDER"];
  if (!fallbackName) return { provider: createProvider() };
  let fallback: LlmProvider;
  try {
    fallback = createKeyedProvider(fallbackName);
  } catch (err) {
    warnStep(`[llm] No fallback provider, ${fallbackName} cannot be used: ${firstLine(err)}`);
    return { provider: createProvider() };
  }
  try {
    return { provider: createKeyedProvider(), fallback };
  } catch (err) {
    warnStep(
      `[llm] The run's own provider cannot be used, ${fallback.name} answers every call: ${firstLine(err)}`,
    );
    return { provider: fallback };
  }
}

/** `createProvider`, which throws for any provider without its key but Anthropic: its SDK fails at the first call. */
function createKeyedProvider(name?: string): LlmProvider {
  const made = createProvider(name);
  if (made.name === "anthropic" && !process.env["ANTHROPIC_API_KEY"] && !process.env["ANTHROPIC_AUTH_TOKEN"])
    throw new Error("the provider's own API key is not set");
  return made;
}

const firstLine = (err: unknown): string => String(err).split("\n")[0] ?? "";

const { provider, fallback } = runProviders();

/** The run's own provider is down and a fallback took over, for the rest of the run. */
let ownProviderDown = false;

// ---------------------------------------------------------------------------
// Concurrency limiter — prevents rate-limit (429) errors when many LLM calls
// are fired in parallel. At most LLM_CONCURRENCY requests are in-flight at
// any given time; the rest queue and run as slots free up.
// ---------------------------------------------------------------------------

const LLM_CONCURRENCY = 5;
let llmSlots = LLM_CONCURRENCY;
const llmQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  if (llmSlots > 0) {
    llmSlots--;
    return Promise.resolve();
  }
  return new Promise((resolve) => llmQueue.push(resolve));
}

function releaseSlot(): void {
  const next = llmQueue.shift();
  if (next) {
    next();
  } else {
    llmSlots++;
  }
}

// ---------------------------------------------------------------------------
// LLM
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Health accounting
//
// Every caller of callLlm() degrades gracefully — a failed summary becomes a
// "generation failed" notice. That is right per report and wrong for the run
// as a whole: on 2026-09-03 all ~30 calls failed, and the pipeline cheerfully published a digest of placeholders
// and reported success. These counters let main() tell "one report is thin"
// apart from "the provider was down", and abort in the second case.
// ---------------------------------------------------------------------------

export const llmStats = { attempted: 0, failed: 0 };

/**
 * One `callLlm` call, for the day's `llm-trace.json`: `label` names the call site (`generateOr`'s
 * tag); `fallback` is a failed call whose caller then used its fallback (a placeholder, the rows'
 * descriptions); `chars` is the answer's length, so a thin answer to a listing call stands out.
 * `model` (the one that answered last) and the token and cost fields sum every attempt the
 * provider reported usage for: a cut-off first try is billed as well as its retry. They are absent
 * when it reported none. `by_model` splits them when the attempts were answered by more than one
 * model (an OpenRouter fallback on the retry), so each model's usage is its own.
 */
export interface LlmCallRecord {
  label: string;
  outcome: "ok" | "failed" | "fallback" | "rerouted";
  chars?: number;
  error?: string;
  model?: string;
  input_tokens?: number;
  output_tokens?: number;
  reasoning_tokens?: number;
  cost_usd?: number;
  by_model?: Record<string, TokenUsage>;
}
export const llmCalls: LlmCallRecord[] = [];

interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  reasoning_tokens?: number;
  cost_usd?: number;
}

const UNNAMED_MODEL = "unnamed model";

/** Dollars to a millionth: float sums otherwise print 0.030000000000000002. */
const roundCost = (usd: number): number => Math.round(usd * 1e6) / 1e6;

/** The sum of the defined values, or undefined when none is. */
function sumOf(values: (number | undefined)[]): number | undefined {
  const known = values.filter((v): v is number => v !== undefined);
  return known.length ? known.reduce((a, b) => a + b, 0) : undefined;
}

/** Attempts summed. A cost only when every attempt had one: a partial sum would read as the whole. */
function tokenUsage(attempts: LlmUsage[]): TokenUsage {
  const reasoning = sumOf(attempts.map((u) => u.reasoning));
  const cost = attempts.every((u) => u.cost !== undefined) ? sumOf(attempts.map((u) => u.cost)) : undefined;
  return {
    input_tokens: sumOf(attempts.map((u) => u.input)) ?? 0,
    output_tokens: sumOf(attempts.map((u) => u.output)) ?? 0,
    ...(reasoning !== undefined ? { reasoning_tokens: reasoning } : {}),
    ...(cost !== undefined ? { cost_usd: roundCost(cost) } : {}),
  };
}

/** A call's attempts as its trace fields, split by model when more than one model answered. */
function usageFields(attempts: LlmUsage[]): Partial<LlmCallRecord> {
  if (!attempts.length) return {};
  const model = attempts.at(-1)?.model;
  const byModel = new Map<string, LlmUsage[]>();
  for (const u of attempts) {
    const name = u.model ?? UNNAMED_MODEL;
    byModel.set(name, [...(byModel.get(name) ?? []), u]);
  }
  return {
    ...(model ? { model } : {}),
    ...tokenUsage(attempts),
    ...(byModel.size > 1
      ? { by_model: Object.fromEntries([...byModel].map(([m, us]) => [m, tokenUsage(us)])) }
      : {}),
  };
}

interface ModelUsage {
  calls: number;
  input_tokens: number;
  output_tokens: number;
  reasoning_tokens?: number;
  cost_usd?: number;
}

/**
 * Per model, the calls that reported usage, whatever their outcome: a failed call is billed too.
 * A call answered by two models counts once for each, with its `by_model` share. A model's cost
 * only when every one of its calls has one, as for a call's attempts.
 */
function llmUsageByModel(): Record<string, ModelUsage> {
  const byModel: Record<string, ModelUsage> = {};
  const unpriced = new Set<string>();
  for (const c of llmCalls) {
    if (c.input_tokens === undefined) continue;
    const { input_tokens, output_tokens = 0, reasoning_tokens, cost_usd } = c;
    const shares: [string, TokenUsage][] = c.by_model
      ? Object.entries(c.by_model)
      : [[c.model ?? UNNAMED_MODEL, { input_tokens, output_tokens, reasoning_tokens, cost_usd }]];
    for (const [name, u] of shares) {
      const m = (byModel[name] ??= { calls: 0, input_tokens: 0, output_tokens: 0 });
      m.calls++;
      m.input_tokens += u.input_tokens;
      m.output_tokens += u.output_tokens;
      if (u.reasoning_tokens !== undefined)
        m.reasoning_tokens = (m.reasoning_tokens ?? 0) + u.reasoning_tokens;
      if (u.cost_usd === undefined) unpriced.add(name);
      else m.cost_usd = roundCost((m.cost_usd ?? 0) + u.cost_usd);
    }
  }
  for (const name of unpriced) delete byModel[name]?.cost_usd;
  return byModel;
}

/** The run's known cost: the models whose every call the provider gave or priced a cost for. */
function llmCostUsd(): number {
  return roundCost(Object.values(llmUsageByModel()).reduce((sum, m) => sum + (m.cost_usd ?? 0), 0));
}

/**
 * The last failed call at `label` used its fallback. Labels are one call site each per run; a
 * Trends call the writer failed has a `rerouted` entry before the run's own model's.
 */
export function markLlmFallback(label: string): void {
  const call = [...llmCalls].reverse().find((c) => c.label === label && c.outcome === "failed");
  if (call) call.outcome = "fallback";
}

/**
 * The last failed call at `label` goes to another provider next. It leaves the tally, which
 * counts that next call: the health gate and the degraded-output note are about lost calls.
 */
export function markLlmRerouted(label: string): void {
  const call = [...llmCalls].reverse().find((c) => c.label === label && c.outcome === "failed");
  if (!call) return;
  call.outcome = "rerouted";
  llmStats.attempted--;
  llmStats.failed--;
}

/** `llm-trace.json`: the run's tally, its known cost, its usage per model (one per line), then one call per line in completion order. */
export function llmTraceFile(): string {
  const { attempted, failed } = llmStats;
  const models = Object.entries(llmUsageByModel()).map(
    ([m, u]) => `${JSON.stringify(m)}: ${JSON.stringify(u)}`,
  );
  const usage = models.length ? `{\n${models.join(",\n")}\n}` : "{}";
  return `{\n"attempted": ${attempted},\n"failed": ${failed},\n"cost_usd": ${llmCostUsd()},\n"usage": ${usage},\n"calls": [\n${llmCalls.map((c) => JSON.stringify(c)).join(",\n")}\n]\n}\n`;
}

/**
 * With `LLM_CAPTURE_DIR` set, every answered call's prompt and output go to `<dir>/NNN-<label>.json`,
 * so a later replay can send the same prompts to another model (`scripts/model-compare.ts`).
 * `via` names the provider of a call its caller sent elsewhere (the writer), which the replay skips;
 * `fallback` the one that answered for the run's own, which the replay compares like any other.
 * Off by default; the daily workflow sets it and uploads the folder as an artifact.
 */
let capturedCalls = 0;
function captureCall(
  label: string,
  maxTokens: number,
  prompt: string,
  output: string,
  answeredBy: { via?: string; fallback?: string },
): void {
  const dir = process.env.LLM_CAPTURE_DIR;
  if (!dir) return;
  capturedCalls++;
  const name = `${String(capturedCalls).padStart(3, "0")}-${label.replace(/[^\w.-]+/g, "_")}.json`;
  try {
    fs.mkdirSync(dir, { recursive: true });
    // A shorter local rerun would otherwise leave the earlier run's higher-numbered calls behind.
    if (capturedCalls === 1) {
      for (const f of fs.readdirSync(dir)) if (/^\d{3}-.*\.json$/.test(f)) fs.rmSync(path.join(dir, f));
    }
    fs.writeFileSync(
      path.join(dir, name),
      JSON.stringify({ label, maxTokens, prompt, output, ...answeredBy }, null, 2),
    );
  } catch (err) {
    console.error(`[llm] could not capture ${name}: ${err}`);
  }
}

/** Fraction of LLM calls that exhausted their retries. 0 when none were made. */
export function llmFailureRatio(): number {
  return llmStats.attempted === 0 ? 0 : llmStats.failed / llmStats.attempted;
}

/** Test seam — the counters are module state shared by the whole run. */
export function resetLlmStats(): void {
  llmStats.attempted = 0;
  llmStats.failed = 0;
  llmCalls.length = 0;
  capturedCalls = 0;
  ownProviderDown = false;
}

/**
 * Fraction of failed calls above which the run is a total loss rather than a
 * degraded one. Half is deliberately far from the noise floor: a bad-but-usable
 * day loses one or two calls out of forty (~5%), an outage loses all of them.
 */
const LLM_ABORT_RATIO = 0.5;

/**
 * Below this many calls the ratio is meaningless. Was 5 when a run made ~30
 * calls; since October 2026 a daily run makes 3–12 (agents and agent tooling when
 * they had activity, discussions, ArXiv, web when there is new content, two for
 * policy and up to five for the data report), so 5 would often not arm the gate. At 3, losing 2 of
 * the 3 core daily reports aborts the run — by then the day is mostly
 * failure notices anyway.
 */
const LLM_MIN_SAMPLES = 3;

export function llmHealthLine(): string {
  const { attempted, failed } = llmStats;
  return `${failed}/${attempted} LLM calls failed (${Math.round(llmFailureRatio() * 100)}%)`;
}

/**
 * Throw when the LLM provider is effectively down.
 *
 * Every individual call site degrades gracefully, so without this check a total
 * outage still walks the whole pipeline: it writes placeholder reports, commits
 * them, opens eight GitHub issues and pushes a Telegram message with no
 * highlights — and exits 0, so nothing alerts. That is exactly what happened on
 * 2026-09-03. Throwing makes `pnpm start` exit non-zero, which fails the job and
 * skips the commit, notify and issue steps, so the day is simply missing rather
 * than published wrong — and a manual re-dispatch can still fill it in.
 */
export function assertLlmHealthy(stage: string): void {
  if (llmStats.attempted < LLM_MIN_SAMPLES) return;
  if (llmFailureRatio() < LLM_ABORT_RATIO) return;
  throw new Error(
    `LLM provider appears to be down — ${llmHealthLine()} by the end of the ${stage} phase. ` +
      `Aborting before anything is published; re-run this workflow once the provider recovers.`,
  );
}

/**
 * Log the run's usage and final tally, and surface the tally on the Actions run
 * page when calls were lost. A run below the abort ratio still publishes, but a
 * report that quietly came back thin should not need a log dive to notice.
 */
export function reportLlmHealth(): void {
  reportLlmUsage();
  const line = llmHealthLine();
  if (llmStats.failed === 0) {
    console.log(`  [llm] ${line}`);
    return;
  }
  console.warn(`  [llm] ${line} — some reports are degraded`);
  appendStepSummary(`⚠️ **Degraded LLM output** — ${line}`);
}

/**
 * The run's usage per model in the log; on the run page only when it cost something (the writer's
 * calls). `main()`'s crash handler calls it too: a run the health gate aborts was billed as well.
 */
export function reportLlmUsage(): void {
  const models = Object.entries(llmUsageByModel());
  if (!models.length) return;
  const perModel = models.map(
    ([m, u]) =>
      `${m} ${u.calls} call${u.calls === 1 ? "" : "s"}, ${u.input_tokens} in / ${u.output_tokens} out tokens` +
      (u.cost_usd !== undefined ? `, $${u.cost_usd}` : ""),
  );
  const cost = llmCostUsd();
  const line = `LLM cost $${cost}: ${perModel.join("; ")}`;
  console.log(`  [llm] ${line}`);
  if (cost > 0) appendStepSummary(line);
}

/** A line on the Actions run page (`$GITHUB_STEP_SUMMARY`); nothing on a local run. */
export function appendStepSummary(line: string): void {
  const summaryPath = process.env["GITHUB_STEP_SUMMARY"];
  if (summaryPath) fs.appendFileSync(summaryPath, `${line}\n`, "utf-8");
}

/** A warning in the log and on the Actions run page. */
export function warnStep(line: string): void {
  console.warn(`  ${line}`);
  appendStepSummary(`⚠️ ${line}`);
}

/** A rate limit clears in seconds, so a short ladder is enough: 5 s, 10 s, 20 s. */
const MAX_RETRIES_429 = 3;
/**
 * Connection failures get a much longer ladder than 429s. A rate limit is the
 * provider pushing back on *us*; an unreachable endpoint is a network outage
 * that lasts minutes and clears on its own.
 *
 * On 2026-09-03 the DashScope cn-beijing endpoint was unreachable from the
 * GitHub runner for the entire LLM phase (00:36–00:40 UTC). Every one of the
 * ~30 calls burned its 5+10+20 s ladder inside the first 35 s, gave up, and the
 * run published a digest built entirely out of "generation failed" placeholders.
 * Six retries capped at 60 s cover ~3 min of outage instead of 35 s.
 */
const MAX_RETRIES_CONNECTION = 6;
const RETRY_BASE_MS = 5_000;
/** Backoff cap. Uncapped, attempt 6 would sleep 160 s and blow the job timeout. */
const RETRY_MAX_MS = 60_000; // ladder: 5, 10, 20, 40, 60, 60 -> 195 s of cover

/**
 * The provider answered but the model behind it did not: a 502/503/504 status,
 * a 2xx body carrying one (OpenRouter: `{"code":504,"message":"A Timeout
 * Occurred"}`), or our own request timeout. One retry: on 2026-10-16 the free
 * model's only endpoint was down and each attempt waited out a 5-minute
 * gateway timeout, so a longer ladder only runs into the job's time limit.
 * A gateway error means no generation came back, so a retry bills nothing twice.
 * An empty answer (`EmptyResponseError`) gets the same one retry: it may have
 * been billed, but without it the call's output is lost (2026-10-19, the data
 * report's vendor summaries).
 */
const MAX_RETRIES_UNAVAILABLE = 1;

export function isProviderUnavailable(err: unknown): boolean {
  if (err instanceof EmptyResponseError) return true;
  const e = err as { name?: string; status?: number; message?: string } | null;
  if (e?.name === "APIConnectionTimeoutError") return true;
  if (e?.status === 502 || e?.status === 503 || e?.status === 504) return true;
  return typeof e?.message === "string" && /returned no choices: .*"code":50[234]\b/.test(e.message);
}

export function is429(err: unknown): boolean {
  return (err as { status?: number })?.status === 429 || String(err).includes("429");
}

/** Node/undici error codes for a connection that never carried a request. */
const CONNECTION_ERROR_CODES = new Set([
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EPIPE",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_SOCKET",
]);

/**
 * True when the request never reached the model — DNS, TCP or TLS failed.
 *
 * The signal is buried: the OpenAI SDK reports these as `APIConnectionError`
 * with `status: undefined`, wrapping a `TypeError: fetch failed`, wrapping the
 * `AggregateError` that actually carries `code`. So walk the cause chain rather
 * than inspecting only the outermost error. The depth cap guards against a
 * self-referencing chain.
 */
export function isConnectionError(err: unknown): boolean {
  for (let cur: unknown = err, depth = 0; cur != null && depth < 5; depth++) {
    const e = cur as { name?: string; code?: string; message?: string; cause?: unknown };
    // APIConnectionTimeoutError is not here: the request was sent and the model
    // never answered, which isProviderUnavailable covers with its shorter budget.
    if (e.name === "APIConnectionError") return true;
    if (typeof e.code === "string" && CONNECTION_ERROR_CODES.has(e.code)) return true;
    if (typeof e.message === "string" && /fetch failed|Connection error/i.test(e.message)) return true;
    cur = e.cause;
  }
  return false;
}

/**
 * Retry rate limits, connection failures and an unavailable model; let
 * everything else through.
 *
 * A 4xx that is not 429 will fail identically on the next attempt, and retrying
 * a 500 risks a duplicate generation that already billed.
 */
export function isRetryable(err: unknown): boolean {
  return is429(err) || isProviderUnavailable(err) || isConnectionError(err);
}

/**
 * True when the provider will fail the run's other calls too: a rate limit or used-up quota that
 * outlasts its retries, a refused key or payment, no connection, a gateway error. An empty,
 * cut-off or rejected answer is about one call.
 */
function isProviderDown(err: unknown): boolean {
  if (err instanceof EmptyResponseError || err instanceof TruncatedResponseError) return false;
  const status = (err as { status?: number } | null)?.status;
  return isRetryable(err) || status === 401 || status === 402 || status === 403;
}

/**
 * The model's answer; throws when the call is lost. A call the run's own provider fails goes to
 * the fallback provider, and once that provider is down so does every later call: waiting out its
 * retries again in each phase would run into the job's time limit.
 *
 * `via`: another provider than the run's own, for the calls a stronger model makes (the writer,
 * `src/weekly/writer.ts`). They share the limiter, the retries, the tally and the trace, and
 * their callers handle a failure.
 */
export async function callLlm(
  prompt: string,
  maxTokens = LLM_TOKENS_DEFAULT,
  label = "unlabelled",
  via: LlmProvider = provider,
): Promise<string> {
  if (via !== provider || !fallback) return callProvider(prompt, maxTokens, label, via);
  try {
    return await callProvider(prompt, maxTokens, label, provider);
  } catch (err) {
    markLlmRerouted(label);
    if (!ownProviderDown && isProviderDown(err)) {
      ownProviderDown = true;
      warnStep(
        `[llm] ${provider.name} is down, ${fallback.name} answers the rest of the run: ${firstLine(err)}`,
      );
    } else {
      console.warn(`  [llm] ${label} goes to ${fallback.name}: ${firstLine(err)}`);
    }
    return callProvider(prompt, maxTokens, label, fallback);
  }
}

/** One call to one provider, with its retries, tally and trace. */
async function callProvider(
  prompt: string,
  maxTokens: number,
  label: string,
  via: LlmProvider,
): Promise<string> {
  llmStats.attempted++;
  let budget = maxTokens;
  const attempts: LlmUsage[] = [];
  const onUsage = (usage: LlmUsage) => attempts.push(usage);
  for (let attempt = 0; ;) {
    await acquireSlot();
    let released = false;
    try {
      // Here and not in callLlm, so calls queued or waiting to retry when it went down stop too.
      if (ownProviderDown && via === provider) throw new Error(`${via.name} is down, call skipped`);
      const text = await via.call(prompt, budget, onUsage);
      llmCalls.push({ label, outcome: "ok", chars: text.length, ...usageFields(attempts) });
      const answeredBy =
        via === provider ? {} : via === fallback ? { fallback: via.name } : { via: via.name };
      captureCall(label, budget, prompt, text, answeredBy);
      return text;
    } catch (err) {
      // A cut-off response gets one retry at double the budget, apart from the
      // 429/connection ladder: a second cut-off fails the call rather than
      // publishing a report that stops mid-table (HN, 2026-10-11).
      if (err instanceof TruncatedResponseError && budget === maxTokens) {
        releaseSlot();
        released = true;
        budget = maxTokens * 2;
        console.error(`[llm] ${err.message} — retrying once with max_tokens=${budget}...`);
        continue;
      }
      const rateLimited = is429(err);
      const unavailable = !rateLimited && isProviderUnavailable(err);
      const maxRetries = rateLimited
        ? MAX_RETRIES_429
        : unavailable
          ? MAX_RETRIES_UNAVAILABLE
          : MAX_RETRIES_CONNECTION;
      if (attempt < maxRetries && isRetryable(err)) {
        releaseSlot();
        released = true;
        const wait = Math.min(RETRY_BASE_MS * 2 ** attempt, RETRY_MAX_MS);
        const reason = rateLimited
          ? "429"
          : err instanceof EmptyResponseError
            ? "empty response"
            : unavailable
              ? "model unavailable"
              : "connection error";
        console.error(`[llm] ${reason} — retry ${attempt + 1}/${maxRetries} in ${wait / 1000}s...`);
        attempt++;
        await sleep(wait);
        continue;
      }
      llmStats.failed++;
      llmCalls.push({ label, outcome: "failed", error: String(err).slice(0, 300), ...usageFields(attempts) });
      throw err;
    } finally {
      if (!released) releaseSlot();
    }
  }
}

/** An LLM-written report body, without the H1 the model sometimes adds above the report's own, its links out of backticks. */
export async function generateBody(
  prompt: string,
  maxTokens?: number,
  label?: string,
  via?: LlmProvider,
): Promise<string> {
  return unwrapCodeLinks(stripModelTitle(await callLlm(prompt, maxTokens, label, via)));
}

/** `generateBody` with logging; a failed call is logged and returns `fallback`. */
export function generateOr<T>(
  tag: string,
  prompt: string,
  fallback: T,
  maxTokens?: number,
  via?: LlmProvider,
): Promise<string | T> {
  console.log(`  [${tag}] Calling LLM...`);
  return generateBody(prompt, maxTokens, tag, via).catch((err) => {
    console.error(`  [${tag}] LLM call failed: ${err}`);
    markLlmFallback(tag);
    return fallback;
  });
}

// ---------------------------------------------------------------------------
// File output
// ---------------------------------------------------------------------------

export function saveFile(content: string, ...segments: string[]): string {
  const filepath = path.join("digests", ...segments);
  fs.mkdirSync(path.dirname(filepath), { recursive: true });
  fs.writeFileSync(filepath, dropInvisible(content), "utf-8");
  return filepath;
}

export function autoGenFooter(): string {
  const repo = process.env["DIGEST_FOOTER_REPO"];
  if (!repo) return "";
  return `\n\n---\n*${FOOTER.autoGen} [Daily Diff](https://github.com/${repo}).*`;
}
