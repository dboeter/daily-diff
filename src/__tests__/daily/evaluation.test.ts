import { expect, it } from "vitest";
import { evaluateEdition } from "../../daily/evaluation.ts";

it("scores the lead, ignores calendar mentions and catches an unnecessary alert", () => {
  const results = evaluateEdition(
    "2026-12-16",
    "# Lakehouse RT\n\nLakehouse supports lineage.\n\n## Needs attention\n\nGenie Ontology changes name.\n\n## Coming up\n\nMore dates.",
  );
  expect(results.map((r) => r.pass)).toEqual([true, false, false, true]);
  expect(evaluateEdition("2026-12-16", "# Other\n\n## Coming up\n\nGenie Ontology")[2]?.pass).toBe(true);
});

it("does not award an alert check to an archive day with highlights only", () => {
  expect(evaluateEdition("2026-12-11", ["GPT-5"])[0]?.pass).toBeNull();
});
