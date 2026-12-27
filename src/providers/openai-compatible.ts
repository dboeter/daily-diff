/**
 * Base class for OpenAI-compatible providers.
 *
 * Shared by OpenAI, GitHub Copilot, and OpenRouter providers.
 */

import OpenAI from "openai";
import { EmptyResponseError, type LlmProvider, type LlmUsage, TruncatedResponseError } from "./types.ts";

/**
 * OpenRouter adds `cost` to every answer's usage, in its credits, whose "base currency is US
 * dollars" (openrouter.ai/docs/faq). The other providers send no cost.
 */
function usageOf(model: string, usage: OpenAI.CompletionUsage | undefined): LlmUsage | undefined {
  if (!usage) return undefined;
  const cost = "cost" in usage ? usage.cost : undefined;
  const reasoning = usage.completion_tokens_details?.reasoning_tokens;
  return {
    model,
    input: usage.prompt_tokens,
    output: usage.completion_tokens,
    ...(reasoning !== undefined ? { reasoning } : {}),
    ...(typeof cost === "number" ? { cost } : {}),
  };
}

/**
 * Per-request timeout. Just over OpenRouter's 5-minute gateway timeout, so its
 * 504 arrives first. The SDK default is 10 minutes with 2 hidden retries: one
 * hung call could take 30 minutes, past the job's 40-minute limit, before
 * callLlm's own retry ladder even started.
 */
const LLM_REQUEST_TIMEOUT_MS = 330_000;

export abstract class OpenAICompatibleProvider implements LlmProvider {
  abstract readonly name: string;
  protected readonly client: OpenAI;
  protected readonly model: string;
  /** Provider-specific request fields merged into every chat completion call. */
  protected readonly extraBody: Record<string, unknown>;

  constructor(opts: {
    apiKey?: string;
    baseURL?: string;
    model: string;
    extraBody?: Record<string, unknown>;
    /** Headers sent with every request. */
    headers?: Record<string, string>;
  }) {
    // Without a key the SDK takes OPENAI_API_KEY from the environment, and would send that secret to
    // whichever provider this is.
    if (!opts.apiKey) throw new Error("the provider's own API key is not set");
    this.model = opts.model;
    this.extraBody = opts.extraBody ?? {};
    this.client = new OpenAI({
      apiKey: opts.apiKey,
      baseURL: opts.baseURL,
      ...(opts.headers ? { defaultHeaders: opts.headers } : {}),
      timeout: LLM_REQUEST_TIMEOUT_MS,
      // Retries are callLlm's (llm.ts), with budgets per error class.
      maxRetries: 0,
    });
  }

  async call(prompt: string, maxTokens: number, onUsage?: (usage: LlmUsage) => void): Promise<string> {
    const response = await this.client.chat.completions.create({
      ...this.extraBody,
      model: this.model,
      max_completion_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    });
    // OpenRouter can answer 2xx with `{ error: { code, message } }` and no `choices`
    // (2026-10-08/09: web and HN died on `choices[0]` with the reason lost). Put the
    // body's error in the message: it shows in the log, and a body-level 429
    // matches `is429` in llm.ts, so it rides the retry ladder.
    if (!Array.isArray(response.choices)) {
      const body = JSON.stringify((response as { error?: unknown }).error ?? response);
      throw new Error(`${this.name} returned no choices: ${body.slice(0, 500)}`);
    }
    const usage = usageOf(response.model ?? this.model, response.usage);
    if (usage) onUsage?.(usage);
    const choice = response.choices[0];
    // Before the empty check: a reasoning model that spends the whole budget
    // thinking returns "length" with no content, and that is worth a retry.
    if (choice?.finish_reason === "length") {
      throw new TruncatedResponseError(this.name, maxTokens, response.usage);
    }
    const text = choice?.message?.content;
    if (!text) throw new EmptyResponseError(this.name, choice?.finish_reason, response.usage);
    return text;
  }
}
