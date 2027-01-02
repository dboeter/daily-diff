/**
 * Page prompts: the row summaries of Trends (its Hugging Face table included),
 * the models page, Data & AI Policy, the data report and Spotted; the prose of Trends,
 * Data & AI Policy and the data report; and highlights.json from the pages. The agents and
 * models pages' Highlights, the repo sections and the shared prompt rules are in
 * prompts.ts.
 */

import type { LabPost } from "../sources/labs.ts";
import type { summaryRows } from "../trending/rank.ts";
import type { OpenRouterData, OpenRouterNewModel } from "../sources/openrouter.ts";
import {
  DATA_REPORT,
  MODELS_PAGE,
  MSG,
  NO_HIGHLIGHT_NOTE,
  SECTIONS,
  SECURITY,
  SPOTTED,
  TRENDS_FACTS,
  TRENDS_REPORT,
  currentReportId,
} from "../core/strings.ts";
import { TABLES_MARKER, rowList, summaryLine, summaryOutputRule, type Numbered } from "./summarized-table.ts";
import {
  goingAwayRule,
  ENTRY_NUMBERS_NOTE,
  entryNumberRule,
  DAILY_HEADLINE_RULE,
  ENTRY_LEAD_RULE,
  HIGHLIGHTS_PICK_RULE,
  ownWordsRule,
  IDENTIFIER_RULE,
  RELEASE_ORDER,
  NO_TITLE_RULE,
  RELEASE_BODY_CHARS,
  releaseNotes,
  sourceFidelityRules,
  SOURCE_FIDELITY_RULES,
  NO_ADVICE_RULE,
  NO_TREND_RULE,
} from "./prompts.ts";
import type { ReleaseRow } from "./pages.ts";
import type { CommunityRow } from "../data/community.ts";
import type { DataPageId } from "../core/config.ts";
import { postDetail } from "./project-news.ts";
import type { Deadline } from "../core/report-state.ts";
import { formatParameters, type HfData, type HfRow } from "../sources/huggingface.ts";
import type { ResearchPaper } from "../trending/research.ts";
import type { PolicyItem } from "../policy/items.ts";
import type { KeptVendorItem } from "../data/relevance.ts";
// The deadline lines carry the Coming up table's own link labels (renderDeadlines), so their anchors are the page's.
import { cell, policyTitleLabel, signHighlight, URGENT_ACTION_DAYS, vendorTitleLabel } from "./markdown.ts";
import type { VendorAction } from "../data/vendors.ts";
import { escapeRegex } from "../core/regex.ts";
import { contentWords } from "../core/words.ts";
import { siteOf, type StoryRow } from "../spotted/pool.ts";
import { ARTICLE_SECTIONS, ARTICLE_WORDS } from "../weekly/article.ts";
import { NO_TEXT, type SecurityEvent } from "../weekly/source.ts";
import {
  addEntry,
  entryMarker,
  entryOf,
  numberEntries,
  proseSegments,
  stripEntryMarkers,
  type EntryIndex,
} from "./entries.ts";

/** Which sources Trends' Models section covers: no call when neither has data. */
export function modelSources(hf: HfData, openrouter: OpenRouterData) {
  return { hasHf: hf.fetchSuccess, hasOpenRouter: openrouter.topModels.length > 0 };
}

/**
 * Weekly Trends, call 1 of the first round: one short sentence per
 * numbered Radar and category table row. The rows were selected and ranked in
 * code; parseRowSummaries reads the reply. A row without a description gets
 * `—`: a sentence from the name alone only restated the row ("Helios DeepSeek
 * fleet is a newly listed project on OpenRouter", 2026-10-23).
 */
export function buildTrendingSummariesPrompt(rows: ReturnType<typeof summaryRows>, dateStr: string): string {
  const list = rowList(
    rows,
    (r) => `${r.name} — ${r.description || "(no description)"}${r.facts ? ` — ${r.facts}` : ""}`,
  );
  return `You are a technical analyst covering AI coding tools, agents and agent harnesses, and open-source data engineering tools. Below are ${rows.length} numbered projects and tools from the weekly trends report, week ending ${dateStr}, each with its description and where it was found.

${list}

${summaryLine("1 short sentence")} — say what the reader can do with the tool, including one distinctive detail when available. Aim for 20 words or fewer.
- Start with an action verb, e.g. "Run coding agents locally without Docker." The name is already linked above. Never start with the tool name, repository name, "It is" or "This tool".
- Omit implementation languages and marketing claims. Keep a language only when it describes the task, such as parsing SQL.
- Ground every sentence only in the given description. Do not invent features, users, releases or numbers.
- No "It matters because" or "why it matters" clause, and no sentence that restates the first in other words.
- ${IDENTIFIER_RULE}
- No star, gain, download, token or rank figures: the table shows them next to the summary.
- If the description is empty, write \`N: —\`: the table shows the name and where it was found.
${summaryOutputRule(rows.length)}
- English.
`;
}

const TRENDS_NEWS_INTRO =
  "News the digest showed in the last two weeks about these projects and models. An announcement, release or release note is its maker's own text; a story's title and an issue are the claim of whoever wrote them:";

/**
 * Weekly Trends, the second round: Highlights and Signals around the page
 * rendered from the first round's calls. The model places TABLES_MARKER where
 * spliceTables inserts the page. Every comparison comes from `facts`
 * (`trendsFacts`): derived by the model, they misread the tables. Up to
 * 2026-12-21 a Signal had to quote one fact "as given", and the section retold
 * the tables. Asked on 2026-12-22 to word every view as a possibility, the
 * Signals read as unsure of themselves. Now a Signal is a news story: it says
 * plainly what the figures prove, and leaves out what they do not. `news` gives
 * it the week's events: without them it guessed at reasons. An event beside a
 * figure is still no cause.
 */
export function buildTrendsProsePrompt(
  pageMd: string,
  dateStr: string,
  /** Rows with neither a summary nor a description ("—"): the page says nothing about them, so no Highlight. */
  noSummaryNames: string[] = [],
  /** `trendsFacts`: the changes and comparisons computed in code. */
  facts = "",
  /** `trendsNews`: what the digest showed about the facts' projects and models. */
  news = "",
): string {
  return `You are the editor of a weekly trends report for data and AI practitioners: agents and coding tools, open-source data tools, models, research and the community's most discussed stories. Below is this week's page, week ending ${dateStr}. Its tables were selected and ranked in code from GitHub Trending (weekly), GitHub topic search, OpenRouter app and model rankings, npm downloads, Hugging Face, arXiv (ranked by relevance) and Hacker News, Lobste.rs and Dev.to. 🆕 before a name means created or listed in the last 14 days; 🔥 before a name means the item was also in last week's report.

The reader has the tables on the same page. Your text is worth reading only for what the tables do not show at a glance: what changed since the previous page, how far apart things are, and what that means.

${pageMd || "(The page has no sections this week.)"}
${facts ? `\nFacts computed in code, from this page and the previous one:\n\n${facts}\n` : ""}${news ? `\n${TRENDS_NEWS_INTRO}\n\n${news}\n` : ""}
---

Write only these parts, in this order:

1. \`## ${SECTIONS.highlights}\` — 1-3 bullets on the most noteworthy items of the week for a data or AI engineer, most relevant first, across the page's sections. A Highlight says what happened and what the thing is, with at most two figures. The ${TRENDS_REPORT.dataHeading} section weighs the same as the AI sections: the most noteworthy item can come from either.
2. The line \`${TABLES_MARKER}\` exactly once, on its own line. The page is inserted there.
3. \`## ${SECTIONS.signals}\` — the week's news stories: 2-4 stories, the biggest one for this reader first, 200-350 words in all. Write them as a reporter who knows the field and has checked the figures. Each story is one paragraph of 50-110 words of running prose that:
   - opens with a headline sentence in **bold**: the news itself, as a fact, the way you would tell a colleague what happened. An active verb, at most one figure, no list of figures and no "from X to Y". No "appears to", "suggests" or "probably" in it;
   - then tells what happened, with two to four more figures from the facts block in the whole story. Every figure has a job: it proves the headline or limits it. A figure that does neither stays in the tables. It links every item it names;
   - says what the figures add up to, in at least one sentence of your own without a figure: who gained at whose expense and who did not, whether the change is one product or the whole market, whether attention and use go the same way, what an earlier picture got wrong. This is why the reader is here. Conclude it, as a fact the figures prove;
   - ends on that conclusion, or on one sentence of advice when the figures alone carry it: a version readers have pinned was overtaken, a lead they may count on is gone. Most stories need no advice. Leave out advice on budgets, security, planning or who should adopt what, and advice that fits every week ("test them side by side"). Tokens, downloads and stars show use and attention, not quality: advise what to check, never that the bigger one is the better choice.
   The tone and the shape, with invented names and figures: "**Acme now carries more than half of the traffic on the Hub.** Acme released Bolt 3 on 1 May, and on 3 May it stood first with 40T tokens. The older Bolt 2 lost a third of its volume. Users of Bolt 2 moving over cannot account for that: Bolt 3 is four times the size of the older model's loss. The rest of the Hub shrank as well, so rivals are losing ground while the total grows. Anyone with Bolt 2 pinned should now test Bolt 3: that is where the Hub's traffic is."
   A story that only lists what rose and what fell is a table in sentences: find its point, or leave it out. The same holds for a last sentence: "X rose while Y also rose" or "Z held flat while X and Y gained" is no conclusion. An event and every figure come before the conclusion, never after it: a mover left over at the end goes earlier or out.
   News makes a figure a story. When the news block has an item on a story's subject, report what happened and when, with its link ("Acme released Bolt 3 on 1 May"), what is in it when that matters to the reader, and the figure beside it. Use the event that belongs to the story, never a routine patch release for the sake of having one. When the story's own subject came out in these two weeks, its second or third sentence says so with the date, also when a Highlight does.
   - An event and a figure stand side by side; the date order proves nothing. Never write that the event moved the figure ("drove", "boosted", "led to", "thanks to", "after X, Y rose") unless the item's own text says so. An event of before the figure's window says so ("released on 10 December, before those seven days"), in a Highlight too.
   - A story's title or an issue is a claim: name who makes it ("a benchmark by X reports"), or leave it out.
   - The basis of a story stays a figure of the facts block. No item, no event: never write that there was no news.
   Say it or leave it out:
   - What the figures prove, state plainly. What they do not prove, narrow until they do, or leave out. Never soften a claim to keep it.
   - A guess at a reason is not a story. At most one sentence of a story may hold an uncertainty ("may", "suggests", "probably", "looks like", "one explanation is"), and only where the open question is the interesting part. Most stories need none.
   - No sentence about what next week may show, and no closing disclaimer.
   - A headline claims no more than its figures. One or two projects are not their category, and one project's stars beside another's tokens are not one trend: name the projects, or make them two stories. A group ("the X clients", "other agents") or a general rule needs the change for each of its members, and none that moved the other way. "The only one", "the one X that" and "all others" are claims about every member too: when the facts name members without an earlier figure, say only what the item itself did ("while X lost tokens").
   - Go through every fact on the same subject before you write a claim. When one contradicts it, change the claim. Volume can have moved from one model to another only as far as the others lost it: compare with the total of all listed models.
   - You may use general knowledge of the field to explain a figure (stars measure attention, tokens measure use). Do not bring in events, releases, prices, benchmarks or company plans that you were not given, nor a property the page does not state ("cheap", "popular with enterprises").
   - Two dates show one change, not where it goes: no "dominates", "is accelerating" or "is converging".
   - Its basis is always a figure from the facts block. Fewer stories beat a weak one. When both ${TRENDS_REPORT.agentsHeading} and ${TRENDS_REPORT.dataHeading} have rows, the stories and the QUIET paragraph together cover both.
   A fact marked QUIET is news too: write one paragraph of one to three sentences for each QUIET line, the groups it names included, that starts with "${TRENDS_FACTS.quietLead}" and links the exception or the largest gain it names. Never start a second paragraph for its groups. It needs no bold opening; keep it as plain as the rest.

Highlights and Signals do not repeat each other, apart from the date of an event a story needs. A Highlight's subject is a row of the page, never a news item alone. A Signal is about a pattern over several items or two dates. When an item of a Highlight belongs to one, the story gives other figures about it.

Rules:
- ${NO_TITLE_RULE}
- In ${SECTIONS.highlights}: ${goingAwayRule("bullet")} ${HIGHLIGHTS_PICK_RULE}${noSummaryNames.length ? `\n- These rows have no summary or description: no Highlight for them. ${noSummaryNames.map((t) => `"${t}"`).join(", ")}` : ""}
- Do not reproduce or alter the tables, and write no other sections.
- In ${SECTIONS.signals}: no bullet or numbered list anywhere, not for three figures of one kind either. Put them in a sentence.
- Write a date as "14 December", not "2026-12-14", and link one page for an item once in a bullet or story.
- Never describe the page: no row numbers, no number of rows or tables, no "category tables", "the table shows" or "ranks #1 in the table". Nor what it follows or lacks, or how you work ("the tools this page follows", "the page does not show", "my inference"). Write about the projects and models.
- Never state a cause as a fact ("because", "driven by"): the page and the facts show that something moved, not why; the news shows what happened, not what it did. In ${SECTIONS.highlights}, give no cause at all.
- A claim keeps its window, in Highlights too: OpenRouter model usage is one day's snapshot, so say "on <its date>", never "this week". OpenRouter tokens cover that marketplace only, not a tool's or a model's total use: write "its OpenRouter tokens rose", never "its use rose", in a bold opening too. Stars gained in 7 days are a gain, not a total: "its weekly gain fell from 7,594 to 2,263 stars", never "it fell from 7,594 to 2,263 stars".
- Report only what the page, the facts and the news state. Do not describe releases, adoption or community reactions they do not show.
- Mention only items that appear on the page, in the facts or in the news, and link every item you mention: each Signal and each Highlight carries the link of every item it names.
- Comparisons ("largest", "most", "leads", "nearly double", changes since the previous page, counts and shares) come only from the facts block, with their dates. Compute no figure yourself. In a story you may weigh two figures of the facts block in words when it holds beyond doubt ("more than", "only part of", "both rose"). The largest star gain does not make a project the largest: say what was largest.
- In ${SECTIONS.highlights}: ${NO_TREND_RULE}
- The next rules cover what you report, in both sections. A story's conclusion and its advice are yours: there the rule against added advice and conclusions does not hold, but the figures must carry them.
${trendsFidelityRules}
- English, professional, active verbs. No italics anywhere.

Before you answer, read your ${SECTIONS.signals} once more: every story is running prose without a list or italics, its headline is a fact its figures prove, the last sentence of each story is its conclusion or its advice and not one more mover or event, at most one of its sentences is uncertain, its claim agrees with all facts on its subject, each QUIET line has one paragraph, and no figure stands in ${SECTIONS.highlights} too unless the story fails without it.
`;
}

/**
 * The second look at the Trends prose, by the writer itself. The drafts read on
 * 2026-12-22 kept a claim wider than its figures ("took most of its predecessor's traffic" for a
 * drop of 40%), whatever rule the first prompt gained: writing a story and testing it are two
 * jobs. It narrows or cuts such a claim and never hedges it: "probably" in its place made the
 * prose sound unsure (2026-12-23).
 */
export const buildTrendsCheckPrompt = (
  draft: string,
  pageMd: string,
  facts: string,
  news = "",
): string => `You are the fact checker of a weekly trends report for data and AI practitioners. Below are the page's tables, the facts computed in code,${news ? " the week's news," : ""} and a draft of the page's prose. The prose is news: it states plainly what the figures prove. Keep its stories, its advice and its voice. Correct only what goes beyond the figures.

Tables:

${pageMd}

Facts:

${facts}
${news ? `\n${TRENDS_NEWS_INTRO}\n\n${news}\n` : ""}
Draft:

${draft}

---

Go through the draft sentence by sentence, the bold openings first, and find the figures each claim rests on. Correct a sentence when:
- a word of size or number does not hold when you work it out ("most", "largely", "more than doubled", "the only one", "all others", "nearly closed"): a fall from 83.79T to 50.66T is 40%, not "most";
- it states a cause, or a move of users or volume from one item to another, that the figures do not prove: cut the move and say what the figures do prove ("Y's loss covers only part of X's gain", when it does);
- a date or "that day" points to another day than its figure's, or an event of before a figure's 7 days stands beside it without saying it came before;
- a story has more than one uncertain sentence ("may", "suggests", "probably", "looks like"), or its bold headline is uncertain: state what the figures prove, or cut the sentence;
- a claim about a group or a category rests on one or two projects: name the projects instead;
- a fact on the same subject contradicts the claim and the draft does not say so;
- OpenRouter tokens are told as a tool's total use, one day's snapshot as a week, or a weekly gain of stars as a total;
- a figure, a name, a property or an event is not in the tables, the facts or the news, or an event has another date there;
- an event is told as the cause of a figure ("drove", "thanks to", "after X, Y rose") and the news item does not say so: tell both, side by side;
- the claim of a story's title or an issue stands as a fact: name who makes it, or cut it;
- a story ends on a sentence that only lists what rose, fell or held ("Z held flat while X and Y gained"), or on an event: move it before the conclusion, or cut it. When the story then has no sentence that says what its figures add up to, make that last sentence say it, from the figures the story already gives;
- a story ends on advice its figures do not carry (budgets, security, planning, who should adopt what): cut that sentence;
- a story has a list or italics: make it running prose. Two paragraphs that start with "${TRENDS_FACTS.quietLead}" for one QUIET fact become one.

Correct by narrowing the claim to what the figures prove, or by cutting the sentence. Never correct by adding "probably", "appears to", "suggests", "may" or another word of doubt. Never cut a whole story, a bold headline or a Highlight: narrow it. Never cut the sentence that says what a story's figures add up to: narrow it.

Change as few words as you can, and leave every sentence that holds as it is. Add no new claim but a missing conclusion, no new item and no remark about your corrections. Keep both headings, the line \`${TABLES_MARKER}\`, and the link of every item the prose still names.

Return the whole prose, corrected, and nothing else.
`;

/**
 * Policy report, call 1 of 2: one 1-2 sentence summary per numbered table row.
 * The rows are the kept items, numbered by fetchPolicyData; parseRowSummaries reads the reply.
 */
export function buildPolicySummariesPrompt(
  items: Numbered<PolicyItem>[],
  dateStr: string,
  readerProfile: string,
): string {
  const list = rowList(
    items,
    (it) =>
      `${it.title} (${it.source}, ${it.published.slice(0, 10)}${it.stage ? `, stage: ${it.stage}` : ""}) — ${it.description || "(no description)"}`,
  );
  return `You are a policy analyst covering data and AI legislation, regulation and official guidance. The reader: ${readerProfile}

Below are ${items.length} numbered items from official sources and news & commentary outlets, new as of ${dateStr}, each with its source, date and text.

${list}

${summaryLine("1-2 sentences")} — what was published or decided. Add a second sentence only when the text states what the item means for organisations that work with data or AI; otherwise write one sentence.
- ${ENTRY_LEAD_RULE}
- Never write about the text itself ("the provided text", "the text does not specify"): leave out what it does not say.
- Ground every sentence only in the given text. Do not invent obligations, dates, stages or legal status.
- If the text is empty, say only what the title shows.
${summaryOutputRule(items.length)}
- English.
`;
}

/**
 * Policy report, call 2 of 2: Highlights only, above the code-rendered
 * table, which spliceTables appends.
 */
export function buildPolicyProsePrompt(
  tableMd: string,
  dateStr: string,
  readerProfile: string,
  /**
   * Deadlines of items reported on earlier days, closing within a week. The
   * Coming up table is not in `tableMd`: given it as "new items", on
   * 2026-10-22 the model opened Highlights with two consultations reported a week earlier.
   */
  nearDeadlines: Deadline[] = [],
  /** Filled with the table's and the deadlines' entries, numbered for the reply (`numberEntries`). */
  entries: EntryIndex = new Map(),
): string {
  const table = numberEntries(tableMd, entries);
  const deadlineBlock = nearDeadlines.length
    ? `\nOpen deadlines of items reported on earlier days (not new today; you may mention one in a sentence, not as a highlight of its own):\n${numberEntries(nearDeadlines.map((d) => `- ${d.date}: [${policyTitleLabel(d.title)}](${cell(d.link)}) (${d.source})`).join("\n"), entries)}\n`
    : "";
  return `You are a policy analyst covering data and AI legislation, regulation and official guidance in the EU, the Netherlands and the US. The reader: ${readerProfile}

Below is today's table of new items from official sources and news & commentary outlets, ${dateStr}; the Summary column holds summaries of each item. ${ENTRY_NUMBERS_NOTE}

${table}
${deadlineBlock}
---

Write only \`## ${SECTIONS.highlights}\`: 2-4 sentences in one paragraph on the most consequential items today. The table goes below it.

Rules:
- Choose for this reader. EU and Dutch items come first; a US item follows them, and only when it changes what this reader or the US vendors they build on must do. Never only US items when the table has an EU or Dutch one.
- ${NO_TITLE_RULE}
- Do not reproduce or alter the table.
- ${ownWordsRule("item")}
- ${DAILY_HEADLINE_RULE}
- Base every claim on the table${nearDeadlines.length ? " or the open deadlines" : ""}. Do not invent obligations, dates, stages or legal status: a wrong legal status is worse than none.
- Mention only items that appear in the table${nearDeadlines.length ? " or the open deadlines" : ""}, and link every item you mention.
- ${entryNumberRule("sentence")}
${sourceFidelityRules()}
- English, professional and concise.
`;
}

/**
 * A story's line in a summaries prompt: title, source, site, counts and its article's opening, else its
 * description, under the same label: labelled "opening:" with a rule of its own, the model wrote
 * about its input ("the opening does not yet describe…", 2026-11-28 test).
 */
const storyLine = (r: StoryRow): string => {
  const text = r.opening ?? r.description;
  return `${r.title} (${SPOTTED.sources[r.source]}, ${siteOf(r.url) || r.url}, ${SPOTTED.counts(r.source, r.points, r.comments)}) — ${text ? `description: ${text}` : "(no description)"}`;
};

/**
 * The story summary rules (Spotted and Trends' Most discussed rows, one call). A story
 * without a description gets `—`: a sentence on its title and site only restated
 * the row ("The story titled 'X' is from openai.com", 2026-10-23). Told to take 2 sentences from
 * the description, the model copied it whole (every Spotted row on 2026-10-25 and 10-26).
 */
const STORY_RULES = `- A story with a description: in your own words, what it is about, with one concrete fact from the description (a number, a named tool, a finding). Never copy the description: the reader can open the link. Without one: write \`N: —\`; the table shows its title and site.
- Describe no comment thread or community reaction, and no claim, method or result a story's title and description do not state.
- A first-person story ("I tested…", "We built…") is the author's: say who did it ("the author tested…").`;

/**
 * Spotted, one call for every page's rows and Trends' Most discussed rows: one
 * summary per numbered story. selectSpotted numbers the Spotted rows, main() the
 * Most discussed rows after them; parseRowSummaries reads the reply.
 * The model sees titles, sites, counts and descriptions, never the article or
 * the thread: on 2026-10-19 summaries of HN titles alone guessed what an article argues.
 */
export function buildSpottedSummariesPrompt(rows: StoryRow[], dateStr: string): string {
  return `You summarize community stories (Hacker News, Lobste.rs, Dev.to) for data and AI practitioners.

Below are ${rows.length} numbered stories as of ${dateStr}, each with its source, the linked site, its counts and, where given, a description (the linked page's own for Hacker News, the author's for Dev.to). You have read neither the article nor the comment thread.

${rowList(rows, storyLine)}

${summaryLine("1-2 sentences")} — what the story is about.
- ${ENTRY_LEAD_RULE}
${STORY_RULES}
${sourceFidelityRules()}
${summaryOutputRule(rows.length)}
- English.
`;
}

/**
 * Weekly Trends, one call for the Research rows. The Most discussed rows go
 * through the Spotted call (buildSpottedSummariesPrompt). parseRowSummaries reads the reply.
 */
export function buildTrendsSummariesPrompt(papers: Numbered<ResearchPaper>[], dateStr: string): string {
  return `You summarize research papers for data and AI practitioners.

Below are ${papers.length} numbered arXiv papers of the week ending ${dateStr}, each with its abstract (cut). You have not read the full papers.

${rowList(papers, (p) => `${p.title} (arXiv paper) — abstract: ${p.abstract}`)}

${summaryLine("1 sentence")}.
- Start with the paper's name (the short name before the colon, else the title): what it does, then its headline result, with the number when the abstract gives one. No claim, number or result the abstract does not state.
${summaryOutputRule(papers.length)}
- English.
`;
}

/**
 * The models page's one summaries call: its lab posts (numbered first) and its
 * newly listed models (numbered after them). parseRowSummaries reads the reply.
 * An OpenAI post (and a Meta AI post whose page failed) has no page content: its title comes from the URL slug.
 */
export function buildModelsSummariesPrompt(
  posts: Numbered<LabPost>[],
  models: Numbered<OpenRouterNewModel>[],
  dateStr: string,
): string {
  const list = [
    rowList(
      posts,
      (p) =>
        `${p.title} (${MODELS_PAGE.labs[p.site]} post, ${p.url}) — ${p.content ? `page text: ${p.content}` : "(no page text)"}`,
    ),
    rowList(
      models,
      (m) =>
        `${m.name} (OpenRouter model \`${m.id}\`) — ${m.description ? `catalog description: ${m.description}` : "(no description)"}`,
    ),
  ]
    .filter(Boolean)
    .join("\n");
  const count = posts.length + models.length;
  return `You summarize AI lab announcements and newly listed models for AI practitioners.

Below are ${count} numbered items, new as of ${dateStr}: posts from Anthropic, OpenAI, Google DeepMind and Meta AI${models.length ? ", then models newly listed in OpenRouter's catalog" : ""}.

${list}

${summaryLine("1-2 sentences")}.
- ${ENTRY_LEAD_RULE}
- A post with page text: 1-2 sentences taken from it, on what was announced and for whom.
- A post without page text: write \`N: —\`.
- A model: 1 sentence from its catalog description: what it is for, and what it takes in and gives back (text, images, audio) when the description says. Not its context length: the row shows it. Leave out its marketing claims (best, leading, state-of-the-art).
- Ground every sentence only in the given text. Do not invent versions, prices, dates or benchmarks.
- ${IDENTIFIER_RULE}
${summaryOutputRule(count)}
- English.
`;
}

/**
 * The models Highlights call's rule for the lab posts without page text (`note` of
 * buildPageHighlightsPrompt); undefined when every shown post has text.
 */
export function labPostsNoHighlightNote(titles: string[]): string | undefined {
  return titles.length
    ? `These lab posts have no page text, only a title: no Highlight for them. ${titles.map((t) => `"${t}"`).join(", ")}`
    : undefined;
}

/**
 * A page's Highlights rule for its stories that show only a title (`titleOnlyStories`,
 * `titleOnlyNews`) and its unconfirmed security claims (`unconfirmedClaims`), each with its own
 * reason; undefined when there are none.
 */
export function storiesNoHighlightNote(titles: string[], unconfirmed: string[] = []): string | undefined {
  const quoted = (ts: string[]) => [...new Set(ts)].map((t) => `"${t}"`).join(", ");
  const notes = [
    ...(titles.length
      ? [
          `These stories (Spotted rows and News items) show only a title, no description: no Highlight for them. ${quoted(titles)}`,
        ]
      : []),
    ...(unconfirmed.length
      ? [
          `These security stories are not confirmed by the vendor, a researcher or the press: no Highlight for them. ${quoted(unconfirmed)}`,
        ]
      : []),
  ];
  return notes.length ? notes.join("\n") : undefined;
}

/** Each data page's reader, shared by its summaries and Highlights calls. */
const DATA_READERS: Record<DataPageId, string> = {
  "data-platforms":
    "a data engineer at a consultancy whose clients run Databricks, Snowflake, Azure / Microsoft Fabric and GCP / BigQuery",
  "data-stack":
    "a data engineer who runs the open-source data stack: transformation, orchestration, ingestion, table formats, query engines, data quality and metadata tools",
};

/**
 * Data report, vendor call 1 of 2: one summary per numbered vendor table row.
 * The rows are the kept vendor items, numbered by selectVendorItems; parseRowSummaries reads the reply.
 * A deprecation's summary is also its Action required row's "What to do" cell, so it opens with the
 * action its note states. Only a deprecation: without that limit a feature note's summary opened
 * "Turn on the … extension" (replay of 2026-11-16, `.scratch/page-grammar/`).
 */
export function buildDataSummariesPrompt(
  items: Numbered<KeptVendorItem>[],
  dateStr: string,
  releases: Numbered<ReleaseRow>[] = [],
  /** News & discussion rows: community feed posts, numbered after the releases. */
  posts: CommunityRow[] = [],
  page: DataPageId = "data-platforms",
): string {
  const list = [
    rowList(
      items,
      (it) =>
        `${it.title} (${it.source}${it.date ? `, ${it.date}` : ""}${it.stage ? `, status: ${it.stage}` : ""}${it.deprecation ? ", deprecation or breaking change" : ""}) — ${it.description || "(no description)"}`,
    ),
    rowList(
      releases,
      (r) =>
        `${r.project.name} ${r.release.tag_name} (release, ${r.release.published_at.slice(0, 10)}) — ${r.release.announcement ? `Announcement: ${r.release.announcement} Notes: ` : ""}${releaseNotes(r.release.body, RELEASE_BODY_CHARS) || "(no release notes)"}`,
    ),
    rowList(
      posts,
      (p) => `${p.title} (${postDetail(p)}, ${p.source}) — ${p.description || "(no description)"}`,
    ),
  ]
    .filter(Boolean)
    .join("\n");
  const count = items.length + releases.length + posts.length;
  const kinds = [
    releases.length
      ? "the ones marked (release) are open-source project releases, with their release notes"
      : "",
    posts.length
      ? "the ones marked (blog post) or (newsletter issue) are community posts, with the feed's text, which may be cut"
      : "",
  ].filter(Boolean);
  const platforms = page === "data-platforms";
  return `You summarize ${platforms ? "data platform release notes" : "open-source data stack releases and posts"} for ${DATA_READERS[page]}.

Below are ${count} numbered release notes and updates, new as of ${dateStr}, each with its source and text${kinds.length ? `; ${kinds.join("; ")}` : ""}.

${list}

${summaryLine("1-2 sentences")} — what the change enables, breaks or requires for ${platforms ? "client data platforms" : "the reader's pipelines"}: a setting that must be on, a migration, a cloud, region or edition limit (for a deprecation or breaking change: what stops working, and by when).
- For entries other than deprecations and breaking changes, use this opening rule. ${ENTRY_LEAD_RULE}
- A deprecation or breaking change whose text states an action (migrate, update, switch, turn a setting on): open its summary with that action, verb first ("Migrate to X by <date>: …"). Keep the text's strength: when it only recommends, write "Recommended: migrate to X …". When the text states no action, open with what stops working and when, and never invent an action. Every other row is described, never instructed: no summary of a feature note opens with an action.
- Do not repeat the title or its status words (generally available, preview, now available): the title is shown next to the summary.
- Ground every sentence only in the given text. Do not invent dates, versions, regions or availability.
- ${IDENTIFIER_RULE}
- When the text adds nothing beyond the title (or is empty), write \`N: —\` for that item.${releases.length ? `\n- For a release: its most important changes for users in 1 sentence, in this order: ${RELEASE_ORDER}; say so first when it is a major version (only a version x.0.0 is a major version). Notes are cut at ${RELEASE_BODY_CHARS} characters: summarize what they show, and never say they are cut.` : ""}${posts.length ? `\n- For a community post: what a data engineer learns from it, in your own words, with one concrete fact from the text (a number, a named tool, a finding). You have not read the post: no claim, method or result its text does not state. A first-person post is its author's: say who did it ("the author benchmarked…"). Never copy the text: the reader can open the link.` : ""}
${summaryOutputRule(count)}
- English.
`;
}

/**
 * Data report, vendor call 2 of 2: Highlights over the report's sections
 * (code-rendered vendor tables plus the repo bodies). Highlights say what a
 * change means for clients (the tables already say what changed). No section after the tables:
 * Across platforms (one capability compared on two platforms) was removed in November 2026, as 7
 * of its 9 reviewed bullets overstated their rows or paired unrelated ones.
 */
export function buildDataProsePrompt(
  sectionsMd: string,
  dateStr: string,
  /** Kept vendor rows under "Notable" significance or unsure of it (`minor`): in the tables, never a Highlight. */
  minorTitles: string[] = [],
  /** Stories that show only a title (`titleOnlyStories`, `titleOnlyNews`): never a Highlight. */
  titleOnlyTitles: string[] = [],
  /** Flagged security stories not confirmed by the vendor, a researcher or the press (`unconfirmedClaims`): never a Highlight. */
  unconfirmedTitles: string[] = [],
  /** Action required rows ending soon (`urgentActions`): the table is not in `sectionsMd`, so they are given here. */
  urgent: VendorAction[] = [],
  page: DataPageId = "data-platforms",
  /** Filled with the sections' and the urgent rows' entries, numbered for the reply (`numberEntries`). */
  entries: EntryIndex = new Map(),
): string {
  const numbered = numberEntries(sectionsMd, entries);
  const storiesNote = storiesNoHighlightNote(titleOnlyTitles, unconfirmedTitles);
  const platforms = page === "data-platforms";
  const urgentRule = urgent.length
    ? `\n- The Action required table is not shown here, so these of its rows are given to you: each ends within ${URGENT_ACTION_DAYS} days. Such a near date ranks above a new feature: give the nearest one a bullet, even when an earlier report opened it, with its date as the "by when". Say who is affected and what to do by then; that bullet is not a restated row:\n${urgent.map((a) => `  - ${entryMarker(addEntry(entries, [{ label: vendorTitleLabel(a.title), url: a.link }]))} ${a.date}, ${a.source}: "${a.title}" (${a.link}): ${a.summary ?? "—"}`).join("\n")}`
    : "";
  return `You are the editor of a daily ${platforms ? "data platforms" : "open-source data stack"} report for ${DATA_READERS[page]}.

Below are today's report sections, ${dateStr}: ${platforms ? "vendor release-note tables (⚠️ marks a deprecation, retirement or breaking change; 🤖 an AI feature in a data platform), the releases and hot issues of the open-source projects the vendors maintain" : "the releases and hot issues of tracked open-source data projects"}, under ${DATA_REPORT.communityHeading} posts from engineering blogs and newsletters, and, under Spotted, community stories about ${platforms ? "data platforms" : "data engineering"}. ${ENTRY_NUMBERS_NOTE}

${numbered}

---

Write only \`## ${SECTIONS.highlights}\`: 1-3 bullets, the most consequential changes today, deprecations, retirements and breaking changes first. Each bullet says who is affected, as far as the row names it (${platforms ? "which client setup: e.g. Azure Databricks workspaces with the compliance security profile, Snowflake Native App providers, BigQuery users of AI functions; the platform's users when the row names no narrower group" : "which setup: e.g. dbt projects on a given adapter, Airflow deployments still on version 2, DuckDB users who read Iceberg tables; the project's users when the row names no narrower group"}), what to do only when the row states it, as strongly as the row does (a recommended replacement is a recommendation, not a must), and by when, if the row gives a date.

Rules:
- ${NO_TITLE_RULE}
- In ${SECTIONS.highlights}: ${goingAwayRule("bullet")} ${HIGHLIGHTS_PICK_RULE}
- ${entryNumberRule("bullet")}
- When no item qualifies, ${SECTIONS.highlights} is the one bullet "- ${NO_HIGHLIGHT_NOTE}". Never a bullet about the rows as a group or about what is absent ("all notes are minor", "no deprecations"): the Action required table above the sections is not shown here.${minorTitles.length ? `\n- These rows are minor: no Highlight for them. ${minorTitles.map((t) => `"${t}"`).join(", ")}` : ""}${storiesNote ? `\n- ${storiesNote}` : ""}${urgentRule}
- ${DAILY_HEADLINE_RULE}
- A major release in ${DATA_REPORT.releasesHeading} (a version x.0.0, or one whose summary names breaking changes) is a Highlights candidate: say who it affects, and a test or migration step only when its summary gives one.
- Never restate a row: the reader sees the tables right below. A bullet that only says what changed, without who is affected, is left out.
- Write no links, URLs or other sections; name each item as the sections do. Dates only as the "by when" of a row that gives one.
- Name each item in at most one bullet. Two rows that describe the same change (a release note and its behavior change bundle, a "coming soon" note and its GA note) are one item: mention it once.
- Base every claim on the sections. Do not invent versions, dates or availability.
${sourceFidelityRules()}
- English, professional and concise.
`;
}

// ---------------------------------------------------------------------------
// highlights.json: each page's own Highlights, for Telegram, Teams and the Overview
// ---------------------------------------------------------------------------

export interface ReportHighlights {
  [reportId: string]: string[];
}

const HIGHLIGHTS_MAX_PER_REPORT = 2;

/** The reports whose highlight is their lede's first sentence: Weekly Diff, an article with no Highlights section. */
const LEDE_HIGHLIGHT_REPORTS = new Set<string>(["weekly"]);

/**
 * A report's `## Highlights` section (heading included), up to the next heading, `---` rule or
 * TABLES_MARKER; null when the report has none. highlights.json is made from it (`pageHighlights`).
 */
export function highlightsSection(md: string): string | null {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => l.trim() === `## ${SECTIONS.highlights}`);
  if (start < 0) return null;
  const end = lines.findIndex(
    (l, i) => i > start && (l.startsWith("#") || l.trim() === "---" || l.trim() === TABLES_MARKER),
  );
  return lines
    .slice(start, end === -1 ? undefined : end)
    .join("\n")
    .trim();
}

// A highlight restates the lead when at least this share of its content words are in the lead.
const LEAD_MATCH_MIN = 0.5;
const leadWords = (s: string) => new Set(contentWords(s));

/** Whether `highlight` restates `lead`: most of its words are the lead's. */
export function restatesLead(highlight: string, lead: string): boolean {
  const words = [...leadWords(highlight)];
  const inLead = leadWords(lead);
  return words.length > 0 && words.filter((w) => inLead.has(w)).length / words.length >= LEAD_MATCH_MIN;
}

/**
 * A table row the page shows but that makes no Highlight: a `minor` vendor row, a Trends row
 * showing "—", a lab post without page text.
 */
export interface NoHighlightRow {
  name: string;
  /** "" when the row has no link. */
  url: string;
  /**
   * A community story that shows only its title. A bullet is about it only when it links the
   * story or says little more than that title: on a launch day a lab post or release with text
   * shares the title's words, and its bullet says much more.
   */
  story?: true;
}

/**
 * A data Highlight that speaks of the rows as a group ("minor", our internal label) or states an
 * absence: on 2026-11-01 the only Highlight read "All vendor release notes today are minor fixes and
 * previews; no deprecations or breaking changes." Narrow on purpose: only these phrases.
 */
export const isGroupOrAbsenceBullet = (bullet: string): boolean =>
  /\b(?:are|all|only) minor\b|\bminor (?:fixes|changes|updates|notes)\b|\bno (?:deprecations|breaking changes|notable)\b|\bnothing new\b/i.test(
    bullet,
  );

/** A Highlight about the page's own entries, or about what they lack. */
const PAGE_TALK =
  /\bspotted (?:entry|row|story)\b|\b(?:adding|adds|giving|offering|with) no (?:further |more |other )?details?\b/i;

/** What a Highlight on a release says besides the project and the version when it says nothing. */
const RELEASE_WORDS = new Set(
  "arrive available bring gain get land latest major minor new now out publish published release released ship shipped stable update updated user version".split(
    " ",
  ),
);

/**
 * A Highlight that says nothing: talk of the page's own entries, or no more than that one of these
 * projects has a new version ("Apache Arrow users gain the major 27.0.0 release.", 2026-12-22, from
 * release notes that are one link).
 */
export function isEmptyHighlight(projects: readonly string[]): (bullet: string) => boolean {
  const names = new Set(projects.flatMap(contentWords));
  return (bullet) =>
    PAGE_TALK.test(bullet) ||
    contentWords(stripEntryMarkers(bullet)).every(
      (w) => names.has(w) || RELEASE_WORDS.has(w) || /^v?\d+$/.test(w),
    );
}

// A title of at least this many content words also matches a bullet restating most of them
// (4 words of 3+ letters before stopwords were dropped).
const RESTATED_NAME_MIN_WORDS = 3;

/**
 * The Highlights before TABLES_MARKER (the whole text without one) without a bullet about a
 * `rows` entry: one linking its URL, naming it (word-bounded), or restating most of a longer
 * name's words (`restatesLead`). The prompt names these rows as no Highlight; this is the net for
 * a model that writes one anyway. Each drop is logged; when every bullet goes, NO_HIGHLIGHT_NOTE
 * stands in, so the section never reads empty. `alsoDrop` drops a
 * bullet for its own text (`isEmptyHighlight`, the data page's `isGroupOrAbsenceBullet`).
 */
export function dropNoHighlightRows(
  prose: string,
  rows: readonly NoHighlightRow[],
  tag: string,
  alsoDrop?: (bullet: string) => boolean,
): string {
  if (!rows.length && !alsoDrop) return prose;
  const at = prose.indexOf(TABLES_MARKER);
  const head = at === -1 ? prose : prose.slice(0, at);
  const about = (bullet: string) =>
    rows.some(
      (r) =>
        (r.url !== "" && bullet.includes(`](${r.url})`)) ||
        (r.story
          ? restatesLead(r.name, bullet) && restatesLead(bullet, r.name)
          : new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(r.name)}($|[^\\p{L}\\p{N}])`, "iu").test(bullet) ||
            (leadWords(r.name).size >= RESTATED_NAME_MIN_WORDS && restatesLead(r.name, bullet))),
    ) || alsoDrop?.(bullet) === true;
  // A bullet is its marker line and the indented lines continuing it.
  const lines = head.split("\n");
  const bullets: number[][] = [];
  let open: number[] | null = null;
  lines.forEach((line, n) => {
    if (/^\s*(?:[-*]|\d+\.)\s/.test(line)) bullets.push((open = [n]));
    else if (open && /^\s+\S/.test(line)) open.push(n);
    else open = null;
  });
  const textOf = (b: number[]) => b.map((n) => lines[n]!.trim()).join(" ");
  const dropped = bullets.filter((b) => about(textOf(b)));
  if (!dropped.length) return prose;
  for (const b of dropped)
    console.log(
      `  [${tag}] Highlight about a no-Highlight row or an absence dropped: ${textOf(b).slice(0, 80)}`,
    );
  const gone = new Set(dropped.flat());
  // The note takes the first dropped bullet's place when none is left.
  const kept = lines.flatMap((l, n) =>
    !gone.has(n)
      ? [l]
      : dropped.length === bullets.length && n === dropped[0]![0]
        ? [`- ${NO_HIGHLIGHT_NOTE}`]
        : [],
  );
  return `${kept.join("\n")}${at === -1 ? "" : prose.slice(at)}`;
}

// A period after one of these, or inside a dotted abbreviation (U.S., E.U.), ends no
// sentence: Data & AI Policy prose cites "Art. 50", "the U.S. Senate" and
// deadlines such as "closes Nov. 9". A sentence that really ends on "Dec." runs on.
const ABBREVIATIONS = new Set([
  ...["jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"],
  "sec",
  "para",
  "fig",
  "art",
  "no",
  "nr",
  "e.g",
  "i.e",
  "vs",
  "etc",
  "inc",
  "cf",
  "approx",
  "dr",
  "mr",
  "ms",
  "st",
]);
const FAILURE_NOTICES = new Set<string>(Object.values(MSG));

/**
 * The first sentence of an article's lede: the paragraph under the rule that closes the page's
 * head (H1, report bar, meta line), as plain text; null when the page has no such paragraph.
 * A heading the model put above its lede, against the prompt, is passed over.
 */
export function ledeHighlight(md: string): string | null {
  const lines = md.split("\n");
  const rule = lines.findIndex((l) => l.trim() === "---");
  if (rule < 0) return null;
  const block: string[] = [];
  for (const raw of lines.slice(rule + 1)) {
    const line = raw.trim();
    // Headings above the lede, and the security banner, which older pages have here.
    const isBanner = line === ">" || line.startsWith(`> ${SECURITY.bannerMarker}`);
    if ((line.startsWith("#") || isBanner) && !block.length) continue;
    if (line.startsWith("#") || line === "---") break;
    if (!line) {
      if (block.length) break;
      continue;
    }
    block.push(line);
  }
  return firstSentence(block.join(" "));
}

/**
 * Markdown text as plain text: list marker, links, bold, italics, ⚠️ and backticks removed. Emphasis
 * is stripped outside code spans only, so `__init__.py` and `*.py` keep their underscores and stars.
 */
function plainText(block: string): string {
  return block
    .replace(/^([-*]|\d+[.)])\s+/, "")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, "$1")
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2
        ? part.slice(1, -1)
        : part
            .replace(/\*\*|__/g, "")
            .replace(/(^|[\s(])[*_]([^*_]+)[*_](?=[\s.,;:!?)]|$)/g, "$1$2")
            .replace(/⚠️\s*/g, ""),
    )
    .join("")
    .trim();
}

/** A paragraph's first sentence as plain text; null for none or a failure notice. */
function firstSentence(block: string): string | null {
  const plain = plainText(block);
  if (!plain || FAILURE_NOTICES.has(plain)) return null;
  for (const m of plain.matchAll(/[.!?](?=\s|$)/g)) {
    const word = plain.slice(0, m.index).split(/\s/).pop() ?? "";
    if (m[0] === "." && (/\.[A-Za-z]$/.test(word) || ABBREVIATIONS.has(word.toLowerCase()))) continue;
    return plain.slice(0, m.index + 1);
  }
  return plain;
}

const UNCONFIRMED = plainText(SECURITY.unconfirmed);

/**
 * The items of a report's `## Highlights` as plain text: each bullet, or each paragraph of a prose
 * section (Data & AI Policy), whole and with its going-away sign. NO_HIGHLIGHT_NOTE, a failure notice and
 * an unconfirmed security claim are no items.
 */
function highlightItems(md: string): string[] {
  const section = highlightsSection(md);
  if (!section) return [];
  // Checked on the Markdown: the notices and the claim's marker carry ⚠️ and emphasis.
  return sectionItems(section)
    .map((item) => item.md)
    .filter(
      (md) => md !== NO_HIGHLIGHT_NOTE && !FAILURE_NOTICES.has(md) && !plainText(md).includes(UNCONFIRMED),
    )
    .map((md) => signHighlight(plainText(md)))
    .filter((text) => text !== "");
}

/**
 * A Highlights section's items (its heading line first): each bullet or paragraph as one line of
 * Markdown, without its list marker, and whether it is a bullet.
 */
function sectionItems(section: string): { md: string; bullet: boolean }[] {
  const items: string[][] = [];
  let open: string[] | null = null;
  for (const raw of section.split("\n").slice(1)) {
    const line = raw.trim();
    // An indented line, a nested bullet too, continues the item above it.
    if (!line) open = null;
    else if (open && (/^\s/.test(raw) || !/^([-*]|\d+[.)])\s/.test(line)))
      open.push(line.replace(/^([-*]|\d+[.)])\s+/, ""));
    else items.push((open = [line]));
  }
  return items.map((lines) => {
    const md = lines.join(" ");
    const bullet = /^([-*]|\d+[.)])\s/.test(md);
    return { md: bullet ? md.replace(/^([-*]|\d+[.)])\s+/, "") : md, bullet };
  });
}

/**
 * One Highlight's link (highlight-entries.json): its text as highlights.json has it (a prose
 * section's: one sentence group, as `proseSegments` cut it) and the anchor of the entry it is
 * based on; null without one.
 */
export interface HighlightLink {
  text: string;
  entry: string | null;
}

/**
 * highlight-entries.json: each page's Highlight links (`takeEntryMarkers`) by page id, the keys of
 * highlights.json; a page without them is left out. One Highlight per line, so a diff stays readable.
 */
export function highlightEntriesFile(
  pages: readonly { id: string; highlightLinks?: HighlightLink[] }[],
): string {
  const withLinks = pages.filter((p) => p.highlightLinks?.length);
  if (!withLinks.length) return "{}\n";
  const page = (p: (typeof withLinks)[number]) =>
    `  ${JSON.stringify(p.id)}: [\n${(p.highlightLinks ?? []).map((l) => `    ${JSON.stringify(l)}`).join(",\n")}\n  ]`;
  return `{\n${withLinks.map(page).join(",\n")}\n}\n`;
}

/**
 * A Highlights section (heading first) without its entry markers, and the link of each bullet in
 * order; of a prose section (Data & AI Policy), of each sentence group ending in a marker. A bullet
 * or group with no number or one `index` lacks gets no link and is logged; NO_HIGHLIGHT_NOTE and a
 * failure notice are no Highlight to link.
 */
export function takeEntryMarkers(
  section: string,
  index: EntryIndex,
  tag: string,
): { section: string; links: HighlightLink[] } {
  const clean = stripEntryMarkers(section);
  const links: HighlightLink[] = [];
  for (const { md, bullet } of sectionItems(section)) {
    for (const part of bullet ? [md] : proseSegments(md)) {
      const shown = stripEntryMarkers(part).trim();
      const text = signHighlight(plainText(shown));
      if (!text || shown === NO_HIGHLIGHT_NOTE || FAILURE_NOTICES.has(shown)) continue;
      const ref = entryOf(part, index);
      if ("missing" in ref) console.log(`  [${tag}] Highlight without an entry number: ${text.slice(0, 80)}`);
      if ("unknown" in ref)
        console.log(`  [${tag}] Highlight with an unknown entry number ${ref.unknown}: ${text.slice(0, 80)}`);
      links.push({ text, entry: "anchor" in ref ? ref.anchor : null });
    }
  }
  return { section: clean, links };
}

/**
 * highlights.json: each page's first HIGHLIGHTS_MAX_PER_REPORT Highlights as the page wrote them,
 * and Weekly Diff's lede sentence (`ledeHighlight`). No model restates them: on 2026-11-21 that
 * call reasoned past its budget twice and two pages went out without highlights, and a restatement
 * could state what the page did not. A page without a Highlights section (the archive before
 * October 2026) gets no entry.
 */
export function pageHighlights(reportContents: Record<string, string>): ReportHighlights {
  const out: ReportHighlights = {};
  for (const [id, content] of Object.entries(reportContents)) {
    // A day before the page-id rename (scripts/regen-highlights.ts) names Weekly Diff by its old id.
    const items = LEDE_HIGHLIGHT_REPORTS.has(currentReportId(id))
      ? [ledeHighlight(content)].filter((h): h is string => h !== null)
      : highlightItems(content).slice(0, HIGHLIGHTS_MAX_PER_REPORT);
    if (items.length) out[id] = items;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Weekly Diff: the week's article
// ---------------------------------------------------------------------------

/** How the article's source (`buildWeekSource`, src/weekly/source.ts) is laid out. */
export const WEEK_SOURCE_NOTE = `Each item has its kind, source, date and link, a "digest:" line, and a "text:" line with what its source gave: release notes, an issue's body, a feed entry, a page's description. The "digest:" line is written by the digest's code, not by a model: the section that showed the item, 🔓 for a security event, ⚠️ for a deprecation, retirement or behavior change, 🤖 for an AI feature in a data platform, a story's points and comments, a hot issue's totals and gain. A community story "shown under Overview" stood on no page: it is one of its day's most discussed. A claim marked "not confirmed" is its author's alone. A text that ends with "[…cut]" is incomplete.`;

const fidelityRulesWithout = (...left: string[]): string =>
  SOURCE_FIDELITY_RULES.filter((rule) => !left.includes(rule))
    .map((r) => `- ${r}`)
    .join("\n");
// One fidelity rule forbids a trend claim over co-occurring items. The article and Trends' Signals
// may make one as an interpretation, so their own rules replace it. The article also ends its
// sections with advice, which another rule forbids: with it in the prompt, few did.
const trendsFidelityRules = fidelityRulesWithout(NO_TREND_RULE);
const articleFidelityRules = fidelityRulesWithout(NO_TREND_RULE, NO_ADVICE_RULE);

const namedEvents = (security: SecurityEvent[]): string =>
  security.map((e) => `"${e.title}" (${e.url})`).join("; ");

/**
 * Weekly Diff: one article on the week, written from the source texts of the shown items by a
 * stronger model than the rest of the pipeline uses (src/weekly/writer.ts). Facts rest on rows
 * and link them; the writer's reading is set in italics, and only that. The lab
 * (`.scratch/weekly-diff/`) measured prompt v3 on 2026-11-16: at high effort three articles drew 0 to
 * 2 major flags each from two judges. This is v7: advice at the end of a section, every start date, the
 * talked-about stories, EU and Dutch rules that concern the reader, and `security`, the week's events by name.
 * Neither it nor Trends' prose prompt asks for short sentences: the pages were hard to follow with that rule.
 */
export const buildWeeklyArticlePrompt = (
  source: string,
  from: string,
  dateStr: string,
  security: SecurityEvent[] = [],
): string => `You write "Weekly Diff", the weekly article of Daily Diff, a digest for data and AI practitioners in two equal halves: data (data platforms and the open-source data stack) and AI (agents and models). The reader works with Databricks, Snowflake, the cloud data platforms, the open-source data stack, coding agents and LLM APIs, works in the EU and the Netherlands, and did not read every daily page.

Below are the items the digest showed from ${from} to ${dateStr}, by day and page. ${WEEK_SOURCE_NOTE} After the items come the weekly Trends tables and the open Data & AI Policy dates. They are your only source. A "row" in the rules below is one such item or one table row. State nothing about the part of a text that was cut. An issue's body is its reporter's account, and a story's text is its page's own description.

Write one article of ${ARTICLE_WORDS.min}–${ARTICLE_WORDS.max} words on what changed this week and what it means for this reader.

Shape:
- No title. Open with a lede of 2–3 sentences that names the week's main developments. The lede only reports: it links two developments ("followed", "after", "ahead of", "in response to") only when a row states that link.
- Then ${ARTICLE_SECTIONS.min}–${ARTICLE_SECTIONS.max} sections, each under a \`## \` heading that names its subject in a plain noun phrase. Choose the sections by what mattered this week, not one per page: a section may draw on several pages and days, and a page with nothing that matters is left out. Data and AI have equal standing: neither half is the default subject, and a data development is not framed as an AI story.
- Paragraphs of prose only. No bullet or numbered list anywhere, not for three changes or figures of one kind either: put them in sentences. No bold text, no tables, no closing summary.
- Select. Most rows do not belong in the article. First comes what changes what the reader does or decides (security events, breaking changes, deprecations with a date, deadlines, changed prices or defaults), then a development with rows on several days, then the movements the Trends tables show in figures.
- Rules of the EU and the Netherlands bind this reader. Tell a decision, fine, ruling or guidance of theirs on data or AI, or a rule that starts to apply within a month, when it changes what a company that builds data platforms or uses AI must do, may do or pays. Leave out rules and consultations that concern only others (the police, health care, asylum). Two or more rules that do concern this reader get a section of their own. One alone goes in the section it touches: a rule on cloud contracts belongs with the data platforms.
- Several community stories on one subject, on several days, are a development too: tell it once, with its largest stories and their points, as what their authors say and what readers voted for, never as a fact about the company. When a figure of the week concerns the same tool or company, put the two in one section, side by side: neither is the cause of the other. Such a section gives way to changes the reader must act on and to EU and Dutch rules.

Facts:
- Every factual statement rests on a row of the source and links it once, with that row's own link, on the name of the thing.
- Of an item whose text is "${NO_TEXT}" you have the title alone: tell it as what that page claims, or leave it out.
- Nothing from your own knowledge: state nothing about a company, product, model or law that the source does not say, however well known.
- Copy figures exactly, with their unit and their window ("in the last 7 days", "on 2026-11-15"). A rank or a change keeps the basis its row gives ("week #3", "+46% vs previous week").
- Make a comparison ("the largest", "more than") only when one table of the source shows it. Before you state a count ("3 of the top 20", "four releases"), go through every row you count.
- Give every date on which something starts to apply, ends or becomes a duty, with what it covers: when a row gives one date for new accounts and another for existing ones, or a limit that starts later, state each. "On or after" a date stays "on or after".
- Give an event's date only when its row states one, and write every date as an ISO date (2026-11-30), also when the source spells it out. The date of a page is the day the digest reported the item, not the day it happened.
- Describe a model, product, company or document in the source's words only: no "low-cost", "frontier", "flagship" or "draft" that its row does not use.
- A description belongs to the page it comes from: a listing's or a story's text is that page's wording, not the statement of the company it describes.
- Two rows are about the same thing only when the source says so: never join a write-up, a CVE, an issue or a release that the source lists apart.
${articleFidelityRules}

Analysis:
- The article interprets: what a development means for this reader, how items connect, where a market moves. End each section with 1–3 sentences of interpretation, of which the last says who should do what: the teams its facts concern ("teams that create tokens from CI/CD") and the step those facts call for, before the date that matters. When they call for no step, it says who should watch what.
- Set every sentence of interpretation in *italics*, and nothing else in italics. The reader tells your reading from the reported facts by the italics alone.
- An interpretation rests on facts stated in its own section. Word it as a reading ("this suggests", "a likely reason", "worth watching"), no stronger than its facts: the figures of one week carry a reading about that week. When a figure is too thin for a reading, give none, instead of saying what it does not show.
- Check each premise against its row before you write the reading: its date (an event dated before a change does not follow from it, and a date months away is not "this month"), its count, and its scope (a few items in two projects are not a whole market).
- No forecast stated as certain, no advice its section's facts do not support ("audit now", "upgrade immediately"), and no interpretation that needs a fact from outside the source to hold.

Style:
- Plain words, active voice. No hype, no scene-setting ("In a week where …"), no rhetorical questions.
- Write about the developments, never about the digest, its pages or what they lack.

SOURCE

${source}

END OF THE SOURCE
${
  security.length
    ? `
These items are the week's security events: ${namedEvents(security)}.
Tell each one that puts users of a tool, registry or service at risk, when this reader may use it, in one to three sentences: who is exposed, how, and what its source says to do. Several flaws in one package or project share those sentences, each with its link: what they allow, and the one version that fixes them all, or that there is none yet. Leave version ranges and CVE numbers to the links. Leave out an event that puts no user at risk, such as a lawsuit. Several on one kind of tool make a section. They come before rules, community stories and market figures.
`
    : ""
}
Write the article now. Before you answer, check it: at most ${ARTICLE_WORDS.max} words; no list and no bold text; ${security.length ? "each security event above on what this reader may use; " : ""}every start and end date of the changes you tell; each section ends in italics with who should do what.`;

/**
 * The writer's one revision of an article that breaks its format (`articleIssues`). Without the
 * source: it may reword and cut, and `isRevisionOf` refuses a figure or link the draft does not have,
 * or the loss of one of the `security` events it tells.
 */
export const buildArticleRevisionPrompt = (
  article: string,
  issues: string[],
  security: SecurityEvent[] = [],
): string => `Below is "Weekly Diff", the weekly article of a digest for data and AI practitioners. Its format is wrong in ${issues.length === 1 ? "one point" : `${issues.length} points`}:

${issues.map((i) => `- ${i}`).join("\n")}

Put that right and change nothing else:
- Add no fact, figure, date, link, heading or opinion. Copy what stays word for word where you can.
- Keep every date on which something starts, ends or becomes a duty, and what it covers.${
  security.length
    ? `
- Keep each of these security events, with its link, who is exposed and what to do, though fewer words may say it: ${namedEvents(security)}.`
    : ""
}
- Keep each fact's link on the name it stands on, and the sentences of interpretation in *italics*: each section ends with them.

Return the whole article, and nothing else.

ARTICLE

${article}`;

// ---------------------------------------------------------------------------
// Trends: Models
// ---------------------------------------------------------------------------

/**
 * Weekly Trends' Hugging Face table: one summary per numbered release row
 * (`hfReleaseRows`); code renders the table (`renderHfTable`), its ranks,
 * figures and 🔥. The input has no tags: on 2026-10-26 the summaries printed
 * `model_type` tags ("Qwen 3.5" for Qwen3.8-27B, "Spark 2.5" for Spark-X2.6-4B).
 */
export function buildHfSummariesPrompt(rows: Numbered<HfRow>[], dateStr: string): string {
  const list = rowList(rows, (m) =>
    [
      m.id,
      `task: ${m.pipelineTag || "unknown"}`,
      m.parameters !== null ? `parameters: ${formatParameters(m.parameters, m.id)}` : "",
      license(m.tags),
    ]
      .filter(Boolean)
      .join(" | "),
  );
  return `You are an AI model ecosystem analyst. Below are ${rows.length} numbered models trending on the Hugging Face Hub, week ending ${dateStr}, each with its task (pipeline tag), parameter count and license where known.

${list}

${summaryLine("one sentence")}: what the model is, from its task, size, license and name only (e.g. "27B image-text-to-text model, Apache-2.0 license."). You have no model card: say nothing else about it.
- Keep both sizes of a model that has two: "35B (56B in its files)" is "35B image-text-to-text model (56B in its files)".
- No use the task does not name (not "style transfer" for image-to-image) and no quality or speed word ("high-quality", "sophisticated", "efficient", "powerful").
- Never name a base model, architecture, family or version the model's name does not state.
- No likes, download or rank figures: the table shows them.
- If the task is unknown and the name says nothing about what the model does, write \`N: —\`.
${summaryOutputRule(rows.length)}
- English.
`;
}

/** "Apache-2.0 license" from a `license:` tag; "" without one. */
function license(tags: string[]): string {
  const tag = tags.find((t) => t.startsWith("license:"));
  return tag ? `license: ${tag.slice("license:".length)}` : "";
}
