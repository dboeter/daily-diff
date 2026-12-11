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

// The secret net deletes a recording that holds any listed value. An endpoint URL is public text that
// issues and docs quote (https://api.anthropic.com was in 2026-12-11's issue bodies, so that
// recording was deleted), and the recorder never records the LLM hosts anyway.
describe("the daily workflow's secret check", () => {
  it("checks credentials only, no endpoint URL", () => {
    const env = stepEnv("daily-digest.yml", "Check the network recording for secrets");
    const urls = Object.entries(env).filter(([, v]) => /_BASE_URL\b/.test(String(v)));
    expect(urls).toEqual([]);
  });
});
