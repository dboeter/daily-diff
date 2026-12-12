/**
 * `digests/releases-state.json`: the releases and prereleases a page showed, so a release shows
 * once, ever (per repo and tag). The 24-hour window counts back from each run's own start, which
 * moves by hours from day to day: Hermes Agent v0.23.4, published 08:17 UTC on 2026-11-24, was in
 * the windows of the 11-24 run (09:41) and the 11-25 run (08:14), and showed twice.
 */

import path from "node:path";
import type { GitHubRelease } from "./github.ts";
import type { SameItem } from "./lines.ts";
import { newItems, nextReportedState, type ReportedState, type StateItem } from "./report-state.ts";

export const RELEASES_STATE_FILE = path.join("digests", "releases-state.json");

/** A release as a state item, `release:<owner/repo>@<tag>`: also its line id (`src/core/lines.ts`). */
export const releaseStateItem = (repo: string, r: GitHubRelease): StateItem => ({
  id: `release:${repo}@${r.tag_name}`,
  published: r.published_at,
});

/** The release lists a project's fetch returns. */
interface Releases {
  config: { repo: string; name: string };
  releases: GitHubRelease[];
  previews: GitHubRelease[];
  weekReleases?: GitHubRelease[];
}

/**
 * The project without the releases an earlier day showed (one shown today is shown again on a
 * same-day re-run), and those it left out, for the trace.
 */
export function withoutShownReleases<T extends Releases>(
  f: T,
  state: ReportedState | null,
  dateStr: string,
): { project: T; dropped: SameItem[] } {
  const dropped = new Map<string, SameItem>();
  const keep = (rs: GitHubRelease[]) =>
    rs.filter((r) => {
      const item = releaseStateItem(f.config.repo, r);
      if (newItems([item], state, dateStr).length) return true;
      dropped.set(item.id, {
        id: item.id,
        kind: "release",
        title: `${f.config.name} ${r.tag_name}`,
        reason: `shown on ${state?.reported[item.id]}`,
      });
      return false;
    });
  return {
    project: {
      ...f,
      releases: keep(f.releases),
      previews: keep(f.previews),
      ...(f.weekReleases ? { weekReleases: keep(f.weekReleases) } : {}),
    },
    dropped: [...dropped.values()],
  };
}

/** The state after `dateStr` showed `items`; pruned after 30 days, long past any release window. */
export function nextReleasesState(
  state: ReportedState | null,
  items: StateItem[],
  dateStr: string,
): ReportedState {
  return nextReportedState(state, items, dateStr);
}
