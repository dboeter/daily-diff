import { describe, expect, it } from "vitest";
import type { GitHubRelease } from "../../core/github.ts";
import { withoutShownReleases, releaseStateItem, nextReleasesState } from "../../core/shown-releases.ts";
import {
  commissionTitle,
  withoutCommissionCopies,
  type PolicyItem,
  type PolicyState,
} from "../../policy/items.ts";
import { newItems } from "../../core/report-state.ts";

// The code layer of the same-event check (.scratch/same-event-all/spec.md): the same item, no Jev.

const release = (tag: string, published = "2026-11-24T08:17:00Z"): GitHubRelease => ({
  tag_name: tag,
  name: tag,
  body: "",
  published_at: published,
  prerelease: false,
});

describe("withoutShownReleases: a release shows once", () => {
  const hermes = { config: { repo: "NousResearch/hermes-agent", name: "Hermes Agent" } };

  it("drops Hermes v0.23.4 on 11-25, shown on 11-24 when the later-starting run's window still held it", () => {
    const shown = nextReleasesState(
      null,
      [releaseStateItem(hermes.config.repo, release("v0.23.4"))],
      "2026-11-24",
    );
    const { project, dropped } = withoutShownReleases(
      { ...hermes, releases: [release("v0.23.4"), release("v0.23.5", "2026-11-25T06:00:00Z")], previews: [] },
      shown,
      "2026-11-25",
    );
    expect(project.releases.map((r) => r.tag_name)).toEqual(["v0.23.5"]);
    expect(dropped).toEqual([
      {
        id: "release:NousResearch/hermes-agent@v0.23.4",
        kind: "release",
        title: "Hermes Agent v0.23.4",
        reason: "shown on 2026-11-24",
      },
    ]);
  });

  it("keeps a release shown today on a same-day re-run, and prereleases and the week's list follow the state too", () => {
    const shown = nextReleasesState(
      null,
      [releaseStateItem(hermes.config.repo, release("v1.0-rc1"))],
      "2026-11-24",
    );
    const sameDay = withoutShownReleases(
      { ...hermes, releases: [], previews: [release("v1.0-rc1")], weekReleases: [release("v1.0-rc1")] },
      shown,
      "2026-11-24",
    );
    expect(sameDay.project.previews).toHaveLength(1);
    const nextDay = withoutShownReleases(
      { ...hermes, releases: [], previews: [release("v1.0-rc1")], weekReleases: [release("v1.0-rc1")] },
      shown,
      "2026-11-25",
    );
    expect(nextDay.project.previews).toEqual([]);
    expect(nextDay.project.weekReleases).toEqual([]);
    expect(nextDay.dropped).toHaveLength(1);
  });
});

describe("withoutCommissionCopies: a mailed Commission item is the feed's item by its title", () => {
  const item = (id: string, title: string, source = "European Commission"): PolicyItem => ({
    id,
    title,
    link: id.startsWith("http") ? id : `https://digital-strategy.ec.europa.eu/node/${id}`,
    published: "2026-12-03T09:00:00Z",
    description: "",
    source,
    jurisdiction: "eu",
    jevOnly: false,
  });
  const CONSULTATION =
    "Consultation on the draft guidelines on prohibited practices for AI systems generating non-consensual intimate imagery";
  const mailed = (title: string) => item("https://digital-strategy.ec.europa.eu/news-redirect/968846", title);

  it("keeps one row of a title fetched twice in one run: the feed's, which comes last (12-03)", () => {
    const feed = item("17580 at https://digital-strategy.ec.europa.eu", CONSULTATION);
    const { items, sameItems } = withoutCommissionCopies([mailed(CONSULTATION), feed], null, "2026-12-03");
    expect(items.map((i) => i.id)).toEqual([feed.id]);
    expect(sameItems).toMatchObject([{ kind: "policy_item", reason: `same title as ${feed.id}` }]);
  });

  it("gives a mailed item the id the state reported its title under, so it is not new (the 12-04 ban)", () => {
    const BAN = "EU ban on AI 'nudification' apps starts to apply";
    const nodeId = "17601 at https://digital-strategy.ec.europa.eu";
    const state: PolicyState = {
      reported: { [nodeId]: "2026-12-03" },
      titles: { [commissionTitle(BAN)]: nodeId },
    };
    const { items, sameItems } = withoutCommissionCopies([mailed(BAN)], state, "2026-12-04");
    expect(items[0]!.aliases).toEqual([nodeId]);
    expect(newItems(items, state, "2026-12-04")).toEqual([]);
    expect(sameItems).toMatchObject([{ reason: `reported as ${nodeId} on 2026-12-03` }]);
  });

  it("leaves other sources and other titles alone", () => {
    const politico = item("p1", CONSULTATION, "Politico Europe");
    const { items, sameItems } = withoutCommissionCopies(
      [politico, item("a", "Other news"), mailed(CONSULTATION)],
      null,
      "2026-12-03",
    );
    expect(items).toHaveLength(3);
    expect(sameItems).toEqual([]);
  });
});
