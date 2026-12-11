import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import {
  installFetchLog,
  type Recording,
  readRecording,
  recordingFetch,
  redactUrl,
  replayingFetch,
} from "../../core/recording.ts";

const opts = { llmPrefixes: ["https://openrouter.ai/api/v1/chat/", "https://gateway.example/anthropic"] };

function emptyRecording(): Recording {
  return {
    version: 1,
    startedAt: "2026-11-21T03:40:00.000Z",
    sha: "abc",
    date: "2026-11-21",
    keys: [],
    forceWeekly: false,
    entries: {},
  };
}

/** A stub network: answers each call with the next body for its URL, counting the calls. */
function stubNetwork(answers: Record<string, string[]>) {
  const calls: string[] = [];
  const fetchStub = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    const body = answers[url]?.shift() ?? "none";
    return new Response(body, {
      status: 200,
      headers: { "content-type": "application/json", "x-other": "1" },
    });
  }) as typeof fetch;
  return { fetchStub, calls };
}

async function record(answers: Record<string, string[]>, run: (f: typeof fetch) => Promise<void>) {
  const recording = emptyRecording();
  const open = new Set<() => void>();
  const { fetchStub, calls } = stubNetwork(answers);
  await run(recordingFetch(fetchStub, recording, opts, open));
  for (const store of [...open]) store();
  return { recording, calls };
}

describe("recordingFetch", () => {
  it("keeps a key's responses in order, and only the headers a fetcher reads", async () => {
    const { recording } = await record({ "https://x.test/a": ["one", "two"] }, async (f) => {
      expect(await (await f("https://x.test/a")).text()).toBe("one");
      expect(await (await f("https://x.test/a")).text()).toBe("two");
    });
    const [list] = Object.values(recording.entries);
    expect(list!.map((r) => r.body)).toEqual(["one", "two"]);
    expect(list![0]!.headers).toEqual({ "content-type": "application/json" });
  });

  it("keys a data POST on its body, and records no other POST, no LLM call and no AgentMail", async () => {
    const { recording, calls } = await record({}, async (f) => {
      await f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: '{"q":1}' });
      await f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: '{"q":2}' });
      await f("https://api.github.com/repos/o/r/issues", { method: "POST", body: "{}" });
      await f("https://openrouter.ai/api/v1/chat/completions", { method: "POST", body: "{}" });
      await f("https://gateway.example/anthropic/v1/messages", { method: "POST", body: "{}" });
      await f("https://api.agentmail.to/v0/inboxes");
      await f("https://ec.europa.eu/newsroom/dae/redirection/item/961419/en/2549");
    });
    expect(calls).toHaveLength(7);
    expect(Object.keys(recording.entries)).toHaveLength(2);
    expect(Object.keys(recording.entries).every((k) => k.startsWith("POST https://api.typesafe.ai/"))).toBe(
      true,
    );
  });

  it("records the OpenRouter catalog though its chat path is an LLM call", async () => {
    const { recording } = await record({}, async (f) => {
      await f("https://openrouter.ai/api/v1/models");
    });
    expect(Object.keys(recording.entries)).toEqual([
      "GET https://openrouter.ai/api/v1/models accept=- body=-",
    ]);
  });

  it("stores no request header and redacts a key in the URL", async () => {
    const { recording } = await record({}, async (f) => {
      await f("https://api.test/x?api_key=SECRET&q=1", { headers: { Authorization: "Bearer SECRET" } });
    });
    expect(JSON.stringify(recording)).not.toContain("SECRET");
  });
});

describe("recordingFetch's tap", () => {
  const enc = new TextEncoder();
  /** A network whose every body comes in the three chunks "aaa", "bbb", "ccc". */
  const chunked = (async () =>
    new Response(
      new ReadableStream({
        start(c) {
          for (const t of ["aaa", "bbb", "ccc"]) c.enqueue(enc.encode(t));
          c.close();
        },
      }),
      { status: 200 },
    )) as typeof fetch;

  function setup(inner: typeof fetch) {
    const recording = emptyRecording();
    const open = new Set<() => void>();
    return { recording, open, f: recordingFetch(inner, recording, opts, open) };
  }

  it("records the head a caller read before cancelling, and passes the bytes on unchanged", async () => {
    const { recording, f } = setup(chunked);
    const reader = (await f("https://x.test/page")).body!.getReader();
    const { value } = await reader.read();
    expect(new TextDecoder().decode(value)).toBe("aaa");
    await reader.cancel();
    expect(Object.values(recording.entries)[0]![0]!.body).toBe("aaa");
  });

  it("records the bytes before a body failed, and the failure", async () => {
    const failing = (async () =>
      new Response(
        new ReadableStream({
          pull(c) {
            if (failing.sent) return c.error(new TypeError("terminated"));
            failing.sent = true;
            c.enqueue(enc.encode("<meta>"));
          },
        }),
        { status: 200 },
      )) as typeof fetch & { sent?: boolean };
    const { recording, f } = setup(failing);
    await expect((await f("https://x.test/page")).text()).rejects.toThrow("terminated");
    expect(Object.values(recording.entries)[0]![0]).toMatchObject({
      body: "<meta>",
      bodyError: "TypeError: terminated",
    });
  });

  // 2026-12-06: Have your say timed out on CI, and the replay logged the unrecorded request as a miss.
  it("records a request that failed before any response, and rethrows its error", async () => {
    const timeout = new DOMException("The operation was aborted due to timeout", "TimeoutError");
    const { recording, f } = setup((async () => Promise.reject(timeout)) as typeof fetch);
    await expect(f("https://x.test/slow")).rejects.toBe(timeout);
    expect(recording.entries["GET https://x.test/slow accept=- body=-"]).toEqual([
      {
        status: 0,
        url: "https://x.test/slow",
        headers: {},
        body: "",
        error: { name: "TimeoutError", message: "The operation was aborted due to timeout" },
      },
    ]);
  });

  it("records an unread body as empty at finish, in the order the responses came", async () => {
    let n = 0;
    const { recording, open, f } = setup(
      (async () => new Response(`answer ${++n}`, { status: n === 1 ? 503 : 200 })) as typeof fetch,
    );
    const first = await f("https://x.test/a");
    expect(await (await f("https://x.test/a")).text()).toBe("answer 2");
    expect(first.status).toBe(503);
    for (const store of [...open]) store();
    expect(Object.values(recording.entries)[0]!.map((r) => [r.status, r.body])).toEqual([
      [503, ""],
      [200, "answer 2"],
    ]);
  });
});

describe("replayingFetch", () => {
  async function recorded() {
    return (
      await record({ "https://x.test/a": ["one", "two"] }, async (f) => {
        await (await f("https://x.test/a")).text();
        await (await f("https://x.test/a")).text();
      })
    ).recording;
  }

  it("serves a key's responses in order, then repeats the last", async () => {
    const misses: string[] = [];
    const { fetchStub, calls } = stubNetwork({});
    const f = replayingFetch(fetchStub, await recorded(), { ...opts, liveJev: false }, misses);
    const bodies = [];
    for (let i = 0; i < 3; i++) bodies.push(await (await f("https://x.test/a")).text());
    expect(bodies).toEqual(["one", "two", "two"]);
    expect(calls).toEqual([]);
    expect(misses).toEqual([]);
  });

  it("fails a miss as a network error, a GitHub write included, and sends LLM calls live", async () => {
    const misses: string[] = [];
    const { fetchStub, calls } = stubNetwork({});
    const f = replayingFetch(fetchStub, await recorded(), { ...opts, liveJev: false }, misses);
    await expect(f("https://x.test/b")).rejects.toThrow(TypeError);
    await expect(
      f("https://api.github.com/repos/o/r/issues", { method: "POST", body: "{}" }),
    ).rejects.toThrow(TypeError);
    await expect(f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: "{}" })).rejects.toThrow(
      TypeError,
    );
    await f("https://openrouter.ai/api/v1/chat/completions", { method: "POST", body: "{}" });
    expect(calls).toEqual(["https://openrouter.ai/api/v1/chat/completions"]);
    expect(misses).toHaveLength(3);
  });

  it("sends a Jev question the recording lacks live with liveJev", async () => {
    const { fetchStub, calls } = stubNetwork({});
    const f = replayingFetch(fetchStub, emptyRecording(), { ...opts, liveJev: true }, []);
    await f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: "{}" });
    expect(calls).toHaveLength(1);
  });

  it("serves a recorded Jev answer even with liveJev", async () => {
    const recording = (
      await record({ "https://api.typesafe.ai/v1/systemone": ["verdict"] }, async (f) => {
        await (await f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: "{}" })).text();
      })
    ).recording;
    const { fetchStub, calls } = stubNetwork({});
    const f = replayingFetch(fetchStub, recording, { ...opts, liveJev: true }, []);
    const res = await f("https://api.typesafe.ai/v1/systemone", { method: "POST", body: "{}" });
    expect(await res.text()).toBe("verdict");
    expect(calls).toEqual([]);
  });

  it("delivers a failed body's bytes, then fails the read as the recorded run did", async () => {
    const rec = emptyRecording();
    rec.entries["GET https://x.test/p accept=- body=-"] = [
      {
        status: 200,
        url: "https://x.test/p",
        headers: {},
        body: "<meta>",
        bodyError: "TypeError: terminated",
      },
    ];
    const f = replayingFetch(stubNetwork({}).fetchStub, rec, { ...opts, liveJev: false }, []);
    const reader = (await f("https://x.test/p")).body!.getReader();
    expect(new TextDecoder().decode((await reader.read()).value)).toBe("<meta>");
    await expect(reader.read()).rejects.toThrow("terminated");
  });

  it("fails a request that failed before any response the same way, not as a miss", async () => {
    const rec = emptyRecording();
    const failed = { status: 0, url: "https://x.test/slow", headers: {}, body: "" };
    rec.entries["GET https://x.test/slow accept=- body=-"] = [
      { ...failed, error: { name: "TimeoutError", message: "The operation was aborted due to timeout" } },
    ];
    rec.entries["GET https://x.test/gone accept=- body=-"] = [
      { ...failed, url: "https://x.test/gone", error: { name: "TypeError", message: "fetch failed" } },
    ];
    const misses: string[] = [];
    const f = replayingFetch(stubNetwork({}).fetchStub, rec, { ...opts, liveJev: false }, misses);
    await expect(f("https://x.test/slow")).rejects.toMatchObject({
      name: "TimeoutError",
      message: "The operation was aborted due to timeout",
    });
    await expect(f("https://x.test/gone")).rejects.toThrow(TypeError);
    expect(misses).toEqual([]);
  });

  it("serves a 204 and a 304 without a body", async () => {
    const rec = emptyRecording();
    rec.entries["GET https://x.test/n accept=- body=-"] = [
      { status: 204, url: "https://x.test/n", headers: {}, body: "" },
      { status: 304, url: "https://x.test/n", headers: {}, body: "" },
    ];
    const f = replayingFetch(stubNetwork({}).fetchStub, rec, { ...opts, liveJev: false }, []);
    for (const status of [204, 304]) {
      const res = await f("https://x.test/n");
      expect(res.status).toBe(status);
      expect(res.body).toBeNull();
    }
  });

  it("restores the final URL and the status", async () => {
    const rec = emptyRecording();
    rec.entries["GET https://x.test/r accept=- body=-"] = [
      { status: 404, url: "https://site.test/page", headers: {}, body: "gone" },
    ];
    const f = replayingFetch(stubNetwork({}).fetchStub, rec, { ...opts, liveJev: false }, []);
    const res = await f("https://x.test/r");
    expect(res.status).toBe(404);
    expect(res.url).toBe("https://site.test/page");
  });
});

describe("redactUrl", () => {
  it("redacts key-like parameters only", () => {
    expect(redactUrl("https://a.test/?key=s&apikey=s&page=2")).toBe(
      "https://a.test/?key=REDACTED&apikey=REDACTED&page=2",
    );
  });
});

describe("redactUrl", () => {
  it("drops credentials", () => {
    expect(redactUrl("https://user:pass@a.test/x")).toBe("https://a.test/x");
  });

  it("returns an invalid URL unchanged", () => {
    expect(redactUrl("not a url")).toBe("not a url");
  });
});

describe("readRecording", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "recording-test-"));
  const write = (name: string, data: unknown) => {
    const file = path.join(dir, name);
    writeFileSync(file, gzipSync(typeof data === "string" ? data : JSON.stringify(data)));
    return file;
  };

  it("reads a recording without keys or forceWeekly as having neither", () => {
    const { keys: _keys, forceWeekly: _forceWeekly, ...legacy } = emptyRecording();
    const rec = readRecording(write("legacy.json.gz", legacy));
    expect(rec.keys).toEqual([]);
    expect(rec.forceWeekly).toBe(false);
  });

  it("rejects JSON that is no recording", () => {
    for (const [i, data] of [null, 1, "[]", { ...emptyRecording(), version: 2 }].entries()) {
      expect(() => readRecording(write(`bad-${i}.json.gz`, data))).toThrow("is no recording");
    }
  });

  it("reads an entry that holds a request's failure", () => {
    const rec = emptyRecording();
    rec.entries["k"] = [
      {
        status: 0,
        url: "https://x.test/",
        headers: {},
        body: "",
        error: { name: "TypeError", message: "x" },
      },
    ];
    expect(readRecording(write("failed.json.gz", rec)).entries["k"]![0]!.error).toEqual({
      name: "TypeError",
      message: "x",
    });
  });

  it("rejects a recording whose entries are malformed", () => {
    const rec = { ...emptyRecording(), entries: { k: [{ status: "200" }] } };
    expect(() => readRecording(write("entries.json.gz", rec))).toThrow("is no recording");
  });

  it("throws on a file that is not gzipped JSON", () => {
    const file = path.join(dir, "corrupt.json.gz");
    writeFileSync(file, "plain text");
    expect(() => readRecording(file)).toThrow();
  });
});

describe("installFetchLog", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("installs nothing without DIGEST_RECORD or DIGEST_REPLAY", () => {
    expect(installFetchLog({})).toBeNull();
    expect(globalThis.fetch).toBe(realFetch);
  });

  it("writes a recording that a replay serves back", async () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "fetch-log-")), "rec.json.gz");
    globalThis.fetch = stubNetwork({ "https://x.test/a": ["one"] }).fetchStub;
    const recorder = installFetchLog({ DIGEST_RECORD: file, GITHUB_SHA: "abc", PLURAL_API_KEY: "k" })!;
    recorder.begin("2026-11-21T03:40:00.000Z", "2026-11-21");
    expect(await (await fetch("https://x.test/a")).text()).toBe("one");
    await recorder.finish();
    expect(readRecording(file)).toMatchObject({ sha: "abc", date: "2026-11-21", keys: ["PLURAL_API_KEY"] });

    globalThis.fetch = stubNetwork({}).fetchStub;
    const replayer = installFetchLog({ DIGEST_REPLAY: file })!;
    expect(replayer.replayStart).toBe("2026-11-21T03:40:00.000Z");
    expect(await (await fetch("https://x.test/a")).text()).toBe("one");
  });

  it("gives a replay the recorded day, which a CST-era run late in the UTC day named for the next day", async () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "fetch-log-")), "rec.json.gz");
    globalThis.fetch = stubNetwork({}).fetchStub;
    const recorder = installFetchLog({ DIGEST_RECORD: file, GITHUB_SHA: "abc" })!;
    // 2026-12-02 21:21 UTC was 12-03 in CST: that run wrote digests/2026-12-03.
    recorder.begin("2026-12-02T21:21:47.000Z", "2026-12-03");
    await recorder.finish();
    expect(installFetchLog({ DIGEST_REPLAY: file })!.replayDate).toBe("2026-12-03");
  });

  it("names the checked-out commit when GITHUB_SHA is unset", async () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), "fetch-log-")), "rec.json.gz");
    const recorder = installFetchLog({ DIGEST_RECORD: file })!;
    recorder.begin("2026-11-21T03:40:00.000Z", "2026-11-21");
    await recorder.finish();
    expect(readRecording(file).sha).toMatch(/^[0-9a-f]{40}$/);
  });
});
