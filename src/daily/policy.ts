/** Shared editorial guidance. Weights guide comparisons, never force a story into a quiet edition. */
export const EDITORIAL_POLICY = `What would a data engineer or AI practitioner in the Netherlands or EU regret missing this morning?
Compare consequences for actual work (30%), audience reach (20%), novelty since prior coverage (20%), urgency (15%) and significance of the new capability or constraint (15%). These are guides, not quotas. Consider data and AI equally. Popularity, vendor size and number of announcements confer no priority.
- Pick a lead only if it clearly outweighs the rest. A major new warehouse type can lead without any action. A narrow retirement can need action without leading.
- First find stories across all pages. Combine an event and its direct consequences when one specific factual sentence connects them. A model launch, provider availability and agent support for that model can be one story. A gateway launch and a warehouse launch at the same vendor are independent. Compare each with the strongest omitted story. Cut marginal ones instead of bundling unrelated updates. Before selecting another change from one vendor, compare its reach with the strongest missing development in the other half of the digest. A new capability that changes how people use a tool usually outranks a narrow integration.
- Leave cosmetic renames, routine patches and niche integrations on the topic pages. Prefer fewer stories over a catalogue. No section needs filling.
- COVERED BEFORE requires a material development or deadline now near. A change taking effect today is a development even if announced yesterday. State the difference today, including temporary exceptions. Earlier editions establish prior coverage only.
- ATTENTION means eligible, never required. Reserve it for an affected group with a concrete step or check and a documented consequence of inaction. A rename without migration stays out. A retired endpoint with a migration instruction and a cutoff qualifies. A report of a bug alone is not an instruction. Prioritize concrete migrations with a deadline over optional previews or distant administrative changes. Never infer advice.`;

// A vendor warning is a hint. Dated action rows can supply an imperative without a deprecation keyword.
const IMPACT =
  /\b(?:breaking changes?|breaks|deprecat\w*|retire\w*|end of support|removes?|vulnerabilit\w*|CVE-\d+|no longer (?:support\w*|covered|work\w*)|stop(?:s)? working|stop being covered|will (?:be denied|fail|expire|stop|reject)|must (?:upgrade|migrate|rotate|update))\b/i;
const NEGATED =
  /\b(?:no |without |does not |not (?:a |an )?)(?:[^.;]{0,40}\b)?(?:breaking|deprecat\w*|retire\w*|migration|action|change|required|impact)\b|\b(?:action|migration|changes?) (?:is |are )?not (?:needed|required)\b/i;

/** Require affirmative evidence even when a vendor row carries a warning marker. */
export function actionable(text: string, dated = false): boolean {
  return text
    .split(/[.;]|\bbut\b/i)
    .some(
      (part) =>
        !NEGATED.test(part) &&
        (IMPACT.test(part) ||
          (dated &&
            /\b(?:rebuild|migrate|rotate|switch|move|replace|upgrade|update|enable|configure|check|review|use)\b/i.test(
              part,
            ))),
    );
}
