/**
 * Spotted: the community stories (Hacker News, Lobste.rs, Dev.to) of a day,
 * minus the ones an earlier day's digest told (by id or link), each routed
 * to its topic's page (`src/spotted/topics.ts`), each link shown once. The log
 * `digests/spotted-log.json` records what was fetched and what a page showed.
 */

import path from "node:path";
import { daysBefore, inDayWindow, MAX_WEEK_DAYS, toUtcDateStr } from "../core/date.ts";
import { loadItemsFile, saveItemsFile, type DroppedReason, type ItemsFile } from "../core/jev.ts";
import { numberRows, type Numbered } from "../reports/summarized-table.ts";
import type { HnData, HnStory } from "../sources/hn.ts";
import type { LobstersData } from "../sources/lobsters.ts";
import type { DevtoData } from "../sources/devto.ts";
import { LINE_TEXT_CHARS, type AlsoLink } from "../core/lines.ts";
import type { DataPageId } from "../core/config.ts";

export type StorySource = "hn" | "lobsters" | "devto";

/** One community story, whatever its source. */
export interface Story {
  id: string; // "hn:<id>", "lobsters:<short_id>", "devto:<id>"
  source: StorySource;
  title: string;
  url: string; // the linked article; the discussion for a text post
  discussionUrl: string; // HN item page, Lobste.rs comments, the Dev.to article
  points: number; // HN points, Lobste.rs score, Dev.to positive reactions
  comments: number;
  description?: string; // HN page description or text post's text, Lobste.rs text or page description, Dev.to description
  /** The article's opening when the page has no description on the story's subject (`storyText`): the summaries prompt reads it, news matching and Jev do not. */
  opening?: string;
  published: string; // ISO
  /** Rebuilt from the log (`carriedStories`): never recent (`recentIn`), as an entry logged before 2026-11-16 has its first-seen date as `published`. */
  carried?: true;
  /** Present only when Jev flagged it as a security event (`judgeSecurityStories`); confirmed: the claim is backed. */
  security?: { confirmed: boolean };
  /** Lines the same-event check dropped as repeats of this one, linked after it (`alsoText`). */
  also?: AlsoLink[];
}

/** What a story table row reads (`renderSpottedTable`): a Spotted row, or a Most discussed row from the log. */
export type StoryRow = Numbered<
  Pick<
    Story,
    | "id"
    | "source"
    | "title"
    | "url"
    | "discussionUrl"
    | "points"
    | "comments"
    | "description"
    | "opening"
    | "security"
    | "also"
  > &
    Partial<Pick<Story, "published">>
>;

/** The link's host, which often says what a title does not (arxiv.org, a lab's blog); "" for a bad URL. */
export const siteOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** Forums and social networks: whatever a page there says, it is the word of the account that posted it. */
const POST_SITES = [
  "bsky.app",
  "dev.to",
  "discord.com",
  "facebook.com",
  "lemmy.world",
  "lesswrong.com",
  "linkedin.com",
  "lobste.rs",
  "news.ycombinator.com",
  "nitter.net",
  "reddit.com",
  "stackoverflow.com",
  "threads.com",
  "threads.net",
  "tiktok.com",
  "twitter.com",
  "x.com",
  "xcancel.com",
  "youtu.be",
  "youtube.com",
];
/** A product's forum: what stands there is its users' word, on the vendor's own domain. */
const FORUM_HOST = /^(?:community|discourse|discuss|forums?)\./;
/** An issue or discussion of a repository, which anyone can open. Its advisories are the maintainers'. */
const REPO_SITES = new Set(["github.com", "gitlab.com", "huggingface.co"]);
const REPO_POST = /\/(?:issues|discussions)\/\d+/;
/** A short post of a Substack account; its publication is a site of its own. */
const SUBSTACK_NOTE = /^\/@[^/]+\/note\//;
/** A Mastodon post: any host, with the account in the path ("/@user/114…"). */
const FEDIVERSE_POST = /^\/@[^/]+\/\d+\/?$/;

/**
 * Whether a link is a post on a forum or social network, where no one vouches for what an account says. A
 * page on someone's own site or publication is none: Jev judges who speaks there.
 */
export function isUserPost(url: string): boolean {
  const site = siteOf(url);
  if (!site) return false;
  const { pathname } = new URL(url);
  return (
    POST_SITES.some((s) => site === s || site.endsWith(`.${s}`)) ||
    FORUM_HOST.test(site) ||
    (REPO_SITES.has(site) && REPO_POST.test(pathname)) ||
    (site === "substack.com" && SUBSTACK_NOTE.test(pathname)) ||
    FEDIVERSE_POST.test(pathname)
  );
}

/**
 * A story's link as a dedupe key: no scheme, `www.`, trailing slash or `utm_*`
 * parameters, host lowercased, and no fragment unless it is a route (`#/…`,
 * `#!/…`: a single-page app's path). Other parameters stay: an HN text post's
 * link is `news.ycombinator.com/item?id=N`. Unparsable → itself, trimmed.
 */
export function linkKey(url: string): string {
  try {
    const u = new URL(url.trim());
    for (const k of [...u.searchParams.keys()]) if (k.startsWith("utm_")) u.searchParams.delete(k);
    const query = u.searchParams.toString();
    const route = /^#!?\//.test(u.hash) ? u.hash : "";
    return `${u.host.toLowerCase().replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}${query ? `?${query}` : ""}${route}`;
  } catch {
    return url.trim();
  }
}

/** Boilerplate a linked page's meta description carries in place of content. */
const DESCRIPTION_BOILERPLATE = [
  /Contribute to [\w.-]+\/[\w.-]+ development by creating an account on GitHub\.?/gi,
  /\s+-\s+[\w.-]+\/[\w.-]+\s*$/, // GitHub's trailing " - owner/repo"
  // A sentence that opens with it: "A CLI to subscribe to RSS feeds" is content.
  /(?:^|(?<=[.!?] ))Subscribe (now |today )?(for|to)\b[^.]*\.?/gi,
  /(\.{3}|…)\s*$/,
];

/**
 * A story's description without page boilerplate, whitespace collapsed; undefined when nothing is
 * left. On 2026-10-26 a Spotted row read "Contribute to microsoft/Agensh development by creating an
 * account on GitHub." and a Most discussed row "Subscribe for daily updates."
 */
export function cleanStoryDescription(description: string | undefined): string | undefined {
  let d = (description ?? "").replace(/\s+/g, " ").trim();
  for (const re of DESCRIPTION_BOILERPLATE) d = d.replace(re, "").trim();
  return d || undefined;
}

/** `cleanStoryDescription` as an optional `description` field. */
const describedBy = (description: string | undefined) => {
  const d = cleanStoryDescription(description);
  return d ? { description: d } : {};
};

/** `cleanStoryDescription` as an optional `opening` field: it drops the cut's trailing ellipsis too. */
const openedBy = (opening: string | undefined) => {
  const o = cleanStoryDescription(opening);
  return o ? { opening: o } : {};
};

/** A Hacker News story as a story of the pool. */
export const hnStory = (s: HnStory): Story => ({
  id: `hn:${s.id}`,
  source: "hn",
  title: s.title,
  url: s.url,
  discussionUrl: s.hnUrl,
  points: s.points,
  comments: s.comments,
  ...describedBy(s.description),
  ...openedBy(s.opening),
  published: s.createdAt,
});

/** Every fetched story, shown before or not: the log takes the latest counts of each. */
export function storiesFrom(hn: Omit<HnData, "popular">, lobsters: LobstersData, devto: DevtoData): Story[] {
  return [
    ...hn.stories.map(hnStory),
    ...lobsters.stories.map((s): Story => ({
      id: `lobsters:${s.id}`,
      source: "lobsters",
      title: s.title,
      url: s.url,
      discussionUrl: s.commentsUrl,
      points: s.score,
      comments: s.commentCount,
      ...describedBy(s.description),
      ...openedBy(s.opening),
      published: s.publishedAt,
    })),
    ...devto.articles.map((a): Story => ({
      id: `devto:${a.id}`,
      source: "devto",
      title: a.title,
      url: a.url,
      discussionUrl: a.url,
      points: a.positiveReactionsCount,
      comments: a.commentsCount,
      ...describedBy(a.description),
      published: a.publishedAt,
    })),
  ];
}

// ---------------------------------------------------------------------------
// Log: digests/spotted-log.json
// ---------------------------------------------------------------------------

export interface LoggedStory {
  source: StorySource;
  title: string;
  url: string;
  discussionUrl: string;
  points: number; // latest fetched
  comments: number; // latest fetched
  description?: string; // cut at LINE_TEXT_CHARS, for Trends' Most discussed summaries
  published?: string; // ISO; absent in entries logged before 2026-11-16
  firstSeen: string; // UTC date
  lastSeen: string; // UTC date
  shown?: string; // UTC date a page first showed it
  cut?: string; // UTC date Spotted's per-source cap alone left it out: next day's pool takes it again
  repeat?: string; // UTC date the same-event check dropped it: out of later pools (`isFresh`), never a Most discussed row
}

export type SpottedLog = ItemsFile<LoggedStory>;

export const SPOTTED_LOG_FILE = path.join("digests", "spotted-log.json");

/**
 * The weekly page reads up to MAX_WEEK_DAYS before its run (`weekSince`), and a
 * story unseen this long does not return to any source's window.
 */
const LOG_UNSEEN_DAYS = MAX_WEEK_DAYS + 1;

/** Missing or malformed → empty: the log holds no hand edits, so a malformed one is overwritten. */
export function loadSpottedLog(file = SPOTTED_LOG_FILE): SpottedLog {
  return loadItemsFile<LoggedStory>(file, "spotted") ?? { items: {} };
}

export function saveSpottedLog(log: SpottedLog, file = SPOTTED_LOG_FILE): void {
  saveItemsFile(log, file);
}

/** On an earlier day: what today's pages show or drop, a same-day re-run judges again. */
const isEarlier = (day: string | undefined, dateStr: string): boolean => day !== undefined && day !== dateStr;

/**
 * An earlier day's digest told it: a page showed it, or the same-event check dropped it for a line a page
 * showed. Once that line was too old to be compared (two published days for a Tracked line), a dropped story
 * came back as news: the release of Claude 5.6, told on 2026-12-22, was AI Models' first Highlight on the 25th.
 */
const toldEarlier = (e: LoggedStory | undefined, dateStr: string): boolean =>
  isEarlier(e?.shown, dateStr) || isEarlier(e?.repeat, dateStr);

/**
 * Whether a story is in today's pool: no digest told it, or another copy of its link (`linkKey`, any
 * source), on an earlier day (`toldEarlier`). A link shown today keeps all its copies in for a same-day
 * re-run, which claims it again.
 */
export function isFresh(log: SpottedLog, dateStr: string): (story: Pick<Story, "id" | "url">) => boolean {
  const toldLinks = new Set(
    Object.values(log.items)
      .filter((e) => toldEarlier(e, dateStr))
      .map((e) => linkKey(e.url)),
  );
  return (s) => !toldEarlier(log.items[s.id], dateStr) && !toldLinks.has(linkKey(s.url));
}

/**
 * Today's pool (`isFresh`). Every copy of a link stays: a project's news, or
 * else a Spotted row, claims it, and a copy that lands nowhere leaves it to
 * another.
 */
export function freshStories(stories: Story[], log: SpottedLog, dateStr: string): Story[] {
  return stories.filter(isFresh(log, dateStr));
}

/**
 * Today's pool by what shows each link, tracked parts first (placement rule 4):
 * `lab`, the stories whose link is a lab post the models page lists (its row
 * shows them), and `spotted`, the rest that no project's news took
 * (`newsLinks`, `linkKey`s), for routing. Every copy of a link goes the same way.
 */
export function splitPool(
  fresh: Story[],
  newsLinks: Set<string>,
  labUrls: string[],
): { lab: Story[]; spotted: Story[] } {
  const labLinks = new Set(labUrls.map(linkKey));
  return {
    lab: fresh.filter((s) => labLinks.has(linkKey(s.url))),
    spotted: fresh.filter((s) => !labLinks.has(linkKey(s.url)) && !newsLinks.has(linkKey(s.url))),
  };
}

/**
 * The stories Spotted's cap cut yesterday (`cut`) that no page showed and today's fetch did not
 * return, rebuilt from the log for one more chance in today's pool. On 2026-10-25 a Dev.to story
 * about OpenShell (agents 0.99) was cut by the cap and Dev.to's 2-day window dropped it the next day.
 * Its publish date is the log's (an entry logged before 2026-11-16 has none: its first-seen date stands
 * in). `carried` marks it, so it is never recent: that stand-in can fall within the last 24 hours of a
 * run early in the UTC day.
 */
export function carriedStories(log: SpottedLog, fetched: Story[], dateStr: string): Story[] {
  const yesterday = daysBefore(dateStr, 1);
  const fetchedIds = new Set(fetched.map((s) => s.id));
  const fetchedLinks = new Set(fetched.map((s) => linkKey(s.url)));
  return Object.entries(log.items)
    .filter(
      ([id, e]) =>
        e.cut === yesterday && !e.shown && !fetchedIds.has(id) && !fetchedLinks.has(linkKey(e.url)),
    )
    .map(([id, e]) => ({
      id,
      source: e.source,
      title: e.title,
      url: e.url,
      discussionUrl: e.discussionUrl,
      points: e.points,
      comments: e.comments,
      ...describedBy(e.description),
      published: e.published ?? `${e.firstSeen}T00:00:00Z`,
      carried: true as const,
    }));
}

/**
 * Each fetched story with its latest counts and `lastSeen` (a story shown on
 * an earlier day too); `shown` set for each of `shownIds` that has none; `cut`
 * set to today for each of `cutIds` (Spotted's cap left it out) that no page showed, `repeat`
 * for each of `repeatIds` (the same-event check dropped it) that no page showed;
 * entries unseen for more than LOG_UNSEEN_DAYS pruned.
 */
export function nextLog(
  log: SpottedLog,
  fetched: Story[],
  shownIds: Iterable<string>,
  dateStr: string,
  cutIds: Iterable<string> = [],
  repeatIds: Iterable<string> = [],
): SpottedLog {
  const items = { ...log.items };
  for (const s of fetched) {
    const prev = items[s.id];
    items[s.id] = {
      source: s.source,
      title: s.title,
      url: s.url,
      discussionUrl: s.discussionUrl,
      points: s.points,
      comments: s.comments,
      ...(s.description ? { description: s.description.slice(0, LINE_TEXT_CHARS) } : {}),
      // A carried story's own publish time, not a stand-in, unless it was carried in already.
      ...(s.carried ? (prev?.published ? { published: prev.published } : {}) : { published: s.published }),
      firstSeen: prev?.firstSeen ?? dateStr,
      lastSeen: dateStr,
      ...(prev?.shown ? { shown: prev.shown } : {}),
      ...(prev?.cut ? { cut: prev.cut } : {}),
      ...(prev?.repeat ? { repeat: prev.repeat } : {}),
    };
  }
  for (const id of shownIds) {
    const e = items[id];
    if (e && !e.shown) items[id] = { ...e, shown: dateStr };
  }
  for (const id of cutIds) {
    const e = items[id];
    if (e && !e.shown) items[id] = { ...e, cut: dateStr };
  }
  for (const id of repeatIds) {
    const e = items[id];
    if (e && !e.shown) items[id] = { ...e, repeat: dateStr };
  }
  const oldest = daysBefore(dateStr, LOG_UNSEEN_DAYS);
  return { items: Object.fromEntries(Object.entries(items).filter(([, e]) => e.lastSeen >= oldest)) };
}

// ---------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------

/** The pages with a Spotted section, in row-numbering order: `data` is Data Platforms (data-platforms), `stack` Data Stack. */
export const SPOTTED_PAGES = ["agents", "models", "data", "stack"] as const;
export type SpottedPage = (typeof SPOTTED_PAGES)[number];

/**
 * The rows that show: a skipped data page (`hasDataNews` false) shows no Spotted rows, so its rows
 * are neither repeat context nor claimed links for another page's lines.
 */
export function showingRows<T extends { page: SpottedPage }>(
  rows: T[],
  dataPageHasNews: Record<DataPageId, boolean>,
): T[] {
  return rows.filter(
    (r) =>
      (r.page !== "data" || dataPageHasNews["data-platforms"]) &&
      (r.page !== "stack" || dataPageHasNews["data-stack"]),
  );
}

/**
 * Stories per page and source, sources in this order. No combined score:
 * HN points, Lobste.rs scores and Dev.to reactions are not comparable. A story flagged as a
 * security event is not counted (`claimRows`).
 */
export const SPOTTED_PER_SOURCE: Record<StorySource, number> = { hn: 6, lobsters: 2, devto: 2 };

export type SpottedRow = Numbered<Story & { page: SpottedPage }>;

/** A page's Spotted rows and the summaries call's answers, by row number. */
export interface SpottedSection {
  rows: SpottedRow[];
  summaries: Map<number, string>;
}

/**
 * Up to `cap` of `stories`, in order, skipping a link in `taken`; each one taken claims its link.
 * `onDrop` hears every story left out and why. A flagged story (`security`) skips `cap` and is not
 * counted toward it: it takes no other story's row.
 */
function claimRows<T extends Pick<Story, "url" | "security">>(
  stories: T[],
  cap: number,
  taken: Set<string>,
  onDrop?: (story: T, reason: DroppedReason) => void,
  /** A floor on each row, given the rows this call claimed so far: a story under it is dropped as `threshold`. */
  passes?: (story: T, claimed: number) => boolean,
): T[] {
  const rows: T[] = [];
  let counted = 0;
  for (const s of stories) {
    const own = s.security !== undefined;
    if (passes && !passes(s, counted)) {
      onDrop?.(s, "threshold");
      continue;
    }
    const key = linkKey(s.url);
    if (taken.has(key)) {
      onDrop?.(s, "repeat");
      continue;
    }
    // Checked last: `cap` means the story would have been a row, which is what carries it to tomorrow.
    if (!own && counted === cap) {
      onDrop?.(s, "cap");
      continue;
    }
    taken.add(key);
    rows.push(s);
    if (!own) counted++;
  }
  return rows;
}

/**
 * A routed story needs this probability for its topic to be Spotted. On 2026-10-26 DetectorScope
 * (agents 0.43) and the AI graveyard (models 0.53) made rows on topics Jev was unsure of.
 */
export const SPOTTED_MIN_TOPIC_PROBABILITY = 0.6;
/** A story published longer ago is not news, however late a source surfaces it (a 25-day-old post, 2026-10-26). */
export const SPOTTED_MAX_AGE_DAYS = 7;
/**
 * Every row needs this, the first of a page too, so a quiet day has fewer rows or none. Each source's
 * own scale (HN points, Lobste.rs score, Dev.to reactions), counted at fetch, hours after posting.
 * Raised on 2026-11-18 from 5/3/10, with no exemption for a page's first 3 rows: 30% of the HN rows
 * of 2026-10-23 … 11-18 had under 20 points, and the maintainer judged them noise. A flagged story skips it.
 */
export const SPOTTED_MIN_POINTS: Record<StorySource, number> = { hn: 30, lobsters: 15, devto: 25 };
/**
 * Comments a row needs. Dev.to's reactions reward promotion as much as experience: of its 62 rows from
 * 2026-11-18 to 12-27, the 32 with fewer comments were mostly product posts, listicles and jokes, the 30
 * others mostly practitioners' write-ups. A flagged story skips it.
 */
export const SPOTTED_MIN_COMMENTS: Record<StorySource, number> = { hn: 0, lobsters: 0, devto: 10 };
/**
 * A story flagged as a security event needs this instead of SPOTTED_MIN_POINTS: a confirmed advisory
 * is news before it draws votes (a Postgres CVE at 12 points, a compromised PyPI package at 14, both
 * 2026-11). Dev.to keeps the Spotted floor: its flagged rows are personal accounts, not advisories.
 */
export const SECURITY_MIN_POINTS: Record<StorySource, number> = { hn: 10, lobsters: 5, devto: 25 };
/**
 * Once a page has this many rows, a further row also needs a description or an article opening:
 * four of eight models rows showed only a title on 2026-11-08. A flagged story skips it and is not counted.
 */
export const SPOTTED_ROWS_BEFORE_DESCRIPTION_RULE = 3;

/**
 * Whether a story is in the day's window (`inDayWindow`): a story inside it beats an older one at any
 * points (on 2026-11-08, 5 of 8 agents rows were older than 24 hours and cut stories from inside it).
 * A carried story is never recent; without a date nothing is.
 */
export function recentIn(dateStr: string | undefined): (s: Pick<Story, "published" | "carried">) => boolean {
  return (s) => dateStr !== undefined && !s.carried && inDayWindow(s.published, dateStr);
}

/** Dev.to challenge entries open with this line: three Hacktoberfest entries in two days on 2026-10-25/26. */
export const isContestEntry = (s: Pick<Story, "title" | "description">): boolean =>
  /\bthis is a submission for\b/i.test(`${s.title} ${s.description ?? ""}`);

/**
 * Each page's rows: per source up to SPOTTED_PER_SOURCE, sources in SPOTTED_PER_SOURCE order,
 * ranked by points, topic probability breaking ties, with the stories published since 00:00 UTC
 * the day before `dateStr` (when given) first, a carried story never among them; numbered across pages in SPOTTED_PAGES order.
 * Left out before ranking (`threshold`): a topic probability under SPOTTED_MIN_TOPIC_PROBABILITY,
 * a story over SPOTTED_MAX_AGE_DAYS old (when `dateStr` is given) and a contest entry; while
 * ranking, a story under SPOTTED_MIN_POINTS or SPOTTED_MIN_COMMENTS, and one without a description or
 * article opening once its page has SPOTTED_ROWS_BEFORE_DESCRIPTION_RULE rows.
 * A story Jev flagged as a security event (`security`) has its own slot: it skips the per-source cap,
 * the comments and the description rule, does not count toward the cap or the rule, and needs
 * SECURITY_MIN_POINTS instead of SPOTTED_MIN_POINTS. The topic bar stays on
 * purpose: the maintainer deferred the page of a flagged story (.scratch/security-section/spec.md).
 * Each link once: a row claims its link in that order, so a copy below its source's cut, or on no
 * page, leaves the link to a copy that makes a row. `pageOf` is null for a story no page takes;
 * `probabilityOf` is undefined without a Jev verdict (the keyword fallback), which passes.
 * `dropped`, when given, gets every story without a row and why (for the trace).
 */
export function selectSpotted(
  stories: Story[],
  pageOf: (story: Story) => SpottedPage | null,
  dropped?: Map<string, DroppedReason>,
  opts: {
    dateStr?: string;
    probabilityOf?: (story: Story) => number | undefined;
    /**
     * False for a page that will not publish (a skipped data page): its stories are `unpublished`
     * before links are claimed, so a copy on a published page can take the link.
     */
    publishes?: (page: SpottedPage) => boolean;
  } = {},
): SpottedRow[] {
  const sources = Object.keys(SPOTTED_PER_SOURCE) as StorySource[];
  const probability = (s: Story) => opts.probabilityOf?.(s);
  const oldest = opts.dateStr ? daysBefore(opts.dateStr, SPOTTED_MAX_AGE_DAYS) : "";
  const isRecent = recentIn(opts.dateStr);
  const eligible = stories.filter((s) => {
    const page = pageOf(s);
    if (page === null) {
      dropped?.set(s.id, "routing");
      return false;
    }
    if (opts.publishes && !opts.publishes(page)) {
      dropped?.set(s.id, "unpublished");
      return false;
    }
    const p = probability(s);
    const tooOld = oldest !== "" && s.published.slice(0, 10) < oldest;
    if ((p !== undefined && p < SPOTTED_MIN_TOPIC_PROBABILITY) || tooOld || isContestEntry(s)) {
      dropped?.set(s.id, "threshold");
      return false;
    }
    return true;
  });
  const taken = new Set<string>();
  return numberRows(
    SPOTTED_PAGES.flatMap((page) => {
      const rows: Story[] = [];
      for (const source of sources) {
        const ranked = eligible
          .filter((s) => s.source === source && pageOf(s) === page)
          .sort(
            (a, b) =>
              Number(isRecent(b)) - Number(isRecent(a)) ||
              b.points - a.points ||
              (probability(b) ?? 1) - (probability(a) ?? 1),
          );
        const claimed = claimRows(
          ranked,
          SPOTTED_PER_SOURCE[source],
          taken,
          (s, reason) => dropped?.set(s.id, reason),
          (s, sourceRows) =>
            s.points >= (s.security ? SECURITY_MIN_POINTS : SPOTTED_MIN_POINTS)[source] &&
            (s.security !== undefined ||
              (s.comments >= SPOTTED_MIN_COMMENTS[source] &&
                (rows.filter((r) => !r.security).length + sourceRows < SPOTTED_ROWS_BEFORE_DESCRIPTION_RULE ||
                  Boolean(s.description?.trim() || s.opening?.trim())))),
        );
        rows.push(...claimed);
      }
      return rows.map((s) => ({ ...s, page }));
    }),
  );
}

/**
 * The Overview's "Also talked about" stories per source, sources in this order; a flagged story is not
 * counted. None from Dev.to: 50 of its 58 from 2026-10-28 to 12-27 were on no page's subject ("Free Coffee
 * for Anyone Who Doesn't Ask"), 11 by one serial author.
 */
export const TALKED_ABOUT_PER_SOURCE: Record<StorySource, number> = { hn: 3, lobsters: 1, devto: 0 };
/**
 * Points a story routed to no page needs for the Overview, per source: 32 of 45 judged stories were
 * `other` on 2026-10-26, so only the much-discussed ones (an AI-found PHP RCE at 452 points) make it.
 */
export const TALKED_ABOUT_MIN_POINTS: Record<StorySource, number> = { hn: 50, lobsters: 10, devto: 20 };
/**
 * The Overview's policy list per source, apart from `other`: on 2026-10-28 three `other` essays
 * (605, 542, 402 points) took HN's slots from Claude's illegally obtained books (323) and police AI (279).
 */
// A flagged story is not counted (`claimRows`).
export const POLICY_TALK_PER_SOURCE: Record<StorySource, number> = { hn: 2, lobsters: 1, devto: 1 };
/** Points a policy story needs for the Overview, per source: the same bar as `other`. */
export const POLICY_TALK_MIN_POINTS = TALKED_ABOUT_MIN_POINTS;
const POLICY_TOPIC = "policy";
/** The topic off the reader's page subjects: Also talked about, never Most discussed. */
const OTHER_TOPIC = "other";

/** An Overview "Also talked about" row: a story with the topic Jev routed it to. */
export type TalkedAboutRow = Pick<
  Story,
  "id" | "source" | "title" | "url" | "discussionUrl" | "points" | "comments" | "security" | "also"
> & {
  topic: string;
};

/**
 * The Overview's lists of stories routed to a topic with no page (the maintainer's choices of
 * 2026-10-26 and 10-28): `policy` first, per source the top POLICY_TALK_PER_SOURCE by points with
 * at least POLICY_TALK_MIN_POINTS, then the rest (`other`, "Also talked about"), per source the top
 * TALKED_ABOUT_PER_SOURCE with at least TALKED_ABOUT_MIN_POINTS; at most SPOTTED_MAX_AGE_DAYS old,
 * no contest entry, each link once and none a Spotted row took (`taken`, `linkKey`s). No topic
 * probability floor: a story split between policy and other goes by its leading topic. A story on a
 * page's topic but under SPOTTED_MIN_TOPIC_PROBABILITY (`probabilityOf`) joins the `other` list,
 * keeping its routed topic in the row: on 2026-11-01 a 315-point story split between research, other and models
 * landed nowhere. A story flagged as a security event skips the per-source cap and does not count
 * toward it; it still needs the points minimum.
 */
export function selectTalkedAbout(
  stories: Story[],
  topicOf: (story: Story) => string | undefined,
  pageOf: (story: Story) => SpottedPage | null,
  dateStr: string,
  taken: Set<string>,
  probabilityOf: (story: Story) => number | undefined = () => undefined,
): TalkedAboutRow[] {
  const oldest = daysBefore(dateStr, SPOTTED_MAX_AGE_DAYS);
  const claimed = new Set(taken);
  const underBar = (s: Story) => {
    const p = probabilityOf(s);
    return pageOf(s) !== null && p !== undefined && p < SPOTTED_MIN_TOPIC_PROBABILITY;
  };
  const offPage = (s: Story) => pageOf(s) === null || underBar(s);
  const lanes = [
    { isPolicy: true, perSource: POLICY_TALK_PER_SOURCE, minPoints: POLICY_TALK_MIN_POINTS },
    { isPolicy: false, perSource: TALKED_ABOUT_PER_SOURCE, minPoints: TALKED_ABOUT_MIN_POINTS },
  ];
  return lanes
    .flatMap(({ isPolicy, perSource, minPoints }) =>
      (Object.keys(perSource) as StorySource[]).flatMap((source) =>
        claimRows(
          stories
            .filter(
              (s) =>
                s.source === source &&
                topicOf(s) !== undefined &&
                (topicOf(s) === POLICY_TOPIC) === isPolicy &&
                offPage(s) &&
                s.points >= minPoints[source] &&
                s.published.slice(0, 10) >= oldest &&
                !isContestEntry(s),
            )
            .sort((a, b) => b.points - a.points),
          perSource[source],
          claimed,
        ),
      ),
    )
    .map((s) => ({
      id: s.id,
      source: s.source,
      title: s.title,
      url: s.url,
      discussionUrl: s.discussionUrl,
      points: s.points,
      comments: s.comments,
      ...(s.security ? { security: s.security } : {}),
      topic: topicOf(s)!,
    }));
}

/** One of the week's biggest stories as the morning edition's editor sees it: a title, nothing it says. */
export interface WeekStory {
  title: string;
  url: string;
  /** The day it was posted, UTC (`postedOn`). */
  date: string;
  /** Its Spotted topic; absent when it was never routed, as a dropped repeat is not. */
  topic?: string;
}

const WEEK_TALK_DAYS = 7;
/** The two weeks to 2026-12-27 had 40 to 60 stories over it; a quiet week's leading story is no theme. */
export const WEEK_TALK_MIN_POINTS = 300;
const WEEK_TALK_MAX = 20;

/** The UTC day a story was posted, or the day the digest first saw it for an entry without a readable time. */
function postedOn(e: LoggedStory): string {
  const at = Date.parse(e.published ?? "");
  return Number.isNaN(at) ? e.firstSeen : toUtcDateStr(new Date(at));
}

/**
 * The most voted stories posted in the week before `dateStr`, highest first, shown on a page or not: 40 of
 * the 100 most voted stories of 2026-12-14 to 12-27 were on one theme that no single day showed.
 * Without those routed to `other` and those in `exclude` (unconfirmed security claims).
 */
export function weekTalk(
  log: SpottedLog,
  dateStr: string,
  topicOf: (id: string) => string | undefined,
  exclude: ReadonlySet<string>,
): WeekStory[] {
  const since = daysBefore(dateStr, WEEK_TALK_DAYS);
  return Object.entries(log.items)
    .filter(
      ([id, e]) =>
        postedOn(e) >= since &&
        e.firstSeen < dateStr &&
        e.points >= WEEK_TALK_MIN_POINTS &&
        topicOf(id) !== OTHER_TOPIC &&
        !exclude.has(id),
    )
    .sort(([, a], [, b]) => b.points - a.points)
    .slice(0, WEEK_TALK_MAX)
    .map(([id, e]) => {
      const topic = topicOf(id);
      return { title: e.title, url: e.url, date: postedOn(e), ...(topic ? { topic } : {}) };
    });
}

/** Trends' Most discussed per source, sources in this order. */
export const MOST_DISCUSSED_PER_SOURCE: Record<StorySource, number> = { hn: 5, lobsters: 3, devto: 3 };
/** Comments a Most discussed row needs, per source: a 0-comment Lobste.rs row stood among 500-comment threads (2026-10-26). */
export const MOST_DISCUSSED_MIN_COMMENTS: Record<StorySource, number> = { hn: 20, lobsters: 3, devto: 5 };

/**
 * Trends' Most discussed: the logged stories first seen from `since`
 * (`weekSince`) to the day before the run (the run's own stories enter the log
 * after the page is built, so each day counts in one week), per source the top MOST_DISCUSSED_PER_SOURCE
 * by comments, each with at least MOST_DISCUSSED_MIN_COMMENTS and SPOTTED_MIN_POINTS (three of the five
 * rows of 2026-12-21 were Dev.to posts with 15 to 20 reactions), routed to a topic other than `other`
 * (`topicOf`: its saved Spotted verdict; a story without one is left out) and no same-event repeat
 * (`repeat` in the log). A story a page showed on an earlier day (`shown`: a same-day
 * re-run shows today's rows again) or a daily page shows today (`showing`: the
 * run's project news and Spotted rows) is left out, by id or link; each link
 * once, in the first source whose rows take it. Unnumbered: main() numbers
 * them after the Spotted rows, for the one story summaries call.
 */
export function mostDiscussed(
  log: SpottedLog,
  dateStr: string,
  showing: Pick<Story, "id" | "url">[],
  topicOf: (id: string) => string | undefined,
  since = daysBefore(dateStr, 7),
): Omit<StoryRow, "n">[] {
  const showingIds = new Set(showing.map((s) => s.id));
  const taken = new Set([
    ...showing.map((s) => linkKey(s.url)),
    ...Object.values(log.items)
      .filter((e) => isEarlier(e.shown, dateStr))
      .map((e) => linkKey(e.url)),
  ]);
  const week = Object.entries(log.items)
    .filter(
      ([id, e]) =>
        e.firstSeen >= since &&
        e.firstSeen < dateStr &&
        !isEarlier(e.shown, dateStr) &&
        !showingIds.has(id) &&
        e.comments >= MOST_DISCUSSED_MIN_COMMENTS[e.source] &&
        e.points >= SPOTTED_MIN_POINTS[e.source] &&
        !e.repeat &&
        topicOf(id) !== undefined &&
        topicOf(id) !== OTHER_TOPIC,
    )
    .map(([id, e]) => ({ id, ...e }));
  return (Object.keys(MOST_DISCUSSED_PER_SOURCE) as StorySource[]).flatMap((source) =>
    claimRows(
      week.filter((e) => e.source === source).sort((a, b) => b.comments - a.comments),
      MOST_DISCUSSED_PER_SOURCE[source],
      taken,
    ).map((e) => ({
      id: e.id,
      source: e.source,
      title: e.title,
      url: e.url,
      discussionUrl: e.discussionUrl,
      points: e.points,
      comments: e.comments,
      // Logged before descriptions were cleaned at fetch.
      ...describedBy(e.description),
    })),
  );
}
