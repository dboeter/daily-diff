import fs from "node:fs";
import { describe, expect, it } from "vitest";
import type { DroppedReason } from "../../core/jev.ts";
import {
  type SpottedLog,
  type SpottedPage,
  type Story,
  type StorySource,
  freshStories,
  isUserPost,
  linkKey,
  carriedStories,
  cleanStoryDescription,
  mostDiscussed,
  weekTalk,
  nextLog,
  selectSpotted,
  selectTalkedAbout,
  showingRows,
  splitPool,
  storiesFrom,
} from "../../spotted/pool.ts";

const DATE = "2026-10-22";

const story = (id: string, source: StorySource = "hn", points = 10, extra: Partial<Story> = {}): Story => ({
  id: `${source}:${id}`,
  source,
  title: `Story ${id}`,
  url: `https://example.com/${id}`,
  discussionUrl: `https://news.ycombinator.com/item?id=${id}`,
  points,
  comments: 10,
  published: "2026-10-21T10:00:00Z",
  ...extra,
});

/** A story with a description: past a page's third row a story needs one (`selectSpotted`). */
const described = (id: string, source: StorySource = "hn", points = 10, extra: Partial<Story> = {}): Story =>
  story(id, source, points, { description: "What it is.", ...extra });

const logged = (
  s: Story,
  fields: Partial<SpottedLog["items"][string]> = {},
): SpottedLog["items"][string] => ({
  source: s.source,
  title: s.title,
  url: s.url,
  discussionUrl: s.discussionUrl,
  points: s.points,
  comments: s.comments,
  firstSeen: "2026-10-20",
  lastSeen: "2026-10-20",
  ...fields,
});

describe("storiesFrom", () => {
  it("maps each source's fields and ids", () => {
    const stories = storiesFrom(
      {
        fetchSuccess: true,
        stories: [
          {
            id: "1",
            title: "HN",
            url: "https://a.com",
            hnUrl: "https://news.ycombinator.com/item?id=1",
            points: 5,
            comments: 2,
            createdAt: "2026-10-21T00:00:00Z",
            description: "Page text",
          },
        ],
      },
      {
        fetchSuccess: true,
        stories: [
          {
            id: "abc",
            title: "L",
            url: "https://b.com",
            commentsUrl: "https://lobste.rs/s/abc",
            score: 7,
            commentCount: 1,
            publishedAt: "2026-10-21T01:00:00Z",
            description: "Post text",
          },
        ],
      },
      {
        fetchSuccess: true,
        articles: [
          {
            id: 9,
            title: "D",
            description: "",
            url: "https://dev.to/x/d",
            publishedAt: "2026-10-21T02:00:00Z",
            positiveReactionsCount: 20,
            commentsCount: 4,
          },
        ],
      },
    );
    expect(stories.map((s) => [s.id, s.discussionUrl, s.points, s.description])).toEqual([
      ["hn:1", "https://news.ycombinator.com/item?id=1", 5, "Page text"],
      ["lobsters:abc", "https://lobste.rs/s/abc", 7, "Post text"],
      ["devto:9", "https://dev.to/x/d", 20, undefined],
    ]);
  });

  it("keeps a page's article opening apart from its description, without the cut's ellipsis", () => {
    const hnStory = {
      id: "2",
      title: "Essay",
      url: "https://e.com",
      hnUrl: "https://news.ycombinator.com/item?id=2",
      points: 62,
      comments: 66,
      createdAt: "2026-11-25T00:00:00Z",
      opening: "I spent a month with coding agents…",
    };
    const [s] = storiesFrom(
      { fetchSuccess: true, stories: [hnStory] },
      { fetchSuccess: true, stories: [] },
      { fetchSuccess: true, articles: [] },
    );
    expect(s).toMatchObject({ id: "hn:2", opening: "I spent a month with coding agents" });
    expect(s).not.toHaveProperty("description");
  });
});

describe("freshStories", () => {
  it("drops a story shown on an earlier day, keeps one shown today for a same-day re-run", () => {
    const [old, today, never, unlogged] = [story("1"), story("2"), story("3"), story("4")];
    const log: SpottedLog = {
      items: {
        [old.id]: logged(old, { shown: "2026-10-21" }),
        [today.id]: logged(today, { shown: DATE }),
        [never.id]: logged(never),
      },
    };
    expect(freshStories([old, today, never, unlogged], log, DATE).map((s) => s.id)).toEqual([
      today.id,
      never.id,
      unlogged.id,
    ]);
  });

  // The release of Claude 5.6 was told on 22 December 2026, and its announcement dropped as a repeat of it that day
  // and the next two. On the 25th, with that line out of the comparison, it was the first Highlight of AI Models.
  it("drops a story that was a repeat on an earlier day, and other copies of its link, but not today's repeats", () => {
    const url = "https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6";
    const release = story("1", "hn", 1292, { url });
    const copy = story("x", "lobsters", 20, { url: `${url}/` });
    const today = story("2");
    const log: SpottedLog = {
      items: {
        [release.id]: logged(release, { repeat: "2026-10-21" }),
        [today.id]: logged(today, { repeat: DATE }),
      },
    };
    expect(freshStories([release, copy, today], log, DATE).map((s) => s.id)).toEqual([today.id]);
  });
});

describe("linkKey", () => {
  it("drops the scheme, www., fragment, trailing slash and utm_* parameters, lowercases the host", () => {
    expect(linkKey("https://WWW.Example.com/Post/?utm_source=hn&utm_medium=x#top")).toBe("example.com/Post");
    expect(linkKey("http://example.com/post")).toBe(linkKey("https://www.example.com/post/"));
  });

  it("keeps the other query parameters: an HN text post is its item id", () => {
    expect(linkKey("https://news.ycombinator.com/item?id=1&utm_campaign=x")).toBe(
      "news.ycombinator.com/item?id=1",
    );
    expect(linkKey("https://news.ycombinator.com/item?id=1")).not.toBe(
      linkKey("https://news.ycombinator.com/item?id=2"),
    );
  });

  it("keeps a route fragment: a single-page app's posts are different links", () => {
    expect(linkKey("https://example.com/#/post/1")).toBe("example.com#/post/1");
    expect(linkKey("https://example.com/#/post/1")).not.toBe(linkKey("https://example.com/#/post/2"));
    expect(linkKey("https://example.com/app#!/post/1")).toBe("example.com/app#!/post/1");
  });

  it("returns an unparsable URL trimmed", () => {
    expect(linkKey("  not a url ")).toBe("not a url");
  });
});

describe("freshStories by link", () => {
  it("keeps every copy of a link no page showed, for the news or a row to claim", () => {
    const hn = story("1", "hn", 10, { url: "https://example.com/a" });
    const lobsters = story("x", "lobsters", 10, { url: "https://www.example.com/a/?utm_source=lobsters" });
    expect(freshStories([hn, lobsters], { items: {} }, DATE).map((s) => s.id)).toEqual([hn.id, lobsters.id]);
  });

  it("drops a story whose link a page showed on an earlier day, from any source", () => {
    const shown = story("x", "lobsters", 10, { url: "https://example.com/a" });
    const copy = story("2", "hn", 10, { url: "http://example.com/a#comments" });
    const other = story("3", "hn", 10, { url: "https://example.com/c" });
    const log: SpottedLog = { items: { [shown.id]: logged(shown, { shown: "2026-10-21" }) } };
    expect(freshStories([copy, other], log, DATE).map((s) => s.id)).toEqual([other.id]);
  });

  it("keeps every copy of a link shown only today, for a same-day re-run to claim again", () => {
    const shownToday = story("y", "lobsters", 10, { url: "https://example.com/b" });
    const copy = story("3", "hn", 500, { url: "https://example.com/b" });
    const log: SpottedLog = { items: { [shownToday.id]: logged(shownToday, { shown: DATE }) } };
    expect(freshStories([copy, shownToday], log, DATE).map((s) => s.id)).toEqual([copy.id, shownToday.id]);
  });
});

describe("nextLog", () => {
  it("updates counts and lastSeen of every fetched story, shown before or not", () => {
    const s = story("1", "hn", 300);
    const log: SpottedLog = { items: { [s.id]: logged({ ...s, points: 10 }, { shown: "2026-10-21" }) } };
    const next = nextLog(log, [{ ...s, comments: 95 }], [], DATE);
    expect(next.items[s.id]).toMatchObject({
      points: 300,
      comments: 95,
      firstSeen: "2026-10-20",
      lastSeen: DATE,
      shown: "2026-10-21",
    });
  });

  it("sets shown only where it has none", () => {
    const [a, b] = [story("a"), story("b")];
    const log: SpottedLog = { items: { [b.id]: logged(b, { shown: "2026-10-20" }) } };
    const next = nextLog(log, [a, b], [a.id, b.id], DATE);
    expect(next.items[a.id]).toMatchObject({ firstSeen: DATE, shown: DATE });
    expect(next.items[b.id]!.shown).toBe("2026-10-20");
  });

  it("does not log a story's article opening", () => {
    const s = { ...story("o"), opening: "The article's first lines." };
    expect(nextLog({ items: {} }, [s], [], DATE).items[s.id]).not.toHaveProperty("opening");
  });

  it("logs a story's description, cut at 300 characters", () => {
    const s = story("d", "hn", 10, { description: "x".repeat(400) });
    expect(nextLog({ items: {} }, [s], [], DATE).items[s.id]!.description).toBe("x".repeat(300));
    expect(nextLog({ items: {} }, [story("e")], [], DATE).items["hn:e"]).not.toHaveProperty("description");
  });

  it("prunes entries last seen more than 15 days ago", () => {
    const [kept, pruned] = [story("k"), story("p")];
    const log: SpottedLog = {
      items: {
        [kept.id]: logged(kept, { lastSeen: "2026-10-07" }),
        [pruned.id]: logged(pruned, { lastSeen: "2026-10-06" }),
      },
    };
    expect(Object.keys(nextLog(log, [], [], DATE).items)).toEqual([kept.id]);
  });
});

describe("weekTalk", () => {
  it("takes the week's stories with the most points, whether a page showed them or not", () => {
    const items: SpottedLog["items"] = {};
    const add = (id: string, points: number, firstSeen: string, extra = {}) => {
      const s = story(id);
      items[s.id] = logged(s, { points, firstSeen, ...extra });
    };
    // The edition says since when these posts came: the UTC day of the post, where the log has it. Lobste.rs
    // gives its own offset.
    add("repeat", 2879, "2026-10-20", { repeat: "2026-10-20", published: "2026-10-18T20:30:00-06:00" });
    add("posted-before", 5000, "2026-10-16", { published: "2026-10-14T09:00:00Z" });
    add("shown", 1728, "2026-10-18", { shown: "2026-10-18" });
    add("small", 299, "2026-10-20");
    add("other", 5000, "2026-10-20");
    add("unconfirmed", 5000, "2026-10-20");
    add("old", 5000, "2026-10-14");
    add("today", 5000, DATE);
    const topicOf = (id: string) => ({ "hn:other": "other", "hn:shown": "policy" })[id];
    expect(weekTalk({ items }, DATE, topicOf, new Set(["hn:unconfirmed"]))).toEqual([
      {
        title: items["hn:repeat"]!.title,
        url: items["hn:repeat"]!.url,
        date: "2026-10-19",
        topic: undefined,
      },
      { title: items["hn:shown"]!.title, url: items["hn:shown"]!.url, date: "2026-10-18", topic: "policy" },
    ]);
  });
});

describe("mostDiscussed", () => {
  const onTopic = () => "agents";

  it("takes the stories first seen in the 7 days before the run, top 5 HN, 3 Lobste.rs, 3 Dev.to by comments", () => {
    const items: SpottedLog["items"] = {};
    const add = (id: string, source: StorySource, comments: number, firstSeen: string, extra = {}) => {
      const s = story(id, source, 100);
      items[s.id] = logged(s, { comments, firstSeen, ...extra });
    };
    for (let i = 1; i <= 7; i++) add(`h${i}`, "hn", i * 10, "2026-10-20");
    for (let i = 1; i <= 4; i++)
      add(`l${i}`, "lobsters", i * 10, "2026-10-15", i === 4 ? { shown: "2026-10-15" } : {});
    add("d1", "devto", 50, "2026-10-21", { description: "Desc." });
    add("old", "hn", 999, "2026-10-14");
    add("today", "hn", 999, DATE);
    const rows = mostDiscussed({ items }, DATE, [], onTopic);
    expect(rows.map((r) => r.id)).toEqual([
      "hn:h7",
      "hn:h6",
      "hn:h5",
      "hn:h4",
      "hn:h3",
      "lobsters:l3",
      "lobsters:l2",
      "lobsters:l1",
      "devto:d1",
    ]);
    expect(rows.at(-1)).toMatchObject({ comments: 50, description: "Desc." });
  });

  it("reads back to `since`, the previous weekly run, after a missed Monday", () => {
    const s = story("early", "hn", 100);
    const items: SpottedLog["items"] = { [s.id]: logged(s, { comments: 100, firstSeen: "2026-10-09" }) };
    expect(mostDiscussed({ items }, DATE, [], onTopic)).toEqual([]);
    expect(mostDiscussed({ items }, DATE, [], onTopic, "2026-10-09").map((r) => r.id)).toEqual([s.id]);
  });

  it("needs MOST_DISCUSSED_MIN_COMMENTS and leaves out the `other` topic", () => {
    const items: SpottedLog["items"] = {};
    for (const [id, source, comments] of [
      ["quiet", "lobsters", 0],
      ["busy", "lobsters", 12],
      ["offtopic", "hn", 400],
    ] as const) {
      const s = story(id, source, 100);
      items[s.id] = logged(s, { comments });
    }
    const rows = mostDiscussed({ items }, DATE, [], (id) => (id === "hn:offtopic" ? "other" : "agents"));
    expect(rows.map((r) => r.id)).toEqual(["lobsters:busy"]);
  });

  it("needs the votes a Spotted row needs: long threads under a story few voted for are no week's talk", () => {
    // Three of the five rows of 2026-12-21.
    const items: SpottedLog["items"] = {};
    for (const [id, source, points, comments] of [
      ["documenter", "devto", 20, 78],
      ["ranking", "lobsters", 12, 3],
      ["trust", "hn", 127, 59],
    ] as const) {
      const s = story(id, source, points);
      items[s.id] = logged(s, { comments });
    }
    expect(mostDiscussed({ items }, DATE, [], onTopic).map((r) => r.id)).toEqual(["hn:trust"]);
  });

  it("leaves out a same-event repeat and a story without a topic verdict", () => {
    const items: SpottedLog["items"] = {};
    for (const [id, extra] of [
      ["kept", {}],
      ["repeat", { repeat: "2026-10-20" }],
      ["unrouted", {}],
    ] as const) {
      const s = story(id, "hn", 100);
      items[s.id] = logged(s, { comments: 30, firstSeen: "2026-10-20", ...extra });
    }
    const rows = mostDiscussed({ items }, DATE, [], (id) => (id === "hn:unrouted" ? undefined : "agents"));
    expect(rows.map((r) => r.id)).toEqual(["hn:kept"]);
  });

  it("nextLog marks a repeat no page showed, and keeps the mark", () => {
    const a = story("a");
    const b = story("b");
    const log = nextLog({ items: {} }, [a, b], [b.id], DATE, [], [a.id, b.id]);
    expect(log.items[a.id]!.repeat).toBe(DATE);
    expect(log.items[b.id]!.repeat).toBeUndefined();
    expect(nextLog(log, [a], [], "2026-10-23").items[a.id]!.repeat).toBe(DATE);
  });

  it("takes the stories shown only today again, so a same-day re-run shows the same rows", () => {
    const items: SpottedLog["items"] = {};
    for (const [id, shown] of [
      ["first", DATE],
      ["earlier", "2026-10-21"],
    ] as const) {
      const s = story(id, "hn", 100);
      items[s.id] = logged(s, { comments: 30, firstSeen: "2026-10-20", shown });
    }
    expect(mostDiscussed({ items }, DATE, [], onTopic).map((r) => r.id)).toEqual(["hn:first"]);
  });

  it("skips a story a page showed or takes today, by id or link, and takes each link once", () => {
    const items: SpottedLog["items"] = {};
    const add = (id: string, source: StorySource, comments: number, url: string, extra = {}) => {
      const s = story(id, source, 100, { url });
      items[s.id] = logged(s, { comments, firstSeen: "2026-10-20", ...extra });
    };
    add("shown", "hn", 90, "https://example.com/shown", { shown: "2026-10-20" });
    add("shownCopy", "lobsters", 80, "https://www.example.com/shown/");
    add("today", "hn", 70, "https://example.com/today");
    add("todayCopy", "devto", 60, "https://example.com/today#x");
    add("byLink", "hn", 50, "https://example.com/spotted");
    add("kept", "hn", 40, "https://example.com/kept");
    add("keptCopy", "lobsters", 99, "https://example.com/kept?utm_source=x");
    add("other", "lobsters", 30, "https://example.com/other");
    const showing = [
      { id: "hn:today", url: "https://example.com/today" },
      { id: "devto:fresh", url: "https://example.com/spotted" },
    ];
    expect(mostDiscussed({ items }, DATE, showing, onTopic).map((r) => r.id)).toEqual([
      "hn:kept",
      "lobsters:other",
    ]);
  });

  it("claims a link only for a row: a copy below one source's cut can be the next source's row", () => {
    const items: SpottedLog["items"] = {};
    const add = (id: string, source: StorySource, comments: number, url: string) => {
      const s = story(id, source, 100, { url });
      items[s.id] = logged(s, { comments, firstSeen: "2026-10-20" });
    };
    for (let i = 1; i <= 5; i++) add(`top${i}`, "hn", 100 - i, `https://example.com/top${i}`);
    add("belowCut", "hn", 10, "https://example.com/shared");
    add("sharedCopy", "lobsters", 50, "https://example.com/shared");
    const ids = mostDiscussed({ items }, DATE, [], onTopic).map((r) => r.id);
    expect(ids).not.toContain("hn:belowCut");
    expect(ids).toContain("lobsters:sharedCopy");
  });
});

describe("splitPool", () => {
  // On 6 of 14 days of 2026-10 a new lab post was an HN row too: one page now shows both.
  it("gives every copy of a listed lab post's link to the post, whatever its scheme, www. or slash", () => {
    const fresh = [
      story("post", "hn", 10, { url: "http://anthropic.com/news/claude-x/" }),
      story("postCopy", "lobsters", 5, { url: "https://www.anthropic.com/news/claude-x" }),
      story("other"),
    ];
    const { lab, spotted } = splitPool(fresh, new Set(), ["https://www.anthropic.com/news/claude-x"]);
    expect(lab.map((s) => s.id)).toEqual(["hn:post", "lobsters:postCopy"]);
    expect(spotted.map((s) => s.id)).toEqual(["hn:other"]);
  });

  it("leaves a link a project's news took out of Spotted, and a story naming nothing in it", () => {
    const fresh = [story("news"), story("plain")];
    const { lab, spotted } = splitPool(fresh, new Set([linkKey("https://example.com/news")]), []);
    expect(lab).toEqual([]);
    expect(spotted.map((s) => s.id)).toEqual(["hn:plain"]);
  });
});

describe("selectSpotted", () => {
  it("caps each page at 6 HN, 2 Lobste.rs and 2 Dev.to by points, numbered agents, models, data", () => {
    const stories = [
      ...Array.from({ length: 8 }, (_, i) => described(`h${i}`, "hn", 100 + i)),
      ...Array.from({ length: 3 }, (_, i) => described(`l${i}`, "lobsters", 100 + i)),
      ...Array.from({ length: 3 }, (_, i) => described(`d${i}`, "devto", 100 + i)),
      described("data1", "hn", 30),
      described("models1", "devto", 25),
      described("dropped", "hn", 1000),
    ];
    const pageOf = (s: Story): SpottedPage | null =>
      s.id.includes("data")
        ? "data"
        : s.id.includes("models")
          ? "models"
          : s.id.includes("dropped")
            ? null
            : "agents";
    const rows = selectSpotted(stories, pageOf);
    expect(rows.map((r) => [r.n, r.page, r.id])).toEqual([
      ...[7, 6, 5, 4, 3, 2].map((i, k) => [k + 1, "agents", `hn:h${i}`]),
      [7, "agents", "lobsters:l2"],
      [8, "agents", "lobsters:l1"],
      [9, "agents", "devto:d2"],
      [10, "agents", "devto:d1"],
      [11, "models", "devto:models1"],
      [12, "data", "hn:data1"],
    ]);
  });
});

describe("selectSpotted by link", () => {
  it("leaves a link to another copy when one is routed nowhere or misses its source's cut", () => {
    const routedNowhere = described("1", "hn", 500, { url: "https://example.com/a" });
    const copyA = described("x", "lobsters", 15, { url: "https://www.example.com/a/" });
    const top = Array.from({ length: 6 }, (_, i) => described(`t${i}`, "hn", 100 + i));
    const belowCut = described("low", "hn", 50, { url: "https://example.com/b" });
    const copyB = described("d", "devto", 50, { url: "https://example.com/b" });
    const pageOf = (s: Story): SpottedPage | null => (s === routedNowhere ? null : "agents");
    const ids = selectSpotted([routedNowhere, copyA, ...top, belowCut, copyB], pageOf).map((r) => r.id);
    expect(ids).toContain(copyA.id);
    expect(ids).toContain(copyB.id);
    expect(ids).not.toContain(belowCut.id);
  });

  it("tells why each story got no row: routed nowhere, its link taken, or past its source's cap", () => {
    const nowhere = story("n", "hn", 900);
    const original = story("o", "lobsters", 50, { url: "https://example.com/same" });
    const copy = story("c", "lobsters", 40, { url: "https://example.com/same" });
    const lobsters = [story("l1", "lobsters", 30), story("l2", "lobsters", 20)];
    const dropped = new Map<string, DroppedReason>();
    selectSpotted([nowhere, original, copy, ...lobsters], (s) => (s === nowhere ? null : "agents"), dropped);
    expect(Object.fromEntries(dropped)).toEqual({
      [nowhere.id]: "routing",
      [copy.id]: "repeat",
      [lobsters[1]!.id]: "cap",
    });
  });

  it("takes each link once across pages in numbering order, and a skipped copy takes no slot", () => {
    const first = story("1", "hn", 100, { url: "https://example.com/a" });
    const sameSource = story("l1", "lobsters", 50, { url: "https://example.com/a" });
    const [l2, l3] = [story("l2", "lobsters", 20), story("l3", "lobsters", 15)];
    const otherPage = story("m", "hn", 30, { url: "https://example.com/a" });
    const pageOf = (s: Story): SpottedPage => (s === otherPage ? "models" : "agents");
    const rows = selectSpotted([first, sameSource, l2, l3, otherPage], pageOf);
    expect(rows.map((r) => [r.n, r.page, r.id])).toEqual([
      [1, "agents", first.id],
      [2, "agents", l2.id],
      [3, "agents", l3.id],
    ]);
  });
});

describe("selectSpotted floors", () => {
  const DAY = "2026-10-26";
  const agents = (): SpottedPage => "agents";

  it("drops an unsure topic, an old story and a contest entry as threshold; no verdict passes", () => {
    const unsure = story("unsure", "hn", 300);
    const old = story("old", "hn", 300, { published: "2026-10-01T10:00:00Z" });
    const contest = story("c", "devto", 90, {
      description: "This is a submission for the Hacktoberfest challenge",
    });
    const keyword = story("kw", "hn", 300);
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([unsure, old, contest, keyword], agents, dropped, {
      dateStr: DAY,
      probabilityOf: (s) => (s === unsure ? 0.43 : s === keyword ? undefined : 0.9),
    });
    expect(rows.map((r) => r.id)).toEqual([keyword.id]);
    expect(Object.fromEntries(dropped)).toEqual({
      [unsure.id]: "threshold",
      [old.id]: "threshold",
      [contest.id]: "threshold",
    });
  });

  it("ranks by points over the topic bar; topic probability breaks ties only", () => {
    // 2026-11-01: a 7-point finance story at 0.81 outranked a 75-point one at 0.62.
    const sure = story("sure", "hn", 40);
    const loud = story("loud", "hn", 75);
    const tieSure = story("tieSure", "hn", 40);
    const rows = selectSpotted([sure, loud, tieSure], agents, undefined, {
      probabilityOf: (s) => (s === loud ? 0.62 : s === sure ? 0.81 : 0.95),
    });
    expect(rows.map((r) => r.id)).toEqual([loud.id, tieSure.id, sure.id]);
  });

  it("needs SPOTTED_MIN_POINTS from the first row", () => {
    const hn = [described("a", "hn", 400), described("b", "hn", 29), described("c", "hn", 30)];
    const lob = [described("l1", "lobsters", 15), described("l2", "lobsters", 14)];
    const dev = [described("d1", "devto", 25), described("d2", "devto", 24)];
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([...hn, ...lob, ...dev], agents, dropped);
    expect(rows.map((r) => r.id)).toEqual(["hn:a", "hn:c", "lobsters:l1", "devto:d1"]);
    expect(dropped.get("hn:b")).toBe("threshold");
    expect(dropped.get("lobsters:l2")).toBe("threshold");
    expect(dropped.get("devto:d2")).toBe("threshold");
    // An empty page has no exemption: a lone story under its floor makes no row.
    expect(selectSpotted([story("q", "lobsters", 1)], agents)).toEqual([]);
  });

  // 2026-12-19: "Introducing Cometflow IDE" (33 reactions, 2 comments) took a row; the write-ups that taught
  // something had a discussion ("Our AI Classifier Caught Every Malicious Operator…", 83 comments).
  it("needs a discussion under a Dev.to story, except a flagged one", () => {
    const promotion = described("ide", "devto", 90, { comments: 9 });
    const writeUp = described("classifier", "devto", 31, { comments: 10 });
    const breach = described("breach", "devto", 30, { comments: 0, security: { confirmed: true } });
    const hn = described("quiet", "hn", 40, { comments: 0 });
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([promotion, writeUp, breach, hn], agents, dropped);
    expect(rows.map((r) => r.id)).toEqual([hn.id, writeUp.id, breach.id]);
    expect(dropped.get(promotion.id)).toBe("threshold");
  });

  it("needs a description once a page has 3 rows, except a flagged story", () => {
    // 2026-11-08: four of the eight models Spotted rows showed only a title.
    const said = { description: "What it is." };
    const top = [story("a", "hn", 400, said), story("b", "hn", 300), story("c", "hn", 200, said)];
    const bare = story("d", "hn", 150);
    const blank = story("e", "hn", 140, { description: "  " });
    const flagged = story("f", "hn", 130, { security: { confirmed: true } });
    const described = story("g", "hn", 120, said);
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([...top, bare, blank, flagged, described], agents, dropped);
    // Under 3 rows a title-only story still makes a row (b); past them it is dropped.
    expect(rows.map((r) => r.id)).toEqual(["hn:a", "hn:b", "hn:c", "hn:f", "hn:g"]);
    expect(dropped.get(bare.id)).toBe("threshold");
    expect(dropped.get(blank.id)).toBe("threshold");
  });

  it("does not count flagged rows toward the 3 rows before the description rule", () => {
    const flagged = (id: string, points: number) =>
      story(id, "hn", points, { security: { confirmed: true } });
    const bare = ["b1", "b2", "b3", "b4"].map((id, i) => story(id, "hn", 300 - i * 50));
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([flagged("f1", 500), flagged("f2", 450), ...bare], agents, dropped);
    // Two flagged rows above them: the first 3 title-only rows still make a row, the 4th does not.
    expect(rows.map((r) => r.id)).toEqual(["hn:f1", "hn:f2", "hn:b1", "hn:b2", "hn:b3"]);
    expect(dropped.get("hn:b4")).toBe("threshold");
  });

  it("counts an article opening as a row's text past the first 3 rows", () => {
    const said = { description: "What it is." };
    const top = [story("a", "hn", 400, said), story("b", "hn", 300, said), story("c", "hn", 200, said)];
    const opened = story("o", "hn", 150, { opening: "The article's first paragraph." });
    expect(selectSpotted([...top, opened], agents).map((r) => r.id)).toEqual([
      "hn:a",
      "hn:b",
      "hn:c",
      "hn:o",
    ]);
  });

  it("ranks a story from the last 24 hours above an older one within its source, then by points", () => {
    // 2026-11-08: 5 of 8 agents rows predated the 24h window and cut in-window stories.
    // The window starts at 00:00 UTC the day before the run's date, whenever the run starts.
    const old = described("old", "hn", 400, { published: "2026-11-06T09:00:00Z" });
    const fresh = described("fresh", "hn", 40, { published: "2026-11-07T22:00:00Z" });
    const edge = described("edge", "hn", 50, { published: "2026-11-07T00:00:00Z" });
    const before = described("before", "hn", 500, { published: "2026-11-06T23:59:00Z" });
    const lob = described("lob", "lobsters", 50, { published: "2026-11-01T09:00:00Z" });
    const rows = selectSpotted([old, fresh, edge, before, lob], agents, undefined, { dateStr: "2026-11-08" });
    // edge opens the window: inside it; before, a minute earlier, ranks with the older ones.
    // Lobste.rs still follows HN (sources in order).
    expect(rows.map((r) => r.id)).toEqual([edge.id, fresh.id, before.id, old.id, lob.id]);
    // Without the run date, points alone rank.
    expect(selectSpotted([old, fresh, edge], agents).map((r) => r.id)).toEqual([old.id, edge.id, fresh.id]);
  });

  it("never ranks a carried story as recent, even on a run early in the UTC day", () => {
    // Its publish date is the log's first-seen date (yesterday, 00:00 UTC), the very start of the day window.
    const day = "2026-11-07";
    const log = {
      items: { "hn:c": logged(story("c", "hn", 300), { firstSeen: day, lastSeen: day, cut: day }) },
    };
    const [carried] = carriedStories(log, [], "2026-11-08");
    const fresh = described("fresh", "hn", 40, { published: "2026-11-07T15:00:00Z" });
    const rows = selectSpotted([{ ...carried!, description: "x" }, fresh], agents, undefined, {
      dateStr: "2026-11-08",
    });
    expect(rows.map((r) => r.id)).toEqual([fresh.id, "hn:c"]);
  });

  it("labels a story cap only when it would otherwise have made a row", () => {
    const top = [described("l1", "lobsters", 30), described("l2", "lobsters", 20)];
    const fill = [described("a", "hn", 400), described("b", "hn", 300)];
    const underFloor = described("l3", "lobsters", 1);
    const copy = described("l4", "lobsters", 25, { url: top[0]!.url });
    const capped = described("l5", "lobsters", 18);
    const dropped = new Map<string, DroppedReason>();
    selectSpotted([...fill, ...top, underFloor, copy, capped], agents, dropped);
    expect(Object.fromEntries(dropped)).toEqual({
      [underFloor.id]: "threshold",
      [copy.id]: "repeat",
      [capped.id]: "cap",
    });
  });
});

describe("ticket 10 replay: the 2026-10-26 pool", () => {
  // Frozen from that day's spotted-trace.json and spotted-log.json (published = first seen).
  const day = JSON.parse(
    fs.readFileSync(new URL("../fixtures/spotted-2026-10-26.json", import.meta.url), "utf-8"),
  ) as {
    pool: (Story & { topic: string | null; probabilities: Record<string, number> | null })[];
    week: SpottedLog["items"];
    topics: Record<string, string>;
  };
  const PAGE: Record<string, SpottedPage | null> = {
    agents: "agents",
    models: "models",
    research: "models",
    data: "data",
  };
  const titled = (part: string) => day.pool.find((s) => s.title.includes(part))!.id;

  it("drops DetectorScope and the AI graveyard, and AgentTrust under the points floor", () => {
    const rows = selectSpotted(
      day.pool,
      (s) => PAGE[(s as (typeof day.pool)[number]).topic ?? ""] ?? null,
      undefined,
      {
        dateStr: "2026-10-26",
        probabilityOf: (s) => {
          const st = s as (typeof day.pool)[number];
          return st.topic && st.probabilities ? st.probabilities[st.topic] : undefined;
        },
      },
    );
    const ids = rows.map((r) => r.id);
    expect(ids).not.toContain(titled("DetectorScope"));
    expect(ids).not.toContain(titled("The AI graveyard"));
    // Ticket 10 kept AgentTrust (7 points at fetch); the floors of 2026-11-18 drop it on purpose.
    expect(ids).not.toContain(titled("AgentTrust"));
  });

  it("Most discussed drops the 0-point, 0-comment Lobste.rs row", () => {
    const rows = mostDiscussed({ items: day.week }, "2026-10-26", [], (id) => day.topics[id]);
    expect(rows.some((r) => r.source === "lobsters" && r.comments === 0)).toBe(false);
    expect(rows.every((r) => day.topics[r.id] !== "other")).toBe(true);
  });
});

describe("cap-cut stories stay eligible", () => {
  it("nextLog marks a cap-cut story cut; carriedStories brings it back the next day only, unless refetched or shown", () => {
    const cut = story("cut", "devto", 15);
    const refetched = story("again", "devto", 20);
    const log = nextLog({ items: {} }, [cut, refetched], [], "2026-10-25", [cut.id, refetched.id]);
    expect(log.items[cut.id]!.cut).toBe("2026-10-25");

    const carried = carriedStories(log, [refetched], "2026-10-26");
    expect(carried.map((s) => s.id)).toEqual([cut.id]);
    // The log keeps the publish time, so the Date column shows the real date, not the first-seen one.
    expect(carried[0]).toMatchObject({ title: cut.title, url: cut.url, published: cut.published });
    const oldEntry = { ...log.items[cut.id]!, published: undefined };
    const [fromOldLog] = carriedStories({ items: { [cut.id]: oldEntry } }, [], "2026-10-26");
    expect(fromOldLog!.published).toBe("2026-10-25T00:00:00Z");
    expect(carriedStories(log, [], "2026-10-27")).toEqual([]);

    const shown = nextLog(log, [], [cut.id], "2026-10-26");
    expect(carriedStories(shown, [refetched], "2026-10-26")).toEqual([]);
  });

  it("a story a page showed is never marked cut", () => {
    const s = story("s");
    const log = nextLog({ items: {} }, [s], [s.id], "2026-10-25", [s.id]);
    expect(log.items[s.id]!.cut).toBeUndefined();
  });
});

describe("selectTalkedAbout", () => {
  const PAGE: Record<string, SpottedPage | null> = {
    agents: "agents",
    models: "models",
    research: "models",
    data: "data",
  };

  it("takes stories routed to no page, by points over the floor, skipping a link Spotted took", () => {
    const policy = story("p", "hn", 300);
    const other = story("o", "hn", 80);
    const quiet = story("q", "hn", 10);
    const onPage = story("a", "hn", 900);
    const taken = story("t", "hn", 500, { url: "https://example.com/taken" });
    const topic: Record<string, string> = {
      [policy.id]: "policy",
      [other.id]: "other",
      [quiet.id]: "other",
      [onPage.id]: "agents",
      [taken.id]: "other",
    };
    const rows = selectTalkedAbout(
      [policy, other, quiet, onPage, taken],
      (s) => topic[s.id],
      (s) => PAGE[topic[s.id]!] ?? null,
      DATE,
      new Set([linkKey("https://example.com/taken")]),
    );
    expect(rows.map((r) => [r.id, r.topic])).toEqual([
      [policy.id, "policy"],
      [other.id, "other"],
    ]);
  });

  it("issue 05: a story under the Spotted topic bar with talked-about points is Also talked about", () => {
    // 2026-11-01: "Do the math" (315 pts) was research 0.43 and landed nowhere.
    const split = story("split", "hn", 315);
    const splitQuiet = story("splitQuiet", "hn", 20);
    const sure = story("sure", "hn", 400);
    const noVerdict = story("kw", "hn", 300);
    const topic: Record<string, string> = {
      [split.id]: "research",
      [splitQuiet.id]: "agents",
      [sure.id]: "agents",
      [noVerdict.id]: "agents",
    };
    const probability: Record<string, number> = { [split.id]: 0.43, [splitQuiet.id]: 0.5, [sure.id]: 0.9 };
    const rows = selectTalkedAbout(
      [split, splitQuiet, sure, noVerdict],
      (s) => topic[s.id],
      (s) => PAGE[topic[s.id]!] ?? null,
      DATE,
      new Set(),
      (s) => probability[s.id],
    );
    // The row keeps its routed topic, as the trace does (issue 09 of the 2026-11-10 review).
    expect(rows.map((r) => [r.id, r.topic])).toEqual([[split.id, "research"]]);
  });

  it("ticket 14 replay: the 2026-10-26 pool puts the AI-found PHP RCE on the Overview", () => {
    const day = JSON.parse(
      fs.readFileSync(new URL("../fixtures/spotted-2026-10-26.json", import.meta.url), "utf-8"),
    ) as {
      pool: (Story & { topic: string | null })[];
    };
    const rows = selectTalkedAbout(
      day.pool,
      (s) => (s as (typeof day.pool)[number]).topic ?? undefined,
      (s) => PAGE[(s as (typeof day.pool)[number]).topic ?? ""] ?? null,
      "2026-10-26",
      new Set(),
    );
    expect(rows.map((r) => r.title)).toContain("PHP2Shell: AI uncovers critical RCE in PHP");
    expect(rows.length).toBeLessThanOrEqual(9); // 4 policy slots and 5 other
  });

  describe("policy stories", () => {
    const pick = (stories: Story[], topic: Record<string, string>) =>
      selectTalkedAbout(
        stories,
        (s) => topic[s.id],
        (s) => PAGE[topic[s.id]!] ?? null,
        "2026-10-28",
        new Set(),
      );

    it("ticket 07 replay: 2026-10-28's Stanford-books story gets a policy slot beside three bigger other essays", () => {
      const essays = [605, 542, 402].map((p) => story(`o${p}`, "hn", p));
      const books = story("books", "hn", 323, {
        title: "Anthropic trained Claude on illegally obtained Stanford professors' books",
      });
      const police = story("police", "hn", 279);
      const topic: Record<string, string> = {
        ...Object.fromEntries(essays.map((s) => [s.id, "other"])),
        [books.id]: "policy",
        [police.id]: "policy",
      };
      const rows = pick([...essays, books, police], topic);
      expect(rows.map((r) => [r.id, r.topic])).toEqual([
        [books.id, "policy"],
        [police.id, "policy"],
        ...essays.map((s) => [s.id, "other"]),
      ]);
    });

    it("keeps policy under its own cap and points floor", () => {
      const policy = [400, 300, 200].map((p) => story(`p${p}`, "hn", p));
      const quiet = story("pq", "lobsters", 9);
      const topic = Object.fromEntries([...policy, quiet].map((s) => [s.id, "policy"]));
      expect(pick([...policy, quiet], topic).map((r) => r.id)).toEqual([policy[0]!.id, policy[1]!.id]);
    });

    // 2026-10-28 to 12-27: 50 of the 58 Dev.to stories here were on no page's subject ("Free Coffee for Anyone
    // Who Doesn't Ask"), 11 of them by one serial author.
    it("takes a Dev.to story only when it is on policy or a security event", () => {
      const ico = story("ico", "devto", 31);
      const coffee = story("coffee", "devto", 97);
      const leak = story("leak", "devto", 20, { security: { confirmed: false } });
      const topic = { [ico.id]: "policy", [coffee.id]: "other", [leak.id]: "other" };
      expect(pick([ico, coffee, leak], topic).map((r) => r.id)).toEqual([ico.id, leak.id]);
    });

    it("gives a link both lanes have to the policy list", () => {
      const p = story("p", "hn", 100, { url: "https://example.com/same" });
      const o = story("o", "hn", 900, { url: "https://example.com/same" });
      expect(pick([p, o], { [p.id]: "policy", [o.id]: "other" }).map((r) => r.id)).toEqual([p.id]);
    });
  });
});

describe("cleanStoryDescription", () => {
  it.each([
    [
      "A Decentralized, Scalable Multiagent Harness. Contribute to microsoft/Agensh development by creating an account on GitHub.",
      "A Decentralized, Scalable Multiagent Harness.",
    ],
    [
      "Build AI text detectors that are human-auditable (EMNLP 2026) - google-deepmind/detectorscope",
      "Build AI text detectors that are human-auditable (EMNLP 2026)",
    ],
    ["Subscribe for daily updates.", undefined],
    [
      "This is a submission for the Challenge Week 3: Slow and Steady          ...",
      "This is a submission for the Challenge Week 3: Slow and Steady",
    ],
    ["Contribute to o/r development by creating an account on GitHub.", undefined],
    [
      "A CLI to subscribe to RSS feeds and read offline.",
      "A CLI to subscribe to RSS feeds and read offline.",
    ],
    ["Agents that plan. Subscribe to our newsletter.", "Agents that plan."],
  ])("cleans %j", (raw, clean) => {
    expect(cleanStoryDescription(raw)).toBe(clean);
  });
});

describe("flagged stories take their own slot", () => {
  const flag = { security: { confirmed: true } };

  it("a flagged story past the per-source cap still makes a row; the others keep theirs", () => {
    const lobsters = [story("l1", "lobsters", 30), story("l2", "lobsters", 20)];
    const hit = story("sec", "lobsters", 5, flag);
    const ids = selectSpotted([...lobsters, hit], () => "agents").map((r) => r.id);
    expect(ids).toEqual(["lobsters:l1", "lobsters:l2", "lobsters:sec"]);
  });

  it("a flagged story needs SECURITY_MIN_POINTS, not SPOTTED_MIN_POINTS", () => {
    const stories = [
      story("hn10", "hn", 10, flag),
      story("hn9", "hn", 9, flag),
      story("lob5", "lobsters", 5, flag),
      story("lob4", "lobsters", 4, flag),
      story("dev25", "devto", 25, flag),
      story("dev24", "devto", 24, flag),
    ];
    const dropped = new Map<string, DroppedReason>();
    const ids = selectSpotted(stories, () => "agents", dropped).map((r) => r.id);
    expect(ids).toEqual(["hn:hn10", "lobsters:lob5", "devto:dev25"]);
    expect(dropped.get("hn:hn9")).toBe("threshold");
    expect(dropped.get("lobsters:lob4")).toBe("threshold");
    expect(dropped.get("devto:dev24")).toBe("threshold");
  });

  it("a flagged story under the topic bar makes no row", () => {
    const hit = story("sec", "hn", 300, flag);
    const rows = selectSpotted([hit], () => "agents", undefined, { probabilityOf: () => 0.4 });
    expect(rows).toEqual([]);
  });

  it("a flagged Overview story skips the per-source cap but not the points minimum", () => {
    const others = Array.from({ length: 3 }, (_, i) => story(`o${i}`, "hn", 100 + i));
    const hit = story("sec", "hn", 60, flag);
    const quiet = story("q", "hn", 10, flag);
    const rows = selectTalkedAbout(
      [...others, hit, quiet],
      () => "other",
      () => null,
      DATE,
      new Set(),
    );
    expect(rows.map((r) => r.id).sort()).toEqual(["hn:o0", "hn:o1", "hn:o2", "hn:sec"]);
  });
});

describe("selectSpotted on a day a data page is skipped", () => {
  it("lets a skipped page claim no link: the copy routed to the published page is the row", () => {
    const url = "https://example.com/same";
    // The skipped page's copy has more points, so without the rule it would claim the link.
    const onPlatforms = described("p", "hn", 300, { url });
    const onStack = described("s", "lobsters", 40, { url });
    const pageOf = (s: Story): SpottedPage => (s.id === "hn:p" ? "data" : "stack");
    const dropped = new Map<string, DroppedReason>();
    const rows = selectSpotted([onPlatforms, onStack], pageOf, dropped, {
      publishes: (page) => page !== "data",
    });
    expect(rows.map((r) => [r.page, r.id])).toEqual([["stack", "lobsters:s"]]);
    expect(dropped.get("hn:p")).toBe("unpublished");
  });
});

describe("isUserPost", () => {
  it.each([
    "https://dev.to/someone/even-the-malwares-1abc",
    "https://old.reddit.com/r/x/comments/1/y",
    "https://xcancel.com/someone/status/1",
    "https://community.openai.com/t/a-leak/1",
    "https://forum.cursor.com/t/a-leak/1",
    "https://github.com/openai/codex/issues/71902",
    "https://huggingface.co/org/model/discussions/3",
    "https://gitlab.com/group/project/-/issues/3",
    "https://substack.com/@someone/note/c-1",
    "https://www.lesswrong.com/posts/abc/claude-and-tracking",
    "https://mastodon.example/@someone/1141/",
  ])("is one person's word: %s", (url) => {
    expect(isUserPost(url)).toBe(true);
  });

  it.each([
    "https://github.com/advisories/GHSA-q57w-g8rw-8595",
    "https://github.com/mlflow/mlflow/security/advisories/GHSA-1",
    "https://github.com/PrefectHQ/prefect/releases/tag/3.10.0",
    "https://openai.com/index/community",
    "https://medium.com/snowflake/a-post",
    "https://someone.substack.com/p/a-post",
    "no link",
  ])("is a page of its own: %s", (url) => {
    expect(isUserPost(url)).toBe(false);
  });
});

describe("showingRows", () => {
  it("leaves out the rows of a skipped data page, so they suppress nothing elsewhere", () => {
    const rows = [
      { ...story("a"), page: "agents" as const },
      { ...story("p"), page: "data" as const },
      { ...story("s"), page: "stack" as const },
    ];
    // Data Stack is skipped (no news), Data Platforms publishes.
    const shown = showingRows(rows, { "data-platforms": true, "data-stack": false });
    expect(shown.map((r) => r.id)).toEqual(["hn:a", "hn:p"]);
  });
});
