import fs from "node:fs";
import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchCuria, parseReleases } from "../../policy/curia.ts";
import type { PolicySourceContext } from "../../policy/sources.ts";

/** The live feed of 2026-12-28. */
const FEED = fs.readFileSync(new URL("../fixtures/curia.xml", import.meta.url), "utf-8");

afterEach(() => vi.restoreAllMocks());

describe("parseReleases", () => {
  it("titles a release with its headline: the feed's own title only names the case number", () => {
    const releases = parseReleases(FEED);
    expect(releases).toHaveLength(10);
    expect(releases.find((r) => r.description.includes("T-15/25"))).toEqual({
      id: "https://curia.europa.eu/site/jcms/p1_1000091170",
      title:
        "Competition: the General Court annuls the Commission’s decision to review Nvidia’s acquisition of Run:ai",
      link: "https://curia.europa.eu/site/jcms/p1_1000091168",
      published: "2026-12-16T08:39:01.000Z",
      description: "Judgment of the General Court in Case T-15/25, Nvidia v Commission. Competition.",
      source: "Court of Justice of the EU",
      jurisdiction: "eu",
      jevOnly: false,
    });
    // An opinion advises the Court and binds nobody: the description names it, for Jev and the reader.
    expect(releases[0]!.description).toBe(
      "Opinion of the Advocate General at the Court Dean Spielmann in Case C-751/22 P, Shopify v EUIPO. Intellectual property.",
    );
  });

  it("falls back to the decision for a release without a headline", () => {
    const [release] = parseReleases(
      "<item><guid>g</guid><title>12/2027 : 14 January 2027 - Judgment of the Court in Case C-1/26</title>" +
        "<link>https://curia.europa.eu/x</link><description>Privacy First&lt;br/&gt;Data protection</description></item>",
    );
    expect(release).toMatchObject({
      title: "Judgment of the Court in Case C-1/26",
      description: "Judgment of the Court in Case C-1/26, Privacy First. Data protection.",
    });
  });
});

describe("fetchCuria", () => {
  it("keeps the last week's releases and reports how many the feed lists", async () => {
    const mock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(FEED));
    const listed = vi.fn();
    const ctx = (now: string) => ({ now: new Date(now), listed }) as unknown as PolicySourceContext;
    expect(await fetchCuria(ctx("2026-12-18T05:00:00Z"))).toHaveLength(10);
    // In the Court's winter break nothing is new, but the feed still lists its releases: the source is not broken.
    expect(await fetchCuria(ctx("2026-12-28T05:00:00Z"))).toEqual([]);
    expect(listed.mock.calls).toEqual([[10], [10]]);
    expect(mock).toHaveBeenCalledTimes(2);
  });

  it("throws on an HTTP error", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 403 }));
    await expect(fetchCuria({ now: new Date() } as PolicySourceContext)).rejects.toThrow("HTTP 403");
  });
});
