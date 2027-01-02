/**
 * Daily Diff: daily digest of what changed in data & AI: the data platforms and the open-source data
 * stack, AI agents and models, and data & AI policy.
 *
 * Env vars:
 *   LLM_PROVIDER        - "anthropic" | "openai" | "github-copilot" | "openrouter" (default: anthropic)
 *   LLM_FALLBACK_PROVIDER - the provider that takes over when LLM_PROVIDER fails (optional)
 *   GITHUB_TOKEN        - GitHub token for API access
 *   DIGEST_FOOTER_REPO  - owner/repo the page footer links (optional; no footer without it)
 *
 * Only writes files: `pnpm publish-issues` puts the pages on GitHub Issues (src/cli/publish-issues.ts).
 *
 * Provider-specific env vars — see src/providers/ for full list.
 */

import { type RepoConfig, fetchRecentReleases, isPrerelease, type GitHubRelease } from "./core/github.ts";
import {
  type HotIssue,
  type HotIssueRun,
  HOT_ISSUES_SNAPSHOT_FILE,
  loadHotIssueSnapshot,
  nextHotIssueSnapshot,
  newHotIssueCalls,
  newHotIssueQueue,
  hotIssueCallsLine,
  fetchHotIssues,
  HOT_ISSUES_STATE_FILE,
  nextHotIssuesState,
  hotIssueStateItem,
  isRepeatHotIssue,
} from "./core/hot-issues.ts";
import {
  type ProjectActivity,
  announcementLinks,
  buildProjectDigestPrompt,
  hasActivity,
  isMajorRelease,
} from "./reports/prompts.ts";
import {
  aboutPairId,
  aboutPairs,
  FIRST_NAMED,
  MAX_AGENTS_PER_ITEM,
  matchProjectNews,
  type NewsItem,
} from "./reports/project-news.ts";
import { judgeNewsAbout, loadAboutVerdicts, saveAboutVerdicts } from "./reports/news-about.ts";
import {
  dropLineRepeats,
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  lineEarlier,
  dropPostRepeats,
  storyLine,
  loadSameEventVerdicts,
  sameEventTraceFile,
  saveSameEventVerdicts,
  type Earlier,
} from "./spotted/same-event.ts";
import {
  earlierDayLines,
  linesSince,
  loadShownLines,
  type ShownLine,
  nextShownLines,
  saveShownLines,
  type AlsoLink,
  type Line,
  type SameItem,
} from "./core/lines.ts";
import {
  applyLineCheck,
  candidateProjects,
  attachAlso,
  lineAlso,
  storyAlso,
  storyLineOf,
  trackedLines,
  type ProjectFetch,
} from "./reports/day-lines.ts";
import {
  nextReleasesState,
  releaseStateItem,
  RELEASES_STATE_FILE,
  withoutShownReleases,
} from "./core/shown-releases.ts";
import {
  buildSpottedSummariesPrompt,
  highlightEntriesFile,
  pageHighlights,
} from "./reports/prompts-pages.ts";
import {
  generateOr,
  llmTraceFile,
  saveFile,
  LLM_TOKENS_LISTING,
  assertLlmHealthy,
  reportLlmHealth,
  reportLlmUsage,
  llmHealthLine,
} from "./core/llm.ts";
import { renderReportBar, withReportBar } from "./reports/markdown.ts";
import {
  dropInputTalk,
  dropTitleRestatements,
  numberRows,
  parseRowSummaries,
} from "./reports/summarized-table.ts";
import {
  buildModelsPage,
  buildTrendsReport,
  buildWeeklyReport,
  buildPolicyReport,
  buildDataReport,
  buildDataStackReport,
  buildAgentsReport,
  hasDataNews,
  labPosts,
  labPostsWithStoryText,
  LAB_POSTS_MAX,
  MODELS_STATE_FILE,
  type CommunityInput,
  type SavedReport,
} from "./reports/pages.ts";
import {
  loadLabsState,
  fetchSiteContent,
  LAB_SITES,
  type LabsFetchResult,
  type LabsState,
} from "./sources/labs.ts";
import { EMPTY_TRENDING, fetchTrendingData, type TrendingData } from "./trending/compose.ts";
import { CONTEXT_DAYS } from "./trending/context.ts";
import { fetchModelCatalogDaily, type ModelCatalog } from "./sources/openrouter.ts";
import { fetchHnData, pageDescription, type HnData, type HnStory } from "./sources/hn.ts";
import { fetchArxivData, saveArxivState, type ArxivData } from "./sources/arxiv.ts";
import { loadResearchState, nextResearchState, saveResearchState, weekPapers } from "./trending/research.ts";
import { fetchPolicyData, loadPolicyState, type PolicyData } from "./policy/items.ts";
import { isDataLaw } from "./policy/relevance.ts";
import { fetchAdvisories, unshownAdvisories, type Advisory } from "./data/advisories.ts";
import {
  fetchVendorData,
  loadDataStackState,
  loadDataState,
  stackVendorData,
  type DataState,
  type VendorData,
} from "./data/vendors.ts";
import {
  fetchCommunityPosts,
  judgeCommunityPosts,
  loadCommunityVerdicts,
  newsPosts,
  unshownPosts,
  type CommunityPost,
  type CommunityRow,
} from "./data/community.ts";
import { buildComingUp } from "./reports/coming-up.ts";
import { buildCandidates, candidatesFile } from "./reports/candidates.ts";
import { publishDaily } from "./daily/edition.ts";
import { buildCoverage, sourceChecks } from "./reports/coverage.ts";
import { lastTrendsDate, loadWeek } from "./weekly/week.ts";
import { fetchHfData, type HfData } from "./sources/huggingface.ts";
import { fetchDevtoData, type DevtoData } from "./sources/devto.ts";
import { fetchLobstersData, type LobstersData } from "./sources/lobsters.ts";
import {
  carriedStories,
  freshStories,
  hnStory,
  isFresh,
  linkKey,
  loadSpottedLog,
  mostDiscussed,
  weekTalk,
  nextLog,
  saveSpottedLog,
  selectSpotted,
  selectTalkedAbout,
  showingRows,
  splitPool,
  storiesFrom,
  type SpottedPage,
  type Story,
} from "./spotted/pool.ts";
import { saveItemsFile, sourceCounts, type DroppedReason } from "./core/jev.ts";
import { loadReportedState, saveReportedState } from "./core/report-state.ts";
import {
  loadSpottedVerdicts,
  popularOnTopic,
  routeStories,
  saveSpottedVerdicts,
  spottedTraceFile,
  PAGE_OF_TOPIC,
  topicProbability,
} from "./spotted/topics.ts";
import {
  judgeSecurityStories,
  loadSecurityVerdicts,
  saveSecurityVerdicts,
  securityTraceFile,
  unconfirmedStories,
  type Placement,
} from "./security/stories.ts";
import { withAdvice } from "./security/advice.ts";
import { bannerLines, bannerStories, publishedBanner, renderBanner, withBanner } from "./security/banner.ts";
import {
  DATA_PAGE_IDS,
  DATA_PAGE_OF_SECTION,
  DATA_SECTION_KEYS,
  loadConfig,
  type DataPageId,
  type SectionKey,
} from "./core/config.ts";
import { resolvePagesUrl } from "./cli/pages-url.ts";
import { daysBefore, toUtcDateStr, toUtcStr, isWeeklyRun, weekSince } from "./core/date.ts";
import { pinClock } from "./core/clock.ts";
import { installFetchLog } from "./core/recording.ts";
import {
  fetchTagReleases,
  loadTagReleasesState,
  saveTagReleasesState,
  type TagReleasesState,
} from "./core/tag-releases.ts";
import {
  LIVE_REPORT_IDS,
  MSG,
  PROJECT_SCOPE,
  type ReportId,
  SECURITY,
  SPOTTED,
  WEEKLY_REPORT_IDS,
} from "./core/strings.ts";

// ---------------------------------------------------------------------------
// Repo config — loaded from config.yml (throws when a section is missing)
// ---------------------------------------------------------------------------

const CONFIG = loadConfig();
const DATA_SECTIONS = DATA_SECTION_KEYS.map((key) => CONFIG[key]);
/** Each data page's Spotted rows. */
const SPOTTED_OF_DATA_PAGE: Record<DataPageId, SpottedPage> = {
  "data-platforms": "data",
  "data-stack": "stack",
};
const AGENTS = CONFIG.agents.repos;
const TOOLING_REPOS = CONFIG.agent_tooling.repos;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Phase 1: Fetch
// ---------------------------------------------------------------------------

/**
 * Prereleases sent to the model per project that has never shipped a stable
 * release. Without them DeepSeek Harness, alpha/rc only, never showed a
 * release at all, while 0.2 added a lot of features; the model reports only
 * the notable ones. The daily window holds 0–1 of its prereleases.
 */
const PREVIEWS_PER_PROJECT = 3;

/** An announcement post can run a few sentences: DuckDB 2.0.0's lists its headline features in ~400 characters. */
const ANNOUNCEMENT_MAX_CHARS = 600;

/** A major release's announcement post description, when its notes link one; a failure only loses it. */
async function withAnnouncement(r: GitHubRelease): Promise<GitHubRelease> {
  if (!isMajorRelease(r.tag_name) || isPrerelease(r)) return r;
  // The first two candidates, in order, until one has a description.
  for (const link of announcementLinks(r.body).slice(0, 2)) {
    const announcement = await pageDescription(link, ANNOUNCEMENT_MAX_CHARS);
    if (announcement) return { ...r, announcement };
  }
  return r;
}

/**
 * Stable releases and hot issues for one project. A failed release fetch is `fetchFailed`, shown as unavailable.
 * `weekSince` (the data report): also the stable releases since then, as `weekReleases`, from the same request.
 * `hot`: the run's hot-issue inputs (`HotIssueRun`): snapshot, repeats, and the totals it collects.
 */
async function fetchProject(
  cfg: RepoConfig,
  since: Date,
  hot: HotIssueRun,
  tags: { state: TagReleasesState; now: Date },
  weekSince?: Date,
): Promise<ProjectFetch> {
  let issuesFailed = false;
  try {
    const releaseFetch =
      cfg.releases === "tags"
        ? fetchTagReleases(cfg.repo, tags.state, tags.now).then((all) => ({
            recent: all.filter((r) => new Date(r.published_at) >= (weekSince ?? since)),
            noStableYet: false,
          }))
        : fetchRecentReleases(cfg.repo, weekSince ?? since);
    const [{ recent, noStableYet }, hotIssues] = await Promise.all([
      releaseFetch.then(async (r) => ({
        ...r,
        recent: await Promise.all(r.recent.map(withAnnouncement)),
      })),
      // A failed hot-issue fetch must not discard the releases.
      fetchHotIssues(cfg.repo, since, hot).catch((err): HotIssue[] => {
        console.error(`  [${cfg.id}] hot issues fetch failed: ${err}`);
        issuesFailed = true;
        return [];
      }),
    ]);
    const releases = recent.filter((r) => new Date(r.published_at) >= since);
    const stable = releases.filter((r) => !isPrerelease(r));
    const previews = noStableYet ? releases.slice(0, PREVIEWS_PER_PROJECT) : [];
    console.log(
      `  [${cfg.id}] releases: ${stable.length} stable + ${releases.length - stable.length} pre` +
        `${noStableYet ? ` (no stable release yet, ${previews.length} sent)` : ""}, hot issues: ${hotIssues.length}`,
    );
    return {
      config: cfg,
      releases: stable,
      previews,
      prereleaseCount: releases.length - stable.length - previews.length,
      hotIssues,
      ...(issuesFailed ? { issuesFailed } : {}),
      ...(weekSince ? { weekReleases: recent.filter((r) => !isPrerelease(r)) } : {}),
    };
  } catch (err) {
    console.error(`  [${cfg.id}] fetch failed: ${err}`);
    return { config: cfg, releases: [], previews: [], prereleaseCount: 0, hotIssues: [], fetchFailed: true };
  }
}

async function fetchAllData(
  now: Date,
  /** The run's date (on a replay, the recording's): never derived from `now` here. */
  dateStr: string,
  labsState: LabsState,
  weekly: boolean,
  /** A Hacker News story out of the Spotted pool: an earlier day told it or a copy of its link (`isFresh`). */
  hnTold: (story: HnStory) => boolean,
  hot: HotIssueRun,
  /** `releases: tags` repos: the first-sight dates, updated in place (`src/core/tag-releases.ts`). */
  tagState: TagReleasesState,
): Promise<{
  agentFetches: ProjectFetch[];
  toolingFetches: ProjectFetch[];
  /** One list per data report section, in DATA_SECTIONS order. */
  dataFetches: ProjectFetch[][];
  labsResults: LabsFetchResult[];
  trendingData: TrendingData;
  hnData: HnData;
  arxivData: ArxivData;
  policyData: PolicyData;
  vendorData: VendorData;
  /** The new advisories for the packages of `data.advisories`, shown before or not. */
  advisories: Advisory[];
  advisoriesRead: boolean;
  /** The community feeds' posts of the last 7 days (`data.community`). */
  communityData: { posts: CommunityPost[]; fetchSuccess: boolean; counts: Record<string, number | null> };
  hfData: HfData;
  devtoData: DevtoData;
  lobstersData: LobstersData;
  modelCatalog: ModelCatalog | null;
}> {
  const daySince = new Date(now.getTime() - DAY_MS);
  const tags = { state: tagState, now };
  // The data report's Releases this week: its repos release about weekly, so a 24h window saw none on most days.
  const weekSince = new Date(now.getTime() - 7 * DAY_MS);
  console.log(
    `  Tracking daily: ${[...AGENTS, ...TOOLING_REPOS, ...DATA_SECTIONS.flatMap((s) => s.repos)].map((r) => r.id).join(", ")}, labs, openrouter catalog, hn, devto, lobsters, community feeds, arxiv, policy, trending (news only)` +
      (weekly ? " | weekly: trending, hf" : ""),
  );

  const [
    agentFetches,
    toolingFetches,
    dataFetches,
    labsResults,
    trendingData,
    hnData,
    arxivData,
    policyData,
    vendorData,
    { advisories, fetchSuccess: advisoriesRead },
    communityData,
    hfData,
    devtoData,
    lobstersData,
    modelCatalog,
  ] = await Promise.all([
    Promise.all(AGENTS.map((cfg) => fetchProject(cfg, daySince, hot, tags))),
    Promise.all(TOOLING_REPOS.map((cfg) => fetchProject(cfg, daySince, hot, tags))),
    Promise.all(
      DATA_SECTIONS.map((s) =>
        Promise.all(s.repos.map((cfg) => fetchProject(cfg, daySince, hot, tags, weekSince))),
      ),
    ),
    // No fetcher here throws: each returns its empty value (fetchSuccess false) on a failure.
    Promise.all(LAB_SITES.map((site) => fetchSiteContent(site, labsState, dateStr))),
    weekly ? fetchTrendingData(dateStr) : Promise.resolve(EMPTY_TRENDING),
    fetchHnData(hnTold),
    fetchArxivData(dateStr),
    fetchPolicyData(CONFIG.policy, now, dateStr),
    fetchVendorData(CONFIG.data, now, {
      dateStr,
      trackedProjects: DATA_SECTION_KEYS.flatMap((k) => CONFIG[k].repos),
    }),
    fetchAdvisories(CONFIG.data.advisories, dateStr),
    fetchCommunityPosts(CONFIG.data.community, now),
    weekly ? fetchHfData() : Promise.resolve<HfData>({ models: [], fetchSuccess: false }),
    fetchDevtoData(),
    fetchLobstersData(),
    // Daily, unlike the rest of OpenRouter: the models page's new and stealth models.
    fetchModelCatalogDaily(now.getTime()),
  ]);

  return {
    agentFetches,
    toolingFetches,
    dataFetches,
    labsResults,
    trendingData,
    hnData,
    arxivData,
    policyData,
    vendorData,
    advisories,
    advisoriesRead,
    communityData,
    hfData,
    devtoData,
    lobstersData,
    modelCatalog,
  };
}

// ---------------------------------------------------------------------------
// Phase 2: LLM summaries
// ---------------------------------------------------------------------------

/** One LLM call over every active project; a fixed notice when none was active. */
function summarizeProjects(id: SectionKey, activities: ProjectActivity[], dateStr: string): Promise<string> {
  const active = activities.filter(hasActivity);
  if (!active.length) {
    console.log(`  [${id}] No releases, hot issues or news, skipping LLM call`);
    return Promise.resolve(MSG.projectsNoActivity);
  }
  return generateOr(
    id,
    buildProjectDigestPrompt(active, { subject: CONFIG[id].subject, ...PROJECT_SCOPE }, dateStr),
    MSG.summaryFailed,
    LLM_TOKENS_LISTING,
  );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  requireEnv("GITHUB_TOKEN");

  // One instant for every data window, so a replay of this run builds the same request URLs.
  const now = new Date(pinClock(fetchLog?.replayStart));
  const dateStr = fetchLog?.replayDate ?? toUtcDateStr(now);
  const utcStr = toUtcStr(now);
  fetchLog?.begin(now.toISOString(), dateStr);

  const providerName = process.env["LLM_PROVIDER"] ?? "anthropic";
  const weekly = isWeeklyRun(dateStr, process.env["DIGEST_FORCE_WEEKLY"] === "1");
  // The weekly reports read back to the previous Trends page when a Monday was missed.
  const since = weekSince(dateStr, lastTrendsDate(dateStr));
  console.log(
    `[${now.toISOString()}] Starting digest | provider: ${providerName} | weekly reports: ${weekly ? `yes, since ${since}` : "no"}`,
  );

  // 1. Fetch all data in parallel
  const labsState = loadLabsState();
  const tagState = loadTagReleasesState();
  // Before the fetch: HN's cut counts only the stories no earlier day told.
  const spottedLog = loadSpottedLog();
  const inPool = isFresh(spottedLog, dateStr);
  const hotIssuesState = loadReportedState(HOT_ISSUES_STATE_FILE);
  const hotIssueRun: HotIssueRun = {
    snapshot: loadHotIssueSnapshot(),
    dateStr,
    isRepeat: (repo) => isRepeatHotIssue(hotIssuesState, dateStr, repo),
    seen: {},
    calls: newHotIssueCalls(
      AGENTS.length + TOOLING_REPOS.length + DATA_SECTIONS.flatMap((s) => s.repos).length,
    ),
    // One fetchHotIssues call per tracked repo (fetchAllData's fetchProject calls).
    queue: newHotIssueQueue(
      AGENTS.length + TOOLING_REPOS.length + DATA_SECTIONS.flatMap((s) => s.repos).length,
    ),
  };
  const {
    agentFetches: fetchedAgents,
    toolingFetches: fetchedTooling,
    dataFetches: fetchedData,
    labsResults: fetchedLabs,
    trendingData,
    hnData,
    arxivData,
    policyData: fetchedPolicy,
    vendorData: fetchedVendor,
    advisories,
    advisoriesRead,
    communityData,
    hfData,
    devtoData,
    lobstersData,
    modelCatalog: fetchedCatalog,
  } = await fetchAllData(
    now,
    dateStr,
    labsState,
    weekly,
    (s) => !inPool({ id: `hn:${s.id}`, url: s.url }),
    hotIssueRun,
    tagState,
  );
  // Saved whether or not a page is published, as the labs state: a tag is new once, the day it is first seen.
  saveTagReleasesState(tagState);
  console.log(`  ${hotIssueCallsLine(hotIssueRun.calls)}`);

  // One event, one line (.scratch/same-event-all/spec.md). The same item, in code: a release an
  // earlier day showed (the Data & AI Policy and vendor copies are left out in their fetch). Then the same
  // event, by Jev: each Tracked line against the lines above it today and on the last two published
  // days (`dropLineRepeats`); the stories are checked in the steps below, against these lines too.
  const releasesState = loadReportedState(RELEASES_STATE_FILE);
  const sameItems: SameItem[] = [...(fetchedPolicy.sameItems ?? [])];
  const unshown = (f: ProjectFetch): ProjectFetch => {
    const { project, dropped } = withoutShownReleases(f, releasesState, dateStr);
    sameItems.push(...dropped);
    return project;
  };
  // Data Stack's own state: the releases and community posts it showed.
  const dataStackState = loadDataStackState(dateStr);
  const fetchedTracked = {
    agents: fetchedAgents.map(unshown),
    agentTooling: fetchedTooling.map(unshown),
    data: fetchedData.map((s) => s.map(unshown)),
    labs: fetchedLabs,
    catalog: fetchedCatalog,
    policy: fetchedPolicy,
    vendor: fetchedVendor,
    dataStack: dataStackState,
  };
  const shownLines = loadShownLines();
  const shownEarlier = (l: ShownLine & { id: string }): Earlier => ({
    id: l.id,
    kind: l.kind,
    title: l.title,
    url: l.url,
    ...(l.description ? { description: l.description } : {}),
    day: l.shown,
  });
  const earlierDays = earlierDayLines(shownLines, dateStr).map(shownEarlier);
  const lineCheck = await dropLineRepeats(
    trackedLines(fetchedTracked, loadReportedState(MODELS_STATE_FILE), dateStr),
    {
      apiKey: process.env["TYPESAFE_API_KEY"],
      cache: loadSameEventVerdicts(),
      dateStr,
      earlierDays,
      // The models page lists LAB_POSTS_MAX posts: the rest is a count line, no line of its own.
      caps: { lab_post: LAB_POSTS_MAX },
    },
  );
  const {
    agents: agentFetches,
    agentTooling: toolingFetches,
    data: dataFetches,
    labs: labsResults,
    catalog: modelCatalog,
    policy: policyData,
    vendor: vendorData,
  } = applyLineCheck(fetchedTracked, new Set(lineCheck.repeats.map((l) => l.id)), dateStr);
  // Today's kept Tracked lines: a story repeating one of them goes, they stay.
  const trackedAbove = lineCheck.kept.map(lineEarlier);
  // The kept line's links to the lines dropped as its repeats, by its id; set before the builders.
  const also = new Map<string, AlsoLink[]>();
  const addAlso = (of: Map<string, Earlier>, linkOf: (id: string) => AlsoLink | undefined) => {
    for (const [id, kept] of of) {
      const link = linkOf(id);
      if (link) also.set(kept.id, [...(also.get(kept.id) ?? []), link]);
    }
  };
  const repeatLines = new Map(lineCheck.repeats.map((l) => [l.id, l]));
  addAlso(lineCheck.of, (id) => {
    const l = repeatLines.get(id);
    return l && lineAlso(l);
  });
  const popular = await popularOnTopic(hnData.popular.map(hnStory), {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadSpottedVerdicts(),
    dateStr,
  });
  const stories = [...storiesFrom(hnData, lobstersData, devtoData), ...popular.kept];
  const carried = carriedStories(spottedLog, stories, dateStr);
  // A story on an event a page showed on an earlier day leaves the pool before news matching, so
  // a repeat is neither project news nor Spotted. Today's repeats are removed after selection.
  const securityVerdicts = loadSecurityVerdicts();
  const shownRepeats = await dropShownRepeats(freshStories([...stories, ...carried], spottedLog, dateStr), {
    log: spottedLog,
    claims: unconfirmedStories(securityVerdicts, (id) => spottedLog.items[id]?.url),
    earlierLines: earlierDays,
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: lineCheck.nextCache,
    dateStr,
  });
  const fresh = shownRepeats.kept;
  // Every fresh story, wherever it ends up: the Fireworks breach was lost to cap, threshold and
  // routing on 2026-11-10. A flagged story carries the 🔓 marker wherever it shows, and a
  // banner-grade one is a banner line too (.scratch/security-section/spec.md).
  const security = await judgeSecurityStories(fresh, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: securityVerdicts,
    dateStr,
  });
  for (const s of fresh) {
    const d = security.decisions.get(s.id);
    if (d?.flagged) s.security = { confirmed: d.confirmed === true };
  }
  // The banner: a line per severe event, on every page published today and the Overview.
  const banner = await bannerLines(
    bannerStories(fresh, security.decisions, spottedLog, dateStr),
    security.decisions,
    {
      apiKey: process.env["TYPESAFE_API_KEY"],
      cache: shownRepeats.nextCache,
      dateStr,
    },
  );
  // Read here, not in fetchAllData: which pages to read is known only once the banner is.
  const alerts = await withAdvice(banner.lines, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: security.nextCache,
    dateStr,
    published: publishedBanner(dateStr),
  });

  // The community feeds' posts no earlier report showed (`unshownPosts`: a post stays in its feed for
  // 7 days, and is news once) are judged before news matching: the release and technical ones are
  // data news candidates (a DuckDB blog post is DuckDB news; a vendor's customer story is not).
  // Each data page keeps its own state. A post is recorded on the page that showed it: its feed's
  // (config `page`), or the page of the project that took it as news, which can be the other one. So
  // a post is unshown only when neither page's state has it from an earlier day.
  const feedPage = new Map(CONFIG.data.community.map((f) => [f.name, f.page]));
  const pageOfPost = (p: CommunityPost): DataPageId => feedPage.get(p.source) ?? "data-stack";
  const posts = unshownPosts(
    unshownPosts(communityData.posts, vendorData.nextState.reported, dateStr),
    dataStackState.reported,
    dateStr,
  );
  const communityJudgment = await judgeCommunityPosts(posts, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadCommunityVerdicts(),
    dateStr,
  });

  // Agent news is matched against the other sources' data, so it waits for them.
  // Agents and tooling in one pass: an item naming 3+ of them is a compatibility list.
  const agentsProjects = [...AGENTS, ...TOOLING_REPOS];
  const agentsSources = { stories: fresh };
  const dataProjects = DATA_SECTIONS.flatMap((s) => s.repos);
  const dataSources = { stories: fresh, posts: newsPosts(posts, communityJudgment) };
  // A story that names a project in passing is not its News (2026-11-09: "How I Fight AI Brain Fry"
  // under Claude Code and Codex): Jev is asked per (item, project) pair, both pools in one call.
  const about = await judgeNewsAbout(
    [...aboutPairs(agentsProjects, agentsSources), ...aboutPairs(dataProjects, dataSources, FIRST_NAMED)],
    { apiKey: process.env["TYPESAFE_API_KEY"], cache: loadAboutVerdicts(), dateStr },
  );
  const matchedProjectNews = matchProjectNews(
    agentsProjects,
    agentsSources,
    MAX_AGENTS_PER_ITEM,
    about.notAbout,
  );
  // Two outlets on one event are one news bullet: a story repeating a higher-ranked news story's
  // event leaves its pool's news (and stays out of Spotted, its link being matched).
  const sameEventOpts = { apiKey: process.env["TYPESAFE_API_KEY"], dateStr, above: trackedAbove };
  const storyById = new Map(fresh.map((s) => [s.id, s]));
  const storyLink = (id: string) => {
    const s = storyById.get(id);
    return s && storyAlso(s);
  };
  const newsIds = (news: Map<string, NewsItem[]>) => new Set([...news.values()].flat().map((n) => n.id));
  const agentsNewsRepeats = await dropSameDayNewsRepeats(
    fresh.filter((s) => newsIds(matchedProjectNews).has(s.id)),
    "agents",
    { ...sameEventOpts, cache: banner.nextCache },
  );
  const withoutRepeats = (news: Map<string, NewsItem[]>, repeats: { id: string }[]) => {
    const ids = new Set(repeats.map((s) => s.id));
    return new Map([...news].map(([k, items]) => [k, items.filter((n) => !ids.has(n.id))]));
  };
  addAlso(agentsNewsRepeats.of, storyLink);
  const projectNews = withoutRepeats(matchedProjectNews, agentsNewsRepeats.repeats);
  const withNews = (f: ProjectFetch): ProjectActivity => ({ ...f, news: projectNews.get(f.config.id) ?? [] });
  const agentActivities = agentFetches.map(withNews);
  const toolingActivities = toolingFetches.map(withNews);
  // The data projects are a pool of their own, without the compatibility-list
  // drop: a story naming DuckDB, Polars and Iceberg is news about the stack, listed once, under
  // the project it names first. The release and technical community posts join it; the posts no
  // project takes are the data report's News & discussion candidates.
  const matchedDataNews = matchProjectNews(dataProjects, dataSources, FIRST_NAMED, about.notAbout);
  // The feed posts a data project took as news are compared too, after the stories.
  const newsPostsMatched = dataSources.posts.filter((p) => newsIds(matchedDataNews).has(p.id));
  // The agents page comes first: its kept news is above the data pool's, and a story of it that is in
  // the data pool too stays there (the pools claim links apart on purpose).
  const agentsNewsIds = newsIds(projectNews);
  const dataNewsRepeats = await dropSameDayNewsRepeats(
    fresh.filter((s) => newsIds(matchedDataNews).has(s.id)),
    "data",
    {
      ...sameEventOpts,
      above: [
        ...trackedAbove,
        ...fresh.filter((s) => agentsNewsIds.has(s.id)).map((s) => storyLine(s, "project_news")),
      ],
      cache: agentsNewsRepeats.nextCache,
      posts: newsPostsMatched,
      earlierLines: earlierDays,
    },
  );
  const postById = new Map(newsPostsMatched.map((p) => [p.id, p]));
  const keptNewsPosts = newsPostsMatched
    .filter((p) => !dataNewsRepeats.postRepeats.includes(p.id))
    .map((p): Earlier => ({
      id: p.id,
      kind: "feed_post",
      title: p.title,
      url: p.url,
      description: p.description,
    }));
  addAlso(dataNewsRepeats.of, (id) => {
    const p = postById.get(id);
    return p ? { label: p.source, url: p.url } : storyLink(id);
  });
  const dataNews = withoutRepeats(matchedDataNews, [
    ...dataNewsRepeats.repeats,
    ...dataNewsRepeats.postRepeats.map((id) => ({ id })),
  ]);
  const dataSections = DATA_SECTION_KEYS.map((key, i) => ({
    key,
    subject: CONFIG[key].subject,
    activities: dataFetches[i]!.map((f): ProjectActivity => ({
      ...f,
      news: dataNews.get(f.config.id) ?? [],
    })),
  }));
  // Data Platforms holds the vendor-owned repos, Data Stack the open-source stack.
  const sectionsOf = (page: DataPageId) => dataSections.filter((s) => DATA_PAGE_OF_SECTION[s.key] === page);
  const dataPageOfProject = new Map(
    dataSections.flatMap((s) => s.activities.map((a) => [a.config.id, DATA_PAGE_OF_SECTION[s.key]] as const)),
  );
  const newAdvisories = (page: DataPageId, state: DataState): Advisory[] =>
    unshownAdvisories(
      advisories.filter((a) => a.page === page),
      state.reported,
      dateStr,
    );
  const stackAdvisories = newAdvisories("data-stack", dataStackState);
  const stackVendor = stackVendorData(dataStackState, stackAdvisories);
  const platformVendor: VendorData = {
    ...vendorData,
    advisories: newAdvisories("data-platforms", vendorData.nextState),
  };
  // Each data page's skip rule, known before the builders run: Spotted rows on a skipped page do not show.
  const dataPageHasNews: Record<DataPageId, boolean> = {
    "data-platforms": hasDataNews(sectionsOf("data-platforms"), platformVendor, dateStr),
    "data-stack": hasDataNews(sectionsOf("data-stack"), stackVendor, dateStr),
  };

  // Spotted: the fresh stories whose link no project in either pool took as news and no lab post
  // the models page lists is, routed to their topic's page.
  const matchedIds = new Set(
    [...matchedProjectNews.values(), ...matchedDataNews.values()].flat().map((n) => n.id),
  );
  const newsRepeatIds = new Set([...agentsNewsRepeats.repeats, ...dataNewsRepeats.repeats].map((s) => s.id));
  const shownNews = fresh.filter((s) => matchedIds.has(s.id) && !newsRepeatIds.has(s.id));
  const newsLinks = new Set(fresh.filter((s) => matchedIds.has(s.id)).map((s) => linkKey(s.url)));
  // Every copy of a link is routed: copies' titles differ, and one routed nowhere must not hide one
  // a page takes.
  const pool = splitPool(
    fresh,
    newsLinks,
    labPosts(labsResults)
      .slice(0, LAB_POSTS_MAX)
      .map((p) => p.url),
  );
  const unmatched = pool.spotted;
  // The models page and the candidates read what the summaries call sees. Every story, not only
  // the fresh ones: the link may have been on HN the day before the sitemap listed it.
  const shownLabs = labPostsWithStoryText(labsResults, [...stories, ...carried]);
  const spottedVerdicts = popular.routing.judgment.nextCache;
  const routing = await routeStories(unmatched, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: spottedVerdicts,
    dateStr,
  });
  const pageOf = (s: Story): SpottedPage | null => {
    const topic = routing.topics.get(s.id);
    return topic ? PAGE_OF_TOPIC[topic] : null;
  };
  const probabilityOf = (s: Story): number | undefined => {
    const topic = routing.topics.get(s.id);
    const answers = routing.judgment.verdicts.get(s.id)?.answers;
    return topic && answers ? topicProbability(answers, topic) : undefined;
  };
  // Spotted rows and the Overview's policy list and "Also talked about" (stories routed to a topic
  // with no page); a row that repeats an event shown above it today (project news first) is removed
  // and its slot refilled.
  const sameDay = await dropSameDayRepeats(
    shownNews,
    (removed) => {
      const candidates = unmatched.filter((s) => !removed.has(s.id));
      const dropped = new Map<string, DroppedReason>();
      const rows = selectSpotted(candidates, pageOf, dropped, {
        dateStr,
        probabilityOf,
        publishes: (page) => showingRows([{ page }], dataPageHasNews).length > 0,
      });
      const talked = selectTalkedAbout(
        candidates,
        (s) => routing.topics.get(s.id),
        pageOf,
        dateStr,
        new Set(rows.map((r) => linkKey(r.url))),
        probabilityOf,
      );
      const talkedIds = new Set(talked.map((t) => t.id));
      return {
        selection: { rows, talked, dropped },
        // A skipped data page's rows do not show, so they are no line above another row.
        shown: [...showingRows(rows, dataPageHasNews), ...candidates.filter((s) => talkedIds.has(s.id))],
      };
    },
    {
      ...sameEventOpts,
      // The news posts kept show too: a row repeating one goes.
      above: [...trackedAbove, ...keptNewsPosts],
      cache: dataNewsRepeats.nextCache,
    },
  );
  addAlso(sameDay.of, storyLink);
  const { rows: spottedRows, talked: talkedAbout, dropped: spottedDropped } = sameDay.selection;
  for (const s of sameDay.repeats) spottedDropped.set(s.id, "repeat");
  const spottedOf = (page: SpottedPage) => spottedRows.filter((r) => r.page === page);
  // The rows that suppress other lines and claim links: none of a skipped data page.
  const shownSpotted = showingRows(spottedRows, dataPageHasNews);
  // Trends' Most discussed leaves out what today's pages show: a skipped data page shows no Spotted
  // rows (a data page with project news is never skipped, nor a models page with a lab post).
  const weekDiscussed = weekly
    ? mostDiscussed(
        spottedLog,
        dateStr,
        [...shownNews, ...pool.lab, ...talkedAbout, ...shownSpotted],
        (id) => spottedVerdicts?.items[id]?.answers.topic.choice,
        since,
      )
    : [];
  // Most discussed: the week's stories no page showed, each against today's lines, the lines shown
  // since the last Trends page and the rows above it; a repeat is not listed.
  let sameEventCache = sameDay.nextCache;
  const discussedCheck = await dropPostRepeats(weekDiscussed, {
    ...sameEventOpts,
    kind: "spotted_story",
    key: "#discussed",
    cache: sameEventCache,
    above: [
      ...trackedAbove,
      ...keptNewsPosts,
      ...shownNews.map((s) => storyLine(s, "project_news")),
      ...shownSpotted.map((s) => storyLine(s)),
      ...talkedAbout.map((t): Earlier => ({ id: t.id, kind: "talked_about", title: t.title, url: t.url })),
    ],
    earlierLines: linesSince(shownLines, since, dateStr).map(shownEarlier),
  });
  sameEventCache = discussedCheck.nextCache;
  const discussed = weekDiscussed.filter((s) => !discussedCheck.repeats.includes(s.id));
  const discussedById = new Map(weekDiscussed.map((s) => [s.id, s]));
  addAlso(discussedCheck.of, (id) => {
    const s = discussedById.get(id);
    return s && { label: SPOTTED.sources[s.source], url: s.discussionUrl };
  });

  // 2. The agents report's two sections and the story summaries of every page's Spotted rows and
  // Trends' Most discussed (one call, before the page builders: their Highlights calls see their
  // story tables); every other report makes its own calls in its builder.
  console.log("  Generating summaries...");
  // Trends' Most discussed rows (weekly) join the same call, numbered after the Spotted rows.
  const discussedRows = numberRows(discussed, spottedRows.length);
  const storyRows = [...spottedRows, ...discussedRows];
  const [agentsSummary, toolingSummary, spottedSummaries] = await Promise.all([
    summarizeProjects("agents", agentActivities, dateStr),
    summarizeProjects("agent_tooling", toolingActivities, dateStr),
    storyRows.length
      ? generateOr(
          "spotted-summaries",
          buildSpottedSummariesPrompt(storyRows, dateStr),
          "",
          LLM_TOKENS_LISTING,
        )
      : "",
  ]);
  const spottedSummaryMap = dropTitleRestatements(
    dropInputTalk(parseRowSummaries(spottedSummaries), "spotted"),
    storyRows,
    "spotted",
  );
  attachAlso(also, {
    activities: [...agentActivities, ...toolingActivities, ...dataSections.flatMap((s) => s.activities)],
    labs: shownLabs,
    catalog: modelCatalog,
    policy: policyData,
    vendor: vendorData,
    stories: [...spottedRows, ...talkedAbout, ...discussedRows],
  });
  // News & discussion: each data page's selected rows, against everything that shows today, the
  // rows above them and the last two published days (`dropPostRepeats`), inside the builder, once
  // its selection is made. The verdicts carry on from the steps above. Data Platforms comes first in
  // reading order, so Data Stack's check waits for its check (or for its builder, which makes none
  // when the page is skipped) and compares with its rows too: the two builders run at the same time.
  const discussion: Record<DataPageId, CommunityRow[]> = { "data-platforms": [], "data-stack": [] };
  const discussionChecks: Awaited<ReturnType<typeof dropPostRepeats>>[] = [];
  /**
   * News posts that their section does not link: no line above a row, and often a row themselves. Data
   * Stack's are not known yet when Data Platforms is checked.
   */
  const postsLeftOut = new Set<string>();
  let platformsChecked = () => {};
  const platformsDone = new Promise<void>((resolve) => (platformsChecked = resolve));
  const postEarlier = (r: CommunityRow): Earlier => ({
    id: r.id,
    kind: "feed_post",
    title: r.title,
    url: r.url,
    description: r.description,
  });
  const dropDiscussionRepeats =
    (page: DataPageId) =>
    async (rows: CommunityRow[], leftOut: ReadonlySet<string>): Promise<ReadonlySet<string>> => {
      if (page === "data-stack") await platformsDone;
      for (const id of leftOut) postsLeftOut.add(id);
      try {
        const check = await dropPostRepeats(rows, {
          ...sameEventOpts,
          cache: sameEventCache,
          above: [
            ...trackedAbove,
            ...keptNewsPosts.filter((p) => !postsLeftOut.has(p.id)),
            ...shownNews.map((s) => storyLine(s, "project_news")),
            ...shownSpotted.map((s) => storyLine(s)),
            ...talkedAbout.map((t): Earlier => ({
              id: t.id,
              kind: "talked_about",
              title: t.title,
              url: t.url,
            })),
            // Trends' Most discussed is decided first (on a weekly run), so a post repeating one goes.
            ...discussed.map((s) => storyLine(s)),
            ...discussion["data-platforms"].map(postEarlier),
          ],
          earlierLines: earlierDays,
        });
        sameEventCache = check.nextCache;
        discussionChecks.push(check);
        discussion[page] = rows.filter((r) => !check.repeats.includes(r.id));
        // The other pages are built at the same time: only this page's lines get a link here.
        const byId = new Map(rows.map((r) => [r.id, r]));
        const pageIds = new Set([
          ...lineCheck.kept.filter((l) => l.page === page).map((l) => l.id),
          ...sectionsOf(page).flatMap((s) => s.activities.flatMap((a) => a.news.map((n) => n.id))),
          ...spottedOf(SPOTTED_OF_DATA_PAGE[page]).map((r) => r.id),
          ...discussion[page].map((r) => r.id),
        ]);
        const links = new Map<string, AlsoLink[]>();
        for (const [id, kept] of check.of) {
          const p = byId.get(id);
          if (p && pageIds.has(kept.id))
            links.set(kept.id, [...(links.get(kept.id) ?? []), { label: p.source, url: p.url }]);
        }
        attachAlso(links, {
          activities: sectionsOf(page).flatMap((s) => s.activities),
          labs: [],
          catalog: null,
          policy: { ...policyData, items: [] },
          vendor: page === "data-platforms" ? vendorData : stackVendor,
          stories: [...spottedOf(SPOTTED_OF_DATA_PAGE[page]), ...discussion[page]],
        });
        return new Set(check.repeats);
      } finally {
        if (page === "data-platforms") platformsChecked();
      }
    };

  // Each data page's community input. A post no project took goes to its feed's page (config
  // `page`); one a project took is that project's page's: its News, or, when the section leaves it
  // out, a News & discussion candidate there.
  const matchedPostPage = new Map(
    [...matchedDataNews].flatMap(([projectId, items]) =>
      items.flatMap((n) =>
        n.id.startsWith("post:") ? [[n.id, dataPageOfProject.get(projectId)] as const] : [],
      ),
    ),
  );
  const communityOf = (page: DataPageId): CommunityInput => ({
    feeds: CONFIG.data.community.filter((f) => f.page === page),
    posts: posts.filter((p) => !matchedIds.has(p.id) && pageOfPost(p) === page),
    matchedPosts: posts.filter(
      (p) => matchedIds.has(p.id) && (matchedPostPage.get(p.id) ?? pageOfPost(p)) === page,
    ),
    counts: Object.fromEntries(
      Object.entries(communityData.counts).filter(([feed]) => feedPage.get(feed) === page),
    ),
    judgment: communityJudgment,
    dropRepeats: dropDiscussionRepeats(page),
    // Every shown page's Spotted rows: a post whose link a story on any page shows is a repeat. And
    // a news post the same-event check dropped: left out of its section, it is no candidate either.
    taken: new Set([
      ...shownSpotted.map((r) => linkKey(r.url)),
      ...dataNewsRepeats.postRepeats.flatMap((id) => {
        const p = postById.get(id);
        return p ? [linkKey(p.url)] : [];
      }),
    ]),
  });

  // 3. Build every report
  if (!weekly) console.log("  [weekly] Trends page — not scheduled today, skipping.");
  const researchState = loadResearchState();

  const built = await Promise.all([
    // The agent tooling section is a group in the agents report since October 2026.
    buildAgentsReport(
      [
        { title: CONFIG.agents.title, activities: agentActivities, summary: agentsSummary },
        { title: CONFIG.agent_tooling.title, activities: toolingActivities, summary: toolingSummary },
      ],
      { rows: spottedOf("agents"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
    ),
    buildModelsPage(
      shownLabs,
      labsState,
      modelCatalog,
      { rows: spottedOf("models"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
    ),
    buildPolicyReport(policyData, utcStr, dateStr),
    buildDataReport(
      sectionsOf("data-platforms"),
      platformVendor,
      policyData.items.filter((i) => isDataLaw(i, CONFIG.policy.dataLaw)),
      { rows: spottedOf("data"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
      undefined,
      undefined,
      communityOf("data-platforms"),
    ).finally(platformsChecked),
    buildDataStackReport(
      sectionsOf("data-stack"),
      dataStackState,
      { rows: spottedOf("stack"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
      undefined,
      communityOf("data-stack"),
      stackAdvisories,
    ),
    ...(weekly
      ? [
          buildTrendsReport(
            {
              trending: trendingData,
              hf: hfData,
              // Both read the days before today: today's papers and stories are saved after the gate.
              papers: weekPapers(researchState, dateStr, since),
              stories: { rows: discussedRows, summaries: spottedSummaryMap },
              days: loadWeek(
                { date: dateStr, candidates: [], pages: {} },
                undefined,
                daysBefore(dateStr, CONTEXT_DAYS),
              ).days,
            },
            utcStr,
            dateStr,
          ),
        ]
      : []),
  ]);
  // A builder returns null when its source failed or its LLM call did.
  // In REPORTS order, so the issues are opened in reading order.
  const saved = built
    .filter((r): r is SavedReport => r !== null)
    .sort((a, b) => LIVE_REPORT_IDS.indexOf(a.id) - LIVE_REPORT_IDS.indexOf(b.id));

  // The LLM health gate: the builders each swallow their own failure and just
  // skip a report, so an outage would otherwise publish a day of placeholders.
  // No report file or issue exists yet; state files may, but the failing exit
  // skips the commit step, so they are never published.
  assertLlmHealthy("report");

  // Shown: the Spotted rows, the matched project news and the stories of the listed lab posts of
  // every published page, whether or not the model mentioned them, and Trends' Most discussed rows,
  // which the routing trace leaves out.
  const savedIds = new Set(saved.map((r) => r.id));
  const pageActivities = [
    ...agentActivities,
    ...toolingActivities,
    ...DATA_PAGE_IDS.flatMap((page) =>
      savedIds.has(page) ? sectionsOf(page).flatMap((s) => s.activities) : [],
    ),
  ];
  const dailyShown = new Set([
    ...talkedAbout.map((s) => s.id),
    ...spottedOf("agents").map((r) => r.id),
    ...(savedIds.has("ai-models") ? [...spottedOf("models"), ...pool.lab].map((s) => s.id) : []),
    ...DATA_PAGE_IDS.flatMap((page) =>
      savedIds.has(page) ? spottedOf(SPOTTED_OF_DATA_PAGE[page]).map((r) => r.id) : [],
    ),
    ...pageActivities.flatMap((a) => a.news.map((n) => n.id)),
  ]);
  // A banner line shows its story on every page: a later story on its event is a repeat (`dropShownRepeats`).
  const shownIds = [
    ...dailyShown,
    ...banner.lines.map((l) => l.id),
    ...(savedIds.has("trends") ? discussed.map((s) => s.id) : []),
  ];
  const cutIds = [...spottedDropped].flatMap(([id, reason]) => (reason === "cap" ? [id] : []));
  const repeatIds = [...[...shownRepeats.repeats, ...sameDay.repeats].map((s) => s.id), ...newsRepeatIds];
  const loggedStories = nextLog(spottedLog, stories, shownIds, dateStr, cutIds, repeatIds);
  saveSpottedLog(loggedStories);
  // A release or hot issue dropped as a repeat is recorded too: its event showed, so it never returns.
  const droppedOf = (kind: Line["kind"]) =>
    lineCheck.repeats.filter((l) => l.kind === kind).map((l) => ({ id: l.id, published: dateStr }));
  saveReportedState(
    nextHotIssuesState(
      hotIssuesState,
      [
        ...pageActivities.flatMap((a) => a.hotIssues.map((i) => hotIssueStateItem(a.config.repo, i))),
        ...droppedOf("hot_issue"),
      ],
      dateStr,
    ),
    HOT_ISSUES_STATE_FILE,
  );
  saveReportedState(
    nextReleasesState(
      releasesState,
      [
        ...pageActivities.flatMap((a) =>
          [...a.releases, ...a.previews].map((r) => releaseStateItem(a.config.repo, r)),
        ),
        ...droppedOf("release"),
      ],
      dateStr,
    ),
    RELEASES_STATE_FILE,
  );
  // The lines today's published pages show, for the next runs' same-event checks.
  const pageOfReport: Record<SpottedPage, ReportId> = {
    agents: "ai-agents",
    models: "ai-models",
    data: "data-platforms",
    stack: "data-stack",
  };
  if (shownLines) {
    saveShownLines(
      nextShownLines(
        shownLines,
        [
          ...lineCheck.kept.filter((l) => savedIds.has(l.page as ReportId)),
          ...pageActivities.flatMap((a) =>
            a.news.flatMap((n): Line[] => {
              const page = dataPageOfProject.get(a.config.id) ?? "ai-agents";
              const s = storyById.get(n.id);
              if (s) return [storyLineOf(s, "project_news", page)];
              const p = postById.get(n.id);
              return p
                ? [
                    {
                      id: p.id,
                      kind: "feed_post",
                      page,
                      title: p.title,
                      url: p.url,
                      description: p.description,
                      label: p.source,
                    },
                  ]
                : [];
            }),
          ),
          ...spottedRows
            .filter((r) => savedIds.has(pageOfReport[r.page] as ReportId))
            .map((r) => storyLineOf(r, "spotted_story", pageOfReport[r.page])),
          ...talkedAbout.flatMap((t) => {
            const s = storyById.get(t.id);
            return s ? [storyLineOf(s, "talked_about", "overview")] : [];
          }),
          ...(savedIds.has("trends") ? discussed : []).map((s) => storyLineOf(s, "spotted_story", "trends")),
          ...DATA_PAGE_IDS.flatMap((page) =>
            (savedIds.has(page) ? discussion[page] : []).map((r): Line => ({
              id: r.id,
              kind: "feed_post",
              page,
              title: r.title,
              url: r.url,
              description: r.description,
              label: r.source,
            })),
          ),
        ],
        dateStr,
      ),
    );
  }
  // Every repo's listed issues, published page or not, so each has a baseline tomorrow.
  saveItemsFile(
    nextHotIssueSnapshot(hotIssueRun.snapshot, hotIssueRun.seen, dateStr),
    HOT_ISSUES_SNAPSHOT_FILE,
  );
  if (routing.judgment.nextCache) saveSpottedVerdicts(routing.judgment.nextCache);
  if (sameEventCache) saveSameEventVerdicts(sameEventCache);
  console.log(
    `  Saved ${saveFile(
      sameEventTraceFile({
        dateStr,
        sameItems,
        lines: lineCheck.trace,
        stories: [
          ...shownRepeats.repeats.map((s) => ({
            step: "earlier_days" as const,
            story: s,
            of: shownRepeats.matches.get(s.id),
            fields: shownRepeats.traceFields(s),
          })),
          ...[
            ...agentsNewsRepeats.repeats,
            ...dataNewsRepeats.repeats,
            ...dataNewsRepeats.postRepeats.flatMap((id) => postById.get(id) ?? []),
          ].map((s) => ({
            step: "news" as const,
            story: s,
            of: agentsNewsRepeats.matches.get(s.id) ?? dataNewsRepeats.matches.get(s.id),
          })),
          ...banner.drops,
          ...sameDay.repeats.map((s) => ({
            step: "same_day" as const,
            story: s,
            of: sameDay.matches.get(s.id),
            fields: sameDay.traceFields(s),
          })),
          ...discussedCheck.repeats.flatMap((id) => {
            const s = discussedById.get(id);
            return s
              ? [
                  {
                    step: "discussed" as const,
                    story: s,
                    of: discussedCheck.matches.get(id),
                    fields: discussedCheck.trace.get(id),
                  },
                ]
              : [];
          }),
          ...discussionChecks.flatMap((check) =>
            check.repeats.flatMap((id) => {
              const p = posts.find((x) => x.id === id);
              return p
                ? [
                    {
                      step: "discussion" as const,
                      story: p,
                      of: check.matches.get(id),
                      fields: check.trace.get(id),
                    },
                  ]
                : [];
            }),
          ),
        ],
      }),
      dateStr,
      "same-event-trace.json",
    )}`,
  );
  console.log(
    `  Saved ${saveFile(
      spottedTraceFile(unmatched, routing, dailyShown, {
        rows: spottedRows,
        dropped: spottedDropped,
        talkedAbout: new Set(talkedAbout.map((s) => s.id)),
        shownRepeats,
        sameDayRepeats: sameDay,
        popular,
        sources: sourceCounts(
          {
            hn: hnData.fetchSuccess ? stories.filter((s) => s.source === "hn").length : null,
            lobsters: lobstersData.fetchSuccess
              ? stories.filter((s) => s.source === "lobsters").length
              : null,
            devto: devtoData.fetchSuccess ? stories.filter((s) => s.source === "devto").length : null,
          },
          unmatched.map((s) => s.source),
        ),
      }),
      dateStr,
      "spotted-trace.json",
    )}`,
  );
  if (alerts.nextCache) saveSecurityVerdicts(alerts.nextCache);
  if (about.nextCache) saveAboutVerdicts(about.nextCache);
  const placed = new Map<string, Placement>([
    ...shownNews.map((s): [string, Placement] => [s.id, "news"]),
    ...pool.lab.map((s): [string, Placement] => [s.id, "lab"]),
    ...spottedRows.map((r): [string, Placement] => [r.id, "spotted"]),
    ...talkedAbout.map((s): [string, Placement] => [s.id, "talked_about"]),
  ]);
  console.log(
    `  Saved ${saveFile(
      securityTraceFile(
        fresh,
        security,
        placed,
        new Set([...dailyShown, ...banner.lines.map((l) => l.id)]),
        new Map([
          ...spottedDropped,
          ...[...newsRepeatIds].map((id): [string, DroppedReason] => [id, "repeat"]),
        ]),
        alerts.traceFields,
      ),
      dateStr,
      "security-trace.json",
    )}`,
  );
  console.log(
    `  Saved ${saveFile(
      about.traceFile(
        new Map([...matchedProjectNews, ...matchedDataNews]),
        new Set([
          ...agentsNewsRepeats.repeats.flatMap((s) => agentsProjects.map((p) => aboutPairId(s.id, p.id))),
          ...dataNewsRepeats.repeats.flatMap((s) => dataProjects.map((p) => aboutPairId(s.id, p.id))),
        ]),
      ),
      dateStr,
      "about-trace.json",
    )}`,
  );
  // Research: the day's top papers for the weekly Trends page; the arXiv cutoff moves on every run.
  if (arxivData.traceFile) {
    console.log(`  Saved ${saveFile(arxivData.traceFile, dateStr, "arxiv-trace.json")}`);
  }
  if (arxivData.nextState) saveArxivState(arxivData.nextState);
  saveResearchState(nextResearchState(researchState, arxivData, dateStr));
  // From the states the builders saved, on a day a page is skipped too: it describes state, not a report.
  const comingUp = buildComingUp(
    {
      policy: loadPolicyState(),
      calendar: CONFIG.policy.calendar,
      data: loadDataState(),
      stealth: modelCatalog?.stealth ?? null,
    },
    dateStr,
  );
  console.log(`  Saved ${saveFile(JSON.stringify(comingUp, null, 2), dateStr, "coming-up.json")}`);
  const talkedFile = talkedAbout.map(({ security: flag, ...t }) => ({
    ...t,
    title: flag ? `${SECURITY.marker}${t.title}${flag.confirmed ? "" : SECURITY.unconfirmedTitle}` : t.title,
    counts: SPOTTED.counts(t.source, t.points, t.comments),
  }));
  console.log(`  Saved ${saveFile(JSON.stringify(talkedFile, null, 2), dateStr, "talked-about.json")}`);
  // Every fetched item, shown or not: the releases, hot issues and lab posts before the same-event
  // check dropped its repeats (releases an earlier day showed stay out, as they are no new item).
  const candidates = buildCandidates({
    ...candidateProjects(fetchedTracked),
    // Yesterday's stories the cap alone cut are in today's Spotted pool too.
    stories: [...stories, ...carried],
    labs: labPostsWithStoryText(fetchedTracked.labs, [...stories, ...carried]),
    catalog: modelCatalog,
    // Read after buildModelsPage saved it, so today's rows count as new.
    modelsState: loadReportedState(MODELS_STATE_FILE),
    posts: communityData.posts,
    pageOfPost,
    policy: policyData.candidates ?? [],
    vendor: vendorData.candidates ?? [],
    actions: vendorData.nextState.actions ?? {},
    advisories: [...(platformVendor.advisories ?? []), ...stackAdvisories],
    dateStr,
  });
  console.log(`  Saved ${saveFile(candidatesFile(candidates), dateStr, "candidates.json")}`);

  const coverage = buildCoverage(
    sourceChecks({
      projects: [
        { page: "ai-agents", fetches: [...agentFetches, ...toolingFetches] },
        ...DATA_SECTION_KEYS.map((key, i) => ({
          page: DATA_PAGE_OF_SECTION[key],
          fetches: dataFetches[i] ?? [],
        })),
      ],
      labs: labsResults,
      hasCatalog: modelCatalog !== null,
      stories: {
        hn: hnData.fetchSuccess,
        lobsters: lobstersData.fetchSuccess,
        devto: devtoData.fetchSuccess,
      },
      policy: policyData,
      vendor: vendorData,
      community: { counts: communityData.counts, pageOf: (feed) => feedPage.get(feed) ?? "data-stack" },
      advisoriesRead,
      // Without Jev no story is flagged, which reads as a day without an alert.
      securityJudged: security.rankedBy === "jev",
    }),
    LIVE_REPORT_IDS.filter((id) => !WEEKLY_REPORT_IDS.includes(id) && !savedIds.has(id)).map((id) => ({
      id,
      // The one page that is left out when its model call fails (`buildPolicyReport`).
      reason: id === "policy" && policyData.items.length > 0 ? "not_written" : "quiet",
    })),
  );
  console.log(`  [coverage] ${coverage.line}`);
  console.log(`  Saved ${saveFile(JSON.stringify(coverage, null, 2), dateStr, "coverage.json")}`);

  const bannerMarkdown = renderBanner(alerts.lines);
  // Weekly Diff: the week's article, from the saved days since `since` and today's pages and candidates,
  // which are in memory only. After the health gate and by another provider: no outcome of it
  // fails the run or holds back the other pages.
  const weeklyDiff = weekly
    ? await buildWeeklyReport(
        () =>
          loadWeek(
            {
              date: dateStr,
              candidates,
              // With the banner: a story only the banner shows is in the week's source too.
              pages: Object.fromEntries(saved.map((r) => [r.id, withBanner(r.content, bannerMarkdown)])),
              talked: talkedFile,
            },
            undefined,
            since,
          ),
        utcStr,
        dateStr,
      )
    : null;
  const pages = [...saved, ...(weeklyDiff ? [weeklyDiff] : [])].sort(
    (a, b) => LIVE_REPORT_IDS.indexOf(a.id) - LIVE_REPORT_IDS.indexOf(b.id),
  );

  // highlights.json reads the bodies, not the link bars.
  const reports: Record<string, string> = Object.fromEntries(pages.map((r) => [r.id, r.content]));

  // Each report links the others the day produced, so the bar waits for all of them.
  const pagesUrl = resolvePagesUrl();
  const ids = pages.map((r) => r.id);
  const published: SavedReport[] = pages.map((r) => ({
    ...r,
    content: withBanner(
      withReportBar(r.content, renderReportBar(r.id, ids, dateStr, pagesUrl)),
      bannerMarkdown,
    ),
  }));
  for (const r of published) console.log(`  Saved ${saveFile(r.content, dateStr, `${r.id}.md`)}`);

  // 4. highlights.json: each page's own Highlights, for Telegram, Teams and the Overview
  const highlights = pageHighlights(reports);
  // Stored once, beside the pages' ids: the Overview shows them at its top.
  const highlightsFile = alerts.lines.length
    ? { ...highlights, [SECURITY.bannerKey]: alerts.lines }
    : highlights;

  const highlightsPath = saveFile(JSON.stringify(highlightsFile, null, 2), dateStr, "highlights.json");
  console.log(`  Saved ${highlightsPath}`);
  // highlight-entries.json: the entry each page's Highlight links on the web UI and the Overview.
  console.log(`  Saved ${saveFile(highlightEntriesFile(pages), dateStr, "highlight-entries.json")}`);
  await publishDaily(dateStr, {
    reports: saved,
    comingUp,
    banner: bannerMarkdown,
    weekly: weeklyDiff?.content ?? null,
    discussed: weekTalk(
      loggedStories,
      dateStr,
      (id) => spottedVerdicts?.items[id]?.answers.topic.choice,
      unconfirmedStories(alerts.nextCache, (id) => loggedStories.items[id]?.url),
    ),
    reader: CONFIG.policy.readerProfile,
    coverage,
  });
  console.log(`  Saved ${saveFile(llmTraceFile(), dateStr, "llm-trace.json")}`);

  reportLlmHealth();
  console.log("Done!");
}

// Before anything fetches: DIGEST_RECORD records every data response, DIGEST_REPLAY serves them.
const fetchLog = installFetchLog();

main()
  .then(() => fetchLog?.finish())
  .catch(async (err) => {
    await fetchLog?.finish();
    console.error(err);
    // The tally is the first thing worth seeing when a run dies — it separates
    // "the provider was unreachable" from a genuine bug in the pipeline.
    console.error(`  [llm] ${llmHealthLine()}`);
    reportLlmUsage();
    process.exit(1);
  });
