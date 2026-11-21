/**
 * Record a run's network responses, and serve them back on a replay (`.scratch/replay/spec.md`).
 *
 * The wrapper sits on `globalThis.fetch`, below every fetcher, so a replay runs all selection code
 * again: a capture of the fetched data would replay the old selection. `DIGEST_RECORD=<file>`
 * records; `DIGEST_REPLAY=<file>` serves, a miss failing as a network error, so the fetcher returns
 * its empty value as on a failed day.
 *
 * The daily workflow uploads the recording as an artifact of a public repo, so it holds no request
 * headers, redacts key-like query parameters, and leaves out what could carry private data: every
 * LLM call (prompts are in the `llm-prompts` artifact), every write, and the AgentMail inbox with
 * the links taken from its mail. Recording must never change the run: its errors are logged, and
 * its tap passes every byte on as it comes.
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

type Fetch = typeof fetch;

/** Response headers some fetcher reads (`headers.get(`): store more when a fetcher reads more. */
const KEPT_HEADERS = ["content-type", "retry-after"];

/** POST requests that read data (Jev answers, the EUR-Lex SPARQL query); every other POST is a write or an LLM call. */
const RECORDED_POST_HOSTS = ["api.typesafe.ai", "publications.europa.eu"];

const JEV_HOST = "api.typesafe.ai";

/** The optional source keys: a source without its key is never asked, so a replay sets the same ones. */
export const SOURCE_KEYS = ["TYPESAFE_API_KEY", "PLURAL_API_KEY", "USA_GOV_API_KEY", "AGENTMAIL_API_KEY"];

/**
 * Never recorded, never served: the LLM endpoints (OpenRouter's catalog is data, its chat path is
 * not) and AgentMail, whose mail is the maintainer's inbox. The Commission's redirect links come
 * from that mail and may carry a subscriber id.
 */
const DEFAULT_LLM_PREFIXES = [
  "https://api.anthropic.com/",
  "https://api.openai.com/",
  "https://api.deepseek.com/",
  "https://models.github.ai/",
  "https://openrouter.ai/api/v1/chat/",
  "https://openrouter.ai/api/v1/completions",
  "https://openrouter.ai/api/v1/responses",
  ".aliyuncs.com",
];
const PRIVATE_URL = [/^https:\/\/api\.agentmail\.to\//, /\/redirection\/item\//];

/** Query parameters whose value is a secret wherever they appear. */
const SECRET_PARAM = /^(api[_-]?key|apikey|key|token|access_token|secret|client_secret)$/i;

export interface RecordedResponse {
  status: number;
  /** The final URL after redirects (`commission-mail.ts` reads `res.url`), redacted. */
  url: string;
  headers: Record<string, string>;
  body: string;
}

export interface Recording {
  version: 1;
  /** The run's pinned clock (`clock.ts`), so a replay builds the same `since=` URLs. */
  startedAt: string;
  /** The commit the run checked out: its `digests/` is the state the run started from. */
  sha: string;
  date: string;
  /** The source keys the run had (names only), so a replay asks the same sources: `SOURCE_KEYS`. */
  keys: string[];
  /** `DIGEST_FORCE_WEEKLY` was set: the replay sets it too, else a forced weekly day replays as a daily one. */
  forceWeekly: boolean;
  /** Request key → responses in the order they came, as retries repeat a key. */
  entries: Record<string, RecordedResponse[]>;
}

export interface RecordingOptions {
  /** URL prefixes, or host suffixes starting with ".", that go live and are never recorded. */
  llmPrefixes: string[];
}

/** The LLM endpoints of this environment: the defaults plus the base URLs the providers read from env. */
export function llmPrefixesFromEnv(env: NodeJS.ProcessEnv = process.env): string[] {
  const fromEnv = ["ANTHROPIC_BASE_URL", "OPENAI_BASE_URL", "DASHSCOPE_BASE_URL"]
    .map((k) => env[k])
    .filter((v): v is string => !!v);
  return [...DEFAULT_LLM_PREFIXES, ...fromEnv];
}

export function redactUrl(url: string): string {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (SECRET_PARAM.test(k)) u.searchParams.set(k, "REDACTED");
    u.username = "";
    u.password = "";
    return u.toString();
  } catch {
    return url;
  }
}

function isLlm(url: string, prefixes: string[]): boolean {
  const host = new URL(url).hostname;
  return prefixes.some((p) => (p.startsWith(".") ? host.endsWith(p) : url.startsWith(p)));
}

interface RequestInfo {
  method: string;
  url: string;
  key: string;
  /** recorded on a live run and served on a replay */
  data: boolean;
  llm: boolean;
}

function describe(
  input: Parameters<Fetch>[0],
  init: Parameters<Fetch>[1],
  opts: RecordingOptions,
): RequestInfo {
  const isRequest = typeof Request !== "undefined" && input instanceof Request;
  const url = isRequest ? input.url : String(input);
  const method = (init?.method ?? (isRequest ? input.method : "GET")).toUpperCase();
  const llm = isLlm(url, opts.llmPrefixes);
  const host = new URL(url).hostname;
  const isPrivate = PRIVATE_URL.some((re) => re.test(url));
  const data =
    !llm && !isPrivate && (method === "GET" || (method === "POST" && RECORDED_POST_HOSTS.includes(host)));
  const headers = new Headers(init?.headers ?? (isRequest ? input.headers : undefined));
  const body = typeof init?.body === "string" ? init.body : "";
  const bodyHash = body ? createHash("sha256").update(body).digest("hex").slice(0, 16) : "-";
  const key = `${method} ${redactUrl(url)} accept=${headers.get("accept") ?? "-"} body=${bodyHash}`;
  return { method, url, key, data, llm };
}

/**
 * Wrap `inner` so every data response is added to `recording.entries`, in the order the responses
 * came. The body is tapped as the caller reads it, so the entry holds exactly the bytes the caller
 * got: all of a page read to its end, the head of one `fetchHead` cancelled, what came before an
 * abort, nothing of a body never read. No byte is fetched for the recording alone. `open` holds the
 * finalizers of bodies still being read; `finish()` runs them.
 */
export function recordingFetch(
  inner: Fetch,
  recording: Recording,
  opts: RecordingOptions,
  open: Set<() => void>,
): Fetch {
  return async (input, init) => {
    let info: RequestInfo | undefined;
    try {
      info = describe(input, init, opts);
    } catch (err) {
      console.error(`  [recording] request not described, not recorded: ${err}`);
    }
    const res = await inner(input, init);
    if (!info?.data) return res;
    try {
      return tapped(res, info, recording, open);
    } catch (err) {
      console.error(`  [recording] ${info.key}: ${err}`);
      return res;
    }
  };
}

function tapped(res: Response, info: RequestInfo, recording: Recording, open: Set<() => void>): Response {
  const headers: Record<string, string> = {};
  for (const h of KEPT_HEADERS) {
    const v = res.headers.get(h);
    if (v !== null) headers[h] = v;
  }
  // The slot is taken now, so a retried request's answers keep their order whichever body is read first.
  const entry: RecordedResponse = {
    status: res.status,
    url: redactUrl(res.url || info.url),
    headers,
    body: "",
  };
  (recording.entries[info.key] ??= []).push(entry);
  if (!res.body) return res;

  const chunks: Uint8Array[] = [];
  let done = false;
  const store = () => {
    if (done) return;
    done = true;
    open.delete(store);
    entry.body = Buffer.concat(chunks).toString("utf8");
  };
  open.add(store);
  const reader = res.body.getReader();
  const body = new ReadableStream<Uint8Array>(
    {
      async pull(ctl) {
        try {
          const { done: end, value } = await reader.read();
          if (end) {
            store();
            ctl.close();
            return;
          }
          chunks.push(value);
          ctl.enqueue(value);
        } catch (err) {
          store();
          ctl.error(err);
        }
      },
      cancel(reason) {
        store();
        return reader.cancel(reason);
      },
    },
    // Pull only when the caller reads: a chunk read ahead would be recorded though the caller never saw it.
    { highWaterMark: 0 },
  );
  const out = new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  Object.defineProperty(out, "url", { value: res.url });
  return out;
}

/** A body is not allowed on these statuses. */
const NULL_BODY_STATUS = new Set([101, 204, 205, 304]);

/** Wrap `inner` so data requests are served from `recording`; LLM calls (and Jev with `liveJev`) go live. */
export function replayingFetch(
  inner: Fetch,
  recording: Recording,
  opts: RecordingOptions & { liveJev: boolean },
  misses: string[],
): Fetch {
  const served = new Map<string, number>();
  return async (input, init) => {
    const info = describe(input, init, opts);
    if (info.llm) return inner(input, init);
    if (opts.liveJev && new URL(info.url).hostname === JEV_HOST) return inner(input, init);
    const list = recording.entries[info.key];
    if (!info.data || !list?.length) {
      misses.push(info.key);
      // undici's own failure shape, so every fetcher handles it as a dropped connection
      throw new TypeError(`fetch failed (not in the recording: ${info.key})`);
    }
    const n = served.get(info.key) ?? 0;
    served.set(info.key, n + 1);
    // More requests than recorded (a code change retries more): repeat the last answer.
    const rec = list[Math.min(n, list.length - 1)]!;
    const res = new Response(NULL_BODY_STATUS.has(rec.status) ? null : rec.body, {
      status: rec.status,
      headers: rec.headers,
    });
    Object.defineProperty(res, "url", { value: rec.url });
    return res;
  };
}

export function readRecording(file: string): Recording {
  const rec = JSON.parse(gunzipSync(readFileSync(file)).toString("utf8")) as Recording;
  if (rec.version !== 1 || !rec.entries || !rec.startedAt) throw new Error(`${file} is no recording`);
  rec.keys ??= [];
  rec.forceWeekly ??= false;
  return rec;
}

export interface FetchLog {
  /** On a replay: the recorded run's start, to pin the clock to. */
  replayStart?: string;
  /** Set the header once the run has pinned its clock. */
  begin(startedAt: string, date: string): void;
  /** Write the recording (record mode) or log the misses (replay mode). Never throws. */
  finish(): Promise<void>;
}

/**
 * Install the recorder or the replayer on `globalThis.fetch` from `DIGEST_RECORD` /
 * `DIGEST_REPLAY` (`DIGEST_REPLAY_LIVE_JEV=1`: Jev answers live). Null when neither is set.
 */
export function installFetchLog(env: NodeJS.ProcessEnv = process.env): FetchLog | null {
  const opts = { llmPrefixes: llmPrefixesFromEnv(env) };
  const replayFile = env["DIGEST_REPLAY"];
  if (replayFile) {
    const recording = readRecording(replayFile);
    const misses: string[] = [];
    globalThis.fetch = replayingFetch(
      globalThis.fetch,
      recording,
      { ...opts, liveJev: env["DIGEST_REPLAY_LIVE_JEV"] === "1" },
      misses,
    );
    console.log(`  [recording] replaying ${replayFile} (run of ${recording.startedAt}, ${recording.sha})`);
    return {
      replayStart: recording.startedAt,
      begin: () => undefined,
      finish: async () => {
        const unique = [...new Set(misses)];
        console.log(
          `  [recording] ${misses.length} request(s) not in the recording, ${unique.length} distinct`,
        );
        for (const k of unique) console.log(`    miss: ${k}`);
      },
    };
  }
  const recordFile = env["DIGEST_RECORD"];
  if (!recordFile) return null;
  const recording: Recording = {
    version: 1,
    startedAt: "",
    sha: env["GITHUB_SHA"] ?? "",
    date: "",
    keys: SOURCE_KEYS.filter((k) => !!env[k]),
    forceWeekly: env["DIGEST_FORCE_WEEKLY"] === "1",
    entries: {},
  };
  const open = new Set<() => void>();
  globalThis.fetch = recordingFetch(globalThis.fetch, recording, opts, open);
  return {
    begin: (startedAt, date) => {
      recording.startedAt = startedAt;
      recording.date = date;
    },
    finish: async () => {
      try {
        for (const store of [...open]) store();
        writeFileSync(recordFile, gzipSync(JSON.stringify(recording)));
        const n = Object.values(recording.entries).reduce((sum, l) => sum + l.length, 0);
        console.log(`  [recording] ${n} response(s) written to ${recordFile}`);
      } catch (err) {
        console.error(`  [recording] not written: ${err}`);
      }
    },
  };
}
