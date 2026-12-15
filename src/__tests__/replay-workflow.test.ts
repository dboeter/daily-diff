import fs from "node:fs";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";

interface Step {
  name?: string;
  env?: Record<string, unknown>;
  run?: string;
  if?: string;
}

/** The step named `stepName` in a workflow's jobs. */
function stepOf(workflow: string, stepName: string): Step | undefined {
  const doc: unknown = yaml.load(fs.readFileSync(`.github/workflows/${workflow}`, "utf8"));
  return Object.values((doc as { jobs: Record<string, { steps: Step[] }> }).jobs)
    .flatMap((j) => j.steps)
    .find((s) => s.name === stepName);
}

/** The `env:` of the step named `stepName` in a workflow's only job. */
function stepEnv(workflow: string, stepName: string): Record<string, unknown> {
  const step = stepOf(workflow, stepName);
  if (!step?.env) throw new Error(`${workflow} has no step "${stepName}" with an env`);
  return step.env;
}

// A replay writes every LLM text again, with the models the daily run uses.
describe("the replay workflow", () => {
  it("sets the daily run's LLM provider, models and reasoning effort", () => {
    const daily = stepEnv("daily-digest.yml", "Run daily digest");
    const replay = stepEnv("replay-digest.yml", "Replay");
    const llmKeys = Object.keys(daily).filter((k) => k === "LLM_PROVIDER" || k.startsWith("OPENCODE_"));
    expect(llmKeys.length).toBeGreaterThan(1);
    for (const k of llmKeys) expect([k, replay[k]]).toEqual([k, daily[k]]);
  });

  it("signs in to OpenCode the same way", () => {
    const daily = stepOf("daily-digest.yml", "Sign in to OpenCode");
    expect(daily?.run).toBeTruthy();
    expect(stepOf("replay-digest.yml", "Sign in to OpenCode")).toEqual(daily);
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

// On 2026-12-15 a failed Telegram send skipped the step, and the day before's issues stayed open.
describe("the daily workflow's stale issues step", () => {
  it("runs whenever the push succeeded, a failed notification included", () => {
    expect(stepOf("daily-digest.yml", "Close stale issues")?.if).toBe(
      "${{ !cancelled() && steps.push.outcome == 'success' }}",
    );
  });
});
