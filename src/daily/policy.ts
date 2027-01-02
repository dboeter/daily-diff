import { daysBetween } from "../core/date.ts";
import { dateCandidates } from "../data/relevance.ts";

/** Shared editorial guidance. Weights guide comparisons, never force a story into a quiet edition. */
export const EDITORIAL_POLICY = `What would a data engineer or AI practitioner in the Netherlands or EU regret missing this morning?
Compare consequences for actual work (30%), audience reach (20%), novelty since prior coverage (20%), urgency (15%) and significance of the new capability or constraint (15%). These are guides, not quotas. Consider data and AI equally. Popularity, vendor size and number of announcements confer no priority.
- Always name a lead: the change with the largest consequence for the reader's own work today. A major new warehouse type can lead without any action. A narrow retirement can need action without leading.
- First find stories across all pages. Combine an event and its direct consequences when one specific factual sentence connects them. A model launch, provider availability and agent support for that model can be one story. A gateway launch and a warehouse launch at the same vendor are independent. When an official notice and a report cover the same event, omit the report unless it adds a concrete operational fact the official notice lacks; if it does, group them and state only that added fact in connection. Compare each with the strongest omitted story. Cut marginal ones instead of bundling unrelated updates. Before selecting another change from one vendor, compare its reach with the strongest missing development in the other half of the digest. A new capability that changes how people use a tool usually outranks a narrow integration.
- Complaints, opinions and accusations are not news, however many there are and however many votes they have: three anecdotes are no trend. Leave them on the topic pages, unless a notice, the maker or an outlet confirms what they say, or a report anyone can repeat shows a new risk to the reader's data, credentials or costs. Then the confirmed fact or the risk is the story, told as a report.
- "Discussed this week" lists the past week's most voted stories by title. They make a story only with the change they respond to, in its maker's own words: the maker's page among them, or an official notice or company announcement of today. A report or opinion piece does not back them. Then tell the theme once, when no earlier edition did: what changed, then how people who use it respond. Without an entry of today it also takes at least three titles over two or more days. Give it at most three of the titles: first the one on what changed, then the most telling responses. Never tell one of them alone; it is old news.
- Leave cosmetic renames, routine patches and niche integrations on the topic pages. Prefer fewer stories over a catalogue. No section needs filling. Before you add a story, ask whether the edition is better without it: a short edition of changes that matter is the best result, and one with filler is a failure.
- COVERED BEFORE requires a material development or deadline now near. A change taking effect today is a development even if announced yesterday. State the difference today, including temporary exceptions. Earlier editions establish prior coverage only.
- REMINDER marks an action an earlier digest told, now 60, 30 or 3 days before its date. Tell the ones that break existing work again in a sentence or two with the date. The calendar lists the others.
- ATTENTION means eligible, never required. Reserve it for an affected group with a concrete step or check and a documented consequence of inaction. A rename without migration stays out, and so does an export, flag or setting that only developers building on one small tool use. A retired endpoint with a migration instruction and a cutoff qualifies. A report of a bug alone is not an instruction. Prioritize concrete migrations with a deadline over optional previews or distant administrative changes. Never infer advice.`;

// A vendor warning is a hint. Dated action rows can supply an imperative without a deprecation keyword.
const IMPACT =
  /\b(?:breaking changes?|breaks|deprecat\w*|retire\w*|end of support|ends? support|drops? support|drops? (?:the |a |an )?(?:\S+ )?fields?|replaced by|removes?|vulnerabilit\w*|CVE-\d+|no longer (?:record|support\w*|covered|work\w*)|stop(?:s)? working|stop being covered|will (?:be denied|fail|expire|stop|reject)|must (?:upgrade|migrate|rotate|update))\b/i;
// Remove only the negated phrase. "Retired without a migration path" and
// "retired with no change to other models" both still announce a retirement.
const NEGATED =
  /\b(?:no|without|not|never) (?:(?:a|an|any|be|being|planned|required|known|longer) )*(?:breaking changes?|deprecat\w*|retire\w*|end of support|ends? support|drops? support|drops? (?:the |a |an )?(?:\S+ )?fields?|replaced by|removes?|vulnerabilit\w*|migration|action|changes?|need to \w+)\b/gi;
const DATED_STEP =
  /\b(?:add|rebuild|migrate|rotate|switch|move|replace|upgrade|update|enable|configure|check|review|use)\b/i;

/** Compliance programmes of other countries: a HIPAA setting led Needs attention on 2026-12-17. */
const FOREIGN_RULES = /\b(?:HIPAA|HITRUST|FedRAMP|CJIS|IRAP|GovCloud|Azure Government|US government)\b/i;

/** Whether a notice can concern the reader of `policy.reader_profile`: not one for workspaces under another country's rules. */
export const isForReader = (text: string): boolean => !FOREIGN_RULES.test(text);

const HAPPENED =
  /\b(?:is|are|was|were|been) (?:now )?(?:retired|removed|shut down|discontinued|disabled)\b|\bno longer (?:available|supported)\b/i;
/** Vendors publish a note a day or two after its date; older than that, who it broke knows. */
const NOTICE_MAX_AGE_DAYS = 2;

/** Whether a notice tells a change of some days ago (`changed`, ISO or "") and names no date to come. */
export function alreadyHappened(text: string, changed: string, date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(changed) || daysBetween(changed, date) <= NOTICE_MAX_AGE_DAYS) return false;
  const isUpcoming = /\bwill\b/i.test(text) || dateCandidates(text).some(({ iso }) => iso >= date);
  return HAPPENED.test(text) && !isUpcoming;
}

/** Days before its date on which an action an earlier digest opened comes back. */
const REMINDER_DAYS = [60, 30, 3];
/** A reminder stands for three runs: one can fail, and the editor can pass it over on a busy day. */
const REMINDER_RUNS = 3;

/** Whether an action `daysLeft` days before its date is to be told again; also on the day itself. */
export const isReminderDay = (daysLeft: number): boolean =>
  daysLeft === 0 || REMINDER_DAYS.some((d) => daysLeft <= d && daysLeft > d - REMINDER_RUNS);

/** Require affirmative evidence even when a vendor row carries a warning marker. */
export function actionable(text: string, dated = false): boolean {
  const affirmative = text.replace(NEGATED, " ");
  return IMPACT.test(affirmative) || (dated && DATED_STEP.test(affirmative));
}
