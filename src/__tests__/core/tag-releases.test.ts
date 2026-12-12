import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchTagReleases, tagReleases, type TagReleasesState } from "../../core/tag-releases.ts";

const NOW = new Date("2026-12-12T09:00:00Z");

describe("tagReleases", () => {
  it("seeds a repo's stable tags on its first sight and reports none of them", () => {
    const state: TagReleasesState = {};
    const releases = tagReleases("apache/spark", ["v4.2.1", "v4.3.0", "v4.3.0-rc3"], state, NOW);
    expect(releases).toEqual([]);
    expect(state).toEqual({ "apache/spark": { "v4.2.1": "", "v4.3.0": "" } });
  });

  it("dates a new stable tag the day it is first seen, and keeps that date on later runs", () => {
    const state: TagReleasesState = { "apache/spark": { "v4.3.0": "" } };
    const first = tagReleases("apache/spark", ["v4.3.0", "v4.3.1", "v4.4.0-preview1"], state, NOW);
    expect(first).toEqual([
      expect.objectContaining({ tag_name: "v4.3.1", published_at: NOW.toISOString(), prerelease: false }),
    ]);
    const later = new Date("2026-12-14T09:00:00Z");
    const again = tagReleases("apache/spark", ["v4.3.0", "v4.3.1"], state, later);
    expect(again.map((r) => [r.tag_name, r.published_at])).toEqual([["v4.3.1", NOW.toISOString()]]);
  });

  it("lists the newest first", () => {
    const state: TagReleasesState = { r: { a: "2026-12-01T00:00:00.000Z", b: "2026-12-05T00:00:00.000Z" } };
    expect(tagReleases("r", ["a", "b"], state, NOW).map((r) => r.tag_name)).toEqual(["b", "a"]);
  });
});

describe("fetchTagReleases", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reads the tag names from one matching-refs request", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(url);
        return Response.json([{ ref: "refs/tags/v4.3.0" }, { ref: "refs/tags/v4.3.1" }]);
      }),
    );
    const state: TagReleasesState = { "apache/spark": { "v4.3.0": "" } };
    const releases = await fetchTagReleases("apache/spark", state, NOW);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toMatch(/^https:\/\/api\.github\.com\/repos\/apache\/spark\/git\/matching-refs\/tags\//);
    expect(releases.map((r) => r.tag_name)).toEqual(["v4.3.1"]);
  });
});
