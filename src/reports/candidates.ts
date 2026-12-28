/**
 * `candidates.json`: every item the pipeline fetched that day, shown or not, for the nightly
 * black-box review. It holds what a reader of the source would see, never a score, verdict or
 * drop reason; whether an item was shown is read from the published reports' links.
 */

import type { ProjectActivity } from "./prompts.ts";
import type { PolicyItem } from "../policy/items.ts";
import type { VendorAction, VendorItem } from "../data/vendors.ts";
import type { Advisory } from "../data/advisories.ts";
import type { CommunityPost } from "../data/community.ts";
import type { LabsFetchResult } from "../sources/labs.ts";
import { newModelRows, type ModelCatalog } from "../sources/openrouter.ts";
import type { ReportedState } from "../core/report-state.ts";
import type { TrendingRepo } from "../trending/compose.ts";
import type { Story } from "../spotted/pool.ts";
import { SPOTTED } from "../core/strings.ts";
import type { DataPageId } from "../core/config.ts";
import { labPosts } from "./pages.ts";

export interface Candidate {
  page: "ai-agents" | "ai-models" | DataPageId | "policy" | "spotted";
  kind:
    | "release"
    | "hot-issue"
    | "story"
    | "lab-post"
    | "model"
    | "policy-item"
    | "vendor-note"
    | "open-action"
    | "advisory"
    | "community-post"
    | "trending-repo";
  /** Human source name: a repo's full name, "Hacker News", a feed's name, "OpenRouter", a lab's site. */
  source: string;
  title: string;
  url: string;
  /** A story's discussion page: project News links it instead of `url`. */
  discussion?: string;
  /** As the item has it: an ISO date or time; "" for an open action, which the day did not fetch. */
  published: string;
  /** An open action's end date: its Action required row stays until that date passes. */
  ends?: string;
  /**
   * The item's own text, whitespace-collapsed and cut to `MAX_TEXT_CHARS`; "" when it has none.
   * An open action: the row summary of the day it was reported, all the state keeps of it.
   */
  text: string;
}

const CANDIDATE_TEXT_FIELDS = ["page", "kind", "source", "title", "url", "published", "text"];

/**
 * Whether an entry of a parsed `candidates.json` has a candidate's required fields, each a
 * string: the boundary check of the file's readers. It does not check the page or kind names.
 */
export function isCandidate(value: unknown): value is Candidate {
  if (typeof value !== "object" || value === null) return false;
  const fields: Record<string, unknown> = { ...value };
  return CANDIDATE_TEXT_FIELDS.every((field) => typeof fields[field] === "string");
}

export type ProjectItems = Pick<
  ProjectActivity,
  "config" | "releases" | "previews" | "hotIssues" | "weekReleases"
>;

export interface CandidateSources {
  /** The agents and agent tooling projects: page ai-agents. */
  agents: ProjectItems[];
  /** Every data project of every section, with its section's data page. */
  data: (ProjectItems & { page: DataPageId })[];
  stories: Story[];
  labs: LabsFetchResult[];
  catalog: ModelCatalog | null;
  /** The models page's state after its run (today's ids included): models an earlier page listed are left out. */
  modelsState: ReportedState | null;
  trending: TrendingRepo[];
  posts: CommunityPost[];
  /** A community post's data page: its feed's (config `page`). */
  pageOfPost: (post: CommunityPost) => DataPageId;
  /** Every new policy item before selection (`NewItems.candidates`). */
  policy: PolicyItem[];
  /** Every new vendor note before selection (`NewItems.candidates`). */
  vendor: VendorItem[];
  /** The data report's open Action required rows by item id (`DataState.actions`), today's included. */
  actions: Record<string, VendorAction>;
  /** The data pages' new security advisories. */
  advisories: Advisory[];
  /** The run's UTC date: a trending repo has no date of its own. */
  dateStr: string;
}

/** Plain cut, no ellipsis: the reviewer reads at most this many characters of an item. */
export const MAX_TEXT_CHARS = 1500;

const textOf = (text: string | null | undefined): string =>
  (text ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_CHARS);

const modelCandidate = (m: { id: string; name: string; created: string }, text: string): Candidate => ({
  page: "ai-models",
  kind: "model",
  source: "OpenRouter",
  title: m.name,
  url: `https://openrouter.ai/${m.id}`,
  published: m.created,
  text,
});

function projectCandidates(
  page: "ai-agents" | DataPageId,
  { config, releases, previews, hotIssues, weekReleases = [] }: ProjectItems,
): Candidate[] {
  return [
    // A data project's page also lists the week's releases; the day's are among them.
    ...[...new Map([...releases, ...previews, ...weekReleases].map((r) => [r.tag_name, r])).values()].map(
      (r): Candidate => ({
        page,
        kind: "release",
        source: config.repo,
        title: `${config.name} ${r.name || r.tag_name}`,
        url: `https://github.com/${config.repo}/releases/tag/${r.tag_name}`,
        published: r.published_at,
        text: textOf(r.body),
      }),
    ),
    ...hotIssues.map((i): Candidate => ({
      page,
      kind: "hot-issue",
      source: config.repo,
      title: i.title,
      url: i.html_url,
      published: i.created_at,
      text: textOf(i.body),
    })),
  ];
}

/**
 * One candidate per fetched item, in source order; the policy and vendor items are those before
 * selection. An Action required row an earlier report opened is a candidate too (`open-action`):
 * the page repeats it until its end date, and without it the reviewers found the row unsourced
 * (Genie One MCP end of life, 2026-11-07 and 11-08). Today's own are vendor notes already.
 */
export function buildCandidates(s: CandidateSources): Candidate[] {
  const fetchedToday = new Set(s.vendor.map((i) => i.id));
  return [
    ...s.agents.flatMap((p) => projectCandidates("ai-agents", p)),
    ...s.data.flatMap((p) => projectCandidates(p.page, p)),
    ...s.stories.map((story): Candidate => ({
      page: "spotted",
      kind: "story",
      source: SPOTTED.sources[story.source],
      title: story.title,
      url: story.url,
      discussion: story.discussionUrl,
      published: story.published,
      // The opening, when its page had no description: a Spotted row's summary was written from it
      // (a project's News bullet was not), and the Weekly Diff source reads it.
      text: textOf(story.description ?? story.opening),
    })),
    // A first crawl's posts are the lab's back catalogue, which the page only counts.
    ...labPosts(s.labs).map((post): Candidate => ({
      page: "ai-models",
      kind: "lab-post",
      source: post.site,
      title: post.title,
      url: post.url,
      published: post.lastmod,
      text: textOf(post.content),
    })),
    // The page's rows: a variant it links in its base's row is not a shown item of its own.
    ...newModelRows(s.catalog?.newModels ?? [], s.modelsState, s.dateStr).map((m) =>
      modelCandidate(m, textOf(m.description)),
    ),
    ...(s.catalog?.stealth ?? []).map((m) => modelCandidate(m, "")),
    ...s.trending.map((r): Candidate => ({
      page: "ai-agents",
      kind: "trending-repo",
      source: "GitHub Trending",
      title: r.fullName,
      url: r.url,
      published: s.dateStr,
      text: textOf(r.description),
    })),
    ...s.posts.map((p): Candidate => ({
      page: s.pageOfPost(p),
      kind: "community-post",
      source: p.source,
      title: p.title,
      url: p.url,
      published: p.published,
      text: textOf(p.description),
    })),
    ...s.policy.map((i): Candidate => ({
      page: "policy",
      kind: "policy-item",
      source: i.source,
      title: i.title,
      url: i.link,
      published: i.published,
      text: textOf(i.description),
    })),
    ...s.vendor.map((i): Candidate => ({
      page: "data-platforms",
      kind: "vendor-note",
      source: i.source,
      title: i.title,
      url: i.link,
      published: i.date,
      text: textOf(i.description),
    })),
    ...s.advisories.map((a): Candidate => ({
      page: a.page,
      kind: "advisory",
      source: "GitHub Advisory Database",
      title: `${a.title} (${a.number}, ${a.severity})`,
      url: a.url,
      published: a.date,
      text: textOf(a.step),
    })),
    ...Object.entries(s.actions)
      .filter(([id]) => !fetchedToday.has(id))
      .map(([, a]): Candidate => ({
        page: "data-platforms",
        kind: "open-action",
        source: a.source,
        title: a.title,
        url: a.link,
        published: "",
        ends: a.date,
        text: textOf(a.summary),
      })),
  ];
}

/** One candidate per line in a top-level array, like the other per-day files. */
export function candidatesFile(candidates: Candidate[]): string {
  return candidates.length > 0 ? `[\n${candidates.map((c) => JSON.stringify(c)).join(",\n")}\n]\n` : "[]\n";
}
