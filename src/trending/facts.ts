/**
 * Trends' facts block: the comparisons the Highlights and Signals may make, computed in code
 * from the rows the tables render and the figures the previous weekly run saved. Left to the
 * model, the free model called a likes total "likes gained", gave a +45% row "the largest
 * relative gain on the page" beside a +98% one, and counted a provider over 19 rows after "3 of
 * the top 10" (2026-10-27 check).
 *
 * The facts are changes and shares, which no single row shows. Up to 2026-12-21 they were the
 * tables' leaders with their row numbers, and the prose read as a tour of the tables. Nothing
 * compares figures with different units, or the agents' tables with the data tables. A project the
 * page leaves out for a small gain counts in the shares and the median, and is never named.
 */

import { TRENDS_FACTS as F, TRENDS_REPORT } from "../core/strings.ts";
import { daysBetween } from "../core/date.ts";
import { STAR_GAIN_DAYS } from "../core/github.ts";
import { formatTokens } from "../sources/openrouter.ts";
import { DATA_MIN_GAIN, fmtPercent } from "./rank.ts";

export interface FactsGithubRow {
  fullName: string;
  url: string;
  gain: number | null;
  relative: number | null;
  /** The gain on the previous page's date; null when it was not measured. */
  before: number | null;
  /** Compared, but not on the page: it gained fewer than DATA_MIN_GAIN stars. */
  unlisted?: true;
}

export interface FactsAppRow {
  name: string;
  url: string;
  source: "OpenRouter" | "npm";
  /** Tokens (OpenRouter) or downloads (npm) in the last 7 days. */
  now: number;
  before: number | null;
}

interface FactsModel {
  slug: string;
  tokens: number;
}

export interface TrendsFactsInput {
  /** The page's UTC date. */
  date: string;
  /** The date of the page every `before` comes from; absent on a first run. */
  previousDate?: string;
  apps: FactsAppRow[];
  /** The category tables; `data` marks the data radar's (Data tools), absent for the agents'. */
  tables: { title: string; rows: FactsGithubRow[]; data?: boolean }[];
  /** `previous`: the snapshot the previous page showed. */
  openrouter: { models: FactsModel[]; date: string; previous?: { date: string; models: FactsModel[] } };
  /** `returning`: also on the previous page (🔥). */
  hf: { id: string; url: string; returning: boolean }[];
}

/** A gain counts as faster or slower from this many stars of difference, at twice or half the pace. */
const PACE_MIN_STARS = 50;
const PACE_RATIO = 2;
const MAX_FASTER = 3;
const MAX_SLOWER = 2;
/** A half is quiet when its median project's stars grew less than this in 7 days (data tools 0.2%, agents 8% on 2026-12-21). */
const QUIET_MEDIAN = 0.01;
/** The growth that stands out in a quiet half. */
const QUIET_FLOOR = 0.05;
/** A table is quiet when its largest gain is under this many stars. */
const QUIET_TABLE_STARS = 50;
/** An app's change under this share is "about the same". */
const FLAT_CHANGE = 0.01;
/** A rank move worth a fact. */
const RANK_MOVE = 5;

const fmt = (n: number) => n.toLocaleString("en-US");
const signed = (n: number) => `${n >= 0 ? "+" : ""}${fmt(n)}`;
const share = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;
/** A table heading as the facts name it: without its leading emoji. */
const tableName = (heading: string) => heading.replace(/^\P{L}+/u, "");
const link = (name: string, url: string) => (url ? `[${name}](${url})` : name);
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

function median(ns: number[]): number {
  const s = [...ns].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

type Gained = FactsGithubRow & { gain: number };
const hasGain = (r: FactsGithubRow): r is Gained => r.gain !== null;

function gainFacts({ tables, date, previousDate }: TrendsFactsInput, data: boolean): string[] {
  const half = data ? TRENDS_REPORT.dataHeading : TRENDS_REPORT.agentsHeading;
  const own = tables.filter((t) => (t.data === true) === data);
  const rows = own.flatMap((t) => t.rows.filter(hasGain)).sort((a, b) => b.gain - a.gain);
  const listed = rows.filter((r) => !r.unlisted);
  const [first, second] = rows;
  if (!first) return [];

  const window = F.window(date);
  const at = (r: Gained) => link(r.fullName, r.url);
  const grown = (r: Gained) =>
    `${at(r)}, ${signed(r.gain)}${r.relative !== null ? ` (${fmtPercent(r.relative)})` : ""}`;
  const pace = (r: Gained) => `${at(r)}, ${signed(r.gain)} against ${signed(r.before!)}`;
  const out: string[] = [];

  const leader = first.gain > 0 && !first.unlisted ? first : undefined;
  if (leader) {
    const total = sum(rows.map((r) => Math.max(0, r.gain)));
    out.push(
      F.gainLeader(half, grown(leader), window) +
        (leader.before !== null && previousDate
          ? F.against(signed(leader.before), F.window(previousDate))
          : "") +
        (second && second.gain > 0 && !second.unlisted
          ? F.gainNext((leader.gain / second.gain).toFixed(1), `${at(second)}, ${signed(second.gain)}`)
          : "") +
        (second && second.gain > 0 ? F.gainShare(share(leader.gain, total)) : "") +
        ".",
    );
    const fastest = listed.filter((r) => r.relative !== null).sort((a, b) => b.relative! - a.relative!)[0];
    if (fastest && fastest !== leader) out.push(`${F.gainGrowth(half, grown(fastest), window)}.`);
    if (listed.length < rows.length) out.push(`${F.gainScope(half, DATA_MIN_GAIN)}.`);
  }

  // The leader's own change is in its fact.
  const compared = listed.filter(
    (r) => r !== leader && r.before !== null && Math.abs(r.gain - r.before) >= PACE_MIN_STARS,
  );
  const byChange = (a: Gained, b: Gained) => Math.abs(b.gain - b.before!) - Math.abs(a.gain - a.before!);
  const faster = compared.filter((r) => r.gain > 0 && r.gain >= r.before! * PACE_RATIO && r.gain > r.before!);
  const slower = compared.filter((r) => r.before! > 0 && r.gain * PACE_RATIO <= r.before!);
  const paces = (list: Gained[], max: number) => list.sort(byChange).slice(0, max).map(pace).join("; ");
  if (previousDate) {
    const earlier = F.window(previousDate);
    if (faster.length) out.push(`${F.gainFaster(half, window, earlier, paces(faster, MAX_FASTER))}.`);
    if (slower.length) out.push(`${F.gainSlower(half, window, earlier, paces(slower, MAX_SLOWER))}.`);
  }

  // One fact for the half, so the prose has one sentence on it. A project whose gain was not
  // measured may have moved, so nothing is said of a group that holds one.
  const measured = (t: TrendsFactsInput["tables"][number]) => t.rows.every(hasGain);
  const allMeasured = own.every(measured);
  if (!leader && !allMeasured) return out;
  if (!leader) {
    const quiet = first.gain > 0 ? F.quietLowGain(DATA_MIN_GAIN, window) : F.quietNoGain(window);
    return [...out, `${F.quiet(half, quiet)}.`];
  }
  const quiet: string[] = [];
  const relative = rows.filter((r) => r.relative !== null);
  const middle = relative.length ? median(relative.map((r) => r.relative!)) : QUIET_MEDIAN;
  if (allMeasured && middle < QUIET_MEDIAN) {
    const standouts = relative.filter((r) => r.relative! >= QUIET_FLOOR && !r.unlisted);
    const floor = share(QUIET_FLOOR, 1);
    const except = standouts.length
      ? F.quietExcept(floor, standouts.map(grown).join("; "))
      : F.quietNone(floor, grown(leader));
    quiet.push(F.quietHalf(fmtPercent(middle).replace(/^\+/, ""), window, except));
  }
  const still = own.filter(measured).flatMap((t) => {
    const top = t.rows.filter(hasGain).sort((a, b) => b.gain - a.gain)[0];
    if (!top || top.gain >= QUIET_TABLE_STARS) return [];
    const name = tableName(t.title);
    if (top.gain <= 0) return [F.quietTableNoGain(name)];
    if (top.unlisted) return [F.quietTableLowGain(name, DATA_MIN_GAIN)];
    return [F.quietTable(name, `${at(top)}, ${signed(top.gain)}`)];
  });
  if (still.length) quiet.push(F.quietTables(still.join("; ")));
  if (quiet.length) out.push(`${F.quiet(half, quiet.join(". Also "))}.`);
  return out;
}

/** " grew: a 1 → 2 (+100%); fell: …": every row's figure before and now, grouped by direction. */
function changeList(
  rows: { at: string; now: number; before: number }[],
  figure: (n: number) => string,
): string {
  const list = (pick: (change: number) => boolean) =>
    rows
      .map((r) => ({ ...r, change: r.now / r.before - 1 }))
      .filter((r) => pick(r.change))
      .map((r) => `${r.at} ${figure(r.before)} → ${figure(r.now)} (${fmtPercent(r.change)})`)
      .join(", ");
  const grew = list((c) => c >= FLAT_CHANGE);
  const fell = list((c) => c <= -FLAT_CHANGE);
  const flat = list((c) => Math.abs(c) < FLAT_CHANGE);
  return `${grew && F.appsGrew(grew)}${fell && F.appsFell(fell)}${flat && F.appsFlat(flat)}`.replace(
    /;$/,
    ".",
  );
}

function appFacts({ apps, date, previousDate }: TrendsFactsInput, source: FactsAppRow["source"]): string[] {
  if (!previousDate) return [];
  const [unit, figure] = source === "OpenRouter" ? ["tokens", formatTokens] : ["downloads", fmt];
  const at = (a: FactsAppRow) => link(a.name, a.url);
  const [window, earlier] = [F.window(date), F.window(previousDate)];
  const rows = apps
    .filter((a) => a.source === source && a.before !== null && a.before > 0 && a.now > 0)
    .sort((a, b) => b.now - a.now)
    .map((a) => ({ at: at(a), now: a.now, before: a.before! }));
  if (!rows.length) return [];
  const out = [`${F.apps(source, unit, window, earlier)}:${changeList(rows, figure)}`];
  const unknown = apps.filter((a) => a.source === source && !a.before).sort((a, b) => b.now - a.now);
  if (unknown.length) out.push(`${F.appsUnknown(source, unit, earlier, unknown.map(at).join(", "))}.`);
  // The two largest of every row, so a tool without a figure for the previous page stops the comparison.
  const [first, second] = apps.filter((a) => a.source === source).sort((a, b) => b.now - a.now);
  if (first?.before && second?.before) {
    const before = first.before - second.before;
    const fact = before >= 0 ? F.appsGap : F.appsGapReversed;
    out.push(
      `${fact(
        source,
        at(first),
        at(second),
        `${figure(first.now - second.now)} ${window}`,
        `${figure(Math.abs(before))} ${earlier}`,
      )}.`,
    );
  }
  out.push(F.appsScope(source));
  return out;
}

/** "~anthropic/claude-x" is an alias slug of the same provider. */
function providerOf(slug: string): string {
  const name = slug.replace(/^~/, "");
  return name.includes("/") ? name.split("/")[0]! : F.noProvider;
}

function modelFacts({ models, date, previous }: TrendsFactsInput["openrouter"]): string[] {
  const [first, second] = models;
  if (!first) return [];
  const at = (slug: string) => link(slug, `https://openrouter.ai/${slug}`);
  const before = new Map(previous?.models.map((m, i) => [m.slug, { ...m, rank: i + 1 }]));
  const day = F.onDay(date);
  const earlier = previous ? F.onDay(previous.date) : "";
  const firstBefore = before.get(first.slug)?.tokens;
  const out = [
    F.modelsScope(date, previous?.date),
    F.modelFirst(at(first.slug), formatTokens(first.tokens), day) +
      (firstBefore ? F.against(formatTokens(firstBefore), earlier) : "") +
      (second && second.tokens > 0
        ? F.modelRatio(
            (first.tokens / second.tokens).toFixed(1),
            at(second.slug),
            formatTokens(second.tokens),
          )
        : "") +
      ".",
  ];
  const ofProvider = (list: FactsModel[], provider: string) =>
    list.filter((m) => providerOf(m.slug) === provider);
  const tokens = (list: FactsModel[]) => sum(list.map((m) => m.tokens));

  // The provider with the most tokens listed.
  const provider = [...new Set(models.map((m) => providerOf(m.slug)))]
    .map((p) => ({ p, tokens: tokens(ofProvider(models, p)) }))
    .sort((a, b) => b.tokens - a.tokens)[0]!.p;
  const total = tokens(models);
  const totalBefore = tokens(previous?.models ?? []);
  // 0 when the earlier snapshot listed none of its models: no figure to compare with.
  const ownBefore = tokens(ofProvider(previous?.models ?? [], provider));
  if (total > 0) {
    out.push(
      F.modelShare(provider, share(tokens(ofProvider(models, provider)), total), day) +
        (ownBefore > 0 ? F.against(share(ownBefore, totalBefore), earlier) : "") +
        ".",
    );
  }
  if (!previous?.models.length) return out;

  const days = `${earlier} → ${day}`;
  // Whether one model's rise can have come from the others: only when the others lost as much.
  if (totalBefore > 0) {
    const others = (all: number, own: number) => formatTokens(all - own);
    const own = tokens(ofProvider(models, provider));
    const onlyIn = (list: FactsModel[], than: FactsModel[]) =>
      tokens(list.filter((m) => providerOf(m.slug) !== provider && !than.some((o) => o.slug === m.slug)));
    const [left, joined] = [onlyIn(previous.models, models), onlyIn(models, previous.models)];
    out.push(
      F.modelTotal(days, `${formatTokens(totalBefore)} → ${formatTokens(total)}`) +
        (ownBefore > 0 && total > own && totalBefore > ownBefore
          ? F.modelOthers(provider, `${others(totalBefore, ownBefore)} → ${others(total, own)}`) +
            (left > 0 ? F.modelsLeftList(formatTokens(left)) : "") +
            (joined > 0 ? F.modelsJoinedList(formatTokens(joined)) : "")
          : "") +
        ".",
    );
  }
  const kept = models.flatMap((m) => {
    const old = before.get(m.slug)?.tokens;
    return old ? [{ at: at(m.slug), now: m.tokens, before: old }] : [];
  });
  if (kept.length) out.push(`${F.modelChanges(days)}:${changeList(kept, formatTokens)}`);
  const now = new Set(models.map((m) => m.slug));
  const fresh = models.filter((m) => !before.has(m.slug));
  const own = ofProvider(models, provider);
  const ownFresh = own.filter((m) => fresh.includes(m));
  if (ownFresh.length && ownBefore > 0) {
    out.push(
      `${F.modelReplaced(
        provider,
        days,
        ownFresh.map((m) => `${at(m.slug)} at ${formatTokens(m.tokens)}`).join(", "),
        formatTokens(ownBefore),
        formatTokens(tokens(own)),
      )}.`,
    );
  }
  // Positive: places won.
  const moved = models.flatMap((m, i) => {
    const old = before.get(m.slug);
    return old ? [{ by: old.rank - (i + 1), text: `${at(m.slug)} #${old.rank} → #${i + 1}` }] : [];
  });
  const rise = moved.filter((r) => r.by >= RANK_MOVE).map((r) => r.text);
  const fall = moved.filter((r) => r.by <= -RANK_MOVE).map((r) => r.text);
  if (rise.length) out.push(`${F.modelRise(days, rise.join("; "))}.`);
  if (fall.length) out.push(`${F.modelFall(days, fall.join("; "))}.`);
  if (fresh.length)
    out.push(
      `${F.modelNew(day, earlier, fresh.map((m) => `${at(m.slug)} (${formatTokens(m.tokens)})`).join(", "))}.`,
    );
  const left = previous.models.filter((m) => !now.has(m.slug));
  if (left.length)
    out.push(
      `${F.modelLeft(day, earlier, left.map((m) => `${at(m.slug)} (${formatTokens(m.tokens)} then)`).join(", "))}.`,
    );
  return out;
}

function hfFacts({ hf, date, previousDate }: TrendsFactsInput): string[] {
  if (!hf.length) return [];
  if (!previousDate) return [F.hfOrder];
  const list = (returning: boolean) =>
    hf
      .filter((r) => r.returning === returning)
      .map((r) => link(r.id, r.url))
      .join(", ");
  const [fresh, stayed] = [list(false), list(true)];
  return [
    F.hfOrder,
    ...(fresh ? [`${F.hfNew(date, previousDate, fresh)}.`] : []),
    ...(stayed ? [`${F.hfStayed(date, previousDate, stayed)}.`] : []),
  ];
}

/** The facts block for the Trends prose prompt, one `- ` line per fact; "" when no table has rows. */
export function trendsFacts(input: TrendsFactsInput): string {
  const facts = [
    ...gainFacts(input, false),
    ...gainFacts(input, true),
    ...appFacts(input, "OpenRouter"),
    ...appFacts(input, "npm"),
    ...modelFacts(input.openrouter),
    ...hfFacts(input),
  ];
  const apart = input.previousDate ? daysBetween(input.previousDate, input.date) : STAR_GAIN_DAYS;
  if (facts.length && apart < STAR_GAIN_DAYS)
    facts.unshift(F.overlap(input.previousDate!, STAR_GAIN_DAYS - apart));
  return facts.map((f) => `- ${f}`).join("\n");
}
