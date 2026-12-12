/**
 * Releases read from git tags, for a tracked repo that publishes no GitHub releases (`releases: tags`
 * in `config.yml`; Apache Spark). A tag has no date of its own in the API: Spark's `v4.3.0` points at
 * the commit "Preparing Spark release v4.3.0-rc3", dated weeks before the release vote passed. So a
 * stable tag is dated the day a run first sees it, as Meta AI's posts are (`src/sources/labs.ts`),
 * kept in `digests/tag-releases-state.json`. A repo's first sight seeds every tag it has with no date,
 * so adding a repo reports none of its history.
 */

import fs from "node:fs";
import path from "node:path";
import { githubGet, isPrerelease, type GitHubRelease } from "./github.ts";

export const TAG_RELEASES_STATE_FILE = path.join("digests", "tag-releases-state.json");

/** Per repo, per stable tag: the ISO time a run first saw it, or "" for a tag seeded on the repo's first sight. */
export type TagReleasesState = Record<string, Record<string, string>>;

const asRelease = (tag: string, published: string): GitHubRelease => ({
  tag_name: tag,
  name: tag,
  body: null,
  published_at: published,
  prerelease: false,
});

/**
 * The repo's stable tags dated by first sight, newest first, every dated one: the caller's window
 * picks today's and the week's. Updates `state` in place.
 */
export function tagReleases(
  repo: string,
  tags: string[],
  state: TagReleasesState,
  now: Date,
): GitHubRelease[] {
  const stable = tags.filter((t) => !isPrerelease(asRelease(t, "")));
  const firstSight = !state[repo];
  const seen = (state[repo] ??= {});
  for (const tag of stable) if (!(tag in seen)) seen[tag] = firstSight ? "" : now.toISOString();
  return Object.entries(seen)
    .filter(([, published]) => published)
    .map(([tag, published]) => asRelease(tag, published))
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
}

/** One request: `matching-refs` answers every tag at once, unpaginated (Spark: 322 on 2026-12-12). */
export async function fetchTagReleases(
  repo: string,
  state: TagReleasesState,
  now: Date,
): Promise<GitHubRelease[]> {
  const refs = await githubGet<{ ref: string }[]>(
    `https://api.github.com/repos/${repo}/git/matching-refs/tags/`,
  );
  return tagReleases(
    repo,
    refs.map((r) => r.ref.replace(/^refs\/tags\//, "")),
    state,
    now,
  );
}

/** The saved state; a missing or malformed file reads as empty (every repo's first sight). */
export function loadTagReleasesState(file = TAG_RELEASES_STATE_FILE): TagReleasesState {
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(file, "utf-8"));
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
    const state: TagReleasesState = {};
    for (const [repo, tags] of Object.entries(raw)) {
      if (typeof tags !== "object" || tags === null) continue;
      state[repo] = Object.fromEntries(
        Object.entries(tags).filter((e): e is [string, string] => typeof e[1] === "string"),
      );
    }
    return state;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn(`  [tags] ${file} unreadable, every repo starts from its first sight: ${err}`);
    }
    return {};
  }
}

export function saveTagReleasesState(state: TagReleasesState, file = TAG_RELEASES_STATE_FILE): void {
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
}
