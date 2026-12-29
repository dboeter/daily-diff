/**
 * The page builders (`buildXxxReport`): LLM calls + report Markdown, plus the
 * source's state file (labs, models, trending caches) once its report is built.
 * main() writes the report files and opens the issues once every report is
 * in, so each report's bar can link the others.
 */

import { nowMs } from "../core/clock.ts";
import {
  DATA_REPORT,
  MSG,
  nothingNew,
  POLICY_REPORT,
  PROJECT_SCOPE,
  REPORTS,
  REPORT_META,
  SECTIONS,
  MODELS_PAGE,
  TRENDS_FACTS,
  TRENDS_REPORT,
  WEEKLY_REPORT,
  reportHeading,
  type ReportId,
} from "../core/strings.ts";
import {
  buildPolicySummariesPrompt,
  buildTrendingSummariesPrompt,
  buildHfSummariesPrompt,
  buildTrendsCheckPrompt,
  buildTrendsProsePrompt,
  buildTrendsSummariesPrompt,
  buildPolicyProsePrompt,
  buildDataSummariesPrompt,
  buildDataProsePrompt,
  buildModelsSummariesPrompt,
  labPostsNoHighlightNote,
  storiesNoHighlightNote,
  modelSources,
  dropNoHighlightRows,
  isEmptyHighlight,
  type NoHighlightRow,
  isGroupOrAbsenceBullet,
  buildArticleRevisionPrompt,
  buildWeeklyArticlePrompt,
  takeEntryMarkers,
  type HighlightLink,
} from "./prompts-pages.ts";
import type { EntryIndex } from "./entries.ts";
import {
  generateBody,
  generateOr,
  markLlmRerouted,
  saveFile,
  autoGenFooter,
  LLM_TOKENS_LISTING,
  warnStep,
} from "../core/llm.ts";
import type { LlmProvider } from "../providers/index.ts";
import type { Candidate } from "./candidates.ts";
import {
  buildWeekSource,
  type GitHubFetch,
  type SecurityEvent,
  type WeekDay,
  type WeekSource,
} from "../weekly/source.ts";
import { fetchGitHubObject } from "../weekly/week.ts";
import {
  LLM_TOKENS_WRITER,
  WEEKLY_CALL_LABEL,
  WEEKLY_REVISION_LABEL,
  weeklyWriter,
} from "../weekly/writer.ts";
import { articleIssues, eventsIn, isRevisionOf } from "../weekly/article.ts";
import { isChangelogEntry } from "../sources/claude-changelog.ts";
import {
  nextLabsState,
  saveLabsState,
  type LabsFetchResult,
  type LabPost,
  type LabsState,
} from "../sources/labs.ts";
import { loadReportedState, newItems, nextReportedState, saveReportedState } from "../core/report-state.ts";
import type { TrendingData } from "../trending/compose.ts";
import { saveTrendingVerdicts } from "../trending/classify.ts";
import { saveMatchState } from "../trending/match.ts";
import {
  CATEGORIES,
  isDataCategory,
  lastWeekKeys,
  previousRun,
  previousRunDate,
  saveStarHistory,
  summaryRows,
  type Category,
  type GithubRow,
} from "../trending/rank.ts";
import { trendsFacts, type FactsAppRow, type TrendsFactsInput } from "../trending/facts.ts";
import { repoContext, withRepoContext } from "../trending/context.ts";
import { trendsNews } from "../trending/news.ts";
import { continuesSignal, sameShape, trendsProseIssues } from "../trending/prose.ts";
import {
  AGENTS_HIGHLIGHTS_FOCUS,
  MODELS_HIGHLIGHTS_FOCUS,
  NO_MODEL_NEWS_NOTE,
  buildPageHighlightsPrompt,
  buildProjectDigestPrompt,
  hasActivity,
  type ProjectActivity,
} from "./prompts.ts";
import type { GitHubRelease, RepoConfig } from "../core/github.ts";
import {
  renderHfTable,
  renderOpenRouterUsage,
  titleOnlyNews,
  titleOnlyStories,
  unconfirmedClaims,
  unsummarizedRows,
  buildProjectReportContent,
  buildStealthSection,
  groupsMarkdown,
  highlightsOnly,
  tidyHighlights,
  signListItems,
  isNewStealthModel,
  renderLabPostsTable,
  renderNewModelsTable,
  renderResearchTable,
  renderTrendingTables,
  renderPolicyTable,
  nestHeadings,
  renderVendorTables,
  renderVendorActions,
  renderAdvisories,
  renderReleaseTable,
  renderSpottedTable,
  urgentActions,
  renderCommunityTable,
  policyTitleLabel,
  type ProjectGroup,
} from "./markdown.ts";
import {
  numberRows,
  checkCodeTokens,
  dropInputTalk,
  parseRowSummaries,
  spliceTables,
  summaryText,
  TABLES_MARKER,
  tidyTrendsSummaries,
} from "./summarized-table.ts";
import { hfKeys, hfReleaseRows, type HfData, type HfRow } from "../sources/huggingface.ts";
import type { ResearchPaper } from "../trending/research.ts";
import { POLICY_STATE_FILE, type PolicyData, type PolicyItem } from "../policy/items.ts";
import { POLICY_VERDICTS_FILE } from "../policy/relevance.ts";
import { nearPolicyDeadlines, renderDeadlines } from "../policy/deadlines.ts";
import { newModelRows, type ModelCatalog } from "../sources/openrouter.ts";
import {
  DATA_STACK_STATE_FILE,
  DATA_STATE_FILE,
  stackVendorData,
  type DataState,
  type VendorData,
} from "../data/vendors.ts";
import { DATA_VERDICTS_FILE } from "../data/relevance.ts";
import type { Advisory } from "../data/advisories.ts";
import {
  COMMUNITY_VERDICTS_FILE,
  judgeCommunityPosts,
  loadCommunityVerdicts,
  selectCommunityPosts,
  unshownPosts,
  type CommunityJudgment,
  type CommunityPost,
  type CommunityVerdicts,
  type CommunityRow,
} from "../data/community.ts";
import type { CommunityFeed } from "../core/config.ts";
import { saveItemsFile, type AskJev } from "../core/jev.ts";
import { commitWrites, planWrites } from "../core/new-items.ts";
import { DATA_PAGE_OF_SECTION, type DataPageId, type DataSectionKey } from "../core/config.ts";
import { linkKey, type SpottedSection, type Story, type StoryRow } from "../spotted/pool.ts";

/** A finished report: main() writes its file and opens its issue (title and label from REPORTS). */
export interface SavedReport {
  id: ReportId;
  content: string;
  /** Each Highlight's entry (`takeEntryMarkers`), for highlight-entries.json; a page without numbered Highlights has none. */
  highlightLinks?: HighlightLink[];
}

/**
 * H1, the meta line, rule, body, footer. The footer brings its own separator,
 * so a body ending in one (Trends' tables, the models page's stealth section)
 * loses it.
 */
function assembleReport(id: ReportId, dateStr: string, meta: string, body: string): string {
  const trimmed = body.replace(/\n\n---(?:\n\n)?$/, "");
  return `${reportHeading(id, dateStr)}\n\n${meta}\n\n---\n\n${trimmed}${autoGenFooter()}`;
}

// ---------------------------------------------------------------------------
// Trends page — weekly, see WEEKLY_REPORT_WEEKDAY in date.ts
// ---------------------------------------------------------------------------

/** What the Trends page is built from; main() gathers it. */
export interface TrendsInput {
  trending: TrendingData;
  hf: HfData;
  /** The week's papers (`weekPapers`). */
  papers: ResearchPaper[];
  /** The week's most discussed stories (`mostDiscussed`), summarized in main()'s Spotted call. */
  stories: { rows: StoryRow[]; summaries: Map<number, string> };
  /** The days before, of `CONTEXT_DAYS`: the news for the prose and the lines under its Signals. */
  days?: WeekDay[];
  /** null: no key, so the run's own model writes the page. A test passes its own. */
  writer?: LlmProvider | null;
}

/**
 * A daily page's Highlights section from its prose call: only that section, without the bullets that
 * say nothing (`isEmptyHighlight`) or are about rows that make no Highlight, tidied (tidyHighlights), and without the entry markers, whose
 * entries are the bullets' links (`takeEntryMarkers`). A failed call leaves the failure notice.
 */
function pageHighlights(
  prose: string | null,
  noHighlight: readonly NoHighlightRow[],
  tag: string,
  entries: EntryIndex,
  /** The page's projects: that one has a new version is no Highlight yet. */
  groups: readonly ProjectGroup[],
  alsoDrop?: (bullet: string) => boolean,
): { section: string; links: HighlightLink[] } {
  const isEmpty = isEmptyHighlight(groups.flatMap((g) => g.activities.map((a) => a.config.name)));
  return takeEntryMarkers(
    tidyHighlights(
      dropNoHighlightRows(
        highlightsOnly(prose ?? MSG.summaryFailed),
        noHighlight,
        tag,
        (bullet) => isEmpty(bullet) || alsoDrop?.(bullet) === true,
      ),
      tag,
    ),
    entries,
    tag,
  );
}

/**
 * One of Trends' calls, by the writer. Trends is built before the LLM health gate and was a page
 * before the writer wrote it, so a call the writer fails (after `callLlm`'s retries) goes to the
 * run's own model at that model's budget, as every call does without a writer. That failure is
 * no lost call: it is `rerouted` in the trace and a warning on the run page.
 */
async function writtenOr<T>(
  writer: LlmProvider | null,
  tag: string,
  prompt: string,
  fallback: T,
  maxTokens?: number,
  onReroute?: () => void,
): Promise<string | T> {
  if (writer) {
    console.log(`  [${tag}] Calling the writer...`);
    try {
      return await generateBody(prompt, LLM_TOKENS_WRITER, tag, writer);
    } catch (err) {
      markLlmRerouted(tag);
      onReroute?.();
      warnStep(
        `[${tag}] The writer's call failed, the run's own model writes it: ${String(err).split("\n")[0]}`,
      );
    }
  }
  return generateOr(tag, prompt, fallback, maxTokens);
}

/**
 * The Trends prose after the writer's own check of its claims (`buildTrendsCheckPrompt`). The draft
 * stands when there is no writer, when the check fails, and when its answer is not the same page
 * with other words (`sameShape`).
 */
async function checkedClaims(
  draft: string,
  page: string,
  facts: string,
  news: string,
  writer: LlmProvider | null,
): Promise<string> {
  if (!writer) return draft;
  console.log("  [trends] Checking the claims...");
  try {
    const prompt = buildTrendsCheckPrompt(draft, page, facts, news);
    const checked = await generateBody(prompt, LLM_TOKENS_WRITER, "trends-check", writer);
    if (sameShape(draft, checked, `${page}\n${facts}\n${news}`)) return checked;
    warnStep("[trends] The check's answer is not the draft with corrections: the draft stands");
  } catch (err) {
    markLlmRerouted("trends-check");
    warnStep(`[trends] The check of the claims failed, the draft stands: ${String(err).split("\n")[0]}`);
  }
  return draft;
}

/**
 * The Trends prose's link check: a Signals paragraph without a Markdown link is logged and
 * dropped while a linked one remains, so the section never goes empty; a Highlights bullet
 * without one is logged only. The paragraph on a quiet part of the page is kept without one. The prompt asks for links, and the free model left 2 of 3
 * Highlights and all but one Signal without one (2026-10-27 check).
 */
export function checkTrendsLinks(prose: string): string {
  const hasLink = (s: string) => /\]\([^)\s]+\)/.test(s);
  const at = prose.indexOf(TABLES_MARKER);
  const head = at === -1 ? prose : prose.slice(0, at);
  for (const bullet of head.split("\n").filter((l) => /^\s*[-*] /.test(l))) {
    if (!hasLink(bullet)) console.log(`  [trends] Highlight without a link: ${bullet.trim().slice(0, 80)}`);
  }
  if (at === -1) return prose;
  const tail = prose.slice(at + TABLES_MARKER.length);
  const heading = `## ${SECTIONS.signals}`;
  const h = tail.indexOf(heading);
  if (h === -1) return prose;
  // A Signal is a list item (with its indented continuation lines) or a paragraph; a heading is
  // never one, and is always kept. What goes on with a Signal shares its link (`continuesSignal`).
  const lines = tail.slice(h + heading.length).split("\n");
  const signals: number[][] = [];
  let open: number[] | null = null;
  lines.forEach((line, n) => {
    const text = line.trim();
    const last = signals.at(-1);
    if (!text || text.startsWith("#")) open = null;
    else if (last && continuesSignal(lines[last[0]!]!.trim(), text)) last.push(n);
    else if (/^([-*]|\d+[.)])\s/.test(text) || !open) signals.push((open = [n]));
    else open.push(n);
  });
  const textOf = (s: number[]) => s.map((n) => lines[n]!.trim()).join(" ");
  const unlinked = signals.filter(
    (s) => !hasLink(textOf(s)) && !textOf(s).startsWith(TRENDS_FACTS.quietLead),
  );
  for (const s of unlinked) console.log(`  [trends] Signal without a link: ${textOf(s).slice(0, 80)}`);
  if (!unlinked.length || !signals.some((s) => hasLink(textOf(s)))) return prose;
  const dropped = new Set(unlinked.flat());
  const body = lines
    .filter((_, n) => !dropped.has(n))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return `${prose.slice(0, at + TABLES_MARKER.length)}${tail.slice(0, h)}${heading}\n\n${body}\n`;
}

/** What the prose call and its checks need, from a built page or a saved one (`scripts/trends-prose.ts`). */
export interface TrendsProseInput {
  page: string;
  dateStr: string;
  facts: TrendsFactsInput;
  noHighlight: readonly NoHighlightRow[];
  /** The days before, whose items give the writer the week's news and code its context lines. */
  days: WeekDay[];
  writer: LlmProvider | null;
}

/**
 * The page with its Highlights and Signals: the prose call over the page and the code-computed
 * facts, checked (`checkTrendsLinks`, `trendsProseIssues`), with the context lines code adds. A
 * failed call leaves the notice under Highlights.
 */
export async function writeTrendsProse(input: TrendsProseInput): Promise<string> {
  const { page, dateStr, noHighlight, days, writer } = input;
  const facts = trendsFacts(input.facts);
  const news = trendsNews(days, dateStr, facts);
  let checker = writer;
  const draft = await writtenOr(
    writer,
    "trends",
    buildTrendsProsePrompt(
      page,
      dateStr,
      noHighlight.map((r) => r.name),
      facts,
      news,
    ),
    null,
    LLM_TOKENS_LISTING,
    // A writer that just failed is not asked again: its retries take minutes.
    () => (checker = null),
  );
  const tables = `---\n\n${page}\n\n---`;
  if (draft === null) return spliceTables(`## ${SECTIONS.highlights}\n\n${MSG.summaryFailed}`, tables);
  const prose = await checkedClaims(draft, page, facts, news, checker);
  // Signed first: a Highlight opened with the sign but no marker is a bullet only after it.
  // Tightened, not capped: the prompt's own limit stands for Trends.
  const checked = checkTrendsLinks(
    dropNoHighlightRows(tidyHighlights(signListItems(prose), "trends", Infinity), noHighlight, "trends"),
  );
  for (const issue of trendsProseIssues(checked, facts)) console.log(`  [trends] ${issue}`);
  return spliceTables(withRepoContext(checked, repoContext(days, dateStr), dateStr), tables);
}

/** The facts' input: the rows compared for the page, each beside its figure of the previous weekly run. */
function trendsFactsInput(
  { trending }: TrendsInput,
  hfTableRows: readonly HfRow[],
  dateStr: string,
): TrendsFactsInput {
  const report = trending.report;
  const history = report?.nextStarHistory;
  // One date for every earlier figure: a field that run could not measure stays without a
  // comparison, and never falls back to an older run's figures under this date.
  const previousDate = previousRunDate(Object.keys(history?.reported ?? {}), dateStr);
  const ofPrevious = <T>(byDate: Record<string, T> | undefined): T | undefined =>
    previousDate === undefined ? undefined : byDate?.[previousDate];
  const gains = ofPrevious(history?.gains) ?? {};
  const figures = history?.figures?.[dateStr] ?? {};
  const figuresBefore = ofPrevious(history?.figures) ?? {};
  const usage = ofPrevious(history?.modelUsage);
  const reportedBefore = new Set(ofPrevious(history?.reported));
  // One entry per tool and source: a tool merged from two npm packages counts them together, and
  // has an earlier figure only when each of them has one.
  const apps = (report?.radar ?? []).flatMap((r) =>
    (["OpenRouter", "npm"] as const).flatMap((source): FactsAppRow[] => {
      const keys = r.keys
        .map((k) => k.toLowerCase())
        .filter((k) => k.startsWith(`${source.toLowerCase()}:`) && figures[k] !== undefined);
      if (!keys.length) return [];
      const total = (of: Record<string, number>) => keys.reduce((n, k) => n + of[k]!, 0);
      const before = keys.every((k) => figuresBefore[k] !== undefined) ? total(figuresBefore) : null;
      return [{ name: r.name, url: r.url, source, now: total(figures), before }];
    }),
  );
  return {
    date: dateStr,
    ...(previousDate !== undefined && { previousDate }),
    apps,
    // With the data rows left out for a small gain: that little moved in a group rests on them.
    tables: CATEGORIES.flatMap((category) => {
      const rowsOf = (groups: { category: Category; rows: GithubRow[] }[] | undefined) =>
        groups?.find((g) => g.category === category)?.rows ?? [];
      const rows = [
        ...rowsOf(report?.categories),
        ...rowsOf(report?.slow).map((r) => ({ ...r, unlisted: true as const })),
      ];
      if (!rows.length) return [];
      return {
        title: TRENDS_REPORT.categoryTitles[category],
        rows: rows.map((r) => ({ ...r, before: gains[r.fullName.toLowerCase()] ?? null })),
        ...(isDataCategory(category) && { data: true }),
      };
    }),
    openrouter: {
      models: trending.openrouter.topModels,
      date: trending.openrouter.topModelsDate,
      ...(usage && {
        previous: {
          date: usage.date,
          models: Object.entries(usage.tokens).map(([slug, tokens]) => ({ slug, tokens })),
        },
      }),
    },
    hf: hfTableRows.map((r) => ({
      id: r.id,
      url: r.url,
      returning: hfKeys(r).some((k) => reportedBefore.has(k)),
    })),
  };
}

/**
 * The weekly Trends page: Highlights, Agents & coding tools (the Radar and
 * agent category tables), Data tools (the data radar's tables),
 * Models, Research, Most discussed, Signals. An empty section is left out; the
 * page is null when every section is. First round, in parallel: the trending
 * row summaries, the Hugging Face row summaries and the Research rows'
 * call (the Most discussed rows come summarized from main()'s Spotted call).
 * Second round: the prose call over the page rendered from them and the
 * code-computed changes (`trendsFacts`) writes Highlights and Signals (`writeTrendsProse`),
 * checkTrendsLinks drops a Signal (a list item or paragraph) without a link, code adds what the
 * digest showed about a Signal's repositories, and spliceTables puts the page between them; a row
 * showing "—" is named to it as no Highlight. A failed summaries call shows the
 * descriptions (Hugging Face: task and size), a failed prose call the notice
 * under Highlights.
 */
export async function buildTrendsReport(
  input: TrendsInput,
  utcStr: string,
  dateStr: string,
): Promise<SavedReport | null> {
  const T = TRENDS_REPORT;
  const { trending, hf } = input;
  const report = trending.report;
  const rows = report ? summaryRows(report) : [];
  const { hasHf, hasOpenRouter } = modelSources(hf, trending.openrouter);
  const hfTableRows = hasHf ? numberRows(hfReleaseRows(hf.models)) : [];
  // The weekly state carries last week's 🔥 keys and usage ranking; without a ranked report, neither.
  const history = report?.nextStarHistory;
  const papers = numberRows(input.papers);
  const stories = input.stories.rows;
  if (!rows.length && !hasHf && !hasOpenRouter && !papers.length && !stories.length) {
    console.log("  [trends] No trending rows, models, papers or stories, skipping report.");
    return null;
  }
  const writer = input.writer === undefined ? weeklyWriter() : input.writer;
  if (!writer) console.log("  [trends] ANTHROPIC_API_KEY is not set: the run's own model writes the page.");

  const [summaries, models, rowSummaries] = await Promise.all([
    rows.length
      ? writtenOr(
          writer,
          "trending-summaries",
          buildTrendingSummariesPrompt(rows, dateStr),
          "",
          LLM_TOKENS_LISTING,
        )
      : "",
    hfTableRows.length
      ? writtenOr(writer, "trends-hf-summaries", buildHfSummariesPrompt(hfTableRows, dateStr), "")
      : "",
    papers.length
      ? writtenOr(
          writer,
          "trends-summaries",
          buildTrendsSummariesPrompt(papers, dateStr),
          "",
          LLM_TOKENS_LISTING,
        )
      : "",
  ]);

  const rowMap = parseRowSummaries(rowSummaries);
  const trendingSummaries = tidyTrendsSummaries(parseRowSummaries(summaries), report);
  const hfSummaries = tidyTrendsSummaries(parseRowSummaries(models));
  const tables = report ? renderTrendingTables(report, trendingSummaries) : "";
  const dataTables = report ? renderTrendingTables(report, trendingSummaries, "data") : "";
  const hfTable = renderHfTable(
    hfTableRows,
    hfSummaries,
    history ? lastWeekKeys(history, dateStr) : new Set(),
  );
  const page = [
    // The tables' own `##` headings go below the section's.
    tables && `## ${T.agentsHeading}\n\n${nestHeadings(tables, 3)}`,
    dataTables && `## ${T.dataHeading}\n\n${nestHeadings(dataTables, 3)}`,
    (hasOpenRouter || hfTable) &&
      `## ${T.modelsHeading}\n\n${nestHeadings(
        [
          renderOpenRouterUsage(
            trending.openrouter.topModels,
            trending.openrouter.topModelsDate,
            previousRun(history?.modelRanking, dateStr),
          ),
          hfTable,
        ]
          .filter(Boolean)
          .join("\n\n"),
        3,
      )}`,
    renderResearchTable(papers, rowMap),
    renderSpottedTable(stories, input.stories.summaries, T.mostDiscussedHeading),
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");
  const noHighlight = unsummarizedRows(report, trendingSummaries, hfTableRows, hfSummaries);
  const tableRows = (pick: (c: Category) => boolean) =>
    (report?.categories ?? []).filter((c) => pick(c.category)).reduce((n, c) => n + c.rows.length, 0);
  const body = await writeTrendsProse({
    page,
    dateStr,
    facts: trendsFactsInput(input, hfTableRows, dateStr),
    noHighlight,
    days: input.days ?? [],
    writer,
  });
  const content = assembleReport(
    "trends",
    dateStr,
    REPORT_META.line(
      [
        T.counts(
          (report?.radar.length ?? 0) + tableRows((c) => !isDataCategory(c)),
          tableRows(isDataCategory),
          trending.openrouter.topModels.length + hfTableRows.length,
          papers.length,
          stories.length,
        ),
        REPORT_META.sources(T.sources),
      ],
      utcStr,
    ),
    body,
  );

  // Only once the page exists.
  if (report?.traceFile) {
    console.log(`  Saved ${saveFile(report.traceFile, dateStr, "trending-trace.json")}`);
  }
  if (report?.nextMatches) saveMatchState(report.nextMatches);
  if (report?.nextTrendingVerdicts) saveTrendingVerdicts(report.nextTrendingVerdicts);
  if (history) {
    // The Hugging Face rows join the week's keys, so next week's table can mark 🔥.
    const shown = [...(history.reported?.[dateStr] ?? []), ...hfTableRows.flatMap(hfKeys)];
    saveStarHistory({ ...history, reported: { ...history.reported, [dateStr]: shown } });
  }

  return { id: "trends", content };
}

// ---------------------------------------------------------------------------
// Weekly Diff — weekly, the week's article (src/weekly/)
// ---------------------------------------------------------------------------

/** What the article is built from (`loadWeek`). A test passes its own `writer` and `fetchGitHub`. */
export interface WeeklyInput {
  /** The week's days, oldest first; the last is the run's own. */
  days: WeekDay[];
  vendorNotes: Candidate[];
  /** null: no key, so no article. */
  writer?: LlmProvider | null;
  fetchGitHub?: GitHubFetch;
}

/** The links of `article` that `source` does not hold: a link the writer did not take from a row. */
export function linksOutside(article: string, source: string): string[] {
  const links = [...article.matchAll(/\]\((https?:[^)\s]+)\)/g)].flatMap((m) => m[1] ?? []);
  return [...new Set(links)].filter((url) => !source.includes(url));
}

/**
 * The article, revised once by its writer when it breaks its length or format (`articleIssues`). The
 * draft stands, with a warning, when the call fails, puts nothing right, says something the draft
 * does not or drops a security event (`isRevisionOf`).
 */
async function inFormat(draft: string, writer: LlmProvider, security: SecurityEvent[]): Promise<string> {
  const issues = articleIssues(draft);
  if (!issues.length) return draft;
  console.log(`  [weekly] Revising the article: ${issues.join(" ")}`);
  const prompt = buildArticleRevisionPrompt(draft, issues, eventsIn(draft, security));
  try {
    const revised = (await generateBody(prompt, LLM_TOKENS_WRITER, WEEKLY_REVISION_LABEL, writer)).trim();
    if (articleIssues(revised).length < issues.length && isRevisionOf(draft, revised, security))
      return revised;
    warnStep(`[weekly] The revision is not the draft put right, the draft stands: ${issues.join(" ")}`);
  } catch (err) {
    markLlmRerouted(WEEKLY_REVISION_LABEL);
    warnStep(`[weekly] The revision failed, the draft stands: ${String(err).split("\n")[0]}`);
  }
  return draft;
}

/**
 * Weekly Diff: one article on the week, the model's own text from the lede to the last section.
 * It is built after the LLM health gate and by another provider, so no outcome of it fails the
 * run: without a key, without an item, with a failed call, or when `week` or the source builder
 * throws (logged), there is no page.
 */
export async function buildWeeklyReport(
  week: () => WeeklyInput,
  utcStr: string,
  dateStr: string,
): Promise<SavedReport | null> {
  let writer: LlmProvider;
  let source: WeekSource;
  let from: string;
  try {
    const input = week();
    const chosen = input.writer === undefined ? weeklyWriter() : input.writer;
    if (!chosen) {
      warnStep("[weekly] ANTHROPIC_API_KEY is not set: no Weekly Diff page.");
      return null;
    }
    writer = chosen;
    from = input.days[0]?.date ?? dateStr;
    source = await buildWeekSource(input.days, input.vendorNotes, input.fetchGitHub ?? fetchGitHubObject);
  } catch (err) {
    // Every other page is built and not yet written: an unreadable day folder or a fetch that
    // throws costs this page only.
    warnStep(`[weekly] No Weekly Diff page: ${String(err).split("\n")[0]}`);
    return null;
  }
  if (!source.items) {
    console.log("  [weekly] The week's pages showed no item, skipping report.");
    return null;
  }
  console.log(`  [weekly] ${source.items} items, ${source.text.length} characters of source.`);
  const draft = await generateOr(
    WEEKLY_CALL_LABEL,
    buildWeeklyArticlePrompt(source.text, from, dateStr, source.security),
    null,
    LLM_TOKENS_WRITER,
    writer,
  );
  if (draft === null) return null;
  const article = await inFormat(draft.trim(), writer, source.security);
  const outside = linksOutside(article, source.text);
  if (outside.length) warnStep(`[weekly] ${outside.length} link(s) not in the source: ${outside.join(", ")}`);
  const W = WEEKLY_REPORT;
  // Counts, sources and the time, as on every other page: no writer, no reading note.
  const meta = REPORT_META.line(
    [W.items(source.items), REPORT_META.sources(W.sources(from, dateStr))],
    utcStr,
  );
  return { id: "weekly", content: assembleReport("weekly", dateStr, meta, article) };
}

// ---------------------------------------------------------------------------
// Agents report — daily
// ---------------------------------------------------------------------------

/**
 * The agents report: Highlights, one section per group
 * (agents, agent tooling; their LLM summaries come from main()) and Spotted. One LLM
 * call: Highlights over the rendered groups and the Spotted table, none when
 * no project is active and Spotted is empty (then there is no Highlights). A
 * failed call leaves the failure notice under the heading.
 */
export async function buildAgentsReport(
  groups: ProjectGroup[],
  spotted: SpottedSection,
  utcStr: string,
  dateStr: string,
): Promise<SavedReport> {
  const spottedMd = renderSpottedTable(spotted.rows, spotted.summaries);
  const titleOnly = [...titleOnlyStories(spotted.rows, spotted.summaries), ...titleOnlyNews(groups)];
  const claims = unconfirmedClaims(spotted.rows, groups);
  let highlights = "";
  let highlightLinks: HighlightLink[] = [];
  if (groups.some((g) => g.activities.some(hasActivity)) || spottedMd) {
    const bodyMd = [...groupsMarkdown(groups), spottedMd].filter(Boolean).join("\n\n");
    const entries: EntryIndex = new Map();
    const prose = await generateOr(
      "agents-highlights",
      buildPageHighlightsPrompt(
        REPORTS["ai-agents"].name,
        bodyMd,
        AGENTS_HIGHLIGHTS_FOCUS,
        dateStr,
        storiesNoHighlightNote(
          titleOnly.map((r) => r.name),
          claims.map((r) => r.name),
        ),
        entries,
      ),
      null,
      LLM_TOKENS_LISTING,
    );
    ({ section: highlights, links: highlightLinks } = pageHighlights(
      prose,
      [...titleOnly, ...claims],
      "agents",
      entries,
      groups,
    ));
  }
  const content = buildProjectReportContent({
    heading: reportHeading("ai-agents", dateStr),
    utcStr,
    groups,
    period: PROJECT_SCOPE.period,
    ...(highlights ? { preamble: `${highlights}\n\n---\n\n` } : {}),
    trailingCounts: REPORT_META.spotted(spotted.rows.length),
    ...(spottedMd ? { epilogue: `\n\n---\n\n${spottedMd}` } : {}),
    footer: autoGenFooter(),
  });
  return { id: "ai-agents", content, highlightLinks };
}

// ---------------------------------------------------------------------------
// Models page (Anthropic, OpenAI, Google DeepMind and Meta AI posts, OpenRouter's new and stealth models) — daily
// ---------------------------------------------------------------------------

/** `digests/models-state.json`: the OpenRouter models a page listed (model id → UTC date). */
export const MODELS_STATE_FILE = "digests/models-state.json";

/**
 * Lab announcements rows; the rest is one "N more posts not shown." line. A launch day fits: 22 December
 * 2026 had 9 posts and 8 changelog entries.
 */
export const LAB_POSTS_MAX = 20;

/**
 * The labs' new posts (sitemaps, Meta AI's index page), newest first, then the Claude changelog's entries:
 * of a launch page and its changelog note the same-event check keeps the first. A first-crawled lab only
 * gets a count line: every URL it lists is new.
 */
export function labPosts(labs: LabsFetchResult[]): LabPost[] {
  return labs
    .filter((r) => !r.isFirstRun)
    .flatMap((r) => r.newItems)
    .sort(
      (a, b) =>
        Number(isChangelogEntry(a.url)) - Number(isChangelogEntry(b.url)) ||
        b.lastmod.localeCompare(a.lastmod),
    );
}

/**
 * The labs' new posts, a post without page text (OpenAI's pages answer 403 on CI; a Meta AI post
 * whose page fetch failed) given the description of a Hacker News story with its link: the linked
 * page's own meta description. Not a Lobste.rs story's, which opens with the submitter's words, and
 * the summaries prompt reads it as the lab's page text. A post with page text keeps it.
 */
export function labPostsWithStoryText(labs: LabsFetchResult[], stories: Story[]): LabsFetchResult[] {
  const described = new Map<string, string>();
  for (const s of stories) {
    if (s.source === "hn" && s.description && !described.has(linkKey(s.url)))
      described.set(linkKey(s.url), s.description);
  }
  return labs.map((r) => ({
    ...r,
    newItems: r.newItems.map((p) =>
      p.content.trim() ? p : { ...p, content: described.get(linkKey(p.url)) ?? p.content },
    ),
  }));
}

/**
 * The models page: Highlights, Lab announcements (the labs' new posts from their
 * sitemaps or index page, newest first, at most LAB_POSTS_MAX; a lab on its first
 * crawl gets one line with its count instead), New on OpenRouter (models listed in the last 2 days
 * that no earlier page listed), the stealth table (always shown) and Spotted.
 * Two LLM calls: the posts' and models' row summaries, then Highlights over the
 * rendered sections. A failed summaries call shows the descriptions, a failed
 * Highlights call the failure notice. A post without page text (after
 * `labPostsWithStoryText`) shows "—" and makes no Highlight
 * (`dropNoHighlightRows`). Null when there is no new post, new
 * model, 🆕 stealth model or Spotted row. The labs state is saved either way (with
 * a page as `nextLabsState`), the models state only once the page is built.
 */
export async function buildModelsPage(
  labs: LabsFetchResult[],
  labsState: LabsState,
  catalog: ModelCatalog | null,
  spotted: SpottedSection,
  utcStr: string,
  dateStr: string,
  stateFile = MODELS_STATE_FILE,
  now = nowMs(),
): Promise<SavedReport | null> {
  const P = MODELS_PAGE;
  const posts = labPosts(labs);
  const shownPosts = numberRows(posts.slice(0, LAB_POSTS_MAX));
  const state = loadReportedState(stateFile);
  const listed = catalog?.newModels ?? [];
  // Every new entry is saved, variants included, so none comes back as a row of its own.
  const fresh = newItems(
    listed.map((m) => ({ ...m, published: m.created })),
    state,
    dateStr,
  );
  // A row the same-event check dropped (`repeat`) is saved as listed with the rest, never shown.
  const models = numberRows(
    newModelRows(listed, state, dateStr).filter((m) => !m.repeat),
    shownPosts.length,
  );
  const newStealth = (catalog?.stealth ?? []).some((m) => isNewStealthModel(m, now));
  const firstCrawls = labs
    .filter((r) => r.isFirstRun && r.totalDiscovered)
    .map((r) => P.firstCrawl(P.labs[r.site], r.totalDiscovered));
  const isEmpty =
    !posts.length && !firstCrawls.length && !models.length && !newStealth && !spotted.rows.length;
  saveLabsState(isEmpty ? labsState : nextLabsState(labsState, labs));
  console.log("  [models] Labs state saved.");
  if (isEmpty) {
    console.log(`  [models] ${P.noContent}`);
    return null;
  }

  const summaries = checkCodeTokens(
    parseRowSummaries(
      shownPosts.length + models.length > 0
        ? await generateOr(
            "models-summaries",
            buildModelsSummariesPrompt(shownPosts, models, dateStr),
            "",
            LLM_TOKENS_LISTING,
          )
        : "",
    ),
    new Map([
      ...shownPosts.map((p): [number, string] => [p.n, `${p.title} ${p.url} ${p.content ?? ""}`]),
      ...models.map((m): [number, string] => [
        m.n,
        `${m.name} ${m.id} ${m.variants.map((v) => v.id).join(" ")} ${m.description ?? ""}`,
      ]),
    ]),
    "models-summaries",
  );
  // A post without page text (OpenAI's pages answer 403, Meta's may) has only its URL slug: its row shows
  // "—" whatever the model wrote, and it makes no Highlight (Oracle Apps In Chatgpt, 2026-10-28).
  const noText = shownPosts.filter((p) => !p.content.trim());
  for (const p of noText) summaries.delete(p.n);
  const failed = labs.filter((r) => !r.fetchSuccess).map((r) => P.siteFailed(P.labs[r.site]));
  const labBody = [
    shownPosts.length
      ? renderLabPostsTable(shownPosts, summaries)
      : labs.some((r) => !r.isFirstRun)
        ? P.noPosts
        : "",
    posts.length > LAB_POSTS_MAX ? P.morePosts(posts.length - LAB_POSTS_MAX) : "",
    ...firstCrawls,
    ...failed,
  ]
    .filter(Boolean)
    .join("\n\n");
  const modelsBody =
    catalog === null
      ? P.catalogUnavailable
      : models.length
        ? renderNewModelsTable(models, summaries)
        : P.noModels;
  // A section with nothing to show is named in one line instead of a heading over a placeholder.
  const sections = [
    {
      name: P.emptyNames.labs,
      md: `## ${P.labHeading}\n\n${labBody}`,
      empty: !labBody || labBody === P.noPosts,
    },
    {
      name: P.emptyNames.models,
      md: `## ${P.modelsHeading}\n\n${modelsBody}`,
      empty: modelsBody === P.noModels,
    },
    {
      name: P.emptyNames.stealth,
      md: buildStealthSection(catalog?.stealth ?? null, now),
      empty: catalog?.stealth?.length === 0,
    },
  ];
  const empty = sections.filter((s) => s.empty).map((s) => s.name);
  const tracked = [
    ...sections.filter((s) => !s.empty).map((s) => s.md),
    ...(empty.length ? [nothingNew(empty)] : []),
  ];
  const spottedMd = renderSpottedTable(spotted.rows, spotted.summaries);
  const titleOnly = titleOnlyStories(spotted.rows, spotted.summaries);
  const claims = unconfirmedClaims(spotted.rows, []);
  // The Highlights call reads everything below Highlights: a 🆕 stealth model is this page's news too.
  const bodyMd = [...tracked, spottedMd].filter(Boolean).join("\n\n");
  const entries: EntryIndex = new Map();
  const prose = await generateOr(
    "models-highlights",
    buildPageHighlightsPrompt(
      REPORTS["ai-models"].name,
      bodyMd,
      MODELS_HIGHLIGHTS_FOCUS,
      dateStr,
      // Each note is one rule line of the prompt.
      [
        shownPosts.length || models.length
          ? labPostsNoHighlightNote(noText.map((p) => p.title))
          : NO_MODEL_NEWS_NOTE,
        storiesNoHighlightNote(
          titleOnly.map((r) => r.name),
          claims.map((r) => r.name),
        ),
      ]
        .filter(Boolean)
        .join("\n- ") || undefined,
      entries,
    ),
    null,
    LLM_TOKENS_LISTING,
  );
  const { section: highlights, links: highlightLinks } = pageHighlights(
    prose,
    [...noText.map((p) => ({ name: p.title, url: p.url })), ...titleOnly, ...claims],
    "models",
    entries,
    [],
  );

  const meta = REPORT_META.line(
    [P.counts(posts.length, models.length), REPORT_META.spotted(spotted.rows.length)],
    utcStr,
  );
  const body = `${[highlights, ...tracked].map((s) => `${s}\n\n---\n\n`).join("")}${spottedMd}`;
  saveReportedState(nextReportedState(state, fresh, dateStr), stateFile);
  return {
    id: "ai-models",
    content: assembleReport("ai-models", dateStr, meta, body),
    highlightLinks,
  };
}

// ---------------------------------------------------------------------------
// Policy report
// ---------------------------------------------------------------------------

/**
 * Two LLM calls, like trending: row summaries and the prose around the
 * code-rendered table. A failed summaries call leaves the descriptions in the
 * table; a failed prose call skips the report.
 */
export async function buildPolicyReport(
  policyData: PolicyData,
  utcStr: string,
  dateStr: string,
  stateFile = POLICY_STATE_FILE,
  verdictsFile = POLICY_VERDICTS_FILE,
): Promise<SavedReport | null> {
  // The trace, the verdicts and the observed state before the no-items skip, unlike the trending
  // cache: on a day Jev drops every item there is no report, and the dropped items would be asked
  // again every day until they leave the feed's age window.
  const files = { state: stateFile, verdicts: verdictsFile, trace: "policy-trace.json" };
  const writes = planWrites(policyData);
  commitWrites(writes.onFetched, files, dateStr);
  if (!policyData.fetchSuccess || policyData.items.length === 0) {
    console.log(`  [policy] ${policyData.fetchSuccess ? POLICY_REPORT.noNewItems : POLICY_REPORT.noData}`);
    return null;
  }
  const { items } = policyData;
  const tables = (summaries: Map<number, string>) =>
    renderPolicyTable(items, summaries, renderDeadlines(policyData.deadlines));
  const entries: EntryIndex = new Map();
  const [summaries, prose] = await Promise.all([
    generateOr(
      "policy-summaries",
      buildPolicySummariesPrompt(items, dateStr, policyData.readerProfile),
      "",
      LLM_TOKENS_LISTING,
    ),
    generateOr(
      "policy",
      buildPolicyProsePrompt(
        renderPolicyTable(items, new Map()),
        dateStr,
        policyData.readerProfile,
        nearPolicyDeadlines(policyData.deadlines, items, dateStr),
        entries,
      ),
      null,
      LLM_TOKENS_LISTING,
    ),
  ]);
  if (prose === null) return null;

  const sources = [...new Set(items.map((i) => i.source))].join(" + ");
  const meta = REPORT_META.line(
    [POLICY_REPORT.newItemsCount(items.length), REPORT_META.sources(sources)],
    utcStr,
  );
  const { section: highlights, links: highlightLinks } = takeEntryMarkers(
    highlightsOnly(prose),
    entries,
    "policy",
  );
  const body = spliceTables(
    highlights,
    "---\n\n" +
      tables(
        checkCodeTokens(
          dropInputTalk(parseRowSummaries(summaries), "policy-summaries"),
          new Map(items.map((i) => [i.n, `${i.title} ${i.description}`])),
          "policy-summaries",
        ),
      ),
  );
  // Only once the report exists.
  commitWrites(writes.onReported, files, dateStr);
  return { id: "policy", content: assembleReport("policy", dateStr, meta, body), highlightLinks };
}

// ---------------------------------------------------------------------------
// Data report (Databricks, Snowflake, the open-source data stack) — daily
// ---------------------------------------------------------------------------

/** A Releases this week row: a stable release no earlier report showed. */
export interface ReleaseRow {
  /** `release:<owner/repo>@<tag>`, its entry in the data state's `reported`. */
  key: string;
  project: RepoConfig;
  release: GitHubRelease;
}

/** One repo section of the data report (config.yml `databricks`, `snowflake`, `data_stack`). */
export interface DataSection {
  key: DataSectionKey;
  subject: string;
  /** Every tracked project, active or not, in config order. */
  activities: ProjectActivity[];
}

/** The data report's community feed posts of the day (`src/data/community.ts`). */
export interface CommunityInput {
  feeds: CommunityFeed[];
  /** The fetched posts no project took as news: the News & discussion candidates. */
  posts: CommunityPost[];
  /**
   * The posts a project took as news. One its section links is recorded with the report; one the
   * model left out (a passing mention) joins `posts`.
   */
  matchedPosts: CommunityPost[];
  /** Items per feed (null: failed), for the trace's `sources` header. */
  counts: Record<string, number | null>;
  /**
   * Links the report's Spotted rows show (`linkKey`s), on every page: a post with one is `repeat`.
   * Not the agents pool's project news: the two pools claim links apart (AGENTS.md, Data
   * engineering), so a post an agents project shows as news can still be a data row.
   */
  taken: Set<string>;
  /**
   * The same-event check over the selected rows (main()'s `dropPostRepeats`): the ids it drops are
   * not listed, and are recorded as shown with the rest, since their event showed. `leftOut`: the ids of
   * the `matchedPosts` no section links, which do not show above the rows.
   */
  dropRepeats?: (rows: CommunityRow[], leftOut: ReadonlySet<string>) => Promise<ReadonlySet<string>>;
  /** main()'s verdicts on every unshown post, made before news matching; without it the builder judges `posts`, with `jev`. */
  judgment?: CommunityJudgment;
  jev?: { apiKey?: string; cache: CommunityVerdicts | null; ask?: AskJev };
  verdictsFile?: string;
}

/** No community feeds configured (or a test without them). */
export const NO_COMMUNITY: CommunityInput = {
  feeds: [],
  posts: [],
  matchedPosts: [],
  counts: {},
  taken: new Set(),
};

/**
 * The data repos' stable releases of the last 7 days that no earlier report
 * showed (`reported`: the data state, which keeps them as `release:<repo>@<tag>`;
 * one shown today is shown again on a same-day re-run), newest first.
 */
export function newReleases(
  sections: { activities: Pick<ProjectActivity, "config" | "releases" | "weekReleases">[] }[],
  reported: Record<string, string>,
  dateStr: string,
): (ReleaseRow & { inSection: boolean })[] {
  return sections
    .flatMap((s) => s.activities)
    .flatMap((a) =>
      (a.weekReleases ?? []).map((release) => ({
        key: `release:${a.config.repo}@${release.tag_name}`,
        project: a.config,
        release,
        inSection: a.releases.some((r) => r.tag_name === release.tag_name),
      })),
    )
    .filter((r) => (reported[r.key] ?? dateStr) === dateStr)
    .sort((a, b) => b.release.published_at.localeCompare(a.release.published_at));
}

/**
 * A data page's skip rule: whether it has news, a kept vendor item (Data Platforms only), a new
 * security advisory, a release of the week no earlier report of the page showed that no repo section
 * lists, or an active project of its sections. Without any it is skipped: Spotted rows, News &
 * discussion and EU data law never make one.
 */
export function hasDataNews(sections: DataSection[], vendor: VendorData, dateStr: string): boolean {
  return (
    vendor.items.length > 0 ||
    Boolean(vendor.advisories?.length) ||
    newReleases(sections, vendor.nextState.reported, dateStr).some((r) => !r.inSection) ||
    sections.some((s) => s.activities.some(hasActivity))
  );
}

/** How the two data pages differ; everything else is one page body (`buildDataPage`). */
const DATA_PAGES = {
  "data-platforms": {
    tag: "data",
    summariesLabel: "data-vendor-summaries",
    highlightsLabel: "data-highlights",
    communityTrace: "community-trace.json",
    noNewItems: DATA_REPORT.noNewItems,
  },
  "data-stack": {
    tag: "stack",
    summariesLabel: "stack-summaries",
    highlightsLabel: "stack-highlights",
    communityTrace: "data-stack-community-trace.json",
    noNewItems: DATA_REPORT.stackNoNewItems,
  },
} as const satisfies Record<DataPageId, object>;

/**
 * Data Platforms (id data-platforms): Highlights, then Databricks, Snowflake and Azure / Fabric &
 * GCP (each its code-rendered vendor table, then the vendor's repo section),
 * with Action required (code-rendered: the open end dates of reported
 * deprecations, in the state until they pass) and Security advisories (code-rendered: the new ones
 * for its packages) between Highlights and them,
 * Releases this week (code-rendered: its repos'
 * stable releases of the last 7 days not shown before, summarized by the vendor
 * summaries call), News & discussion, Spotted and EU data law. A section with neither vendor items
 * nor repo activity is named in one "Nothing new from …" line instead (`nothingNew`). LLM calls: one per active repo section (as in
 * the agents report) and one for the vendor row summaries, in parallel; then
 * one for Highlights over all of it. A failed summaries call leaves the
 * descriptions in the tables; a failed prose call leaves the failure notice in
 * Highlights. Null without news (`hasDataNews`): no kept vendor item, no release
 * of the week to list and no repo activity.
 * EU data law, the last section, is code only: links to `dataLaw` (today's
 * Data & AI Policy items that are EU data law), left out when there are none; it
 * never makes a report on its own. Spotted (code-rendered, summarized by
 * main()'s Spotted call) goes between News & discussion and EU data law, and
 * never makes a report on its own either; the prose call sees it. News & discussion (code-rendered,
 * after the sections, before Spotted) holds the posts of its community feeds (config `page`) Jev
 * kept that named no tracked project (`community`), and those a project of the page took as news that
 * its section does not link, summarized
 * by the vendor summaries call and recorded in the state as shown (`post:` keys, with every news
 * post); the repo sections are written first for that. Its trace and verdicts are saved
 * before the skip, like the vendor ones, and its rows never make a report on their own either.
 */
export async function buildDataReport(
  sections: DataSection[],
  vendor: VendorData,
  dataLaw: PolicyItem[],
  spotted: SpottedSection,
  utcStr: string,
  dateStr: string,
  stateFile = DATA_STATE_FILE,
  verdictsFile = DATA_VERDICTS_FILE,
  community: CommunityInput = NO_COMMUNITY,
): Promise<SavedReport | null> {
  return buildDataPage(
    "data-platforms",
    sections,
    vendor,
    dataLaw,
    spotted,
    utcStr,
    dateStr,
    stateFile,
    verdictsFile,
    community,
  );
}

/**
 * Data Stack: Highlights, Security advisories, Open-source stack (the `data_stack` repos), Releases
 * this week, News & discussion and Spotted, made as Data Platforms' are, with no vendor feed: no vendor table,
 * Action required or EU data law. Its own state (`DATA_STACK_STATE_FILE`: the releases and posts it
 * showed), skip rule, LLM calls and community trace. Null without news (`hasDataNews`).
 */
export async function buildDataStackReport(
  sections: DataSection[],
  state: DataState,
  spotted: SpottedSection,
  utcStr: string,
  dateStr: string,
  stateFile = DATA_STACK_STATE_FILE,
  community: CommunityInput = NO_COMMUNITY,
  advisories: Advisory[] = [],
): Promise<SavedReport | null> {
  return buildDataPage(
    "data-stack",
    sections,
    stackVendorData(state, advisories),
    [],
    spotted,
    utcStr,
    dateStr,
    stateFile,
    DATA_VERDICTS_FILE,
    community,
  );
}

async function buildDataPage(
  page: DataPageId,
  allSections: DataSection[],
  vendor: VendorData,
  dataLaw: PolicyItem[],
  spotted: SpottedSection,
  utcStr: string,
  dateStr: string,
  stateFile: string,
  verdictsFile: string,
  community: CommunityInput,
): Promise<SavedReport | null> {
  const P = DATA_PAGES[page];
  // Only the page's own sections: their repos, releases and skip rule.
  const sections = allSections.filter((s) => DATA_PAGE_OF_SECTION[s.key] === page);
  // Before the skip, as in buildPolicyReport: dropped items are then not asked again tomorrow, and
  // a quiet day keeps its record-only bundles.
  const files = { state: stateFile, verdicts: verdictsFile, trace: "data-trace.json" };
  commitWrites(planWrites(vendor).onFetched, files, dateStr);
  const { items } = vendor;
  const unshown = newReleases(sections, vendor.nextState.reported, dateStr);
  // A release of the last 24h is in its repo section: recorded as shown, not listed twice.
  const releases = numberRows(
    unshown.filter((r) => !r.inSection),
    items.length,
  );
  const hasNews = hasDataNews(sections, vendor, dateStr);
  // The repo sections before the community selection: a news post the model left out (2026-10-31: a
  // dbt post it judged a passing mention) is a News & discussion candidate, not lost as shown.
  const repos = hasNews
    ? await Promise.all(
        sections.map(async (s) => {
          const active = s.activities.filter(hasActivity);
          if (!active.length) return { ...s, summary: "" };
          const prompt = buildProjectDigestPrompt(active, { subject: s.subject, ...PROJECT_SCOPE }, dateStr);
          const summary = await generateOr(`data-${s.key}`, prompt, MSG.summaryFailed, LLM_TOKENS_LISTING);
          return { ...s, summary };
        }),
      )
    : [];
  // By `linkKey`: a model may drop a trailing slash or a utm parameter, and `…/x` is not `…/x-2`.
  const linked = new Set(
    repos.flatMap((r) =>
      (r.summary.match(/https?:\/\/[^\s)\]>`"']+/g) ?? []).map((u) => linkKey(u.replace(/[.,;:]+$/, ""))),
    ),
  );
  const leftOut = community.matchedPosts.filter((p) => !linked.has(linkKey(p.url)));
  // The community posts no earlier report showed (main() filtered them before matching; a direct
  // caller may not have).
  const candidates = unshownPosts([...community.posts, ...leftOut], vendor.nextState.reported, dateStr);
  const judgment =
    community.judgment ??
    (await judgeCommunityPosts(candidates, {
      ...(community.jev ?? { apiKey: process.env["TYPESAFE_API_KEY"], cache: loadCommunityVerdicts() }),
      dateStr,
    }));
  const selection = selectCommunityPosts(candidates, {
    feeds: community.feeds,
    judgment,
    fetched: community.counts,
    taken: community.taken,
    numberAfter: items.length + releases.length,
    dateStr,
  });
  if (community.feeds.length) {
    console.log(`  Saved ${saveFile(selection.traceFile, dateStr, P.communityTrace)}`);
    if (selection.nextVerdicts)
      saveItemsFile(selection.nextVerdicts, community.verdictsFile ?? COMMUNITY_VERDICTS_FILE);
  }
  if (!hasNews) {
    console.log(`  [${P.tag}] ${P.noNewItems}`);
    return null;
  }
  const repeated =
    (await community.dropRepeats?.(selection.rows, new Set(leftOut.map((p) => p.id)))) ?? new Set<string>();
  // Renumbered: the summaries call and the table read each row's number.
  const posts = numberRows(
    selection.rows.filter((r) => !repeated.has(r.id)),
    items.length + releases.length,
  );
  const H = DATA_REPORT.headings;
  const rowSummaries =
    items.length + releases.length + posts.length > 0
      ? await generateOr(
          P.summariesLabel,
          buildDataSummariesPrompt(items, dateStr, releases, posts, page),
          "",
          LLM_TOKENS_LISTING,
        )
      : "";
  const summaries = checkCodeTokens(
    parseRowSummaries(rowSummaries),
    new Map([
      ...items.map((i): [number, string] => [i.n, `${i.title} ${i.description}`]),
      ...releases.map((r): [number, string] => [
        r.n,
        `${r.project.name} ${r.release.tag_name} ${r.release.body ?? ""}`,
      ]),
      ...posts.map((p): [number, string] => [p.n, `${p.title} ${p.description}`]),
    ]),
    P.summariesLabel,
  );
  // The prose call does not see the over-cap links: they have no summary to write from.
  const proseTables = renderVendorTables(items, summaries);
  const tables = renderVendorTables(items, summaries, vendor.alsoNew);
  // Today's end dates take today's row summary, kept in the state for the later report days.
  // A "—" summary (nothing beyond the title) is no action: the description, truncated, stands in.
  const actions = { ...vendor.nextState.actions };
  for (const i of items) {
    if (!actions[i.id] || !i.endDate) continue;
    const summary = summaryText(summaries, i);
    actions[i.id] = { ...actions[i.id]!, summary: summary === "—" ? summaryText(new Map(), i) : summary };
  }
  const urgent = urgentActions(actions, dateStr);
  const actionTable = renderVendorActions(actions, dateStr, new Set(items.map((i) => i.id)));
  const repo = (key: DataSectionKey) => {
    const r = repos.find((s) => s.key === key);
    return { activities: r?.activities ?? [], summary: r?.summary ?? "" };
  };
  // Report order; Azure and GCP have no repo section, Data Stack no vendor table.
  const groupsWith = (tables: ReturnType<typeof renderVendorTables>): ProjectGroup[] => [
    ...(page === "data-platforms"
      ? [
          { title: H.databricks, ...repo("databricks"), preamble: tables.databricks },
          { title: H.snowflake, ...repo("snowflake"), preamble: tables.snowflake },
          { title: H.cloud, activities: [], summary: "", preamble: tables.cloud },
        ]
      : [{ title: H.data_stack, ...repo("data_stack") }]),
    {
      title: DATA_REPORT.releasesHeading,
      activities: [],
      summary: "",
      preamble: renderReleaseTable(releases, summaries),
      hideWhenEmpty: true,
    },
  ];
  const groups = groupsWith(tables);

  const spottedMd = renderSpottedTable(spotted.rows, spotted.summaries);
  const communityMd = renderCommunityTable(posts, summaries);
  const advisories = vendor.advisories ?? [];
  const advisoryMd = renderAdvisories(advisories);
  // The prose call sees what the reader sees below Highlights, except the over-cap links.
  const sectionsMd = [advisoryMd, ...groupsMarkdown(groupsWith(proseTables)), communityMd, spottedMd]
    .filter(Boolean)
    .join("\n\n");
  const minor = items.filter((i) => i.minor).map((i) => ({ name: i.title, url: i.link }));
  const titleOnly = [...titleOnlyStories(spotted.rows, spotted.summaries), ...titleOnlyNews(groups)];
  const claims = unconfirmedClaims(spotted.rows, groups);
  const entries: EntryIndex = new Map();
  const prose = await generateOr(
    P.highlightsLabel,
    buildDataProsePrompt(
      sectionsMd,
      dateStr,
      minor.map((r) => r.name),
      titleOnly.map((r) => r.name),
      claims.map((r) => r.name),
      urgent,
      page,
      entries,
    ),
    null,
    LLM_TOKENS_LISTING,
  );
  // The prompt asks a bullet for the nearest urgent row only, so only that row is named, and only
  // when the Highlights call answered. Saved with the state once the report exists, so a later report
  // names the row again only in its last days; the other rows stay urgent for the next report.
  const nearest = urgent[0]; // urgentActions sorts nearest first
  if (prose !== null && nearest && nearest.urgentNamed === undefined)
    for (const [id, a] of Object.entries(actions))
      if (a === nearest) actions[id] = { ...a, urgentNamed: dateStr };
  const { section: highlights, links: highlightLinks } = pageHighlights(
    prose,
    [...minor, ...titleOnly, ...claims],
    P.tag,
    entries,
    groups,
    isGroupOrAbsenceBullet,
  );
  const lawLinks = dataLaw
    .map(
      (i) =>
        `- [${policyTitleLabel(i.title)}](${i.link}) — ${REPORTS["policy"].name}${i.stage ? `, ${i.stage}` : ""}`,
    )
    .join("\n");
  const epilogue = [communityMd, spottedMd, lawLinks ? `## ${DATA_REPORT.dataLawHeading}\n\n${lawLinks}` : ""]
    .filter(Boolean)
    .join("\n\n---\n\n");

  const content = buildProjectReportContent({
    heading: reportHeading(page, dateStr),
    utcStr,
    groups,
    period: PROJECT_SCOPE.period,
    preamble: [highlights, actionTable, advisoryMd]
      .filter(Boolean)
      .map((s) => `${s}\n\n---\n\n`)
      .join(""),
    // On 2026-10-19 "Projects: 17 | Active today: 0" was all the header said above 16 vendor rows.
    ...(page === "data-platforms"
      ? { leadingCounts: DATA_REPORT.vendorCount(items.length, vendor.alsoNew?.length) }
      : {}),
    trailingCounts: REPORT_META.spotted(spotted.rows.length),
    ...(epilogue ? { epilogue: `\n\n---\n\n${epilogue}` } : {}),
    footer: autoGenFooter(),
  });
  // Only once the report exists, like the policy state; after a failed fetch it only prunes.
  const nextState: DataState = {
    ...vendor.nextState,
    ...(vendor.nextState.actions ? { actions } : {}),
    // Shown once: the next run skips them (newReleases, the community candidates); pruned with the vendor ids.
    reported: {
      ...vendor.nextState.reported,
      ...Object.fromEntries(unshown.map((r) => [r.key, dateStr])),
      ...Object.fromEntries(
        // The state keys a shown post (`post:<linkKey>`) and advisory (`advisory:<GHSA id>`) on its id.
        // Every matched post, linked or left out: one left out had its News & discussion chance
        // today, and is not matched as news again on the next days.
        [...advisories, ...selection.rows, ...community.matchedPosts].map((p) => [p.id, dateStr]),
      ),
    },
  };
  // The reported state as the report left it: today's action summaries and shown releases added.
  commitWrites(planWrites({ ...vendor, nextState }).onReported, files, dateStr);
  return { id: page, content, highlightLinks };
}
