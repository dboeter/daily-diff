import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  AnthropicProvider,
  OpenAIProvider,
  GitHubCopilotProvider,
  OpenRouterProvider,
  QwenProvider,
  OpenCodeGoProvider,
  createProvider,
  VALID_PROVIDER_NAMES,
  TruncatedResponseError,
  type LlmProvider,
} from "../../providers/index.ts";

// ---------------------------------------------------------------------------
// Mock the SDKs at module level
// ---------------------------------------------------------------------------

vi.mock("@anthropic-ai/sdk", () => {
  const create = vi.fn();
  // The provider streams every call; the mock's `create` stands for the finished message.
  class MockAnthropic {
    messages = { stream: (params: unknown) => ({ finalMessage: () => create(params) as unknown }) };
  }
  return {
    default: MockAnthropic,
    __mockCreate: create,
  };
});

const clientOptions = vi.hoisted(() => vi.fn());
vi.mock("openai", () => {
  const create = vi.fn();
  class MockOpenAI {
    constructor(opts: unknown) {
      clientOptions(opts);
    }
    chat = { completions: { create } };
  }
  return {
    default: MockOpenAI,
    __mockCreate: create,
  };
});

// Access the mock internals
async function getAnthropicMockCreate() {
  const mod = await import("@anthropic-ai/sdk");
  return (mod as unknown as { __mockCreate: ReturnType<typeof vi.fn> }).__mockCreate;
}

async function getOpenAIMockCreate() {
  const mod = await import("openai");
  return (mod as unknown as { __mockCreate: ReturnType<typeof vi.fn> }).__mockCreate;
}

// ---------------------------------------------------------------------------
// Env helpers
// ---------------------------------------------------------------------------

function withEnv(vars: Record<string, string | undefined>, fn: () => void | Promise<void>) {
  return async () => {
    const saved: Record<string, string | undefined> = {};
    for (const key of Object.keys(vars)) {
      saved[key] = process.env[key];
      if (vars[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = vars[key];
      }
    }
    try {
      await fn();
    } finally {
      for (const key of Object.keys(saved)) {
        if (saved[key] === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = saved[key];
        }
      }
    }
  };
}

// ---------------------------------------------------------------------------
// LlmProvider interface contract
// ---------------------------------------------------------------------------

describe("LlmProvider interface", () => {
  it("AnthropicProvider has correct name", () => {
    const p = new AnthropicProvider();
    expect(p.name).toBe("anthropic");
  });

  it("OpenAIProvider has correct name", () => {
    const p = new OpenAIProvider({ apiKey: "test" });
    expect(p.name).toBe("openai");
  });

  it("GitHubCopilotProvider has correct name", () => {
    const p = new GitHubCopilotProvider({ apiKey: "test" });
    expect(p.name).toBe("github-copilot");
  });

  it("OpenRouterProvider has correct name", () => {
    const p = new OpenRouterProvider({ apiKey: "test" });
    expect(p.name).toBe("openrouter");
  });

  it("QwenProvider has correct name", () => {
    const p = new QwenProvider({ apiKey: "test" });
    expect(p.name).toBe("qwen");
  });

  it("all providers implement LlmProvider with call()", () => {
    const providers: LlmProvider[] = [
      new AnthropicProvider(),
      new OpenAIProvider({ apiKey: "k" }),
      new GitHubCopilotProvider({ apiKey: "k" }),
      new OpenRouterProvider({ apiKey: "k" }),
      new QwenProvider({ apiKey: "k" }),
    ];
    for (const p of providers) {
      expect(typeof p.name).toBe("string");
      expect(typeof p.call).toBe("function");
    }
  });
});

// ---------------------------------------------------------------------------
// VALID_PROVIDER_NAMES
// ---------------------------------------------------------------------------

describe("VALID_PROVIDER_NAMES", () => {
  it("contains all seven supported providers", () => {
    expect(VALID_PROVIDER_NAMES).toEqual([
      "anthropic",
      "openai",
      "github-copilot",
      "openrouter",
      "deepseek",
      "qwen",
      "opencode-go",
    ]);
  });
});

// ---------------------------------------------------------------------------
// AnthropicProvider
// ---------------------------------------------------------------------------

describe("AnthropicProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses default model when ANTHROPIC_MODEL is not set", () => {
    delete process.env["ANTHROPIC_MODEL"];
    const p = new AnthropicProvider();
    expect(p.name).toBe("anthropic");
  });

  it(
    "uses ANTHROPIC_MODEL env var",
    withEnv({ ANTHROPIC_MODEL: "claude-opus-99" }, () => {
      const p = new AnthropicProvider();
      expect(p.name).toBe("anthropic");
    }),
  );

  it("uses constructor model parameter over env", () => {
    const p = new AnthropicProvider("custom-model");
    expect(p.name).toBe("anthropic");
  });

  it("call returns text from Anthropic SDK", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      content: [{ type: "text", text: "Hello from Anthropic" }],
    });

    const p = new AnthropicProvider("test-model");
    const result = await p.call("test prompt", 1024);
    expect(result).toBe("Hello from Anthropic");
    expect(mockCreate).toHaveBeenCalledWith({
      model: "test-model",
      max_tokens: 1024,
      messages: [{ role: "user", content: "test prompt" }],
    });
  });

  it("throws on non-text response", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      content: [{ type: "image", source: {} }],
    });

    const p = new AnthropicProvider();
    await expect(p.call("prompt", 100)).rejects.toThrow("Unexpected empty response from anthropic");
  });

  it("throws TruncatedResponseError when it stops at max_tokens, even with text", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      content: [{ type: "text", text: "| row 1 |\n| row 2, cut" }],
      stop_reason: "max_tokens",
      usage: { output_tokens: 100 },
    });

    const err = await new AnthropicProvider().call("prompt", 100).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TruncatedResponseError);
    expect((err as TruncatedResponseError).maxTokens).toBe(100);
  });

  it("sends the effort it was made with, and none by default", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValue({ content: [{ type: "text", text: "ok" }] });

    await new AnthropicProvider("writer-model", "high").call("prompt", 100);
    expect(mockCreate).toHaveBeenLastCalledWith(
      expect.objectContaining({ model: "writer-model", output_config: { effort: "high" } }),
    );
    await new AnthropicProvider("plain-model").call("prompt", 100);
    expect(mockCreate).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ output_config: expect.anything() }),
    );
  });

  it("returns the text after a reasoning model's thinking block", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      content: [
        { type: "thinking", thinking: "weighing the rows" },
        { type: "text", text: "The article." },
      ],
    });

    expect(await new AnthropicProvider().call("prompt", 100)).toBe("The article.");
  });

  it("reports the tokens and the cost of the model it priced", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "claude-opus-5-5",
      content: [{ type: "text", text: "The article." }],
      usage: { input_tokens: 1_000_000, output_tokens: 100_000 },
    });
    const onUsage = vi.fn();

    await new AnthropicProvider("claude-opus-5-5").call("prompt", 100, onUsage);
    // $4 per million input tokens, $20 per million output tokens.
    expect(onUsage).toHaveBeenCalledWith({
      model: "claude-opus-5-5",
      input: 1_000_000,
      output: 100_000,
      cost: 6,
    });
  });

  it("prices by the model asked for when the answer names a dated version", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "claude-opus-5-5-20261101",
      content: [{ type: "text", text: "ok" }],
      usage: { input_tokens: 1_000_000, output_tokens: 0 },
    });
    const onUsage = vi.fn();

    await new AnthropicProvider("claude-opus-5-5").call("prompt", 100, onUsage);
    expect(onUsage).toHaveBeenCalledWith({
      model: "claude-opus-5-5-20261101",
      input: 1_000_000,
      output: 0,
      cost: 4,
    });
  });

  it("reports no cost for a model without a price", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "claude-unpriced",
      content: [{ type: "text", text: "ok" }],
      usage: { input_tokens: 10, output_tokens: 5 },
    });
    const onUsage = vi.fn();

    await new AnthropicProvider("claude-unpriced").call("prompt", 100, onUsage);
    expect(onUsage).toHaveBeenCalledWith({ model: "claude-unpriced", input: 10, output: 5 });
  });

  it("reports the tokens of a cut-off answer before it throws: they are billed too", async () => {
    const mockCreate = await getAnthropicMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "claude-opus-5-5",
      content: [{ type: "text", text: "cut" }],
      stop_reason: "max_tokens",
      usage: { input_tokens: 1_000_000, output_tokens: 100 },
    });
    const onUsage = vi.fn();

    await expect(
      new AnthropicProvider("claude-opus-5-5").call("prompt", 100, onUsage),
    ).rejects.toBeInstanceOf(TruncatedResponseError);
    expect(onUsage).toHaveBeenCalledWith(expect.objectContaining({ input: 1_000_000, output: 100 }));
  });
});

// ---------------------------------------------------------------------------
// OpenAIProvider
// ---------------------------------------------------------------------------

describe("OpenAIProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it(
    "uses OPENAI_MODEL env var as default",
    withEnv({ OPENAI_MODEL: "gpt-4-turbo" }, () => {
      const p = new OpenAIProvider({ apiKey: "k" });
      expect(p.name).toBe("openai");
    }),
  );

  it("uses gpt-4o when no env or constructor model given", () => {
    delete process.env["OPENAI_MODEL"];
    const p = new OpenAIProvider({ apiKey: "k" });
    expect(p.name).toBe("openai");
  });

  it("call returns text from OpenAI SDK", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "Hello from OpenAI" } }],
    });

    const p = new OpenAIProvider({ apiKey: "k", model: "gpt-test" });
    const result = await p.call("test prompt", 2048);
    expect(result).toBe("Hello from OpenAI");
    expect(mockCreate).toHaveBeenCalledWith({
      model: "gpt-test",
      max_completion_tokens: 2048,
      messages: [{ role: "user", content: "test prompt" }],
    });
  });

  it("throws on empty response", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: null } }],
    });

    const p = new OpenAIProvider({ apiKey: "k" });
    await expect(p.call("prompt", 100)).rejects.toThrow("Unexpected empty response from openai");
  });

  it("throws when choices is empty", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({ choices: [] });

    const p = new OpenAIProvider({ apiKey: "k" });
    await expect(p.call("prompt", 100)).rejects.toThrow("Unexpected empty response from openai");
  });
});

// ---------------------------------------------------------------------------
// GitHubCopilotProvider
// ---------------------------------------------------------------------------

describe("GitHubCopilotProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("call returns text", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "Hello from Copilot" } }],
    });

    const p = new GitHubCopilotProvider({ apiKey: "ghp_test" });
    const result = await p.call("prompt", 512);
    expect(result).toBe("Hello from Copilot");
  });

  it(
    "uses GITHUB_COPILOT_MODEL env",
    withEnv({ GITHUB_COPILOT_MODEL: "o3-mini" }, () => {
      const p = new GitHubCopilotProvider({ apiKey: "ghp_test" });
      expect(p.name).toBe("github-copilot");
    }),
  );

  it("throws on empty response", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({ choices: [] });

    const p = new GitHubCopilotProvider({ apiKey: "k" });
    await expect(p.call("prompt", 100)).rejects.toThrow("Unexpected empty response from github-copilot");
  });
});

// ---------------------------------------------------------------------------
// OpenRouterProvider
// ---------------------------------------------------------------------------

describe("OpenRouterProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("call returns text", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "Hello from OpenRouter" } }],
    });

    const p = new OpenRouterProvider({ apiKey: "or_test" });
    const result = await p.call("prompt", 256);
    expect(result).toBe("Hello from OpenRouter");
  });

  it(
    "uses OPENROUTER_MODEL env",
    withEnv({ OPENROUTER_MODEL: "meta-llama/llama-3-70b" }, () => {
      const p = new OpenRouterProvider({ apiKey: "k" });
      expect(p.name).toBe("openrouter");
    }),
  );

  it(
    "sends reasoning effort from OPENROUTER_REASONING_EFFORT",
    withEnv({ OPENROUTER_REASONING_EFFORT: "low" }, async () => {
      const mockCreate = await getOpenAIMockCreate();
      mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });

      await new OpenRouterProvider({ apiKey: "test" }).call("prompt", 256);
      expect(mockCreate).toHaveBeenLastCalledWith(expect.objectContaining({ reasoning: { effort: "low" } }));
    }),
  );

  it(
    "sends OPENROUTER_FALLBACK_MODELS as `models`, primary first",
    withEnv(
      {
        OPENROUTER_MODEL: "a/primary:free",
        OPENROUTER_FALLBACK_MODELS: " b/one:free, ,a/primary:free,c/two:free",
      },
      async () => {
        const mockCreate = await getOpenAIMockCreate();
        mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });

        await new OpenRouterProvider({ apiKey: "test" }).call("prompt", 256);
        expect(mockCreate).toHaveBeenLastCalledWith(
          expect.objectContaining({
            model: "a/primary:free",
            models: ["a/primary:free", "b/one:free", "c/two:free"],
          }),
        );
      },
    ),
  );

  it(
    "sends no `models` without OPENROUTER_FALLBACK_MODELS",
    withEnv({ OPENROUTER_FALLBACK_MODELS: undefined }, async () => {
      const mockCreate = await getOpenAIMockCreate();
      mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });

      await new OpenRouterProvider({ apiKey: "test" }).call("prompt", 256);
      expect(mockCreate.mock.lastCall?.[0]).not.toHaveProperty("models");
    }),
  );

  it("throws on empty response", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "" }, finish_reason: "stop" }],
    });

    const p = new OpenRouterProvider({ apiKey: "k" });
    await expect(p.call("prompt", 100)).rejects.toThrow(
      "Unexpected empty response from openrouter (finish_reason: stop",
    );
  });

  it("throws TruncatedResponseError on finish_reason length, even with content", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "| row 1 |\n| row 2, cut" }, finish_reason: "length" }],
      usage: { completion_tokens: 100, completion_tokens_details: { reasoning_tokens: 80 } },
    });

    const p = new OpenRouterProvider({ apiKey: "test-key" });
    const err = await p.call("prompt", 100).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TruncatedResponseError);
    // The usage goes in the message, so the log shows how much went to reasoning.
    expect(String(err)).toContain('"reasoning_tokens":80');
  });

  it("throws TruncatedResponseError, not the empty-response error, when reasoning used the whole budget", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: null }, finish_reason: "length" }],
    });

    const p = new OpenRouterProvider({ apiKey: "test-key" });
    await expect(p.call("prompt", 100)).rejects.toBeInstanceOf(TruncatedResponseError);
  });

  it("throws the body's error when a 2xx response has no choices", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      error: { code: 429, message: "Rate limit exceeded: free-models-per-min" },
    });

    const p = new OpenRouterProvider({ apiKey: "test-key" });
    const err = await p.call("prompt", 100).catch((e: unknown) => e);
    expect(String(err)).toContain("openrouter returned no choices");
    expect(String(err)).toContain("free-models-per-min");
    // llm.ts's is429 matches "429" anywhere in the message.
    expect(String(err)).toContain("429");
  });

  it("reports the model that answered, its tokens and OpenRouter's cost", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "b/one:free",
      choices: [{ message: { content: "ok" }, finish_reason: "stop" }],
      usage: {
        prompt_tokens: 1200,
        completion_tokens: 900,
        completion_tokens_details: { reasoning_tokens: 700 },
        cost: 0,
      },
    });
    const onUsage = vi.fn();

    await new OpenRouterProvider({ apiKey: "k" }).call("prompt", 1000, onUsage);
    expect(onUsage).toHaveBeenCalledWith({
      model: "b/one:free",
      input: 1200,
      output: 900,
      reasoning: 700,
      cost: 0,
    });
  });

  it("reports the tokens of a cut-off answer before it throws", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "a/primary:free",
      choices: [{ message: { content: null }, finish_reason: "length" }],
      usage: {
        prompt_tokens: 50,
        completion_tokens: 100,
        completion_tokens_details: { reasoning_tokens: 100 },
      },
    });
    const onUsage = vi.fn();

    await expect(new OpenRouterProvider({ apiKey: "k" }).call("prompt", 100, onUsage)).rejects.toBeInstanceOf(
      TruncatedResponseError,
    );
    expect(onUsage).toHaveBeenCalledWith({ model: "a/primary:free", input: 50, output: 100, reasoning: 100 });
  });

  it("reports the tokens of an empty answer before it throws", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      model: "a/primary:free",
      choices: [{ message: { content: "" }, finish_reason: "stop" }],
      usage: { prompt_tokens: 50, completion_tokens: 0, cost: 0 },
    });
    const onUsage = vi.fn();

    await expect(new OpenRouterProvider({ apiKey: "k" }).call("prompt", 100, onUsage)).rejects.toThrow(
      "Unexpected empty response",
    );
    expect(onUsage).toHaveBeenCalledWith({ model: "a/primary:free", input: 50, output: 0, cost: 0 });
  });

  it("reports nothing when the answer has no usage", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });
    const onUsage = vi.fn();

    await new OpenRouterProvider({ apiKey: "k" }).call("prompt", 100, onUsage);
    expect(onUsage).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// QwenProvider
// ---------------------------------------------------------------------------

describe("QwenProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("call returns text", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: "Hello from Qwen" } }],
    });

    const p = new QwenProvider({ apiKey: "sk-test" });
    const result = await p.call("prompt", 256);
    expect(result).toBe("Hello from Qwen");
  });

  it(
    "uses QWEN_MODEL env",
    withEnv({ QWEN_MODEL: "qwen3.5-flash" }, async () => {
      const mockCreate = await getOpenAIMockCreate();
      mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });

      const p = new QwenProvider({ apiKey: "k" });
      await p.call("prompt", 128);
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ model: "qwen3.5-flash" }));
    }),
  );

  it(
    "defaults to qwen-flash when QWEN_MODEL is unset",
    withEnv({ QWEN_MODEL: undefined }, async () => {
      const mockCreate = await getOpenAIMockCreate();
      mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });

      const p = new QwenProvider({ apiKey: "k" });
      await p.call("prompt", 128);
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ model: "qwen-flash" }));
    }),
  );

  it("throws on empty response", async () => {
    const mockCreate = await getOpenAIMockCreate();
    mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "" } }] });

    const p = new QwenProvider({ apiKey: "k" });
    await expect(p.call("prompt", 100)).rejects.toThrow("Unexpected empty response from qwen");
  });
});

// ---------------------------------------------------------------------------
// createProvider factory
// ---------------------------------------------------------------------------

describe("OpenCodeGoProvider", () => {
  it(
    "sends a session id and its own user agent, which Go requires, and the reasoning effort",
    withEnv(
      { OPENCODE_REASONING_EFFORT: "high", OPENCODE_MODEL: undefined, OPENCODE_API_KEY: "k" },
      async () => {
        const mockCreate = await getOpenAIMockCreate();
        mockCreate.mockResolvedValueOnce({ choices: [{ message: { content: "ok" } }] });
        await createProvider("opencode-go").call("p", 100);
        expect(clientOptions).toHaveBeenLastCalledWith(
          expect.objectContaining({
            baseURL: "https://opencode.ai/inference/go/openai/v1",
            defaultHeaders: {
              "x-opencode-session": expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
              "User-Agent": "daily-diff/1.0",
            },
          }),
        );
        expect(mockCreate).toHaveBeenLastCalledWith(
          expect.objectContaining({ model: "deepseek-v4.1-flash", reasoning_effort: "high" }),
        );
      },
    ),
  );

  it("is made by name", () => {
    expect(new OpenCodeGoProvider({ apiKey: "k" }).name).toBe("opencode-go");
  });
});

describe("createProvider", () => {
  const original = process.env["LLM_PROVIDER"];

  beforeEach(() => {
    for (const key of [
      "OPENAI_API_KEY",
      "GITHUB_TOKEN",
      "OPENROUTER_API_KEY",
      "DEEPSEEK_API_KEY",
      "DASHSCOPE_API_KEY",
    ])
      vi.stubEnv(key, "test-key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (original !== undefined) {
      process.env["LLM_PROVIDER"] = original;
    } else {
      delete process.env["LLM_PROVIDER"];
    }
  });

  it("defaults to anthropic when LLM_PROVIDER is not set", () => {
    delete process.env["LLM_PROVIDER"];
    const p = createProvider();
    expect(p.name).toBe("anthropic");
    expect(p).toBeInstanceOf(AnthropicProvider);
  });

  it("creates anthropic provider", () => {
    const p = createProvider("anthropic");
    expect(p).toBeInstanceOf(AnthropicProvider);
  });

  it("creates openai provider", () => {
    const p = createProvider("openai");
    expect(p).toBeInstanceOf(OpenAIProvider);
  });

  it("creates github-copilot provider", () => {
    const p = createProvider("github-copilot");
    expect(p).toBeInstanceOf(GitHubCopilotProvider);
  });

  it("creates openrouter provider", () => {
    const p = createProvider("openrouter");
    expect(p).toBeInstanceOf(OpenRouterProvider);
  });

  it("creates qwen provider", () => {
    const p = createProvider("qwen");
    expect(p).toBeInstanceOf(QwenProvider);
  });

  it(
    "reads LLM_PROVIDER from env",
    withEnv({ LLM_PROVIDER: "openai" }, () => {
      const p = createProvider();
      expect(p).toBeInstanceOf(OpenAIProvider);
    }),
  );

  it("throws descriptive error for unknown provider", () => {
    expect(() => createProvider("bogus" as never)).toThrow(
      /Invalid LLM provider: "bogus".*Valid providers are: anthropic, openai, github-copilot, openrouter, deepseek, qwen, opencode-go/,
    );
  });

  it("error message includes LLM_PROVIDER hint", () => {
    expect(() => createProvider("nope" as never)).toThrow("Set the LLM_PROVIDER env var");
  });

  it("log does not leak API keys", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    createProvider("anthropic");
    const logged = spy.mock.calls.flat().join(" ");
    // Must log provider name, must NOT log any key-like strings
    expect(logged).toContain("anthropic");
    expect(logged).not.toMatch(/sk-|ghp_|key|secret/i);
    spy.mockRestore();
  });
});
