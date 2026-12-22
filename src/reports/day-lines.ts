/**
 * The day's Tracked lines for the same-event check (`dropLineRepeats`, `src/spotted/same-event.ts`):
 * the releases and hot issues of every project section, each data page's Releases this week, the
 * lab posts and New on OpenRouter rows of the models page, the Data & AI Policy items and the vendor notes,
 * in page order; then the same data without the dropped lines, and with each kept line's links to
 * the lines dropped as its repeats ("also on …").
 */

import { linkKey } from "../spotted/pool.ts";
import { issueBody, releaseNotes, type ProjectActivity } from "./prompts.ts";
import { labPosts, newReleases } from "./pages.ts";
import { newModelRows, type ModelCatalog } from "../sources/openrouter.ts";
import type { LabsFetchResult, LabPost } from "../sources/labs.ts";
import type { PolicyData } from "../policy/items.ts";
import { asStateItem, type VendorData } from "../data/vendors.ts";
import type { GitHubRelease } from "../core/github.ts";
import type { HotIssue } from "../core/hot-issues.ts";
import type { CandidateSources } from "./candidates.ts";
import { nextReportedState, type ReportedState, type StateItem } from "../core/report-state.ts";
import { numberRows } from "./summarized-table.ts";
import type { AlsoLink, Line } from "../core/lines.ts";
import { MODELS_PAGE, SPOTTED } from "../core/strings.ts";
import { DATA_PAGE_IDS, DATA_PAGE_OF_SECTION, DATA_SECTION_KEYS, type DataPageId } from "../core/config.ts";
import type { Story } from "../spotted/pool.ts";

/** A project section's fetch: everything but its news, matched later. */
export type ProjectFetch = Omit<ProjectActivity, "news">;

export interface Tracked {
  agents: ProjectFetch[];
  agentTooling: ProjectFetch[];
  /** One list per data section, in DATA_SECTION_KEYS order. */
  data: ProjectFetch[][];
  labs: LabsFetchResult[];
  catalog: ModelCatalog | null;
  policy: PolicyData;
  vendor: VendorData;
  /** Data Stack's state (`loadDataStackState`): the releases its Releases this week showed. Absent: none. */
  dataStack?: ReportedState;
}

const dataPageAt = (i: number): DataPageId => DATA_PAGE_OF_SECTION[DATA_SECTION_KEYS[i]!];

/** A line's description: its opening is enough to tell the event. */
const DESCRIPTION_CHARS = 300;

const releaseUrl = (repo: string, r: GitHubRelease) =>
  `https://github.com/${repo}/releases/tag/${encodeURIComponent(r.tag_name)}`;

function releaseLine(p: Pick<ProjectFetch, "config">, r: GitHubRelease, page: string): Line {
  const notes = releaseNotes(r.announcement ?? r.body, DESCRIPTION_CHARS);
  return {
    id: `release:${p.config.repo}@${r.tag_name}`,
    kind: "release",
    page,
    title: `${p.config.name} ${r.tag_name}${r.name && r.name !== r.tag_name ? `: ${r.name}` : ""}`,
    url: releaseUrl(p.config.repo, r),
    ...(notes ? { description: notes } : {}),
    label: `${p.config.name} ${r.tag_name}`,
  };
}

function issueLine(p: ProjectFetch, i: HotIssue, page: string): Line {
  const body = issueBody(i.body, DESCRIPTION_CHARS);
  return {
    id: `issue:${p.config.repo}#${i.number}`,
    kind: "hot_issue",
    page,
    title: `${p.config.name}: ${i.title}`,
    url: i.html_url,
    ...(body ? { description: body } : {}),
    label: `${p.config.name} #${i.number}`,
  };
}

/** A project's releases, then its hot issues, the larger gain first: of two on one bug, it stays. */
const projectLines = (projects: ProjectFetch[], page: string): Line[] =>
  projects.flatMap((p) => [
    ...[...p.releases, ...p.previews].map((r) => releaseLine(p, r, page)),
    ...[...p.hotIssues].sort((a, b) => b.gain - a.gain).map((i) => issueLine(p, i, page)),
  ]);

const labId = (p: LabPost) => `lab:${linkKey(p.url)}`;
const vendorId = (id: string) => `vendor:${id}`;
const policyId = (id: string) => `policy:${id}`;
const modelId = (id: string) => `openrouter:${id}`;

/** A data page's Releases this week rows (`newReleases`): its repos' releases of the week no repo section lists. */
const weekRows = (t: Tracked, page: DataPageId, dateStr: string) =>
  newReleases(
    t.data.filter((_, i) => dataPageAt(i) === page).map((activities) => ({ activities })),
    page === "data-platforms" ? t.vendor.nextState.reported : (t.dataStack?.reported ?? {}),
    dateStr,
  ).filter((r) => !r.inSection);

/** A data page's project lines, then its Releases this week rows. */
const dataPageLines = (t: Tracked, page: DataPageId, dateStr: string): Line[] => [
  ...projectLines(t.data.filter((_, i) => dataPageAt(i) === page).flat(), page),
  ...weekRows(t, page, dateStr).map((r) => releaseLine({ config: r.project }, r.release, page)),
];

/** Every Tracked line of the day, in page order, each id once. */
export function trackedLines(t: Tracked, modelsState: ReportedState | null, dateStr: string): Line[] {
  const lines: Line[] = [
    ...projectLines([...t.agents, ...t.agentTooling], "ai-agents"),
    // Every new post, not only the LAB_POSTS_MAX the page lists: a dropped one frees a row for the next.
    ...labPosts(t.labs).map((p): Line => ({
      id: labId(p),
      kind: "lab_post",
      page: "ai-models",
      title: p.title || p.url,
      url: p.url,
      ...(p.content.trim() ? { description: p.content.slice(0, DESCRIPTION_CHARS) } : {}),
      label: MODELS_PAGE.labs[p.site],
    })),
    ...newModelRows(t.catalog?.newModels ?? [], modelsState, dateStr).map((m): Line => ({
      id: modelId(m.id),
      kind: "openrouter_model",
      page: "ai-models",
      title: m.name,
      url: `https://openrouter.ai/${m.id}`,
      ...(m.description ? { description: m.description.slice(0, DESCRIPTION_CHARS) } : {}),
      label: "OpenRouter",
    })),
    ...t.policy.items.map((i): Line => ({
      id: policyId(i.id),
      kind: i.news ? "policy_news" : "policy_item",
      page: "policy",
      title: i.title,
      url: i.link,
      ...(i.description ? { description: i.description.slice(0, DESCRIPTION_CHARS) } : {}),
      label: i.source,
    })),
    // The over-cap notes too: they show as "Also new" links under their table.
    ...[...t.vendor.items, ...(t.vendor.alsoNew ?? [])].map((i): Line => ({
      id: vendorId(i.id),
      kind: "vendor_note",
      page: "data-platforms",
      title: i.title,
      url: i.link,
      ...(i.description ? { description: i.description.slice(0, DESCRIPTION_CHARS) } : {}),
      label: i.source,
    })),
    ...DATA_PAGE_IDS.flatMap((page) => dataPageLines(t, page, dateStr)),
  ];
  return [...new Map(lines.map((l) => [l.id, l])).values()];
}

/** `state` with `items` marked reported on `dateStr`, its other fields kept. */
const withReported = <S extends ReportedState>(state: S, items: StateItem[], dateStr: string): S =>
  items.length ? { ...state, ...nextReportedState(state, items, dateStr) } : state;

/**
 * candidates.json's projects, from the Tracked before `applyLineCheck` (after the shown-releases
 * filter): a line the same-event check drops is still fetched, and the nightly review checks it.
 */
export function candidateProjects(
  t: Pick<Tracked, "agents" | "agentTooling" | "data">,
): Pick<CandidateSources, "agents" | "data"> {
  return {
    agents: [...t.agents, ...t.agentTooling],
    data: t.data.flatMap((section, i) => section.map((p) => ({ ...p, page: dataPageAt(i) }))),
  };
}

/** The day's data without the lines of `drop` (ids). */
export function applyLineCheck(t: Tracked, drop: ReadonlySet<string>, dateStr: string): Tracked {
  const project = (p: ProjectFetch): ProjectFetch => {
    const keepRelease = (r: GitHubRelease) => !drop.has(`release:${p.config.repo}@${r.tag_name}`);
    return {
      ...p,
      releases: p.releases.filter(keepRelease),
      previews: p.previews.filter(keepRelease),
      hotIssues: p.hotIssues.filter((i) => !drop.has(`issue:${p.config.repo}#${i.number}`)),
      ...(p.weekReleases ? { weekReleases: p.weekReleases.filter(keepRelease) } : {}),
    };
  };
  return {
    agents: t.agents.map(project),
    agentTooling: t.agentTooling.map(project),
    data: t.data.map((s) => s.map(project)),
    ...(t.dataStack ? { dataStack: t.dataStack } : {}),
    labs: t.labs.map((r) => ({ ...r, newItems: r.newItems.filter((p) => !drop.has(labId(p))) })),
    // A dropped row is saved as listed with the rest (`buildModelsPage`): it showed before.
    catalog: t.catalog
      ? {
          ...t.catalog,
          newModels: t.catalog.newModels.map((m) =>
            drop.has(modelId(m.id)) ? { ...m, repeat: true as const } : m,
          ),
        }
      : null,
    // Renumbered: the summaries prompt and the tables read each row's number, and the rows after
    // them are numbered from the count. A dropped item is reported in the state (`nextState` holds
    // it already) and in the observed one too, which a skipped page saves: its event showed before.
    policy: {
      ...t.policy,
      items: numberRows(t.policy.items.filter((i) => !drop.has(policyId(i.id)))),
      observedState: withReported(
        t.policy.observedState,
        t.policy.items.filter((i) => drop.has(policyId(i.id))),
        dateStr,
      ),
    },
    vendor: {
      ...t.vendor,
      items: numberRows(t.vendor.items.filter((i) => !drop.has(vendorId(i.id)))),
      ...(t.vendor.alsoNew ? { alsoNew: t.vendor.alsoNew.filter((i) => !drop.has(vendorId(i.id))) } : {}),
      observedState: withReported(
        t.vendor.observedState,
        [...t.vendor.items, ...(t.vendor.alsoNew ?? [])]
          .filter((i) => drop.has(vendorId(i.id)))
          .map(asStateItem),
        dateStr,
      ),
    },
  };
}

/** What shows today, as the page builders get it: the objects `attachAlso` adds the links to. */
export interface AlsoTargets {
  activities: ProjectActivity[];
  labs: LabsFetchResult[];
  catalog: ModelCatalog | null;
  policy: PolicyData;
  vendor: VendorData;
  /** The Spotted and talked-about rows, and the News & discussion candidates (feed posts). */
  stories: { id: string; also?: AlsoLink[] }[];
}

/**
 * Each kept line's links to the lines dropped as its repeats (`also`, by the kept line's id), set
 * on the item a builder renders: a table row's own `also`, or for a project's release, hot issue or
 * news its section's (`ProjectActivity.also`). Mutates `targets`.
 */
export function attachAlso(also: ReadonlyMap<string, AlsoLink[]>, targets: AlsoTargets): void {
  if (!also.size) return;
  const add = (item: { also?: AlsoLink[] }, id: string) => {
    const links = also.get(id);
    if (links?.length) item.also = [...(item.also ?? []), ...links];
  };
  for (const a of targets.activities) {
    const ids = [
      ...[...a.releases, ...a.previews].map((r) => `release:${a.config.repo}@${r.tag_name}`),
      ...a.hotIssues.map((i) => `issue:${a.config.repo}#${i.number}`),
      ...a.news.flatMap((n) => (n.id ? [n.id] : [])),
    ];
    for (const id of new Set(ids)) add(a, id);
    // A Releases this week row is no section's: its own.
    const inSection = new Set(a.releases.map((r) => r.tag_name));
    for (const r of a.weekReleases ?? [])
      if (!inSection.has(r.tag_name)) add(r, `release:${a.config.repo}@${r.tag_name}`);
  }
  for (const r of targets.labs) for (const p of r.newItems) add(p, labId(p));
  for (const m of targets.catalog?.newModels ?? []) add(m, modelId(m.id));
  for (const i of targets.policy.items) add(i, policyId(i.id));
  for (const i of [...targets.vendor.items, ...(targets.vendor.alsoNew ?? [])]) add(i, vendorId(i.id));
  for (const s of targets.stories) add(s, s.id);
}

/** A community story as a line, and the link a kept line carries when it is dropped: its discussion. */
export const storyLineOf = (
  s: Pick<Story, "id" | "source" | "title" | "url" | "description">,
  kind: Line["kind"],
  page: string,
): Line => ({
  id: s.id,
  kind,
  page,
  title: s.title,
  url: s.url,
  ...(s.description ? { description: s.description } : {}),
  label: SPOTTED.sources[s.source],
});

export const storyAlso = (s: Story): AlsoLink => ({ label: SPOTTED.sources[s.source], url: s.discussionUrl });

export const lineAlso = (l: Line): AlsoLink => ({ label: l.label, url: l.url });
