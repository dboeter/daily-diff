/**
 * What the day's run could and could not check: `coverage.json`, and one line under the morning edition.
 * On 2027-01-01 EUR-Lex and the European Parliament gave no answer and Data & AI Policy had no page, which
 * read as a day without policy news.
 */

import {
  COVERAGE,
  LIVE_REPORT_IDS,
  MODELS_PAGE,
  REPORTS,
  SPOTTED,
  WEEKLY_REPORT_IDS,
  type ReportId,
} from "../core/strings.ts";

export interface SourceCheck {
  name: string;
  /** The page its items stand on; none for a check that serves every page. */
  page?: ReportId;
  ok: boolean;
}

/** Why a daily page is missing: nothing new, or items it could not be written from. */
export interface MissingPage {
  id: ReportId;
  reason: "quiet" | "not_written";
}

/** The daily pages a run did not save. Policy is the one left out when its model call fails (`buildPolicyReport`). */
export const missingPages = (
  saved: ReadonlySet<ReportId>,
  { hasPolicyItems }: { hasPolicyItems: boolean },
): MissingPage[] =>
  LIVE_REPORT_IDS.filter((id) => !WEEKLY_REPORT_IDS.includes(id) && !saved.has(id)).map((id) => ({
    id,
    reason: id === "policy" && hasPolicyItems ? "not_written" : "quiet",
  }));

export interface Coverage {
  /** The line as the edition shows it, in plain text. */
  line: string;
  answered: number;
  total: number;
  failed: { name: string; page?: ReportId }[];
  missing: MissingPage[];
}

/** Named before "and N more": a day with more has lost its network, not a source. */
const FAILED_MAX = 6;

/** A page's feeds as its fetch counted them: null is a failed one. */
interface FeedFetch {
  fetchSuccess: boolean;
  counts?: Record<string, number | null>;
}

const feedChecks = (
  counts: Record<string, number | null>,
  pageOf: (name: string) => ReportId,
): SourceCheck[] =>
  Object.entries(counts).map(([name, count]) => ({ name, page: pageOf(name), ok: count !== null }));

/**
 * One check per feed, and a failed one for all of them when the fetch broke before it counted any, or for the
 * selection when it broke after: the feeds then answered, and no one looked at what they held.
 */
function pageChecks(page: ReportId, { counts = {}, fetchSuccess }: FeedFetch): SourceCheck[] {
  const checks = feedChecks(counts, () => page);
  if (fetchSuccess || (checks.length && checks.every((c) => !c.ok))) return checks;
  return [
    ...checks,
    { name: checks.length ? COVERAGE.selection : COVERAGE.allOf(REPORTS[page].name), page, ok: false },
  ];
}

/** What every fetch of a daily run says of itself, a check per source. The weekly pages' sources are left out. */
export function sourceChecks(run: {
  projects: {
    page: ReportId;
    fetches: { config: { name: string }; fetchFailed?: boolean; issuesFailed?: boolean }[];
  }[];
  labs: { site: keyof typeof MODELS_PAGE.labs; fetchSuccess: boolean; changelogFailed?: boolean }[];
  hasCatalog: boolean;
  stories: Record<keyof typeof SPOTTED.sources, boolean>;
  policy: FeedFetch;
  vendor: FeedFetch;
  community: { counts: Record<string, number | null>; pageOf: (feed: string) => ReportId };
  advisoriesRead: boolean;
  securityJudged: boolean;
}): SourceCheck[] {
  return [
    ...run.projects.flatMap(({ page, fetches }) =>
      fetches.map((f): SourceCheck => ({
        name: f.issuesFailed ? COVERAGE.issuesOf(f.config.name) : f.config.name,
        page,
        ok: !f.fetchFailed && !f.issuesFailed,
      })),
    ),
    ...run.labs.map((l): SourceCheck => ({
      name: l.changelogFailed ? COVERAGE.changelogOf(MODELS_PAGE.labs[l.site]) : MODELS_PAGE.labs[l.site],
      page: "ai-models",
      ok: l.fetchSuccess && !l.changelogFailed,
    })),
    { name: COVERAGE.openRouter, page: "ai-models", ok: run.hasCatalog },
    ...pageChecks("data-platforms", run.vendor),
    ...pageChecks("policy", run.policy),
    ...feedChecks(run.community.counts, run.community.pageOf),
    { name: SPOTTED.sources.hn, ok: run.stories.hn },
    { name: SPOTTED.sources.lobsters, ok: run.stories.lobsters },
    { name: SPOTTED.sources.devto, ok: run.stories.devto },
    { name: COVERAGE.advisories, ok: run.advisoriesRead },
    { name: COVERAGE.securityCheck, ok: run.securityJudged },
  ];
}

/** "EUR-Lex, European Parliament (Data & AI Policy)": the failed sources, those of a page together. */
function failedText(failed: Coverage["failed"]): string {
  const shown = failed.slice(0, FAILED_MAX);
  const pages = [...new Set(shown.map((f) => f.page))];
  const groups = pages.map((page) => {
    const names = shown.filter((f) => f.page === page).map((f) => f.name);
    return page ? `${names.join(", ")} (${REPORTS[page].name})` : names.join(", ");
  });
  const more = failed.length - shown.length;
  return [...groups, ...(more ? [COVERAGE.more(more)] : [])].join("; ");
}

/** The day's coverage. Pure: what each fetcher said of itself in, the line out. */
export function buildCoverage(checks: SourceCheck[], missing: MissingPage[]): Coverage {
  const failed = checks.filter((c) => !c.ok).map(({ ok: _ok, ...c }) => c);
  const answered = checks.length - failed.length;
  const isPartly = (id: ReportId): boolean => failed.some((f) => f.page === id);
  const quiet = missing.filter((m) => m.reason === "quiet").map((m) => m.id);
  const names = (ids: ReportId[]): string => ids.map((id) => REPORTS[id].name).join(", ");
  const sentences = [
    COVERAGE.answered(answered, checks.length),
    failed.length ? COVERAGE.notChecked(failedText(failed)) : "",
    quiet.some((id) => !isPartly(id)) ? COVERAGE.quiet(names(quiet.filter((id) => !isPartly(id)))) : "",
    quiet.some(isPartly) ? COVERAGE.partlyQuiet(names(quiet.filter(isPartly))) : "",
    missing.some((m) => m.reason === "not_written")
      ? COVERAGE.notWritten(names(missing.filter((m) => m.reason === "not_written").map((m) => m.id)))
      : "",
  ];
  return { line: sentences.filter(Boolean).join(" "), answered, total: checks.length, failed, missing };
}

/** An edition with the line under it. */
export const withCoverage = (markdown: string, { line }: Pick<Coverage, "line">): string =>
  `${markdown.trimEnd()}\n\n*${line}*\n`;

/** Whether a paragraph is the coverage line, which is no story. */
export const isCoverageLine = (paragraph: string): boolean => COVERAGE.opening.test(paragraph.trim());

/** `coverage.json`'s line, for a day without an edition; null when the file is missing or malformed. */
export function coverageLineOf(file: unknown): string | null {
  const line = (file as Partial<Coverage> | null)?.line;
  return typeof line === "string" && line ? line : null;
}
