/**
 * The morning edition (`daily.md`): one short article over the day's full pages. An editor selects and groups
 * sources, a writer drafts only the assignments; code numbers the entries, checks the answer, and writes every link,
 * heading and date.
 */

import { LLM_TOKENS_LISTING, callLlm, markLlmFallback } from "../core/llm.ts";
import { type EditorialPlan, readPlan } from "./editor.ts";
import { assignedAnswer, composeEdition, parseAnswer } from "./article.ts";
import { dailyEntries } from "./entries.ts";
import { editorPrompt, writerPrompt } from "./prompt.ts";

const EDITOR = "daily-editor";
const WRITER = "daily-writer";

export interface DailyInput {
  date: string;
  /** Daily page id → its complete Markdown. */
  pages: Record<string, string>;
  /** The last two editions, or what a day without one showed. */
  previous: string[];
  /** The rows of `coming-up.json`. */
  comingUp: unknown[];
}

/**
 * The edition and its trace, or null (logged) when the day has no entries, the call fails or no story
 * passes the checks: the overview then shows the pages' highlights. Never throws, writes no file.
 */
export async function buildDaily(
  input: DailyInput,
): Promise<{ markdown: string; trace: unknown; plan: EditorialPlan } | null> {
  const { date, pages, previous, comingUp } = input;
  let label = EDITOR;
  try {
    const entries = dailyEntries(date, pages, previous);
    if (!entries.length) {
      console.log("  [daily] No entries on today's pages, no edition");
      return null;
    }
    console.log(`  [daily] Calling LLM with ${entries.length} entries...`);
    const plan = readPlan(
      await callLlm(editorPrompt(date, entries, previous), LLM_TOKENS_LISTING, label),
      entries,
    );
    if (!plan) {
      console.warn("  [daily] Malformed editor reply, no edition");
      return null;
    }
    if (!plan.lead && !plan.stories.length) {
      console.warn(`  [daily] No usable assignments for ${entries.length} entries, no edition`);
      return null;
    }
    label = WRITER;
    const answer = parseAnswer(await callLlm(writerPrompt(date, plan, entries), LLM_TOKENS_LISTING, label));
    if (!answer) {
      console.error("  [daily] The answer is not the JSON asked for, no edition");
      return null;
    }
    const edition = composeEdition(assignedAnswer(answer, plan), entries, comingUp, date, previous);
    if (!edition) {
      console.error("  [daily] No story passed the checks, no edition");
      return null;
    }
    const { markdown, words, stories, calendar } = edition;
    for (const s of stories)
      if (s.dropped_reason)
        console.warn(`  [daily] Story left out (${s.dropped_reason}): ${s.text.slice(0, 80)}`);
    const shown = new Set(stories.filter((s) => !s.dropped_reason).flatMap((s) => s.ids));
    return {
      markdown,
      plan,
      trace: {
        date,
        words,
        stories,
        calendar,
        entries: entries.map((e) => ({ ...e, rendered: shown.has(e.id) })),
      },
    };
  } catch (err) {
    console.error("  [daily] Edition failed", err instanceof Error ? err.name : "Unknown error");
    markLlmFallback(label);
    return null;
  }
}
