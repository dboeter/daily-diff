import fs from "node:fs";
import yaml from "js-yaml";
import { describe, expect, it } from "vitest";

interface Step {
  name?: string;
  env?: Record<string, unknown>;
  run?: string;
  if?: string;
  id?: string;
  uses?: string;
  with?: Record<string, unknown>;
}

/** Every step of a workflow's jobs, in order. */
function stepsOf(workflow: string): Step[] {
  const doc: unknown = yaml.load(fs.readFileSync(`.github/workflows/${workflow}`, "utf8"));
  return Object.values((doc as { jobs: Record<string, { steps: Step[] }> }).jobs).flatMap((j) => j.steps);
}

/** The names of a workflow's steps, in order. */
const stepNames = (workflow: string): (string | undefined)[] => stepsOf(workflow).map((s) => s.name);

/** The step named `stepName` in a workflow's jobs. */
const stepOf = (workflow: string, stepName: string): Step | undefined =>
  stepsOf(workflow).find((s) => s.name === stepName);

/** The `env:` of the step named `stepName` in a workflow's only job. */
function stepEnv(workflow: string, stepName: string): Record<string, unknown> {
  const step = stepOf(workflow, stepName);
  if (!step?.env) throw new Error(`${workflow} has no step "${stepName}" with an env`);
  return step.env;
}

// A replay writes every LLM text again, with the models the daily run uses.
describe("the replay workflow", () => {
  it("sets the daily run's LLM providers, models and reasoning effort", () => {
    const daily = stepEnv("daily-digest.yml", "Run daily digest");
    const replay = stepEnv("replay-digest.yml", "Replay");
    const llmKeys = Object.keys(daily).filter((k) =>
      /^(LLM_(FALLBACK_)?PROVIDER$|OPENCODE_|OPENROUTER_)/.test(k),
    );
    expect(llmKeys.length).toBeGreaterThan(1);
    for (const k of llmKeys) expect([k, replay[k]]).toEqual([k, daily[k]]);
  });

  it("signs in to OpenCode the same way", () => {
    const daily = stepOf("daily-digest.yml", "Sign in to OpenCode");
    expect(daily?.run).toBeTruthy();
    expect(stepOf("replay-digest.yml", "Sign in to OpenCode")).toEqual(daily);
  });
});

describe("the daily workflow's OpenCode sign-in", () => {
  it("does not stop the run, which has a fallback provider", () => {
    expect(stepOf("daily-digest.yml", "Sign in to OpenCode")).toMatchObject({
      "continue-on-error": true,
      "timeout-minutes": 2,
    });
    expect(stepEnv("daily-digest.yml", "Run daily digest")).toHaveProperty("LLM_FALLBACK_PROVIDER");
  });
});

// An endpoint URL is public text that issues and docs quote (https://api.anthropic.com was in 2026-12-11's
// issue bodies, so that recording was deleted), and the recorder never records the LLM hosts anyway.
describe.each(["daily-digest.yml", "replay-digest.yml"])("the secret check of %s", (workflow) => {
  const CHECK = "Check the artifacts for secrets";

  it("looks for credentials only, no endpoint URL", () => {
    const env = stepEnv(workflow, CHECK);
    expect(Object.keys(env).filter((k) => k.startsWith("SECRET_")).length).toBeGreaterThan(3);
    expect(Object.values(env).filter((v) => /_BASE_URL\b/.test(String(v)))).toEqual([]);
  });

  it("stands before every upload, and nothing is uploaded unless it passed", () => {
    const steps = stepsOf(workflow);
    const check = steps.findIndex((s) => s.name === CHECK);
    const uploads = steps.flatMap((s, i) => (s.uses?.startsWith("actions/upload-artifact") ? [i] : []));
    expect(uploads.length).toBeGreaterThan(0);
    for (const i of uploads) {
      expect(i).toBeGreaterThan(check);
      expect(steps[i]?.if).toBe("${{ !cancelled() && steps.artifacts.outcome == 'success' }}");
    }
    // A failed check must not cost the readers their digest.
    expect(steps[check]).toMatchObject({ id: "artifacts", "continue-on-error": true });
  });
});

describe("the daily workflow's secret check", () => {
  it("knows every secret the build has", () => {
    const checked = Object.values(stepEnv("daily-digest.yml", "Check the artifacts for secrets")).map(String);
    const given = Object.entries(stepEnv("daily-digest.yml", "Run daily digest"))
      .filter(([k, v]) => String(v).includes("secrets.") && !k.endsWith("_BASE_URL"))
      .map(([, v]) => String(v));
    expect(given.length).toBeGreaterThan(5);
    expect(given.filter((v) => !checked.includes(v))).toEqual([]);
  });
});

// On 2026-12-15 a failed Telegram send skipped the step, and the day before's issues stayed open.
describe("the daily workflow's stale issues step", () => {
  it("runs whenever all of the day's issues were published, a failed notification included", () => {
    expect(stepOf("daily-digest.yml", "Close stale issues")?.if).toBe(
      "${{ !cancelled() && steps.publish.outcome == 'success' }}",
    );
  });
});

// Issues come from the committed pages, so a failed push must leave none behind, and a failed issue
// request must not cost the readers their notification.
describe("the daily workflow's issue publishing", () => {
  it("is a step of its own after the push, which the pipeline step cannot do", () => {
    const names = stepNames("daily-digest.yml");
    const publish = names.indexOf("Publish the issues");
    expect(publish).toBeGreaterThan(names.indexOf("Commit and push digest, manifest and feed"));
    expect(publish).toBeLessThan(names.indexOf("Close stale issues"));
    expect(stepOf("daily-digest.yml", "Publish the issues")?.run).toBe("pnpm publish-issues");
    expect(stepEnv("daily-digest.yml", "Run daily digest")).not.toHaveProperty("DIGEST_REPO");
    expect(stepEnv("daily-digest.yml", "Run daily digest")).toHaveProperty("DIGEST_FOOTER_REPO");
  });

  it("does not skip the messages when it fails", () => {
    expect(stepOf("daily-digest.yml", "Send the messages")?.if).toBe(
      "${{ !cancelled() && steps.install.outcome == 'success' }}",
    );
  });
});

// A failed Telegram send used to need the whole digest built again, or a command by hand.
describe("the daily workflow's delivery", () => {
  const jobs = (
    yaml.load(fs.readFileSync(".github/workflows/daily-digest.yml", "utf8")) as {
      jobs: Record<string, { if?: string; needs?: string | string[]; steps: Step[] }>;
    }
  ).jobs;
  const names = (job: string) => jobs[job]?.steps.map((s) => s.name) ?? [];

  it("is a job of its own, so it can be repeated without the build", () => {
    expect(names("digest")).toContain("Run daily digest");
    expect(names("digest").at(-1)).toBe("Commit and push digest, manifest and feed");
    expect(names("deliver")).toEqual(
      expect.arrayContaining([
        "Publish the issues",
        "Send the messages",
        "Deploy the site",
        "Wait until the site has the digest",
        "Record the deliveries",
      ]),
    );
    expect(names("deliver")).not.toContain("Run daily digest");
  });

  // The wait for the site can outlast the job, and a message whose record is lost is sent twice.
  it("pushes the record of the messages before anything else can cut the job off", () => {
    const steps = names("deliver");
    expect(steps.indexOf("Record the messages")).toBe(steps.indexOf("Send the messages") + 1);
    expect(stepOf("daily-digest.yml", "Record the messages")?.run).toBe("scripts/save-deliveries.sh");
    expect(stepOf("daily-digest.yml", "Record the deliveries")?.run).toContain("scripts/save-deliveries.sh");
    expect(fs.statSync("scripts/save-deliveries.sh").mode & 0o111).not.toBe(0);
  });

  it("sends again only on the first attempt: a re-run keeps the inputs", () => {
    expect(stepOf("daily-digest.yml", "Send the messages")?.run).toBe(
      "pnpm notify ${{ inputs.send_again && github.run_attempt == 1 && '--again' || '' }}",
    );
  });

  it("also runs for a digest an earlier run saved, and not after a failed build", () => {
    expect(jobs["deliver"]?.needs).toEqual(["guard", "digest"]);
    expect(jobs["deliver"]?.if).toBe(
      "${{ !cancelled() && needs.guard.result == 'success' && needs.digest.result != 'failure' }}",
    );
  });

  // A repeated job checks out the commit its run started from, which is older than the digest.
  it("reads the branch as it is now", () => {
    expect(jobs["deliver"]?.steps[0]?.with).toEqual({ ref: "${{ github.ref_name }}" });
  });
});
