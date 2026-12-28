import type { AskJev } from "../../core/jev.ts";

/**
 * `ask`, a stub for the question on the whole list, with an answer to the one on a likely repeat and the
 * line it names: by default that it tells the same news, so the stub's repeats are dropped.
 */
export const withPairAnswer =
  (ask: AskJev, adds: "same_report" | "own_story" = "same_report"): AskJev =>
  async (state, questions, apiKey) =>
    "adds" in questions
      ? {
          model: "jev-test",
          answers: { adds: { choice: adds, confidence: 0.9, probabilities: { [adds]: 0.9 } } },
        }
      : ask(state, questions, apiKey);
