import fs from "node:fs";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";

/** The `env:` of the step named `stepName` in a workflow's only job. */
function stepEnv(workflow: string, stepName: string): Record<string, unknown> {
  const doc: unknown = yaml.load(fs.readFileSync(`.github/workflows/${workflow}`, "utf8"));
  const jobs = (
    doc as { jobs: Record<string, { steps: { name?: string; env?: Record<string, unknown> }[] }> }
  ).jobs;
  const step = Object.values(jobs)
    .flatMap((j) => j.steps)
    .find((s) => s.name === stepName);
  if (!step?.env) throw new Error(`${workflow} has no step "${stepName}" with an env`);
  return step.env;
}

// A replay writes every LLM text again, with the models the daily run uses.
describe("the replay workflow", () => {
  it("sets the daily run's LLM provider, models and reasoning effort", () => {
    const daily = stepEnv("daily-digest.yml", "Run daily digest");
    const replay = stepEnv("replay-digest.yml", "Replay");
    const llmKeys = Object.keys(daily).filter((k) => k === "LLM_PROVIDER" || k.startsWith("OPENROUTER_"));
    expect(llmKeys.length).toBeGreaterThan(0);
    for (const k of llmKeys) expect([k, replay[k]]).toEqual([k, daily[k]]);
  });
});
