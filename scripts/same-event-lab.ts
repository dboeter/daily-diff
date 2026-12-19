/**
 * Same-event lab (Roadbook T-168, `.scratch/same-event-all/spec.md`): runs the same-event check over
 * published days as their pages showed them, so the pairs the spec counted can be checked against
 * what the check drops, and its Jev cost measured, without a daily run. Writes only to
 * `.scratch/same-event-all/lab/`.
 *
 * Usage (TYPESAFE_API_KEY): node --env-file=.env --import tsx scripts/same-event-lab.ts <from> <to> [--warmup N]
 *
 * A day's lines are its `candidates.json` items whose link a line of its pages outside Highlights
 * carries (a story under `## Spotted` is a Spotted row, else project News), and its
 * `talked-about.json` rows. The `--warmup` published days before <from> (default 2) only fill the
 * shown-lines log. Per day, in the pipeline's order: the code layer (a release shown on an earlier
 * day, a Commission copy by title), `dropLineRepeats` over the Tracked lines,
 * `dropShownRepeats` over the stories, `dropSameDayNewsRepeats` per pool and `dropSameDayRepeats`
 * over the Spotted and talked-about rows (as shown: no refill). The kept lines go into the log.
 * Verdicts are cached in `lab/verdicts.json`, so a re-run asks only what changed.
 */

import fs from "node:fs";
import path from "node:path";
import { linkKey, type SpottedLog, type Story, type StorySource } from "../src/spotted/pool.ts";
import { POLICY_REPORT, reportFileIds, type ReportId } from "../src/core/strings.ts";
import { pageRows } from "../src/weekly/source.ts";
import {
  earlierDayLines,
  nextShownLines,
  type Line,
  type LineKind,
  type ShownLinesLog,
} from "../src/core/lines.ts";
import {
  dropLineRepeats,
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  lineEarlier,
  type Earlier,
  type SameEventVerdicts,
} from "../src/spotted/same-event.ts";
import { loadItemsFile, saveItemsFile, type AskJev } from "../src/core/jev.ts";
import {
  commissionTitle,
  withoutCommissionCopies,
  type PolicyItem,
  type PolicyState,
} from "../src/policy/items.ts";
import { asStateItem, type DataState, type VendorItem } from "../src/data/vendors.ts";
import { newItems } from "../src/core/report-state.ts";

const LAB_DIR = path.join(".scratch", "same-event-all", "lab");
const VERDICTS_FILE = path.join(LAB_DIR, "verdicts.json");
const REPORT_FILE = path.join(LAB_DIR, "report.md");
const PAGES: ReportId[] = ["ai-agents", "ai-models", "policy", "data-platforms", "data-stack", "trends"];

interface Candidate {
  page: string;
  kind: string;
  source: string;
  title: string;
  url: string;
  published?: string;
  text?: string;
}

const KIND: Record<string, LineKind> = {
  release: "release",
  "hot-issue": "hot_issue",
  "lab-post": "lab_post",
  "vendor-note": "vendor_note",
  "policy-item": "policy_item",
  model: "openrouter_model",
};

const read = <T>(file: string): T | null =>
  fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf-8")) as T) : null;

/** Every page line outside the cut sections, with its `##` heading. */
function pageLines(day: string): { page: string; h2: string; line: string }[] {
  const out: { page: string; h2: string; line: string }[] = [];
  for (const page of PAGES) {
    // A day before the page-id rename has its files under the old ids.
    const file = reportFileIds(page)
      .map((name) => path.join("digests", day, `${name}.md`))
      .find((f) => fs.existsSync(f));
    if (!file) continue;
    let h2 = "";
    for (const line of pageRows(fs.readFileSync(file, "utf-8")).split("\n")) {
      const heading = /^## (.+)$/.exec(line)?.[1];
      if (heading !== undefined) h2 = heading.trim();
      else if (line.trim()) out.push({ page, h2, line });
    }
  }
  return out;
}

const letters = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** The day's shown lines: Tracked items and stories its pages link, and its talked-about rows. */
/** A Tracked line's publish date (a vendor note's date), by line id. */
const publishedOf = new Map<string, string>();

function dayLines(day: string): {
  tracked: Line[];
  stories: { story: Story; kind: LineKind; page: string }[];
} {
  const candidates = read<Candidate[]>(path.join("digests", day, "candidates.json")) ?? [];
  const lines = pageLines(day);
  const sharing = new Map<string, number>();
  for (const c of candidates) sharing.set(`${c.kind} ${c.url}`, (sharing.get(`${c.kind} ${c.url}`) ?? 0) + 1);
  const tracked: Line[] = [];
  const stories: { story: Story; kind: LineKind; page: string }[] = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    const byTitle = (sharing.get(`${c.kind} ${c.url}`) ?? 0) > 1;
    const on = lines.find(
      (l) =>
        l.line.includes(`](${c.url})`) &&
        (!byTitle || letters(l.line).includes(letters(c.title).slice(0, 30))),
    );
    if (!on) continue;
    const kind =
      c.kind === "policy-item" && on.h2 === POLICY_REPORT.newsHeading ? "policy_news" : KIND[c.kind];
    const id = `${c.kind}:${c.url}${byTitle ? `#${letters(c.title).slice(0, 30)}` : ""}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (kind) {
      if (c.published) publishedOf.set(id, c.published.slice(0, 10));
      tracked.push({
        id,
        kind,
        page: on.page,
        title: c.title,
        url: c.url,
        ...(c.text ? { description: c.text.slice(0, 300) } : {}),
        label: c.source,
      });
    } else if (c.kind === "community-post" && on.h2 !== "News & discussion") {
      // A feed post a data project took as news (its section links it): compared as project news.
      stories.push({
        story: {
          id: `post:${linkKey(c.url)}`,
          source: "hn",
          title: c.title,
          url: c.url,
          discussionUrl: c.url,
          points: 0,
          comments: 0,
          ...(c.text ? { description: c.text.slice(0, 300) } : {}),
          published: c.published ?? `${day}T00:00:00Z`,
        },
        kind: "project_news",
        page: on.page,
      });
    } else if (c.kind === "story") {
      const source = (
        /news\.ycombinator/.test(c.source)
          ? "hn"
          : c.source.toLowerCase().includes("lobste")
            ? "lobsters"
            : c.source.toLowerCase().includes("dev")
              ? "devto"
              : "hn"
      ) as StorySource;
      stories.push({
        story: {
          id: `story:${linkKey(c.url)}`,
          source,
          title: c.title,
          url: c.url,
          discussionUrl: c.url,
          points: 0,
          comments: 0,
          ...(c.text ? { description: c.text.slice(0, 300) } : {}),
          published: c.published ?? `${day}T00:00:00Z`,
        },
        kind: on.h2 === "Spotted" ? "spotted_story" : "project_news",
        page: on.page,
      });
    }
  }
  for (const t of read<
    {
      id: string;
      source: StorySource;
      title: string;
      url: string;
      discussionUrl: string;
      points: number;
      comments: number;
    }[]
  >(path.join("digests", day, "talked-about.json")) ?? []) {
    stories.push({ story: { ...t, published: `${day}T00:00:00Z` }, kind: "talked_about", page: "overview" });
  }
  return { tracked, stories };
}

const publishedDays = (): string[] =>
  fs
    .readdirSync("digests")
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && fs.existsSync(path.join("digests", d, "candidates.json")))
    .sort();

/** Jev, through the API directly so the lab sees `usage` when the response carries it. */
const calls: { chars: number; usage?: unknown }[] = [];
const ask: AskJev = async (state, questions, apiKey) => {
  const body = JSON.stringify({ model: "jev-latest", state, questions });
  const res = await fetch("https://api.typesafe.ai/v1/systemone", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = (await res.json()) as { model: string; answers: unknown; usage?: unknown };
  calls.push({ chars: body.length, ...(json.usage ? { usage: json.usage } : {}) });
  return json;
};

async function main(): Promise<void> {
  const [from, to] = process.argv.slice(2);
  if (!from || !to) throw new Error("usage: same-event-lab.ts <from> <to> [--warmup N]");
  const w = process.argv.indexOf("--warmup");
  const warmup = w >= 0 ? Number(process.argv[w + 1]) : 2;
  const all = publishedDays();
  const days = all.filter((d) => d >= from && d <= to);
  const warm = all.filter((d) => d < from).slice(-warmup);
  fs.mkdirSync(LAB_DIR, { recursive: true });
  const apiKey = process.env["TYPESAFE_API_KEY"];
  let cache = loadItemsFile<SameEventVerdicts["items"][string]>(
    VERDICTS_FILE,
    "lab",
  ) as SameEventVerdicts | null;
  let log: ShownLinesLog = { items: {} };
  const spotted: SpottedLog = { items: {} };
  const shownReleases: Record<string, string> = {};
  const policyState: PolicyState = { reported: {}, titles: {} };
  const dataState: DataState = { reported: {} };
  const isPolicy = (k: LineKind) => k === "policy_item" || k === "policy_news";
  const record = (
    day: string,
    tracked: Line[],
    stories: { story: Story; kind: LineKind; page: string }[],
  ) => {
    log = nextShownLines(
      log,
      [...tracked, ...stories.map((s) => ({ ...s.story, kind: s.kind, page: s.page, label: "" }))],
      day,
    );
    for (const { story } of stories)
      spotted.items[story.id] = { ...story, firstSeen: day, lastSeen: day, shown: day };
    for (const l of tracked) {
      if (l.kind === "release") shownReleases[l.id] = day;
      if (isPolicy(l.kind)) policyState.reported[l.id] = day;
      if (l.kind === "policy_item") policyState.titles![commissionTitle(l.title)] = l.id;
    }
  };
  for (const day of warm) {
    const { tracked, stories } = dayLines(day);
    record(day, tracked, stories);
  }

  const report: string[] = [`# Same-event lab, ${from} to ${to} (warm-up: ${warm.join(", ") || "none"})`, ""];
  for (const day of days) {
    const { tracked: all, stories } = dayLines(day);
    const callsBefore = calls.length;
    // The code layer.
    const sameItem: string[] = [];
    const releaseKept = all.filter((l) => {
      if (l.kind !== "release" || !shownReleases[l.id] || shownReleases[l.id] === day) return true;
      sameItem.push(`release ${l.title}: shown on ${shownReleases[l.id]}`);
      return false;
    });
    const asPolicy = (l: Line): PolicyItem => ({
      id: l.id,
      title: l.title,
      link: l.url,
      published: `${day}T00:00:00Z`,
      description: l.description ?? "",
      source: l.label,
      jurisdiction: "eu",
      jevOnly: false,
    });
    const policies = releaseKept.filter((l) => isPolicy(l.kind));
    const copies = withoutCommissionCopies(policies.map(asPolicy), policyState, day);
    const policyIds = new Set(newItems(copies.items, policyState, day).map((i) => i.id));
    sameItem.push(...copies.sameItems.map((s) => `policy ${s.title}: ${s.reason}`));
    const asVendor = (l: Line): VendorItem => ({
      id: l.id,
      vendor: "databricks",
      source: l.label,
      title: l.title,
      link: l.url,
      date: publishedOf.get(l.id) ?? day,
      description: "",
    });
    const vendors = releaseKept.filter((l) => l.kind === "vendor_note");
    const vendorIds = new Set(
      newItems(
        vendors.map((v) => asStateItem(asVendor(v))),
        dataState,
        day,
      ).map((i) => i.id),
    );
    const tracked = releaseKept.filter(
      (l) =>
        (!isPolicy(l.kind) || policyIds.has(l.id)) &&
        (l.kind !== "vendor_note" || vendorIds.has(asStateItem(asVendor(l)).id)),
    );
    for (const v of vendors) dataState.reported[asStateItem(asVendor(v)).id] = day;

    // The Jev layer, in the pipeline's order.
    const earlierDays = earlierDayLines(log, day).map((l): Earlier => ({
      id: l.id,
      kind: l.kind,
      title: l.title,
      url: l.url,
      ...(l.description ? { description: l.description } : {}),
      day: l.shown,
    }));
    const lineCheck = await dropLineRepeats(tracked, { apiKey, cache, dateStr: day, ask, earlierDays });
    cache = lineCheck.nextCache;
    const above = lineCheck.kept.map(lineEarlier);
    const shown = await dropShownRepeats(
      stories.map((s) => s.story),
      { apiKey, cache, dateStr: day, ask, log: spotted, earlierLines: earlierDays },
    );
    cache = shown.nextCache;
    const kept = new Set(shown.kept.map((s) => s.id));
    // The data news pool spans both data pages (one pool, split onto two pages in 2026-12).
    const poolPages: Record<string, string[]> = {
      "ai-agents": ["ai-agents"],
      "data-platforms": ["data-platforms", "data-stack"],
    };
    const keptOf = (kind: LineKind, page?: string) =>
      stories
        .filter(
          (s) =>
            s.kind === kind &&
            kept.has(s.story.id) &&
            (!page || (poolPages[page] ?? [page]).includes(s.page)),
        )
        .map((s) => s.story);
    const newsDrops: { story: Story; of?: Earlier }[] = [];
    const news: Story[] = [];
    for (const pool of ["ai-agents", "data-platforms"]) {
      const poolNews = keptOf("project_news", pool).filter((s) => !s.id.startsWith("post:"));
      const posts = keptOf("project_news", pool).filter((s) => s.id.startsWith("post:"));
      const r = await dropSameDayNewsRepeats(poolNews, pool, {
        apiKey,
        cache,
        dateStr: day,
        ask,
        above,
        posts,
      });
      newsDrops.push(
        ...posts.filter((p) => r.postRepeats.includes(p.id)).map((p) => ({ story: p, of: r.of.get(p.id) })),
      );
      cache = r.nextCache ?? cache;
      newsDrops.push(...r.repeats.map((s) => ({ story: s, of: r.of.get(s.id) })));
      news.push(...poolNews.filter((s) => !r.repeats.includes(s)));
    }
    const rows = [...keptOf("spotted_story"), ...keptOf("talked_about")];
    const sameDay = await dropSameDayRepeats(
      news,
      (removed) => {
        const left = rows.filter((s) => !removed.has(s.id));
        return { selection: left, shown: left };
      },
      { apiKey, cache, dateStr: day, ask, above },
    );
    cache = sameDay.nextCache;

    const removedStories = new Set(
      [...shown.repeats, ...newsDrops.map((d) => d.story), ...sameDay.repeats].map((s) => s.id),
    );
    record(
      day,
      lineCheck.kept,
      stories.filter((s) => kept.has(s.story.id) && !removedStories.has(s.story.id)),
    );

    const dayCalls = calls.slice(callsBefore);
    const fmtOf = (o?: Earlier) => (o ? ` — kept: ${o.title} (${o.kind}${o.day ? `, ${o.day}` : ""})` : "");
    report.push(
      `## ${day}`,
      "",
      `Lines: ${tracked.length} Tracked (${all.length - tracked.length} left out by the code layer), ${stories.length} stories. ` +
        `Jev calls asked: ${dayCalls.length} (request size ${dayCalls.reduce((n, c) => n + c.chars, 0)} characters).`,
      "",
      ...sameItem.map((s) => `- same item: ${s}`),
      ...lineCheck.trace
        .filter((r) => r.repeat)
        .map((r) => `- Tracked repeat: ${r.title} (${r.kind}) — of: ${r.of?.title} (${r.of?.day})`),
      ...shown.repeats.map((s) => `- story repeat of an earlier day: ${s.title}`),
      ...newsDrops.map((d) => `- news repeat: ${d.story.title}${fmtOf(d.of)}`),
      ...sameDay.repeats.map((s) => `- same-day row repeat: ${s.title}${fmtOf(sameDay.of.get(s.id))}`),
      "",
    );
    fs.writeFileSync(path.join(LAB_DIR, `${day}-trace.json`), JSON.stringify(lineCheck.trace, null, 1));
    if (cache) saveItemsFile(cache, VERDICTS_FILE);
  }
  const usage = calls.filter((c) => c.usage).map((c) => c.usage);
  report.push(
    "## Cost",
    "",
    `Asked ${calls.length} Jev calls over ${days.length} days; request size ${calls.reduce((n, c) => n + c.chars, 0)} characters.`,
    usage.length
      ? `Usage reported by the API: ${JSON.stringify(usage.slice(0, 3))} …`
      : "The API reported no usage.",
    "",
  );
  fs.writeFileSync(REPORT_FILE, report.join("\n"));
  console.log(report.join("\n"));
  fs.writeFileSync(path.join(LAB_DIR, "calls.json"), JSON.stringify(calls));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
