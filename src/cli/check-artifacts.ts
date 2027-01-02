/**
 * Deletes what must not be uploaded from the run's artifacts. The repo is public, so anyone signed in can
 * download an artifact, and an upload cannot be taken back.
 *
 * Usage: tsx src/cli/check-artifacts.ts [--prompts <dir>] [<file or folder>...]
 *
 * - Every file, gzipped or not, is searched for the value of each SECRET_* variable, also as base64 or
 *   URL-encoded; a file that holds one is deleted.
 * - In the `--prompts` folder (`LLM_CAPTURE_DIR`) only a known call's file with known fields stays
 *   (PUBLIC_CALLS): a prompt built from something private must be allowed here before it is uploaded.
 *
 * Exits non-zero when a file cannot be checked or there is no secret to look for. The workflows upload only
 * after an exit of 0.
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { SECTION_KEYS } from "../core/config.ts";

const SECRET_PREFIX = "SECRET_";
/** A shorter value is no credential, and turns up in any text. */
const SECRET_MIN_CHARS = 8;

/** The calls whose prompts hold public pages, feeds and posts only, by `callLlm`'s label. */
const PUBLIC_CALLS: ReadonlySet<string> = new Set([
  ...SECTION_KEYS,
  ...SECTION_KEYS.map((key) => `data-${key}`),
  "agents-highlights",
  "daily-editor",
  "daily-writer",
  "data-highlights",
  "data-vendor-summaries",
  "models-highlights",
  "models-summaries",
  "policy",
  "policy-summaries",
  "spotted-summaries",
  "stack-highlights",
  "stack-summaries",
  "trending-summaries",
  "trends",
  "trends-check",
  "trends-hf-summaries",
  "trends-summaries",
  "weekly",
  "weekly-revision",
]);
/** What `captureCall` (`src/core/llm.ts`) writes of a call. */
const CAPTURE_FIELDS: ReadonlySet<string> = new Set([
  "label",
  "maxTokens",
  "prompt",
  "output",
  "via",
  "fallback",
]);

/** The secrets to look for, by name; an unset one is "" in a workflow and left out. */
export function secretsOf(env: NodeJS.ProcessEnv): Map<string, string> {
  return new Map(
    Object.entries(env).flatMap(([name, value = ""]) =>
      name.startsWith(SECRET_PREFIX) && value.length >= SECRET_MIN_CHARS
        ? [[name.slice(SECRET_PREFIX.length), value] as const]
        : [],
    ),
  );
}

/**
 * The characters of a base64 text that only this value decides, after each number of bytes that can stand
 * before it in a group of three: a Basic auth header encodes "user:token" as one text.
 */
function base64Forms(value: string, encoding: "base64" | "base64url"): string[] {
  const bytes = Buffer.from(value, "utf8");
  return [0, 1, 2].map((before) => {
    const text = Buffer.concat([Buffer.alloc(before), bytes]).toString(encoding);
    return text.slice(Math.ceil((before * 8) / 6), Math.floor(((before + bytes.length) * 8) / 6));
  });
}

/** A value as a request or a file can carry it. */
const formsOf = (value: string): string[] => [
  value,
  encodeURIComponent(value),
  JSON.stringify(value).slice(1, -1),
  ...base64Forms(value, "base64"),
  ...base64Forms(value, "base64url"),
];

/** The names of the secrets a text holds. */
export const secretsIn = (text: string, secrets: ReadonlyMap<string, string>): string[] =>
  [...secrets].flatMap(([name, value]) => (formsOf(value).some((form) => text.includes(form)) ? [name] : []));

/** Why a captured call may not be uploaded; null when it may. */
export function captureProblem(name: string, text: string): string | null {
  if (!/^\d{3}-[\w.-]+\.json$/.test(name)) return "no captured call";
  let call: unknown;
  try {
    call = JSON.parse(text);
  } catch {
    return "not readable as JSON";
  }
  if (typeof call !== "object" || call === null || !("label" in call)) return "no captured call";
  const extra = Object.keys(call).filter((field) => !CAPTURE_FIELDS.has(field));
  if (extra.length) return `unknown field ${extra.join(", ")}`;
  return PUBLIC_CALLS.has(String(call.label)) ? null : `call "${String(call.label)}" is not in PUBLIC_CALLS`;
}

const filesIn = (target: string): string[] =>
  !fs.existsSync(target)
    ? []
    : fs.statSync(target).isDirectory()
      ? fs
          .readdirSync(target, { recursive: true, withFileTypes: true })
          .filter((f) => !f.isDirectory())
          .map((f) => path.join(f.parentPath, f.name))
      : [target];

function textOf(file: string): string {
  const bytes = fs.readFileSync(file);
  return (file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("utf8");
}

/**
 * Checks every file under `targets` and the captured calls under `prompts`, and deletes the ones that may not
 * be uploaded. Returns what it deleted and why, never a secret's value. Throws on a file it cannot read.
 */
export function checkArtifacts(
  targets: string[],
  prompts: string | undefined,
  secrets: ReadonlyMap<string, string>,
): { file: string; why: string }[] {
  if (!secrets.size) throw new Error(`no ${SECRET_PREFIX}* variable is set: nothing to look for`);
  const captured = new Set(prompts ? filesIn(prompts) : []);
  return [...new Set([...captured, ...targets.flatMap(filesIn)])].flatMap((file) => {
    const text = textOf(file);
    const found = secretsIn(text, secrets);
    const why = found.length
      ? `holds the value of ${found.join(", ")}`
      : captured.has(file)
        ? captureProblem(path.basename(file), text)
        : null;
    if (!why) return [];
    fs.rmSync(file);
    return [{ file, why }];
  });
}

function main(args: string[]): void {
  const at = args.indexOf("--prompts");
  const prompts = at === -1 ? undefined : args[at + 1];
  const targets = args.filter((_, i) => at === -1 || (i !== at && i !== at + 1));
  const deleted = checkArtifacts(targets, prompts, secretsOf(process.env));
  for (const { file, why } of deleted) console.log(`::error::${file} ${why}: deleted, not uploaded`);
  console.log(`[check-artifacts] ${deleted.length} file(s) deleted`);
}

// Imported by its test: run only as the script.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
