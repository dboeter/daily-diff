/**
 * Same-event repeats over every kind of line (`.scratch/same-event-all/spec.md`): one Jev call per
 * line and a second for a likely repeat, through `judgeItems`, cached in
 * `digests/same-event-verdicts.json`. A line is compared with
 * the lines that show above it today and on earlier days, at most SAME_EVENT_MAX_EARLIER of them,
 * those sharing the most distinctive words with it (`mostSimilar`); a line sharing none is not asked.
 * Four steps. After the fetch, the Tracked lines (releases, hot issues, lab posts, vendor notes,
 * Data & AI Policy items, New on OpenRouter rows), primary sources first, against each other and the lines
 * of the last two published days (`dropLineRepeats`). Before news matching, a fresh story against
 * the stories a page showed within SPOTTED_MAX_AGE_DAYS and the other lines of the last two
 * published days (`dropShownRepeats`). After news matching, per pool, a news story against today's
 * Tracked lines and the higher-ranked news (`dropSameDayNewsRepeats`). After selection, a Spotted or
 * talked-about row against all of those and the rows above it, its slot refilled
 * (`dropSameDayRepeats`). Comparing only with lines that show means a drop never loses an event.
 * On 2026-11-01 three outlets' stories on Claude blocking game reverse-engineering took three
 * Spotted rows; on 2026-12-06 two hot issues reported one bug. Saved verdicts always apply; a line
 * without one is kept. Jev also names the line a repeat repeats (`repeated_item`): a line shown today
 * links the dropped one ("also on Hacker News"), and a repeat that names no line is kept unless its
 * verdict is pinned. A second call, on the two alone (`adds`), has the last word: a line with news of
 * its own is kept.
 */

import { createHash } from "node:crypto";
import path from "node:path";
import { daysBefore } from "../core/date.ts";
import {
  judgeItems,
  loadItemsFile,
  saveItemsFile,
  type AskJev,
  type ChoiceAnswer,
  type VerdictCache,
} from "../core/jev.ts";
import {
  KIND_LABEL,
  KIND_RANK,
  LINE_TEXT_CHARS,
  mostSimilar,
  prefilterText,
  SAME_EVENT_MAX_EARLIER,
  type Line,
  type LineKind,
  type SameItem,
} from "../core/lines.ts";
import {
  isUserPost,
  linkKey,
  siteOf,
  SPOTTED_MAX_AGE_DAYS,
  SPOTTED_PER_SOURCE,
  recentIn,
  type SpottedLog,
  type Story,
  type StorySource,
} from "./pool.ts";

const SAME_EVENT_QUESTION = {
  type: "choice",
  instructions:
    "Does the item described by `title` (and `description` when present), a `kind` linked from `site`, " +
    "report the same event as one of the items in `earlier` (each a title, its site, its kind and whether it is from the same day)?",
  criteria: {
    new_event: {
      what: "No item in `earlier` reports the same event",
      examples: [
        "a different announcement by the same company",
        "an item on the same topic about another event",
        "another release of the same project",
        "a story on what a model, release or product does wrong, refuses, breaks or costs, when `earlier` only announces or lists that model, release or product",
        "a reaction to a company or its model, when `earlier` holds only that company's own announcements or a tool that uses the model",
      ],
    },
    same_event_no_development: {
      what: "An item in `earlier` reports the same event, and this one adds no later development—including another outlet's coverage of the same announcement that mentions extra details from that same decision or release",
      examples: [
        "another outlet's article on the same announcement",
        "a news article covering the same fine, ruling or announcement as an official notice, even if its summary mentions another detail of that same decision",
        "a community story that only links or announces a release, model or post an earlier item already shows",
        "the same release, note or policy item listed again in other words",
        "a second issue reporting the same bug",
        "a how-to, audit checklist or commentary on an incident already reported",
      ],
    },
    same_event_new_development: {
      what:
        "An item in `earlier` reports the same event, and this one reports a subsequent development or later update—" +
        "not simply extra details or another angle in coverage of the same announcement, nor advice, a guide or a checklist prompted by it",
      examples: [
        "a fix, reversal, appeal or official response that followed",
        "new findings on an incident's cause or scale",
        "a feature that became generally available after a note announced it was coming",
        "a bill or procedure advancing to a later legislative stage",
      ],
    },
  },
};

type SameEvent = keyof typeof SAME_EVENT_QUESTION.criteria;

/** The `repeated_item` option for "none of them", and the one for the list's nth line. */
const NO_ITEM = "none";
const itemOption = (i: number): string => `item_${i + 1}`;

/**
 * Which earlier line the item repeats, an option per line. Asked beside `same_event`, which answers for the
 * whole list: until December 2026 the line was guessed by shared words, so on 12-24 "Claude 5.6 kills
 * guaranteed JSON outputs" was dropped for, and linked from, a Databricks note on unwrapping Cribl logs.
 */
const repeatedItemQuestion = (earlier: Earlier[]) => ({
  type: "choice",
  instructions:
    "Which item in `earlier` reports the same event as the item described by `title` (and `description` when present): " +
    "the same announcement, release, post, decision, incident or bug? The same company, product or topic is not enough.",
  criteria: {
    ...Object.fromEntries(
      earlier.map((e, i) => [
        itemOption(i),
        { title: e.title, site: siteOf(e.url), kind: KIND_LABEL[e.kind] },
      ]),
    ),
    [NO_ITEM]:
      "None of them: the item reports another event, or something none of them says about a model, release or company they mention",
  },
});

export interface SameEventAnswers {
  same_event: ChoiceAnswer;
  /** Absent from an entry written by hand. */
  repeated_item?: ChoiceAnswer;
}

/**
 * Asked about a likely repeat and the line it names, the two alone. Over a whole list Jev takes one company
 * or one mood for one event: with the first two questions only, "Claude 5.6 kills guaranteed JSON outputs"
 * (2026-12-24) still went for "Tell HN: Claude is stopping my everything", at 0.74.
 */
const ADDS_QUESTION = {
  type: "choice",
  instructions: "What does `item` bring to a reader who has already read `earlier`?",
  criteria: {
    same_report:
      "The news `earlier` tells: the same announcement, release, decision, incident, finding or bug, told again by " +
      "another outlet, by its maker or by another user, or linked, listed, documented, discussed or explained",
    own_story:
      "Its own news or its own point: a different fact, failure, complaint, test result, demand or argument, also " +
      "when it is about the same company, model or policy, or reacts to what `earlier` announces",
  },
};

export interface PairAnswers {
  adds: ChoiceAnswer;
}

/**
 * The likelier answer decides, without a minimum: of December 2026's pairs, no line with news of its own
 * got over 0.39 on `same_report`, and nine of the eleven repeats got 0.52 or more; the other two stay.
 * Throws on an unexpected shape, so the call counts as failed.
 */
function pairDecision(answers: PairAnswers): { repeat: boolean } {
  const choice = answers?.adds?.choice;
  if (typeof choice !== "string" || !Object.hasOwn(ADDS_QUESTION.criteria, choice)) {
    throw new Error(`Unexpected Jev answers: ${JSON.stringify(answers)}`);
  }
  return { repeat: choice === ("same_report" satisfies keyof typeof ADDS_QUESTION.criteria) };
}

/** Whether a line is a repeat, and of which line of its list, when the answers name one. */
export interface RepeatDecision {
  repeat: boolean;
  of?: Earlier;
}

/**
 * Under this confidence `same_event` is a guess, and the line is kept: a repeat shown twice costs a row, a
 * dropped event is lost. Of December 2026's ten drops under it, read against the lines they were compared
 * to, eight were wrong and one was right; the tenth could go either way.
 */
const MIN_CONFIDENCE = 0.3;
/** Over this probability that no earlier line is on the event, `same_event`'s "same" is not believed. */
const MAX_NO_ITEM = 0.5;

/**
 * The earlier line `repeated_item` names: the likeliest one, since two lines on one event share the
 * probability. Undefined when it is none of them, or a place past the end of the list, as a pinned
 * answer's may be after the list changed.
 */
function namedItem(answer: ChoiceAnswer, earlier: Earlier[]): Earlier | undefined {
  // An entry written by hand may have the choice alone.
  const probability = (option: string): number =>
    answer.probabilities?.[option] ?? (answer.choice === option ? 1 : 0);
  if (probability(NO_ITEM) > MAX_NO_ITEM) return undefined;
  return earlier
    .map((line, i) => ({ line, p: probability(itemOption(i)) }))
    .filter(({ p }) => p > 0)
    .sort((a, b) => b.p - a.p)[0]?.line;
}

/**
 * The decision on one line's answers; a pinned verdict applies as it was written. Throws on an
 * unexpected shape, so the call counts as failed.
 */
export function repeatDecision(
  answers: SameEventAnswers,
  earlier: Earlier[],
  isPinned = false,
): RepeatDecision {
  const choice = answers?.same_event?.choice;
  if (typeof choice !== "string" || !Object.hasOwn(SAME_EVENT_QUESTION.criteria, choice)) {
    throw new Error(`Unexpected Jev answers: ${JSON.stringify(answers)}`);
  }
  if (choice !== ("same_event_no_development" satisfies SameEvent)) return { repeat: false };
  const of = answers.repeated_item && namedItem(answers.repeated_item, earlier);
  if (of && (isPinned || answers.same_event.confidence >= MIN_CONFIDENCE)) return { repeat: true, of };
  return { repeat: isPinned };
}

/**
 * Today's ranking for "higher-ranked": sources in SPOTTED_PER_SOURCE order, then points, then id.
 * Points are not comparable across sources, so an HN story outranks every Lobste.rs and Dev.to one.
 * `isRecent` puts a source's stories from the day's window first, as `selectSpotted` ranks its rows.
 */
export function rankFresh(stories: Story[], isRecent: (s: Story) => boolean = () => false): Story[] {
  const order = Object.keys(SPOTTED_PER_SOURCE) as StorySource[];
  return [...stories].sort(
    (a, b) =>
      order.indexOf(a.source) - order.indexOf(b.source) ||
      Number(isRecent(b)) - Number(isRecent(a)) ||
      b.points - a.points ||
      a.id.localeCompare(b.id),
  );
}

/** A line as a step compares it: today's (`day` absent) or an earlier day's. */
export interface Earlier {
  id: string;
  kind: LineKind;
  title: string;
  url: string;
  /** For the prefilter and the pair question: of a list, Jev reads each line's title, site, kind and whether it is from the same day. */
  description?: string;
  /** UTC date it showed; absent for a line of today. */
  day?: string;
}

/** A line Jev is asked about. */
type Judged = Pick<Earlier, "id" | "kind" | "title" | "url" | "description">;

export const storyLine = (
  s: Pick<Story, "id" | "title" | "url" | "description">,
  kind: LineKind = "spotted_story",
): Earlier => ({
  id: s.id,
  kind,
  title: s.title,
  url: s.url,
  ...(s.description ? { description: s.description } : {}),
});

/** What Jev reads of an earlier line. */
const sent = (e: Earlier) => ({
  title: e.title,
  site: siteOf(e.url),
  kind: KIND_LABEL[e.kind],
  same_day: e.day === undefined,
});

/** What Jev reads of the two lines of a pair. */
const sentInPair = (l: Judged) => ({
  title: l.title,
  ...(l.description ? { description: l.description.slice(0, LINE_TEXT_CHARS) } : {}),
  site: siteOf(l.url),
  kind: KIND_LABEL[l.kind],
});

/** Community stories: two sharing a link are copies, which the selection shows once. */
const STORY_KINDS: ReadonlySet<LineKind> = new Set(["project_news", "spotted_story", "talked_about"]);

const areCopies = (a: Pick<Earlier, "kind">, b: Pick<Earlier, "kind">): boolean =>
  STORY_KINDS.has(a.kind) && STORY_KINDS.has(b.kind);

/**
 * A line of another kind linking what `item` links: the same item, whatever its title (an HN story
 * on a release or a lab post, a feed post a story took as news). Notes of one kind may share a link
 * (every BigQuery note of a day has one): they are compared by Jev like any other line.
 */
const isSameLink = (item: Pick<Earlier, "kind" | "url">, e: Pick<Earlier, "kind" | "url">): boolean =>
  e.kind !== item.kind && !areCopies(item, e) && linkKey(e.url) === linkKey(item.url);

/**
 * `item`'s `earlier` list: the candidates that are no copy of it (its id, or a story on its link),
 * trimmed to the SAME_EVENT_MAX_EARLIER most similar (`mostSimilar`, rarity over `corpus`), most
 * similar first; a line of another kind on its link (`isSameLink`) heads it, and makes it a repeat
 * unasked. Only another listing has an OpenRouter listing in its list, which gives a price and no news:
 * of the eight stories of December 2026 that Jev took for one, seven were the maker's own page and one a review.
 */
function earlierFor(item: Judged, candidates: Earlier[], corpus: string[]): Earlier[] {
  const own = linkKey(item.url);
  const linked = candidates.find((e) => e.id !== item.id && isSameLink(item, e));
  const others = candidates.filter(
    (e) =>
      e.id !== item.id &&
      e !== linked &&
      !(areCopies(item, e) && linkKey(e.url) === own) &&
      (e.kind !== "openrouter_model" || item.kind === "openrouter_model"),
  );
  const similar = mostSimilar(prefilterText(item), others, prefilterText, corpus).map((c) => c.item);
  return linked ? [linked, ...similar].slice(0, SAME_EVENT_MAX_EARLIER) : similar;
}

/** The prefilter's corpus: every line of the step, once. */
const corpusOf = (lines: Pick<Earlier, "id" | "title" | "description">[]): string[] => [
  ...new Map(lines.map((l) => [l.id, prefilterText(l)])).values(),
];

/** What Jev is sent about a line and its `earlier` list. */
const listRequest = (line: Judged, earlier: Earlier[]) => ({
  state: {
    title: line.title,
    ...(line.description ? { description: line.description } : {}),
    site: siteOf(line.url),
    kind: KIND_LABEL[line.kind],
    earlier: earlier.map(sent),
  },
  questions: { same_event: SAME_EVENT_QUESTION, repeated_item: repeatedItemQuestion(earlier) },
});

/** What Jev is sent about a likely repeat and the line it names. */
const pairRequest = (line: Judged, of: Earlier) => ({
  state: { item: sentInPair(line), earlier: sentInPair(of) },
  questions: { adds: ADDS_QUESTION },
});

/** Hex digits of the hash kept: enough to tell one line's lists apart, short in the cache file. */
const FINGERPRINT_HASH_CHARS = 8;

const hashOf = (request: object): string =>
  createHash("sha1").update(JSON.stringify(request)).digest("hex").slice(0, FINGERPRINT_HASH_CHARS);

/**
 * A hash of all that Jev is sent, which holds no date: a verdict is reused on a later day while that is
 * unchanged, and asked again when the line's text changes (an AI Policy item keeps its id across
 * stages), a re-run's ranking or shown lines changed its list, or the questions are worded otherwise.
 */
export const sameEventFingerprint = (line: Judged, earlier: Earlier[]): string =>
  hashOf(listRequest(line, earlier));

/** One file for both questions: a line's answers on its list, and on its pair under PAIR_KEY. */
export type SameEventVerdicts = VerdictCache<SameEventAnswers | PairAnswers>;

export const SAME_EVENT_VERDICTS_FILE = path.join("digests", "same-event-verdicts.json");
/** Like the other verdict caches: a line is long out of every pool after 30 days unseen. */
const SAME_EVENT_UNSEEN_DAYS = 30;
/**
 * The same-day step's verdicts are saved under `<id>#same-day`: a story is judged in both steps against
 * different lists, and one key would make each step overwrite the other's verdict and a re-run ask twice.
 */
const SAME_DAY_KEY = "#same-day";
/** The banner step's verdicts: its lists hold banner stories only, so its own key, like `#same-day`. */
const BANNER_KEY = "#banner";
/** Added to a verdict's key for the answer on the line and the one it names. */
const PAIR_KEY = "#pair";

/** Missing file → empty cache. Unreadable or malformed → null: every line is asked and nothing is saved. */
export function loadSameEventVerdicts(file = SAME_EVENT_VERDICTS_FILE): SameEventVerdicts | null {
  return loadItemsFile(file, "same-event");
}

/** Write the cache, one item per line. */
export function saveSameEventVerdicts(cache: SameEventVerdicts, file = SAME_EVENT_VERDICTS_FILE): void {
  saveItemsFile(cache, file);
}

interface JudgeOpts {
  apiKey?: string;
  cache: SameEventVerdicts | null;
  dateStr: string;
  ask?: AskJev;
}

/** Asks the pair question about likely repeats (`id`: the key of the list's verdict) and the lines they name. */
async function judgePairs(likely: { id: string; line: Judged; of: Earlier }[], opts: JudgeOpts) {
  const pairs = likely.map(({ id, line, of }) => ({
    id: `${id}${PAIR_KEY}`,
    title: line.title,
    request: pairRequest(line, of),
  }));
  const judgment = await judgeItems(pairs, {
    ...opts,
    cache: opts.cache as VerdictCache<PairAnswers> | null,
    tag: "same-event pair",
    request: (pair) => pair.request,
    decide: (a: PairAnswers) => pairDecision(a),
    fingerprint: (pair) => hashOf(pair.request),
    unseenDays: SAME_EVENT_UNSEEN_DAYS,
  });
  return {
    rankedBy: judgment.rankedBy,
    nextCache: judgment.nextCache as SameEventVerdicts | null,
    isSameReport: (id: string): boolean => judgment.verdicts.get(`${id}${PAIR_KEY}`)?.repeat === true,
    traceFields(id: string): Record<string, unknown> {
      const pair = pairs.find((p) => p.id === `${id}${PAIR_KEY}`);
      return pair ? { adds: judgment.traceFields(pair)["adds"] } : {};
    },
  };
}

/**
 * Judge each line against its `earlier` list, then a likely repeat against the line it names (not in the
 * banner step, `dropBannerRepeats`). Saved verdicts apply whatever the key or Jev's health (`judgeItems`
 * keeps them in `verdicts`); a line without a verdict is no repeat.
 */
async function judgeAgainst(asked: { line: Judged; earlier: Earlier[] }[], opts: JudgeOpts, key = "") {
  // A line whose list opens with a line of another kind on its link (`earlierFor`) is the same item.
  const linked = new Map(
    asked.flatMap(({ line, earlier: [first] }) =>
      first && isSameLink(line, first) ? [[line.id, first] as const] : [],
    ),
  );
  const keyed = asked
    .filter((a) => !linked.has(a.line.id))
    .map(({ line, earlier }) => ({ ...line, id: `${line.id}${key}`, lineId: line.id, earlier }));
  const isPinned = (verdictId: string): boolean => opts.cache?.items[verdictId]?.pinned === true;
  const judgment = await judgeItems(keyed, {
    ...opts,
    cache: opts.cache as VerdictCache<SameEventAnswers> | null,
    tag: "same-event",
    request: (line) => listRequest(line, line.earlier),
    decide: (a: SameEventAnswers, line) => repeatDecision(a, line.earlier, isPinned(line.id)),
    fingerprint: (line) => sameEventFingerprint(line, line.earlier),
    unseenDays: SAME_EVENT_UNSEEN_DAYS,
  });
  const isPairAsked = (line: { id: string }): boolean => key !== BANNER_KEY && !isPinned(line.id);
  const likely = keyed.flatMap((line) => {
    const of = judgment.verdicts.get(line.id)?.of;
    return of && isPairAsked(line) ? [{ id: line.id, line, of }] : [];
  });
  const pairs = await judgePairs(likely, {
    ...opts,
    cache: judgment.nextCache as SameEventVerdicts | null,
  });
  const fallback = `(fallback: ${opts.apiKey ? "too many Jev failures" : "no TYPESAFE_API_KEY"})`;
  if (judgment.rankedBy !== "jev") {
    console.log(`  [same-event] Saved verdicts only ${fallback}`);
  } else if (pairs.rankedBy !== "jev") {
    console.log(`  [same-event] Likely repeats without a saved second answer stay ${fallback}`);
  }
  /** The line of its list each repeat repeats; undefined for a pinned verdict that names no line. */
  const repeats = new Map<string, Earlier | undefined>(linked);
  for (const line of keyed) {
    const verdict = judgment.verdicts.get(line.id);
    if (!verdict?.repeat) continue;
    if (isPairAsked(line) && !pairs.isSameReport(line.id)) continue;
    // A pinned verdict outlives the list its answer names a place in.
    const sameList =
      !isPinned(line.id) ||
      opts.cache?.items[line.id]?.fingerprint === sameEventFingerprint(line, line.earlier);
    repeats.set(line.lineId, sameList ? verdict.of : undefined);
  }
  return {
    isRepeat: (l: { id: string }) => repeats.has(l.id),
    matches: new Map([...repeats].flatMap(([id, of]) => (of ? [[id, of] as const] : []))),
    traceFields(l: Judged): Record<string, unknown> {
      if (linked.has(l.id)) return { same_link: true, decided: null };
      const id = `${l.id}${key}`;
      return { ...judgment.traceFields({ ...l, id, lineId: l.id, earlier: [] }), ...pairs.traceFields(id) };
    },
    nextCache: pairs.nextCache,
  };
}

/**
 * Each repeat's line on today's pages: the one it names, or the one that line repeats when it was
 * dropped too. An earlier day's line is a stop, not a step: a policy item has the same id in today's list.
 * A chain has at most one step per repeat: a step that gives one line twice can make two lines name each
 * other, and without the bound the day would have no digest.
 */
function shownToday(
  matches: ReadonlyMap<string, Earlier>,
  repeats: ReadonlySet<string>,
): Map<string, Earlier> {
  const isDropped = (line: Earlier): boolean => line.day === undefined && repeats.has(line.id);
  const today = new Map<string, Earlier>();
  for (const [id, first] of matches) {
    let line: Earlier | undefined = first;
    for (let steps = 0; steps < repeats.size && line && isDropped(line); steps++) line = matches.get(line.id);
    if (line && line.day === undefined && !isDropped(line)) today.set(id, line);
  }
  return today;
}

export interface SameEventCheck {
  repeats: Story[];
  /** A repeat's line shown today, which keeps it: its "also on" link goes there. */
  of: Map<string, Earlier>;
  /** The line each repeat names, an earlier day's too: for the trace. */
  matches: Map<string, Earlier>;
  /** A judged story's answers and `decided`, for the Spotted trace. */
  traceFields(story: Story): Record<string, unknown>;
  /** The cache to save, null when the file was malformed. */
  nextCache: SameEventVerdicts | null;
}

/**
 * Before news matching: each fresh story against the stories a page showed on an earlier day within
 * SPOTTED_MAX_AGE_DAYS (a follow-up is still returned days later) and `earlierLines`, the other
 * lines of the last two published days (`earlierDayLines`). Not today's: a same-day re-run shows
 * them again. A story with nothing similar to compare is not asked. Only another post is a repeat of one of
 * `claims`, the security claims only one person made: the report that confirms one is news, and lost as a
 * repeat its alert would never show.
 */
export async function dropShownRepeats(
  fresh: Story[],
  opts: JudgeOpts & { log: SpottedLog; earlierLines?: Earlier[]; claims?: ReadonlySet<string> },
): Promise<SameEventCheck & { kept: Story[] }> {
  const from = daysBefore(opts.dateStr, SPOTTED_MAX_AGE_DAYS);
  const shown = Object.entries(opts.log.items)
    .flatMap(([id, e]): Earlier[] =>
      e.shown && e.shown !== opts.dateStr && e.shown >= from
        ? [
            {
              id,
              kind: "spotted_story",
              title: e.title,
              url: e.url,
              ...(e.description ? { description: e.description } : {}),
              day: e.shown,
            },
          ]
        : [],
    )
    .sort((a, b) => b.day!.localeCompare(a.day!) || a.title.localeCompare(b.title));
  // A story both lists hold is the log's: it reaches back further.
  const ids = new Set(shown.map((e) => e.id));
  const candidates = [...shown, ...(opts.earlierLines ?? []).filter((l) => !ids.has(l.id))];
  const settled = candidates.filter((l) => !opts.claims?.has(l.id));
  const posts = new Set(fresh.filter((s) => isUserPost(s.url)).map((s) => s.id));
  const lines = fresh.map((s) => storyLine(s));
  const corpus = corpusOf([...lines, ...candidates]);
  const asked = lines
    .map((line) => ({
      line,
      earlier: earlierFor(line, posts.has(line.id) ? candidates : settled, corpus),
    }))
    .filter((a) => a.earlier.length > 0);
  const judged = await judgeAgainst(asked, opts);
  const repeatIds = new Set(asked.map((a) => a.line.id).filter((id) => judged.isRepeat({ id })));
  const repeats = fresh.filter((s) => repeatIds.has(s.id));
  console.log(
    `  [same-event] Dropped ${repeats.length} of ${fresh.length} fresh stories as repeats of earlier days`,
  );
  return {
    kept: fresh.filter((s) => !repeatIds.has(s.id)),
    repeats,
    of: new Map(),
    matches: judged.matches,
    traceFields: (s) => judged.traceFields(storyLine(s)),
    nextCache: judged.nextCache,
  };
}

/**
 * The security banner's stories (`bannerStories`, one per link), ranked (`rankFresh`), each against
 * every one above it: a story on the same event as a higher one, with no new development, is no line of its own. The
 * three prompt-leak stories of 2026-11-22 were one event. A fix or postmortem is a new development, so
 * a line. Today's Spotted and News rows are left out: the banner shows a story they show too. The pair
 * question is not asked: each story on a leak has facts of its own, and a dropped one keeps its row.
 */
export async function dropBannerRepeats(
  stories: Story[],
  opts: JudgeOpts,
): Promise<SameEventCheck & { kept: Story[] }> {
  const ranked = rankFresh(stories, recentIn(opts.dateStr));
  const lines = ranked.map((s) => storyLine(s));
  // No prefilter: a few banner stories a day, and the prompt-leak titles of 11-22 share no word.
  const asked = lines.slice(1).map((line, i) => ({ line, earlier: lines.slice(0, i + 1) }));
  const judged = await judgeAgainst(asked, opts, BANNER_KEY);
  const kept = ranked.filter((s) => !judged.isRepeat(s));
  if (kept.length < ranked.length) {
    console.log(`  [same-event] ${ranked.length} banner stories are ${kept.length} events`);
  }
  const earlierOf = new Map(asked.map((a) => [a.line.id, a.earlier]));
  return {
    kept,
    repeats: ranked.filter((s) => judged.isRepeat(s)),
    of: new Map(),
    matches: judged.matches,
    traceFields: (s) => ({
      earlier: (earlierOf.get(s.id) ?? []).map((e) => `${e.title} (${e.kind}, ${opts.dateStr})`),
      ...judged.traceFields(storyLine(s)),
    }),
    nextCache: judged.nextCache,
  };
}

/** A community feed post matched as project news (`CommunityPost`): its id is `post:<linkKey>`. */
export type NewsPost = Pick<Earlier, "id" | "title" | "url"> & { description?: string };

/**
 * Today's project news of one pool (`pool`: the agents or the data projects, which claim links
 * apart on purpose): a story, or a feed post (`posts`, ranked after the stories, as the News lists
 * them), repeating the event of one of `above` (today's Tracked lines, which stay) or of a
 * higher-ranked news item (`rankFresh`) is removed, so two outlets on one event are one news
 * bullet. Nothing refills a news slot. On 2026-12-03 Polars' "Introducing Polars CLI" post was
 * News next to the polars-cli 0.10.0 release. A story of `above` that is in this pool too stays: it has
 * its place there, and asked again it could go for a story that goes for it.
 */
export async function dropSameDayNewsRepeats(
  news: Story[],
  pool: string,
  /** `earlierLines`: the last two published days' lines, for the posts (the stories met them in `dropShownRepeats`). */
  opts: JudgeOpts & { above?: Earlier[]; posts?: NewsPost[]; earlierLines?: Earlier[] },
): Promise<{
  repeats: Story[];
  /** The ids of the `posts` removed. */
  postRepeats: string[];
  of: Map<string, Earlier>;
  matches: Map<string, Earlier>;
  nextCache: SameEventVerdicts | null;
}> {
  const above = opts.above ?? [];
  const aboveIds = new Set(above.map((l) => l.id));
  const order = [
    ...rankFresh(news).map((s) => storyLine(s, "project_news")),
    // A post keeps its own kind: a story on its link is the same item, not a copy of another story.
    ...(opts.posts ?? []).map((p): Earlier => ({ ...p, kind: "feed_post" })),
  ].filter((l) => !aboveIds.has(l.id));
  const earlierLines = opts.earlierLines ?? [];
  const postIds = new Set((opts.posts ?? []).map((p) => p.id));
  const corpus = corpusOf([...above, ...order, ...(postIds.size ? earlierLines : [])]);
  const asked = order
    .map((line, i) => {
      const today = [...above, ...order.slice(0, i)];
      return {
        line,
        earlier: earlierFor(line, postIds.has(line.id) ? [...today, ...earlierLines] : today, corpus),
      };
    })
    .filter((a) => a.earlier.length > 0);
  if (!asked.length)
    return { repeats: [], postRepeats: [], of: new Map(), matches: new Map(), nextCache: opts.cache };
  const judged = await judgeAgainst(asked, opts, `#news-${pool}`);
  const repeated = asked.filter((a) => judged.isRepeat(a.line));
  const ids = new Set(repeated.map((a) => a.line.id));
  const repeats = news.filter((s) => ids.has(s.id));
  const postRepeats = (opts.posts ?? []).filter((p) => ids.has(p.id)).map((p) => p.id);
  console.log(
    `  [same-event] Removed ${repeats.length + postRepeats.length} of ${order.length} ${pool} news items as repeats`,
  );
  return {
    repeats,
    postRepeats,
    of: shownToday(judged.matches, ids),
    matches: judged.matches,
    nextCache: opts.cache ? judged.nextCache : null,
  };
}

/**
 * After selection: what shows today, `above` first (today's Tracked lines, context only, never
 * removed), then project news (`news`, context only too), then the Spotted and talked-about rows by
 * `rankFresh`, recent stories first within a source. Each row with a similar line above it (a copy of
 * its own link left out) is asked once per run; a repeat is removed and `select` runs again without
 * it, so its slot goes to the next candidate, which is checked the same way. A row judged no repeat
 * stays one when a story above it is later removed: its list only shrank.
 */
export async function dropSameDayRepeats<T>(
  news: Story[],
  select: (removed: ReadonlySet<string>) => { selection: T; shown: Story[] },
  opts: JudgeOpts & { above?: Earlier[] },
): Promise<SameEventCheck & { selection: T }> {
  const above = opts.above ?? [];
  const removed = new Map<string, Story>();
  const matches = new Map<string, Earlier>();
  const decided = new Set<string>();
  const traces = new Map<string, Record<string, unknown>>();
  let cache = opts.cache;
  for (;;) {
    const { selection, shown } = select(new Set(removed.keys()));
    const order = [
      ...above,
      ...rankFresh(news).map((s) => storyLine(s, "project_news")),
      ...rankFresh(shown, recentIn(opts.dateStr)).map((s) => storyLine(s)),
    ];
    const corpus = corpusOf(order);
    const position = new Map(order.map((l, i) => [l.id, i]));
    const asked = shown.flatMap((story) => {
      if (decided.has(story.id)) return [];
      const line = storyLine(story);
      const list = earlierFor(line, order.slice(0, position.get(story.id) ?? 0), corpus);
      return list.length > 0 ? [{ line, earlier: list, story }] : [];
    });
    const judged = await judgeAgainst(asked, { ...opts, cache }, SAME_DAY_KEY);
    if (cache) cache = judged.nextCache;
    const repeated = asked.filter((a) => judged.isRepeat(a.line));
    for (const a of asked) {
      decided.add(a.story.id);
      traces.set(a.story.id, judged.traceFields(a.line));
    }
    for (const a of repeated) removed.set(a.story.id, a.story);
    for (const [id, m] of judged.matches) matches.set(id, m);
    if (repeated.length === 0) {
      console.log(`  [same-event] Removed ${removed.size} of today's rows as repeats of a higher one`);
      return {
        selection,
        repeats: [...removed.values()],
        of: shownToday(matches, new Set(removed.keys())),
        matches,
        traceFields: (s) => traces.get(s.id) ?? {},
        nextCache: cache,
      };
    }
  }
}

/**
 * A listed section's rows after its selection, each against `above` (what shows today), the rows
 * before it and `earlierLines`: the data report's News & discussion rows (`kind` feed_post, under
 * `<id>#post`), and on a weekly run Trends' Most discussed (community stories, under
 * `<id>#discussed`, against the lines shown since the last Trends page). A repeat is not listed.
 */
export async function dropPostRepeats(
  posts: NewsPost[],
  opts: JudgeOpts & { above: Earlier[]; earlierLines: Earlier[]; kind?: LineKind; key?: string },
): Promise<{
  repeats: string[];
  of: Map<string, Earlier>;
  matches: Map<string, Earlier>;
  trace: Map<string, Record<string, unknown>>;
  nextCache: SameEventVerdicts | null;
}> {
  const order = posts.map((p): Earlier => ({ ...p, kind: opts.kind ?? "feed_post" }));
  const corpus = corpusOf([...opts.above, ...order, ...opts.earlierLines]);
  const asked = order
    .map((line, i) => ({
      line,
      earlier: earlierFor(line, [...opts.above, ...order.slice(0, i), ...opts.earlierLines], corpus),
    }))
    .filter((a) => a.earlier.length > 0);
  if (!asked.length)
    return { repeats: [], of: new Map(), matches: new Map(), trace: new Map(), nextCache: opts.cache };
  const judged = await judgeAgainst(asked, opts, opts.key ?? "#post");
  const repeated = asked.filter((a) => judged.isRepeat(a.line));
  console.log(
    `  [same-event] Removed ${repeated.length} of ${posts.length} News & discussion candidates as repeats`,
  );
  return {
    repeats: repeated.map((a) => a.line.id),
    of: shownToday(judged.matches, new Set(repeated.map((a) => a.line.id))),
    matches: judged.matches,
    trace: new Map(repeated.map((a) => [a.line.id, judged.traceFields(a.line)])),
    nextCache: opts.cache ? judged.nextCache : null,
  };
}

/** A Tracked line's outcome in `same-event-trace.json`. */
export interface LineTraceRow {
  id: string;
  kind: LineKind;
  page: string;
  title: string;
  /** The compared lines, most similar first: "<title> (<kind>, <date or today>)". */
  earlier: string[];
  repeat: boolean;
  /** The line a repeat names, which keeps it when it shows today. */
  of?: { id: string; title: string; day: string };
  [answers: string]: unknown;
}

export interface LineCheck {
  /** The lines that show: not dropped, and within their kind's cap. */
  kept: Line[];
  repeats: Line[];
  /** A repeat's line shown today (by the repeat's id). */
  of: Map<string, Earlier>;
  /** One row per line, asked or not. */
  trace: LineTraceRow[];
  nextCache: SameEventVerdicts | null;
}

export const lineEarlier = (l: Line): Earlier => ({
  id: l.id,
  kind: l.kind,
  title: l.title,
  url: l.url,
  ...(l.description ? { description: l.description } : {}),
});

/**
 * Today's Tracked lines, in "which stays" order (KIND_RANK, then their order in `lines`, which is the
 * page order), each against the lines above it and `earlierDays` (the last two published days'
 * lines, `earlierDayLines`). A repeat is dropped; a line below it is still compared with it, since
 * what it repeats showed. Nothing refills: the sections these lines go to list what is new.
 */
export async function dropLineRepeats(
  lines: Line[],
  /**
   * `caps`: per kind, the lines its section lists (the lab posts: LAB_POSTS_MAX). Only those are
   * compared, and context for the rest: one past the cap does not show. A dropped one lets the next
   * in, which is checked in another pass (saved verdicts make the rest of the pass free).
   */
  opts: JudgeOpts & { earlierDays: Earlier[]; caps?: Partial<Record<LineKind, number>> },
): Promise<LineCheck> {
  const order = lines
    .map((l, i) => ({ l, i }))
    .sort((a, b) => KIND_RANK[a.l.kind] - KIND_RANK[b.l.kind] || a.i - b.i)
    .map(({ l }) => l);
  const caps = opts.caps ?? {};
  let cache = opts.cache;
  let extra = new Map<LineKind, number>();
  for (;;) {
    // The lines that can show: per capped kind, its cap plus one per line of it dropped so far.
    const seen = new Map<LineKind, number>();
    const active = order.filter((l) => {
      const cap = caps[l.kind];
      if (cap === undefined) return true;
      const n = (seen.get(l.kind) ?? 0) + 1;
      seen.set(l.kind, n);
      return n <= cap + (extra.get(l.kind) ?? 0);
    });
    const today = active.map(lineEarlier);
    const corpus = corpusOf([...today, ...opts.earlierDays]);
    const lists = active.map((l, i) =>
      earlierFor(today[i]!, [...today.slice(0, i), ...opts.earlierDays], corpus),
    );
    const asked = active.flatMap((l, i) =>
      lists[i]!.length ? [{ line: today[i]!, earlier: lists[i]! }] : [],
    );
    const judged = await judgeAgainst(asked, { ...opts, cache });
    if (cache) cache = judged.nextCache;
    const repeatIds = new Set(asked.filter((a) => judged.isRepeat(a.line)).map((a) => a.line.id));
    const dropped = new Map<LineKind, number>();
    for (const l of active)
      if (caps[l.kind] !== undefined && repeatIds.has(l.id))
        dropped.set(l.kind, (dropped.get(l.kind) ?? 0) + 1);
    const activeOf = (kind: LineKind) => active.filter((l) => l.kind === kind).length;
    const more = [...dropped].some(
      ([kind, n]) =>
        n > (extra.get(kind) ?? 0) && order.filter((l) => l.kind === kind).length > activeOf(kind),
    );
    if (more) {
      extra = dropped;
      continue;
    }
    const trace = active.map((l, i): LineTraceRow => {
      const match = judged.matches.get(l.id);
      const repeat = repeatIds.has(l.id);
      return {
        id: l.id,
        kind: l.kind,
        page: l.page,
        title: l.title,
        earlier: lists[i]!.map((e) => `${e.title} (${e.kind}, ${e.day ?? opts.dateStr})`),
        ...(lists[i]!.length ? judged.traceFields(today[i]!) : {}),
        repeat,
        ...(repeat && match
          ? { of: { id: match.id, title: match.title, day: match.day ?? opts.dateStr } }
          : {}),
      };
    });
    const activeIds = new Set(active.map((l) => l.id));
    console.log(`  [same-event] Dropped ${repeatIds.size} of ${active.length} Tracked lines as repeats`);
    return {
      kept: lines.filter((l) => activeIds.has(l.id) && !repeatIds.has(l.id)),
      repeats: lines.filter((l) => repeatIds.has(l.id)),
      of: shownToday(judged.matches, repeatIds),
      trace,
      nextCache: opts.cache ? cache : null,
    };
  }
}

/** A story a step dropped, with the line it repeats, today's or an earlier day's. */
export interface StoryDrop {
  step: "earlier_days" | "news" | "same_day" | "discussion" | "discussed" | "banner";
  /** A story, or a feed post the news step dropped. */
  story: Pick<Story, "id" | "title">;
  of?: Earlier;
  /** Its answers and `decided`, where the step keeps them. */
  fields?: Record<string, unknown>;
}

/**
 * `same-event-trace.json`: every drop with its reason, one row per line. `same_item` rows (the code
 * layer: `reason` says what it is the same as), then each Tracked line (`tracked`, asked or not,
 * with its compared lines, answers and `repeat`), then the stories the other steps dropped
 * (`earlier_days`, `news`, `same_day`; `of` names the line it repeats and the day that showed it).
 */
export function sameEventTraceFile(parts: {
  sameItems: SameItem[];
  lines: LineTraceRow[];
  stories: StoryDrop[];
  dateStr: string;
}): string {
  const rows = [
    ...parts.sameItems.map((s) => ({ step: "same_item", ...s })),
    ...parts.lines.map((l) => ({ step: "tracked", ...l })),
    ...parts.stories.map((d) => ({
      step: d.step,
      id: d.story.id,
      kind:
        d.step === "discussion" || d.story.id.startsWith("post:")
          ? "feed_post"
          : d.step === "news"
            ? "project_news"
            : "spotted_story",
      title: d.story.title,
      repeat: true,
      ...(d.fields ?? {}),
      ...(d.of ? { of: { id: d.of.id, title: d.of.title, day: d.of.day ?? parts.dateStr } } : {}),
    })),
  ];
  const counts = {
    same_item: parts.sameItems.length,
    tracked: parts.lines.length,
    tracked_repeats: parts.lines.filter((l) => l.repeat).length,
    story_repeats: parts.stories.length,
  };
  return `{\n"counts": ${JSON.stringify(counts)},\n"items": [\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]\n}\n`;
}
