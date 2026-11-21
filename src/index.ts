/**
 * Daily Diff: daily digest for AI agents, AI policy and the data engineering stack.
 *
 * Env vars:
 *   LLM_PROVIDER        - "anthropic" | "openai" | "github-copilot" | "openrouter" (default: anthropic)
 *   GITHUB_TOKEN        - GitHub token for API access and issue creation
 *   DIGEST_REPO         - owner/repo where digest issues are posted (optional)
 *
 * Provider-specific env vars — see src/providers/ for full list.
 */

import {
  type RepoConfig,
  fetchRecentReleases,
  isPrerelease,
  type GitHubRelease,
  fetchSkillsData,
  type SkillsData,
  createGitHubIssue,
} from "./core/github.ts";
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
import { FIRST_NAMED, matchProjectNews, type NewsItem } from "./reports/project-news.ts";
import {
  dropSameDayNewsRepeats,
  dropSameDayRepeats,
  dropShownRepeats,
  loadSameEventVerdicts,
  saveSameEventVerdicts,
} from "./spotted/same-event.ts";
import {
  buildHighlightsPrompt,
  buildSpottedSummariesPrompt,
  forcedHighlightReports,
  skippedReports,
  withFallbackHighlights,
  type ReportHighlights,
} from "./reports/prompts-pages.ts";
import {
  callLlm,
  generateOr,
  llmTraceFile,
  markLlmFallback,
  parseLlmJson,
  saveFile,
  LLM_TOKENS_LISTING,
  assertLlmHealthy,
  reportLlmHealth,
  llmHealthLine,
  isConnectionError,
} from "./core/llm.ts";
import { renderReportBar, withReportBar } from "./reports/markdown.ts";
import { dropTitleRestatements, numberRows, parseRowSummaries } from "./reports/summarized-table.ts";
import {
  buildModelsPage,
  buildTrendsReport,
  buildWeeklyReport,
  buildPolicyReport,
  buildDataReport,
  buildAgentsReport,
  hasDataNews,
  labPosts,
  LAB_POSTS_MAX,
  MODELS_STATE_FILE,
  type SavedReport,
} from "./reports/pages.ts";
import { loadLabsState, fetchSiteContent, type LabsFetchResult, type LabsState } from "./sources/labs.ts";
import { fetchTrendingData, type TrendingData } from "./trending/compose.ts";
import { fetchModelCatalogDaily, type ModelCatalog } from "./sources/openrouter.ts";
import { fetchHnData, pageDescription, type HnData, type HnStory } from "./sources/hn.ts";
import { fetchArxivData, saveArxivState, type ArxivData } from "./sources/arxiv.ts";
import { loadShownSkills, selectSkillsItems } from "./trending/skills.ts";
import { loadResearchState, nextResearchState, saveResearchState, weekPapers } from "./trending/research.ts";
import { fetchPolicyData, loadPolicyState, type PolicyData } from "./policy/items.ts";
import { isDataLaw } from "./policy/relevance.ts";
import { fetchVendorData, loadDataState, type VendorData } from "./data/vendors.ts";
import {
  fetchCommunityPosts,
  judgeCommunityPosts,
  loadCommunityVerdicts,
  newsPosts,
  unshownPosts,
  type CommunityPost,
} from "./data/community.ts";
import { buildComingUp } from "./reports/coming-up.ts";
import { buildCandidates, candidatesFile } from "./reports/candidates.ts";
import { loadWeek } from "./weekly/week.ts";
import { fetchHfData, type HfData } from "./sources/huggingface.ts";
import { fetchDevtoData, type DevtoData } from "./sources/devto.ts";
import { fetchLobstersData, type LobstersData } from "./sources/lobsters.ts";
import {
  carriedStories,
  freshStories,
  isFresh,
  linkKey,
  loadSpottedLog,
  mostDiscussed,
  nextLog,
  saveSpottedLog,
  selectSpotted,
  selectTalkedAbout,
  splitPool,
  storiesFrom,
  type SpottedPage,
  type Story,
} from "./spotted/pool.ts";
import { saveItemsFile, sourceCounts, type DroppedReason } from "./core/jev.ts";
import { loadReportedState, saveReportedState } from "./core/report-state.ts";
import {
  loadSpottedVerdicts,
  routeStories,
  saveSpottedVerdicts,
  spottedTraceFile,
  PAGE_OF_TOPIC,
} from "./spotted/topics.ts";
import {
  judgeSecurityStories,
  loadSecurityVerdicts,
  saveSecurityVerdicts,
  securityTraceFile,
  type Placement,
} from "./security/stories.ts";
import { DATA_SECTION_KEYS, loadConfig, type SectionKey } from "./core/config.ts";
import { resolvePagesUrl } from "./cli/notify.ts";
import { toCstDateStr, toUtcStr, isWeeklyRun, sleep } from "./core/date.ts";
import { pinClock } from "./core/clock.ts";
import { installFetchLog } from "./core/recording.ts";
import {
  LIVE_REPORT_IDS,
  MSG,
  PROJECT_SCOPE,
  REPORTS,
  reportIssueTitle,
  SECURITY,
  SPOTTED,
} from "./core/strings.ts";

// ---------------------------------------------------------------------------
// Repo config — loaded from config.yml (throws when a section is missing)
// ---------------------------------------------------------------------------

const CONFIG = loadConfig();
const CLAUDE_SKILLS_REPO = CONFIG.skillsRepo;
const DATA_SECTIONS = DATA_SECTION_KEYS.map((key) => CONFIG[key]);
const AGENTS = CONFIG.agents.repos;
const INFRA_REPOS = CONFIG.infra.repos;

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

/** A project's releases and hot issues; agent news is matched after every source is in. */
type ProjectFetch = Omit<ProjectActivity, "news">;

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
  weekSince?: Date,
): Promise<ProjectFetch> {
  try {
    const [{ recent, noStableYet }, hotIssues] = await Promise.all([
      fetchRecentReleases(cfg.repo, weekSince ?? since).then(async (r) => ({
        ...r,
        recent: await Promise.all(r.recent.map(withAnnouncement)),
      })),
      // A failed hot-issue fetch must not discard the releases.
      fetchHotIssues(cfg.repo, since, hot).catch((err): HotIssue[] => {
        console.error(`  [${cfg.id}] hot issues fetch failed: ${err}`);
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
      ...(weekSince ? { weekReleases: recent.filter((r) => !isPrerelease(r)) } : {}),
    };
  } catch (err) {
    console.error(`  [${cfg.id}] fetch failed: ${err}`);
    return { config: cfg, releases: [], previews: [], prereleaseCount: 0, hotIssues: [], fetchFailed: true };
  }
}

async function fetchAllData(
  now: Date,
  labsState: LabsState,
  weekly: boolean,
  /** A Hacker News story out of the Spotted pool: a page showed it or a copy of its link (`isFresh`). */
  hnShown: (story: HnStory) => boolean,
  hot: HotIssueRun,
): Promise<{
  agentFetches: ProjectFetch[];
  infraFetches: ProjectFetch[];
  /** One list per data report section, in DATA_SECTIONS order. */
  dataFetches: ProjectFetch[][];
  skillsData: SkillsData;
  labsResults: LabsFetchResult[];
  trendingData: TrendingData;
  hnData: HnData;
  arxivData: ArxivData;
  policyData: PolicyData;
  vendorData: VendorData;
  /** The community feeds' posts of the last 7 days (`data.community`). */
  communityData: { posts: CommunityPost[]; fetchSuccess: boolean; counts: Record<string, number | null> };
  hfData: HfData;
  devtoData: DevtoData;
  lobstersData: LobstersData;
  modelCatalog: ModelCatalog | null;
}> {
  const daySince = new Date(now.getTime() - DAY_MS);
  // The data report's Releases this week: its repos release about weekly, so a 24h window saw none on most days.
  const weekSince = new Date(now.getTime() - 7 * DAY_MS);
  console.log(
    `  Tracking daily: ${[...AGENTS, ...INFRA_REPOS, ...DATA_SECTIONS.flatMap((s) => s.repos)].map((r) => r.id).join(", ")}, labs, openrouter catalog, hn, devto, lobsters, community feeds, arxiv, policy, trending (news only)` +
      (weekly ? " | weekly: skills, trending, hf" : ""),
  );

  const noSkills: SkillsData = { prs: [], issues: [], fetchSuccess: false };

  const [
    agentFetches,
    infraFetches,
    dataFetches,
    skillsData,
    labsResults,
    trendingData,
    hnData,
    arxivData,
    policyData,
    vendorData,
    communityData,
    hfData,
    devtoData,
    lobstersData,
    modelCatalog,
  ] = await Promise.all([
    Promise.all(AGENTS.map((cfg) => fetchProject(cfg, daySince, hot))),
    Promise.all(INFRA_REPOS.map((cfg) => fetchProject(cfg, daySince, hot))),
    Promise.all(
      DATA_SECTIONS.map((s) =>
        Promise.all(s.repos.map((cfg) => fetchProject(cfg, daySince, hot, weekSince))),
      ),
    ),
    // No fetcher here throws: each returns its empty value (fetchSuccess false) on a failure.
    weekly ? fetchSkillsData(CLAUDE_SKILLS_REPO, weekSince) : Promise.resolve(noSkills),
    Promise.all([
      fetchSiteContent("anthropic", labsState, toCstDateStr(now)),
      fetchSiteContent("openai", labsState, toCstDateStr(now)),
    ]),
    // Fetched every day — the agents report matches trending repos as news —
    // but only reported weekly.
    fetchTrendingData(weekly ? "weekly" : "daily", toCstDateStr(now)),
    fetchHnData(hnShown),
    fetchArxivData(toCstDateStr(now)),
    fetchPolicyData(CONFIG.policy, now, toCstDateStr(now)),
    fetchVendorData(CONFIG.data, now, { trackedProjects: DATA_SECTION_KEYS.flatMap((k) => CONFIG[k].repos) }),
    fetchCommunityPosts(CONFIG.data.community, now),
    weekly ? fetchHfData() : Promise.resolve<HfData>({ models: [], fetchSuccess: false }),
    fetchDevtoData(),
    fetchLobstersData(),
    // Daily, unlike the rest of OpenRouter: the models page's new and stealth models.
    fetchModelCatalogDaily(now.getTime()),
  ]);

  return {
    agentFetches,
    infraFetches,
    dataFetches,
    skillsData,
    labsResults,
    trendingData,
    hnData,
    arxivData,
    policyData,
    vendorData,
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

/**
 * Pause between the two highlights attempts when the first one died on a
 * connection failure. Long enough that attempt 2 lands outside the outage that
 * just consumed callLlm's retry ladder, short enough that a healthy provider
 * hiccup still costs the run a single minute.
 */
const HIGHLIGHTS_COOLDOWN_MS = 60_000;

async function main(): Promise<void> {
  requireEnv("GITHUB_TOKEN");

  // One instant for every data window, so a replay of this run builds the same request URLs.
  const now = new Date(pinClock(fetchLog?.replayStart));
  const dateStr = toCstDateStr(now);
  const utcStr = toUtcStr(now);
  fetchLog?.begin(now.toISOString(), dateStr);
  const digestRepo = process.env["DIGEST_REPO"] ?? "";

  const providerName = process.env["LLM_PROVIDER"] ?? "anthropic";
  const weekly = isWeeklyRun(dateStr, process.env["DIGEST_FORCE_WEEKLY"] === "1");
  console.log(
    `[${now.toISOString()}] Starting digest | provider: ${providerName} | weekly reports: ${weekly ? "yes" : "no"}`,
  );

  // 1. Fetch all data in parallel
  const labsState = loadLabsState();
  // Before the fetch: HN's cut counts only the stories no page has shown.
  const spottedLog = loadSpottedLog();
  const inPool = isFresh(spottedLog, dateStr);
  const hotIssuesState = loadReportedState(HOT_ISSUES_STATE_FILE);
  const hotIssueRun: HotIssueRun = {
    snapshot: loadHotIssueSnapshot(),
    dateStr,
    isRepeat: (repo) => isRepeatHotIssue(hotIssuesState, dateStr, repo),
    seen: {},
    calls: newHotIssueCalls(
      AGENTS.length + INFRA_REPOS.length + DATA_SECTIONS.flatMap((s) => s.repos).length,
    ),
    // One fetchHotIssues call per tracked repo (fetchAllData's fetchProject calls).
    queue: newHotIssueQueue(
      AGENTS.length + INFRA_REPOS.length + DATA_SECTIONS.flatMap((s) => s.repos).length,
    ),
  };
  const {
    agentFetches,
    infraFetches,
    dataFetches,
    skillsData,
    labsResults,
    trendingData,
    hnData,
    arxivData,
    policyData,
    vendorData,
    communityData,
    hfData,
    devtoData,
    lobstersData,
    modelCatalog,
  } = await fetchAllData(
    now,
    labsState,
    weekly,
    (s) => !inPool({ id: `hn:${s.id}`, url: s.url }),
    hotIssueRun,
  );
  console.log(`  ${hotIssueCallsLine(hotIssueRun.calls)}`);
  const stories = storiesFrom(hnData, lobstersData, devtoData);
  const carried = carriedStories(spottedLog, stories, dateStr);
  // A story on an event a page showed on an earlier day leaves the pool before news matching, so
  // a repeat is neither project news nor Spotted. Today's repeats are removed after selection.
  const shownRepeats = await dropShownRepeats(freshStories([...stories, ...carried], spottedLog, dateStr), {
    log: spottedLog,
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadSameEventVerdicts(),
    dateStr,
  });
  const fresh = shownRepeats.kept;
  // Every fresh story, wherever it ends up: the Fireworks breach was lost to cap, threshold and
  // routing on 2026-11-10. A flagged story carries the 🔓 marker wherever it shows; the banner is
  // not built yet (.scratch/security-section/spec.md).
  const security = await judgeSecurityStories(fresh, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadSecurityVerdicts(),
    dateStr,
  });
  for (const s of fresh) {
    const d = security.decisions.get(s.id);
    if (d?.flagged) s.security = { confirmed: d.confirmed === true };
  }

  // Agent news is matched against the other sources' data, so it waits for them.
  // Agents and tooling in one pass: an item naming 3+ of them is a compatibility list.
  const matchedProjectNews = matchProjectNews([...AGENTS, ...INFRA_REPOS], {
    stories: fresh,
    trending: trendingData,
  });
  // Two outlets on one event are one news bullet: a story repeating a higher-ranked news story's
  // event leaves its pool's news (and stays out of Spotted, its link being matched).
  const sameEventOpts = { apiKey: process.env["TYPESAFE_API_KEY"], dateStr };
  const newsIds = (news: Map<string, NewsItem[]>) =>
    new Set([...news.values()].flat().flatMap((n) => (n.id ? [n.id] : [])));
  const agentsNewsRepeats = await dropSameDayNewsRepeats(
    fresh.filter((s) => newsIds(matchedProjectNews).has(s.id)),
    "agents",
    { ...sameEventOpts, cache: shownRepeats.nextCache },
  );
  const withoutRepeats = (news: Map<string, NewsItem[]>, repeats: Story[]) => {
    const ids = new Set(repeats.map((s) => s.id));
    return new Map([...news].map(([k, items]) => [k, items.filter((n) => !n.id || !ids.has(n.id))]));
  };
  const projectNews = withoutRepeats(matchedProjectNews, agentsNewsRepeats.repeats);
  const withNews = (f: ProjectFetch): ProjectActivity => ({ ...f, news: projectNews.get(f.config.id) ?? [] });
  const agentActivities = agentFetches.map(withNews);
  const infraActivities = infraFetches.map(withNews);
  // The data projects are a pool of their own, without the compatibility-list
  // drop: a story naming DuckDB, Polars and Iceberg is news about the stack, listed once, under
  // the project it names first. The community feeds' posts no earlier report showed
  // (`unshownPosts`: a post stays in its feed for 7 days, and is news once) are judged first, and
  // the release and technical ones join it (a DuckDB blog post is DuckDB news; a vendor's customer
  // story is not); the posts no project takes are the data report's News & discussion candidates.
  const posts = unshownPosts(communityData.posts, vendorData.nextState.reported, dateStr);
  const communityJudgment = await judgeCommunityPosts(posts, {
    apiKey: process.env["TYPESAFE_API_KEY"],
    cache: loadCommunityVerdicts(),
    dateStr,
  });
  const matchedDataNews = matchProjectNews(
    DATA_SECTIONS.flatMap((s) => s.repos),
    { stories: fresh, trending: trendingData, posts: newsPosts(posts, communityJudgment) },
    FIRST_NAMED,
  );
  const dataNewsRepeats = await dropSameDayNewsRepeats(
    fresh.filter((s) => newsIds(matchedDataNews).has(s.id)),
    "data",
    { ...sameEventOpts, cache: agentsNewsRepeats.nextCache },
  );
  const dataNews = withoutRepeats(matchedDataNews, dataNewsRepeats.repeats);
  const dataSections = DATA_SECTION_KEYS.map((key, i) => ({
    key,
    subject: CONFIG[key].subject,
    activities: dataFetches[i]!.map((f): ProjectActivity => ({
      ...f,
      news: dataNews.get(f.config.id) ?? [],
    })),
  }));

  // Spotted: the fresh stories whose link no project in either pool took as news and no lab post
  // the models page lists is, routed to their topic's page.
  const matchedIds = new Set(
    [...matchedProjectNews.values(), ...matchedDataNews.values()].flat().flatMap((n) => (n.id ? [n.id] : [])),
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
  const spottedVerdicts = loadSpottedVerdicts();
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
    return topic ? routing.judgment.verdicts.get(s.id)?.answers.topic.probabilities?.[topic] : undefined;
  };
  // Spotted rows and the Overview's policy list and "Also talked about" (stories routed to a topic
  // with no page); a row that repeats an event shown above it today (project news first) is removed
  // and its slot refilled.
  const sameDay = await dropSameDayRepeats(
    shownNews,
    (removed) => {
      const candidates = unmatched.filter((s) => !removed.has(s.id));
      const dropped = new Map<string, DroppedReason>();
      const rows = selectSpotted(candidates, pageOf, dropped, { dateStr, probabilityOf });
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
        shown: [...rows, ...candidates.filter((s) => talkedIds.has(s.id))],
      };
    },
    { ...sameEventOpts, cache: dataNewsRepeats.nextCache },
  );
  const { rows: spottedRows, talked: talkedAbout, dropped: spottedDropped } = sameDay.selection;
  for (const s of sameDay.repeats) spottedDropped.set(s.id, "repeat");
  const spottedOf = (page: SpottedPage) => spottedRows.filter((r) => r.page === page);
  // Trends' Most discussed leaves out what today's pages show: a skipped data page shows no Spotted
  // rows (a data page with project news is never skipped, nor a models page with a lab post).
  const discussed = weekly
    ? mostDiscussed(
        spottedLog,
        dateStr,
        [
          ...shownNews,
          ...pool.lab,
          ...talkedAbout,
          ...(hasDataNews(dataSections, vendorData, dateStr)
            ? spottedRows
            : spottedRows.filter((r) => r.page !== "data")),
        ],
        (id) => spottedVerdicts?.items[id]?.answers.topic.choice,
      )
    : [];

  // 2. The agents report's two sections and the story summaries of every page's Spotted rows and
  // Trends' Most discussed (one call, before the page builders: their Highlights calls see their
  // story tables); every other report makes its own calls in its builder.
  console.log("  Generating summaries...");
  // Trends' Most discussed rows (weekly) join the same call, numbered after the Spotted rows.
  const discussedRows = numberRows(discussed, spottedRows.length);
  const storyRows = [...spottedRows, ...discussedRows];
  const [agentsSummary, infraSummary, spottedSummaries] = await Promise.all([
    summarizeProjects("agents", agentActivities, dateStr),
    summarizeProjects("infra", infraActivities, dateStr),
    storyRows.length
      ? generateOr(
          "spotted-summaries",
          buildSpottedSummariesPrompt(storyRows, dateStr),
          "",
          LLM_TOKENS_LISTING,
        )
      : "",
  ]);
  const spottedSummaryMap = dropTitleRestatements(parseRowSummaries(spottedSummaries), storyRows, "spotted");

  // 3. Build every report
  if (!weekly) console.log("  [weekly] Trends page — not scheduled today, skipping.");
  const researchState = loadResearchState();

  const built = await Promise.all([
    // The infra section is a group in the agents report since October 2026.
    buildAgentsReport(
      [
        { title: CONFIG.agents.title, activities: agentActivities, summary: agentsSummary },
        { title: CONFIG.infra.title, activities: infraActivities, summary: infraSummary },
      ],
      { rows: spottedOf("agents"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
    ),
    buildModelsPage(
      labsResults,
      labsState,
      modelCatalog,
      { rows: spottedOf("models"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
    ),
    buildPolicyReport(policyData, utcStr, dateStr),
    buildDataReport(
      dataSections,
      vendorData,
      policyData.items.filter((i) => isDataLaw(i, CONFIG.policy.dataLaw)),
      { rows: spottedOf("data"), summaries: spottedSummaryMap },
      utcStr,
      dateStr,
      undefined,
      undefined,
      {
        feeds: CONFIG.data.community,
        posts: posts.filter((p) => !matchedIds.has(p.id)),
        matchedPosts: posts.filter((p) => matchedIds.has(p.id)),
        counts: communityData.counts,
        judgment: communityJudgment,
        // Every page's Spotted rows: a post whose link a story on any page shows is a repeat.
        taken: new Set(spottedRows.map((r) => linkKey(r.url))),
      },
    ),
    ...(weekly
      ? [
          buildTrendsReport(
            {
              trending: trendingData,
              skills: {
                ...selectSkillsItems(skillsData, loadShownSkills(CLAUDE_SKILLS_REPO, dateStr), now),
                repo: CLAUDE_SKILLS_REPO,
              },
              hf: hfData,
              // Both read the days before today: today's papers and stories are saved after the gate.
              papers: weekPapers(researchState, dateStr),
              stories: { rows: discussedRows, summaries: spottedSummaryMap },
              tracked: [...AGENTS, ...INFRA_REPOS, ...DATA_SECTIONS.flatMap((s) => s.repos)],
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
    ...infraActivities,
    ...(savedIds.has("ai-data") ? dataSections.flatMap((s) => s.activities) : []),
  ];
  const dailyShown = new Set([
    ...talkedAbout.map((s) => s.id),
    ...spottedOf("agents").map((r) => r.id),
    ...(savedIds.has("ai-models") ? [...spottedOf("models"), ...pool.lab].map((s) => s.id) : []),
    ...(savedIds.has("ai-data") ? spottedOf("data").map((r) => r.id) : []),
    ...pageActivities.flatMap((a) => a.news.flatMap((n) => (n.id ? [n.id] : []))),
  ]);
  const shownIds = [...dailyShown, ...(savedIds.has("ai-trends") ? discussed.map((s) => s.id) : [])];
  const cutIds = [...spottedDropped].flatMap(([id, reason]) => (reason === "cap" ? [id] : []));
  const repeatIds = [...[...shownRepeats.repeats, ...sameDay.repeats].map((s) => s.id), ...newsRepeatIds];
  saveSpottedLog(nextLog(spottedLog, stories, shownIds, dateStr, cutIds, repeatIds));
  saveReportedState(
    nextHotIssuesState(
      hotIssuesState,
      pageActivities.flatMap((a) => a.hotIssues.map((i) => hotIssueStateItem(a.config.repo, i))),
      dateStr,
    ),
    HOT_ISSUES_STATE_FILE,
  );
  // Every repo's listed issues, published page or not, so each has a baseline tomorrow.
  saveItemsFile(
    nextHotIssueSnapshot(hotIssueRun.snapshot, hotIssueRun.seen, dateStr),
    HOT_ISSUES_SNAPSHOT_FILE,
  );
  if (routing.judgment.nextCache) saveSpottedVerdicts(routing.judgment.nextCache);
  if (sameDay.nextCache) saveSameEventVerdicts(sameDay.nextCache);
  console.log(
    `  Saved ${saveFile(
      spottedTraceFile(unmatched, routing, dailyShown, {
        rows: spottedRows,
        dropped: spottedDropped,
        talkedAbout: new Set(talkedAbout.map((s) => s.id)),
        shownRepeats,
        sameDayRepeats: sameDay,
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
  if (security.nextCache) saveSecurityVerdicts(security.nextCache);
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
        dailyShown,
        new Map([
          ...spottedDropped,
          ...[...newsRepeatIds].map((id): [string, DroppedReason] => [id, "repeat"]),
        ]),
      ),
      dateStr,
      "security-trace.json",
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
  const candidates = buildCandidates({
    agents: [...agentFetches, ...infraFetches],
    data: dataFetches.flat(),
    // Yesterday's stories the cap alone cut are in today's Spotted pool too.
    stories: [...stories, ...carried],
    labs: labsResults,
    catalog: modelCatalog,
    // Read after buildModelsPage saved it, so today's rows count as new.
    modelsState: loadReportedState(MODELS_STATE_FILE),
    trending: trendingData.trendingRepos,
    posts: communityData.posts,
    policy: policyData.candidates ?? [],
    vendor: vendorData.candidates ?? [],
    actions: vendorData.nextState.actions ?? {},
    dateStr,
  });
  console.log(`  Saved ${saveFile(candidatesFile(candidates), dateStr, "candidates.json")}`);

  // Weekly Diff: the week's article, from the six saved days and today's pages and candidates,
  // which are in memory only. After the health gate and by another provider: no outcome of it
  // fails the run or holds back the other pages.
  const weeklyDiff = weekly
    ? await buildWeeklyReport(
        () =>
          loadWeek({
            date: dateStr,
            candidates,
            pages: Object.fromEntries(saved.map((r) => [r.id, r.content])),
          }),
        utcStr,
        dateStr,
      )
    : null;
  const pages = [...saved, ...(weeklyDiff ? [weeklyDiff] : [])].sort(
    (a, b) => LIVE_REPORT_IDS.indexOf(a.id) - LIVE_REPORT_IDS.indexOf(b.id),
  );

  // The highlights pass reads the bodies, not the link bars.
  const reports: Record<string, string> = Object.fromEntries(pages.map((r) => [r.id, r.content]));

  // Each report links the others the day produced, so the bar waits for all of them.
  const pagesUrl = resolvePagesUrl();
  const ids = pages.map((r) => r.id);
  const published: SavedReport[] = pages.map((r) => ({
    ...r,
    content: withReportBar(r.content, renderReportBar(r.id, ids, dateStr, pagesUrl)),
  }));
  for (const r of published) console.log(`  Saved ${saveFile(r.content, dateStr, `${r.id}.md`)}`);

  // 4. Generate highlights for Telegram notification
  console.log("  Generating highlights for Telegram...");
  // The highlights pass parses JSON and retries once: the LLM occasionally
  // emits slightly malformed JSON that repairJson can't fix (seen 2026-07-13:
  // "Expected ',' or ']' after array element"); a fresh generation usually
  // returns valid JSON.
  //
  // A connection failure is a different animal: attempt 1 has already burned
  // callLlm's full ~3 min connection ladder, so firing attempt 2 immediately
  // re-enters an outage that is demonstrably still going. On 2026-09-19 both
  // attempts failed back to back inside the same DashScope outage and the day
  // shipped with an empty highlights.json — Telegram rendered section links
  // and no bullets. Wait out a cooldown first; a malformed-JSON retry still
  // goes straight through.
  const attemptJson = async (prompt: string): Promise<ReportHighlights> => {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const raw = await callLlm(prompt, undefined, "highlights");
        const parsed = parseLlmJson<ReportHighlights>(raw);
        // A published report without a key may be a rightful skip or a misread rule (Trends on
        // 2026-10-28): the reply in the log tells which.
        const missing = skippedReports(reports, parsed);
        if (missing.length)
          console.log(`  [highlights] no highlight for ${missing.join(", ")}; reply: ${raw}`);
        return parsed;
      } catch (err) {
        const tag = attempt < 2 ? "retrying" : "giving up";
        console.error(`  [highlights] attempt ${attempt} failed (${tag}): ${err}`);
        if (attempt < 2 && isConnectionError(err)) {
          console.error(
            `  [highlights] connection down — cooling down ${HIGHLIGHTS_COOLDOWN_MS / 1000}s before retry`,
          );
          await sleep(HIGHLIGHTS_COOLDOWN_MS);
        }
      }
    }
    // withFallbackHighlights then writes them from the reports' own Highlights.
    markLlmFallback("highlights");
    return {};
  };

  const forced = forcedHighlightReports(vendorData.items.length > 0);
  const highlights = withFallbackHighlights(
    await attemptJson(buildHighlightsPrompt(reports, forced)),
    reports,
    forced,
  );

  const highlightsPath = saveFile(JSON.stringify(highlights, null, 2), dateStr, "highlights.json");
  console.log(`  Saved ${highlightsPath}`);
  console.log(`  Saved ${saveFile(llmTraceFile(), dateStr, "llm-trace.json")}`);

  // 5. Create the GitHub issues
  if (digestRepo) {
    for (const r of published) {
      const url = await createGitHubIssue(reportIssueTitle(r.id, dateStr), r.content, REPORTS[r.id].label);
      console.log(`  Created ${r.id} issue: ${url}`);
    }
  }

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
    process.exit(1);
  });
