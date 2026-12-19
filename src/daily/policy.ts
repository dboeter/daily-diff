/** Shared editorial guidance. Weights guide comparisons, never force a story into a quiet edition. */
export const EDITORIAL_POLICY = `What would a data engineer or AI practitioner in the Netherlands or EU regret missing this morning?
Compare consequences for actual work (30%), audience reach (20%), novelty since prior coverage (20%), urgency (15%) and significance of the new capability or constraint (15%). These are guides, not quotas. Consider data and AI equally. Popularity, vendor size and number of announcements confer no priority.
- Pick a lead only if it clearly outweighs the rest. A major new warehouse type can lead without any action. A narrow retirement can need action without leading.
- First find stories across all pages. Combine an event and its direct consequences when one specific factual sentence connects them. A model launch, provider availability and agent support for that model can be one story. A gateway launch and a warehouse launch at the same vendor are independent. When an official notice and a published report cover the same event, omit the published report unless it adds a concrete operational fact the official notice lacks; if it does, group them and state only that added fact in connection. Compare each with the strongest omitted story. Cut marginal ones instead of bundling unrelated updates. Before selecting another change from one vendor, compare its reach with the strongest missing development in the other half of the digest. A new capability that changes how people use a tool usually outranks a narrow integration.
- Leave cosmetic renames, routine patches and niche integrations on the topic pages. Prefer fewer stories over a catalogue. No section needs filling.
- COVERED BEFORE requires a material development or deadline now near. A change taking effect today is a development even if announced yesterday. State the difference today, including temporary exceptions. Earlier editions establish prior coverage only.
- ATTENTION means eligible, never required. Reserve it for an affected group with a concrete step or check and a documented consequence of inaction. A rename without migration stays out. A retired endpoint with a migration instruction and a cutoff qualifies. A report of a bug alone is not an instruction. Prioritize concrete migrations with a deadline over optional previews or distant administrative changes. Never infer advice.`;

// A vendor warning is a hint. Dated action rows can supply an imperative without a deprecation keyword.
const IMPACT =
  /\b(?:breaking changes?|breaks|deprecat\w*|retire\w*|end of support|ends? support|drops? support|drops? (?:the |a |an )?(?:\S+ )?fields?|replaced by|removes?|vulnerabilit\w*|CVE-\d+|no longer (?:record|support\w*|covered|work\w*)|stop(?:s)? working|stop being covered|will (?:be denied|fail|expire|stop|reject)|must (?:upgrade|migrate|rotate|update))\b/i;
// Remove only the negated phrase. "Retired without a migration path" and
// "retired with no change to other models" both still announce a retirement.
const NEGATED =
  /\b(?:no|without|not|never) (?:(?:a|an|any|be|being|planned|required|known|longer) )*(?:breaking changes?|deprecat\w*|retire\w*|end of support|ends? support|drops? support|drops? (?:the |a |an )?(?:\S+ )?fields?|replaced by|removes?|vulnerabilit\w*|migration|action|changes?|need to \w+)\b/gi;
const DATED_STEP =
  /\b(?:add|rebuild|migrate|rotate|switch|move|replace|upgrade|update|enable|configure|check|review|use)\b/i;

/** Require affirmative evidence even when a vendor row carries a warning marker. */
export function actionable(text: string, dated = false): boolean {
  const affirmative = text.replace(NEGATED, " ");
  return IMPACT.test(affirmative) || (dated && DATED_STEP.test(affirmative));
}
