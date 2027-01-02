import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { captureProblem, checkArtifacts, secretsIn, secretsOf } from "../../cli/check-artifacts.ts";

const VALUE = "not-a-real/credential+1";
const SECRETS = new Map([["JEV", VALUE]]);
const call = (over: object = {}) =>
  JSON.stringify({ label: "daily-editor", maxTokens: 1, prompt: "public", output: "text", ...over });

let dir: string;
const write = (name: string, content: string | Buffer): string => {
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
};
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "artifacts-"));
});
afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("secretsOf", () => {
  it("takes the SECRET_ variables that hold a value long enough to be one", () => {
    const env = { SECRET_JEV: VALUE, SECRET_UNSET: "", SECRET_SHORT: "abc", OTHER: VALUE };
    expect([...secretsOf(env)]).toEqual([["JEV", VALUE]]);
  });
});

describe("secretsIn", () => {
  it.each([
    ["as it is", VALUE],
    ["in a URL", encodeURIComponent(VALUE)],
    ["in base64", Buffer.from(VALUE).toString("base64")],
    ["behind one byte in base64", Buffer.from(`:${VALUE}`).toString("base64")],
    ["as a Basic auth header", Buffer.from(`user:${VALUE}:x`).toString("base64")],
    ["in base64url", Buffer.from(`ab${VALUE}`).toString("base64url")],
  ])("finds a value %s", (_how, form) => {
    expect(secretsIn(`before ${form} after`, SECRETS)).toEqual(["JEV"]);
  });

  it("finds nothing in public text", () => {
    expect(secretsIn("a release note about credentials", SECRETS)).toEqual([]);
  });
});

describe("captureProblem", () => {
  it("lets every call of the published runs through", () => {
    const labels = fs
      .readdirSync("digests")
      // Agent tooling's call was named "infra" before.
      .filter((d) => d >= "2026-12-20" && d.startsWith("202"))
      .map((d) => `digests/${d}/llm-trace.json`)
      .filter((file) => fs.existsSync(file))
      .flatMap((file) => (JSON.parse(fs.readFileSync(file, "utf8")) as { calls: { label: string }[] }).calls)
      .map((c) => c.label);
    expect(labels.length).toBeGreaterThan(50);
    const refused = labels.filter((label) => captureProblem("001-x.json", call({ label })));
    expect([...new Set(refused)]).toEqual([]);
  });

  it("refuses an unknown call, an unknown field and a file of another kind", () => {
    expect(captureProblem("001-mail.json", call({ label: "mail-digest" }))).toMatch(/PUBLIC_CALLS/);
    expect(captureProblem("001-daily.json", call({ headers: {} }))).toBe("unknown field headers");
    expect(captureProblem("001-daily.json", "{")).toBe("not readable as JSON");
    expect(captureProblem("notes.txt", "text")).toBe("no captured call");
  });
});

describe("checkArtifacts", () => {
  it("deletes a prompt and a gzipped recording that hold a secret, and keeps the others", () => {
    const leaking = write("llm/001-daily-editor.json", call({ prompt: `see ${VALUE}` }));
    const clean = write("llm/002-daily-writer.json", call());
    const recording = write("recording.json.gz", gzipSync(JSON.stringify({ body: VALUE })));
    const deleted = checkArtifacts([recording], path.join(dir, "llm"), SECRETS);
    expect(deleted.map((d) => d.file).sort()).toEqual([leaking, recording].sort());
    expect(JSON.stringify(deleted)).not.toContain(VALUE);
    expect([leaking, clean, recording].map((f) => fs.existsSync(f))).toEqual([false, true, false]);
  });

  it("checks nothing for a run that stopped before it wrote an artifact", () => {
    expect(checkArtifacts([path.join(dir, "missing.gz")], path.join(dir, "none"), SECRETS)).toEqual([]);
  });

  it("fails, so nothing is uploaded, without a secret to look for or on a file it cannot read", () => {
    expect(() => checkArtifacts([], undefined, new Map())).toThrow(/nothing to look for/);
    expect(() => checkArtifacts([write("broken.gz", "no gzip")], undefined, SECRETS)).toThrow();
  });
});
