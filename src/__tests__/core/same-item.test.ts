import { describe, expect, it } from "vitest";
import type { GitHubRelease } from "../../core/github.ts";
import { withoutShownReleases, releaseStateItem, nextReleasesState } from "../../core/shown-releases.ts";
import {
  commissionTitle,
  withoutCommissionCopies,
  type PolicyItem,
  type PolicyState,
} from "../../policy/items.ts";
import { asStateItem, withRewordedTitles, type DataState, type VendorItem } from "../../data/vendors.ts";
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

describe("withRewordedTitles: a reworded vendor note is the reported note", () => {
  const note = (title: string, date = "2026-11-23", extra: Partial<VendorItem> = {}): VendorItem => ({
    id: title,
    vendor: "gcp",
    source: "BigQuery",
    title,
    link: "https://cloud.google.com/bigquery/docs/release-notes#November_23_2026",
    date,
    description: "",
    ...extra,
  });
  const OLD =
    "Feature: Version 1.1 of the TabFM model is now available and is the default model used by AI.PREDICT/AI.EVALUATE";
  const NEW =
    "Feature: Version 1.1 of the TabFM model is now available as the default model for AI.PREDICT and AI.EVALUATE";
  const state: DataState = { reported: { [asStateItem(note(OLD)).id]: "2026-11-24" } };

  it("aliases the TabFM note reworded on 11-26 to the key reported on 11-24", () => {
    const { items, sameItems } = withRewordedTitles([note(NEW)], state, "2026-11-26");
    expect(items[0]!.formerTitles).toEqual([OLD.toLowerCase()]);
    expect(newItems(items.map(asStateItem), state, "2026-11-26")).toEqual([]);
    expect(sameItems).toMatchObject([{ kind: "vendor_note", reason: expect.stringContaining("2026-11-24") }]);
  });

  it("keeps a note of another date, a GA note after its coming-soon note, and a note on another feature", () => {
    const soon = "Feature: TabFM version 1.1 will soon be available as the default model for AI.PREDICT";
    const ga = "Feature: TabFM version 1.1 is now available as the default model for AI.PREDICT";
    // Only the coming-soon note reported: the GA note that follows it is news.
    const s: DataState = { reported: { [asStateItem(note(soon)).id]: "2026-11-24" } };
    expect(withRewordedTitles([note(ga)], s, "2026-11-26").sameItems).toEqual([]);
    const { items, sameItems } = withRewordedTitles(
      [note(NEW, "2026-11-25"), note("Feature: Gemini 3 in AI.GENERATE_TEXT")],
      state,
      "2026-11-26",
    );
    expect(items.map((i) => i.formerTitles)).toEqual([undefined, undefined]);
    expect(sameItems).toEqual([]);
  });

  it("leaves a reworded note that changes a count to the same-event check (Lakebase, 11-23 and 11-26)", () => {
    const four = "Lakebase is now available in four additional Azure regions";
    const five = "Lakebase is now available in five additional Azure regions";
    const s: DataState = { reported: { [asStateItem(note(four, "2026-11-20")).id]: "2026-11-23" } };
    const { items, sameItems } = withRewordedTitles([note(five, "2026-11-20")], s, "2026-11-26");
    expect(items[0]!.formerTitles).toBeUndefined();
    expect(sameItems).toEqual([]);
  });

  it("leaves stage items and stable-id notes to their own keys", () => {
    const { items } = withRewordedTitles([note(NEW, "2026-11-23", { stableId: true })], state, "2026-11-26");
    expect(items[0]!.formerTitles).toBeUndefined();
  });
});
