/**
 * OpenRouter app and model popularity.
 *
 * OpenRouter has no public API for app or model usage. Both `/apps` and
 * `/rankings` are Next.js pages whose data is embedded in the React Server
 * Components payload (`self.__next_f.push([1,"…"])` script chunks). This
 * scrape is undocumented and breaks when the frontend changes — every parser
 * returns empty instead of throwing, and the report degrades to its other
 * sources. Category pages (`/apps/category/cli-agent`) load data client-side,
 * so `/apps` (the largest public apps per day/week/month, 60 each on 2026-12-28, + trending) is the widest view.
 *
 * Apps and model usage feed the weekly Trends page. New and stealth models come
 * from the official `/api/v1/models` catalog, fetched daily for the models
 * page (`fetchModelCatalogDaily`).
 */

import { nowMs } from "../core/clock.ts";
import { newItems, type ReportedState } from "../core/report-state.ts";
import type { AlsoLink } from "../core/lines.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * An app's origin URL, or "" when no reader can open it: a `.local` (mDNS) or
 * `localhost` host (birdstrike.local on the 2026-10-26 Radar), or no URL.
 */
export function publicUrl(url: string | null | undefined): string {
  if (!url) return "";
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ? "" : url;
  } catch {
    return "";
  }
}

export interface OpenRouterApp {
  appId: number;
  title: string;
  description: string;
  url: string;
  categories: string[];
  createdAt: string;
  /** Tokens over the last 7 days; 0 when the app is not in the week's list. */
  weekTokens: number;
  /** Its place by tokens among the public apps of the period's list; null when it is not in it. */
  dayRank: number | null;
  weekRank: number | null;
  monthRank: number | null;
  /** Only set for apps on OpenRouter's own "trending" list. */
  growthPercent: number | null;
}

export interface OpenRouterModel {
  slug: string;
  /** Prompt + completion tokens for the snapshot day. */
  tokens: number;
}

/** A catalog entry created in the models page's window, variants included (`selectNewModels`). */
export interface OpenRouterListedModel {
  id: string;
  name: string;
  description: string;
  created: string;
  contextLength: number;
  /** The catalog model this entry is a variant of (a batch copy, a Pro mode), else null (`variantBase`). */
  base: string | null;
  /** Lines the same-event check dropped as repeats of this one, linked after it (`alsoText`). */
  also?: AlsoLink[];
  /** The same-event check dropped its row: saved as listed, never shown (`buildModelsPage`). */
  repeat?: true;
}

/** A New on OpenRouter row: one model, its other new entries as variants (`foldVariants`). */
export interface OpenRouterNewModel extends Omit<OpenRouterListedModel, "base"> {
  variants: { id: string; label: string }[];
}

/** An anonymous pre-release model, usually free for a limited window. */
export interface OpenRouterStealthModel {
  id: string;
  name: string;
  created: string;
  /** `expiration_date` from the catalog (YYYY-MM-DD), when OpenRouter has announced one. */
  expires: string | null;
}

export interface OpenRouterData {
  apps: OpenRouterApp[];
  topModels: OpenRouterModel[];
  topModelsDate: string;
  fetchSuccess: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const APPS_URL = "https://openrouter.ai/apps";
const RANKINGS_URL = "https://openrouter.ai/rankings";
const MODELS_URL = "https://openrouter.ai/api/v1/models";

/** OpenRouter's own app categories that cover agents and coding tools. */
const AGENT_CATEGORIES = new Set([
  "cli-agent",
  "personal-agent",
  "cloud-agent",
  "ide-extension",
  "programming-app",
  "native-app-builder",
]);

/** Agent-category apps are kept down to this week rank. */
const AGENT_MAX_WEEK_RANK = 100;
/** Apps created this recently are kept regardless of category (most apps are uncategorized). */
const NEW_APP_DAYS = 30;
/** Cap on apps sent to the LLM. */
const MAX_APPS = 60;
/** The models page's window, 2 days for a delayed cron; its state drops the models an earlier page listed. */
const LISTED_MODEL_DAYS = 2;

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; daily-diff/1.0)" };

/** 13_694_514_725_528 → "13.69T". OpenRouter token counts span 10^9–10^13. */
export function formatTokens(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  return `${(n / 1e6).toFixed(1)}M`;
}

// ---------------------------------------------------------------------------
// RSC payload parsing
// ---------------------------------------------------------------------------

/**
 * Concatenate all RSC flight chunks into one string. Each chunk is a
 * JSON-encoded string literal; a chunk boundary can fall mid-value, so callers
 * must search the joined text, never individual chunks.
 */
export function extractRscPayload(html: string): string {
  const chunkPattern = /self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g;
  let text = "";
  for (const m of html.matchAll(chunkPattern)) {
    try {
      text += JSON.parse(m[1]!) as string;
    } catch {
      // malformed chunk — skip it
    }
  }
  return text;
}

/**
 * Find the first `"key":[` in `text` whose JSON array passes `accept`, parsing
 * each candidate by bracket-matching while skipping string contents. Returns
 * null when no occurrence is valid JSON that passes. `accept` matters for a
 * generic key: the rankings page has several `"data"` arrays.
 */
export function extractJsonArray(
  text: string,
  key: string,
  accept: (array: unknown[]) => boolean = () => true,
): unknown[] | null {
  const marker = `"${key}":[`;
  for (let start = text.indexOf(marker); start !== -1; start = text.indexOf(marker, start + 1)) {
    const array = parseArrayAt(text, start + marker.length - 1);
    if (array && accept(array)) return array;
  }
  return null;
}

/** The JSON array opening at `from`, or null when it is truncated or not valid JSON. */
function parseArrayAt(text: string, from: number): unknown[] | null {
  let depth = 0;
  let inString = false;
  for (let i = from; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === "\\") i++;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "[" || ch === "{") depth++;
    else if (ch === "]" || ch === "}") {
      depth--;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(text.slice(from, i + 1));
          return Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

interface RawAppEntry {
  app_id: number;
  total_tokens: string;
  app: {
    title: string;
    description: string | null;
    origin_url: string | null;
    created_at: string;
    categories: string[] | null;
  };
}

interface RawTrendingEntry {
  appAnalytics: RawAppEntry;
  growthPercent: number;
}

function isAppEntry(x: unknown): x is RawAppEntry {
  const e = x as RawAppEntry;
  return typeof e?.app_id === "number" && typeof e.app?.title === "string";
}

/**
 * Join the day/week/month lists and the trending list by app id. An app's rank is its place by tokens, the
 * order the page lists them in: the entries' own `rank` contradicts the counts (on 2026-12-28 Hermes Agent
 * had 14.0T and rank 5, pi 12.7T and rank 3).
 */
export function parseOpenRouterApps(html: string): OpenRouterApp[] {
  const text = extractRscPayload(html);
  const apps = new Map<number, OpenRouterApp>();

  const upsert = (e: RawAppEntry): OpenRouterApp => {
    let app = apps.get(e.app_id);
    if (!app) {
      app = {
        appId: e.app_id,
        title: e.app.title,
        description: e.app.description ?? "",
        url: publicUrl(e.app.origin_url),
        categories: e.app.categories ?? [],
        createdAt: e.app.created_at,
        weekTokens: 0,
        dayRank: null,
        weekRank: null,
        monthRank: null,
        growthPercent: null,
      };
      apps.set(e.app_id, app);
    }
    return app;
  };

  for (const period of ["day", "week", "month"] as const) {
    const listed = (extractJsonArray(text, period) ?? [])
      .filter(isAppEntry)
      .map((e) => ({ app: upsert(e), tokens: Number(e.total_tokens) || 0 }))
      .sort((a, b) => b.tokens - a.tokens);
    for (const [i, { app, tokens }] of listed.entries()) {
      if (period === "day") app.dayRank = i + 1;
      if (period === "week") {
        app.weekRank = i + 1;
        app.weekTokens = tokens;
      }
      if (period === "month") app.monthRank = i + 1;
    }
  }

  for (const t of (extractJsonArray(text, "trending") ?? []) as RawTrendingEntry[]) {
    if (!isAppEntry(t?.appAnalytics)) continue;
    upsert(t.appAnalytics).growthPercent = typeof t.growthPercent === "number" ? t.growthPercent : null;
  }

  return [...apps.values()];
}

/**
 * Keep the apps relevant to spotting agents: OpenRouter-trending apps,
 * agent-category apps in the week top 100, and recently created apps of any
 * category. Sorted trending-first, then by best rank.
 */
export function selectAgentApps(apps: OpenRouterApp[], now = nowMs()): OpenRouterApp[] {
  const newCutoff = now - NEW_APP_DAYS * 24 * 60 * 60 * 1000;
  const bestRank = (a: OpenRouterApp) => Math.min(a.dayRank ?? Infinity, a.weekRank ?? Infinity);

  return apps
    .filter(
      (a) =>
        a.growthPercent !== null ||
        (a.categories.some((c) => AGENT_CATEGORIES.has(c)) && bestRank(a) <= AGENT_MAX_WEEK_RANK) ||
        Date.parse(a.createdAt) >= newCutoff,
    )
    .sort(
      (a, b) =>
        Number(b.growthPercent !== null) - Number(a.growthPercent !== null) || bestRank(a) - bestRank(b),
    )
    .slice(0, MAX_APPS);
}

interface RawModelRow {
  date: string;
  model_permaslug: string;
  total_prompt_tokens: number;
  total_completion_tokens: number;
}

/** Top models by tokens from the `/rankings` page's daily snapshot. */
export function parseOpenRouterModels(html: string): { models: OpenRouterModel[]; date: string } {
  const isRow = (r: unknown): r is RawModelRow => typeof (r as RawModelRow)?.model_permaslug === "string";
  const rows = (extractJsonArray(extractRscPayload(html), "data", (a) => a.some(isRow)) ?? []).filter(isRow);
  const date =
    rows
      .map((r) => r.date.slice(0, 10))
      .sort()
      .at(-1) ?? "";
  const byModel = new Map<string, number>();
  for (const r of rows.filter((r) => r.date.startsWith(date))) {
    const tokens = (r.total_prompt_tokens || 0) + (r.total_completion_tokens || 0);
    byModel.set(r.model_permaslug, (byModel.get(r.model_permaslug) ?? 0) + tokens);
  }
  const models = [...byModel.entries()]
    .map(([slug, tokens]) => ({ slug, tokens }))
    .sort((a, b) => b.tokens - a.tokens);
  return { models, date };
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

async function fetchHtml(url: string): Promise<string> {
  const resp = await fetch(url, { headers: { ...HEADERS, Accept: "text/html" } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return resp.text();
}

export interface ApiModel {
  id: string;
  name: string;
  description: string;
  created: number;
  context_length: number;
  expiration_date?: string | null;
}

/**
 * Stealth models live under the `stealth/` namespace (e.g. `stealth/space-bunny-alpha`).
 * Earlier ones were published as `openrouter/<name>-alpha` and described as a
 * "cloaked model"; the description match covers that naming too.
 */
export function isStealthModel(m: Pick<ApiModel, "id" | "description">): boolean {
  return (
    m.id.startsWith("stealth/") ||
    /\b(?:stealth|cloaked|anonymous)\b[^.]{0,40}?\bmodel\b/i.test(m.description ?? "")
  );
}

export function selectStealthModels(models: ApiModel[]): OpenRouterStealthModel[] {
  return models
    .filter(isStealthModel)
    .sort((a, b) => b.created - a.created)
    .map((m) => ({
      id: m.id,
      name: m.name,
      created: new Date(m.created * 1000).toISOString().slice(0, 10),
      expires: m.expiration_date ?? null,
    }));
}

async function fetchModelCatalog(): Promise<ApiModel[]> {
  const resp = await fetch(MODELS_URL, { headers: HEADERS });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const { data } = (await resp.json()) as { data: ApiModel[] };
  return data;
}

/** A Pro entry's link to the model it serves: "the same underlying model as [GPT-6.2 Astra](https://openrouter.ai/openai/gpt-6.2-astra)". */
const SAME_MODEL_RE = /same underlying model as \[[^\]]*\]\(https:\/\/openrouter\.ai\/([^)\s?#]+)\)/i;

/**
 * The id of the model an entry is a variant of, else its own id. A `:batch` or `:free` id is
 * its base's copy when the catalog has the base. A Pro entry is its base's variant only when
 * its description says so (OpenAI's "same underlying model as" link): a `-pro` name alone is
 * no proof (Sonar Pro, MiMo-V2.5-Pro are models of their own).
 */
function variantBase(m: ApiModel, catalogIds: Set<string>): string {
  const colon = m.id.indexOf(":");
  if (colon > 0 && catalogIds.has(m.id.slice(0, colon))) return m.id.slice(0, colon);
  const linked = SAME_MODEL_RE.exec(m.description ?? "")?.[1];
  return linked && linked !== m.id && catalogIds.has(linked) ? linked : m.id;
}

/** A variant's label: its name after its base's ("Pro (batch)" → "Pro batch"), else its id. */
function variantLabel(variant: OpenRouterListedModel, base: OpenRouterListedModel): string {
  if (!variant.name.startsWith(base.name)) return variant.id;
  return variant.name.slice(base.name.length).replace(/[()]/g, "").replace(/\s+/g, " ").trim() || variant.id;
}

/** Catalog entries created in the last `days`, newest first, each with the model it is a variant of. */
export function selectNewModels(data: ApiModel[], days: number, now = nowMs()): OpenRouterListedModel[] {
  const cutoff = now / 1000 - days * 24 * 60 * 60;
  const ids = new Set(data.map((m) => m.id));
  return data
    .filter((m) => m.created >= cutoff)
    .sort((a, b) => b.created - a.created)
    .map((m) => {
      const base = variantBase(m, ids);
      return {
        id: m.id,
        name: m.name,
        description: m.description,
        created: new Date(m.created * 1000).toISOString().slice(0, 10),
        contextLength: m.context_length,
        base: base === m.id ? null : base,
      };
    });
}

/**
 * The New on OpenRouter rows: the entries no earlier page listed (today's count as new, for a
 * same-day re-run), folded. The page and `candidates.json` both use it, so Weekly Diff's source
 * finds every row the page shows.
 */
export function newModelRows(
  entries: OpenRouterListedModel[],
  state: ReportedState | null,
  dateStr: string,
): OpenRouterNewModel[] {
  // Folded after the state filter, so a variant whose base an earlier page listed is its own row.
  return foldVariants(
    newItems(
      entries.map((m) => ({ ...m, published: m.created })),
      state,
      dateStr,
    ),
  );
}

/**
 * One row per model: OpenRouter lists GPT-6.2 Astra four times (its Pro mode and a batch copy
 * of each, 2026-11-17). An entry goes on its base's row when the base is in `entries`, else it
 * is a row of its own if it is a Pro mode (new to the reader) and dropped if it is a batch or
 * free copy (a known model). The models page passes only the entries no earlier page listed,
 * so a Pro mode listed a day after its base gets its own row instead of the reported base's.
 */
export function foldVariants(entries: OpenRouterListedModel[]): OpenRouterNewModel[] {
  const byId = new Map(entries.map((m) => [m.id, m]));
  const rowOf = (m: OpenRouterListedModel, path: string[] = []): OpenRouterListedModel | null => {
    if (!m.base) return m;
    // Entries that name each other as their base go on the cycle's smallest id.
    const loop = path.indexOf(m.base);
    if (loop >= 0) return byId.get([...path.slice(loop), m.id].sort()[0]!)!;
    const base = byId.get(m.base);
    if (base) return rowOf(base, [...path, m.id]);
    return m.id.includes(":") ? null : m;
  };
  const variants = new Map<string, OpenRouterListedModel[]>();
  const rows: OpenRouterListedModel[] = [];
  for (const m of entries) {
    const row = rowOf(m);
    if (row === m) rows.push(m);
    else if (row) variants.set(row.id, [...(variants.get(row.id) ?? []), m]);
  }
  return rows.map(({ base: _, ...m }) => ({
    ...m,
    variants: (variants.get(m.id) ?? [])
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((v) => ({ id: v.id, label: variantLabel(v, { ...m, base: null }) })),
  }));
}

export async function fetchOpenRouterData(): Promise<OpenRouterData> {
  const [apps, top] = await Promise.all([
    fetchHtml(APPS_URL)
      .then((html) => selectAgentApps(parseOpenRouterApps(html)))
      .catch((err): OpenRouterApp[] => {
        console.error(`  [openrouter] apps fetch failed: ${err}`);
        return [];
      }),
    fetchHtml(RANKINGS_URL)
      .then(parseOpenRouterModels)
      .catch((err) => {
        console.error(`  [openrouter] rankings fetch failed: ${err}`);
        return { models: [], date: "" };
      }),
  ]);

  if (apps.length === 0) console.error("  [openrouter] Parsed 0 apps — payload structure may have changed");
  if (top.models.length === 0)
    console.error("  [openrouter] Parsed 0 ranked models — payload structure may have changed");
  console.log(`  [openrouter] ${apps.length} agent apps, ${top.models.length} ranked models`);

  return {
    apps,
    topModels: top.models,
    topModelsDate: top.date,
    fetchSuccess: apps.length > 0 || top.models.length > 0,
  };
}

/** The daily catalog's two lists for the models page. */
export interface ModelCatalog {
  stealth: OpenRouterStealthModel[];
  /** Listed in the last LISTED_MODEL_DAYS, stealth models left out; variants unfolded (`foldVariants`). */
  newModels: OpenRouterListedModel[];
}

/**
 * The catalog, fetched once a day: its stealth models and its newly listed models.
 * Returns null when the catalog could not be fetched — distinct from "none listed".
 */
export async function fetchModelCatalogDaily(now = nowMs()): Promise<ModelCatalog | null> {
  try {
    const catalog = await fetchModelCatalog();
    const stealth = selectStealthModels(catalog);
    const newModels = selectNewModels(
      catalog.filter((m) => !isStealthModel(m)),
      LISTED_MODEL_DAYS,
      now,
    );
    console.log(
      `  [openrouter] ${stealth.length} stealth models: ${stealth.map((m) => m.id).join(", ") || "none"}; ` +
        `${newModels.length} listed in ${LISTED_MODEL_DAYS} days`,
    );
    return { stealth, newModels };
  } catch (err) {
    console.error(`  [openrouter] model catalog fetch failed: ${err}`);
    return null;
  }
}
