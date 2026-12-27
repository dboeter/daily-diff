import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmptyResponseError, type LlmUsage } from "../../providers/index.ts";

type Call = (prompt: string, maxTokens: number, onUsage?: (usage: LlmUsage) => void) => Promise<string>;

const { ownCall, fallbackCall } = vi.hoisted(() => {
  process.env["LLM_FALLBACK_PROVIDER"] = "second";
  return { ownCall: vi.fn<Call>(), fallbackCall: vi.fn<Call>() };
});

vi.mock("../../providers/index.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../providers/index.ts")>()),
  createProvider: (name?: string) => (name ? { name, call: fallbackCall } : { name: "first", call: ownCall }),
}));

import { assertLlmHealthy, callLlm, llmCalls, llmStats, resetLlmStats } from "../../core/llm.ts";

/** OpenCode Go's answer to every call of 2026-12-25 to 12-27. */
const quotaError = () =>
  Object.assign(new Error("429 OpenCode Go usage limit reached (monthly, resets in 5d 14h)"), {
    status: 429,
  });

describe("callLlm with a fallback provider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    ownCall.mockReset();
    fallbackCall.mockReset().mockResolvedValue("from the fallback");
    resetLlmStats();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("leaves the fallback alone while the run's own provider answers", async () => {
    ownCall.mockResolvedValue("own answer");
    expect(await callLlm("p", 100, "agents")).toBe("own answer");
    expect(fallbackCall).not.toHaveBeenCalled();
  });

  it("answers every call of a run whose provider is out of quota, with none counted as lost", async () => {
    ownCall.mockImplementation(() => Promise.reject(quotaError()));
    const labels = Array.from({ length: 8 }, (_, i) => `call-${i}`);
    const answers = Promise.all(labels.map((label) => callLlm("p", 100, label)));
    await vi.advanceTimersByTimeAsync(60_000);

    expect(await answers).toEqual(labels.map(() => "from the fallback"));
    expect(llmStats).toEqual({ attempted: 8, failed: 0 });
    expect(() => assertLlmHealthy("report")).not.toThrow();
    expect(llmCalls.filter((c) => c.outcome === "rerouted")).toHaveLength(8);
    expect(llmCalls.filter((c) => c.outcome === "ok")).toHaveLength(8);
  });

  it("sends later calls straight to the fallback once the run's own provider is down", async () => {
    ownCall.mockImplementation(() => Promise.reject(quotaError()));
    const first = callLlm("p", 100, "one");
    await vi.advanceTimersByTimeAsync(35_000);
    await first;
    ownCall.mockClear();

    expect(await callLlm("p", 100, "two")).toBe("from the fallback");
    expect(ownCall).not.toHaveBeenCalled();
  });

  it("stops the retries of a call already waiting when another call finds the provider down", async () => {
    ownCall
      .mockRejectedValueOnce(Object.assign(new Error("Connection error."), { name: "APIConnectionError" }))
      .mockRejectedValueOnce(Object.assign(new Error("invalid token"), { status: 401 }));
    const answers = Promise.all([callLlm("p", 100, "one"), callLlm("p", 100, "two")]);
    await vi.advanceTimersByTimeAsync(5_000);

    expect(await answers).toEqual(["from the fallback", "from the fallback"]);
    expect(ownCall).toHaveBeenCalledTimes(2);
  });

  it.each([401, 402, 403])("treats a %i as the provider being down, without a retry", async (status) => {
    ownCall.mockRejectedValue(Object.assign(new Error("refused"), { status }));
    await callLlm("p", 100, "one");
    await callLlm("p", 100, "two");
    expect(ownCall).toHaveBeenCalledTimes(1);
  });

  it("reroutes only the one call when the provider answers it badly", async () => {
    ownCall
      .mockRejectedValueOnce(new EmptyResponseError("first", "stop"))
      .mockRejectedValueOnce(new EmptyResponseError("first", "stop"))
      .mockResolvedValueOnce("own answer");
    const first = callLlm("p", 100, "one");
    await vi.advanceTimersByTimeAsync(5_000);

    expect(await first).toBe("from the fallback");
    expect(await callLlm("p", 100, "two")).toBe("own answer");
  });

  it("counts a call both providers fail as one lost call, so the health gate still aborts", async () => {
    ownCall.mockRejectedValue(Object.assign(new Error("refused"), { status: 401 }));
    fallbackCall.mockRejectedValue(new Error("fallback refused"));
    for (const label of ["one", "two", "three"])
      await expect(callLlm("p", 100, label)).rejects.toThrow("fallback refused");

    expect(llmStats).toEqual({ attempted: 3, failed: 3 });
    expect(() => assertLlmHealthy("report")).toThrow(/appears to be down/);
  });

  it("captures a fallback's answer under `fallback`, not under the `via` that marks the writer's calls", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "llm-capture-"));
    vi.stubEnv("LLM_CAPTURE_DIR", dir);
    try {
      ownCall.mockRejectedValue(Object.assign(new Error("refused"), { status: 401 }));
      await callLlm("p", 100, "agents");
      expect(JSON.parse(fs.readFileSync(path.join(dir, "001-agents.json"), "utf8"))).toEqual({
        label: "agents",
        maxTokens: 100,
        prompt: "p",
        output: "from the fallback",
        fallback: "second",
      });
    } finally {
      vi.unstubAllEnvs();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("does not reroute a call made through another provider: its caller decides", async () => {
    const writer = { name: "writer", call: vi.fn(() => Promise.reject(new Error("writer failed"))) };
    await expect(callLlm("p", 100, "weekly", writer)).rejects.toThrow("writer failed");
    expect(fallbackCall).not.toHaveBeenCalled();
  });
});

describe("the run's providers", () => {
  /** A fresh llm.ts on the real provider factory, reading the stubbed environment. */
  async function freshCallLlm(): Promise<typeof callLlm> {
    vi.resetModules();
    vi.doUnmock("../../providers/index.ts");
    return (await import("../../core/llm.ts")).callLlm;
  }

  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    // Set, because the OpenAI SDK reads it for any provider that passes no key of its own.
    vi.stubEnv("OPENAI_API_KEY", "openai-secret");
    vi.stubEnv("ANTHROPIC_API_KEY", undefined);
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", undefined);
    vi.stubEnv("LLM_PROVIDER", "opencode-go");
    vi.stubEnv("OPENCODE_API_KEY", undefined);
    vi.stubEnv("OPENROUTER_API_KEY", undefined);
    vi.stubEnv("LLM_FALLBACK_PROVIDER", "openrouter");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("runs on the fallback when the own provider has no key, as after a failed sign-in", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "test-key");
    const urls: string[] = [];
    vi.stubGlobal("fetch", (url: string | URL | Request) => {
      urls.push(url instanceof Request ? url.url : String(url));
      return Promise.resolve(Response.json({ choices: [{ message: { content: "answer" } }] }));
    });
    const call = await freshCallLlm();

    expect(await call("p", 100, "one")).toBe("answer");
    expect(urls).toEqual(["https://openrouter.ai/api/v1/chat/completions"]);
  });

  it("goes on without a fallback that has no key", async () => {
    vi.stubEnv("OPENCODE_API_KEY", "test-key");
    await expect(freshCallLlm()).resolves.toBeTypeOf("function");
  });

  it.each(["openrouter", "deepseek", "qwen", "opencode-go", "anthropic"])(
    "never calls a %s fallback without its own key, nor sends it the OpenAI key",
    async (name) => {
      vi.stubEnv("LLM_PROVIDER", "openai");
      vi.stubEnv("LLM_FALLBACK_PROVIDER", name);
      vi.stubEnv("DEEPSEEK_API_KEY", undefined);
      // What Actions passes for a secret that is not set.
      vi.stubEnv("DASHSCOPE_API_KEY", "");
      const urls: string[] = [];
      vi.stubGlobal("fetch", (url: string | URL | Request) => {
        urls.push(url instanceof Request ? url.url : String(url));
        return Promise.resolve(Response.json({ error: { message: "refused" } }, { status: 401 }));
      });
      const call = await freshCallLlm();

      await expect(call("p", 100, "one")).rejects.toThrow("refused");
      expect(urls).toEqual(["https://api.openai.com/v1/chat/completions"]);
      expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(`No fallback provider, ${name}`));
    },
  );

  it("throws when neither provider can be made", async () => {
    await expect(freshCallLlm()).rejects.toThrow();
  });
});
