/**
 * Anthropic provider — wraps the @anthropic-ai/sdk.
 *
 * Env vars:
 *   ANTHROPIC_API_KEY   - API key (read automatically by the SDK)
 *   ANTHROPIC_BASE_URL  - endpoint override (read automatically by the SDK)
 *   ANTHROPIC_MODEL     - model name (default: claude-sonnet-5-5)
 *
 * Every call is streamed: the SDK refuses a plain request whose `max_tokens` could run past
 * 10 minutes (seen at 24,000 tokens on Opus), and one path serves every budget.
 */

import Anthropic from "@anthropic-ai/sdk";
import { EmptyResponseError, type LlmProvider, type LlmUsage, TruncatedResponseError } from "./types.ts";

export type AnthropicEffort = "low" | "medium" | "high";

/**
 * US dollars per million tokens (platform.claude.com/docs/en/about-claude/pricing, read
 * 2027-01-01). Thinking tokens bill as output and are in `output_tokens`. No call caches its
 * prompt, so the cache prices are left out. A model not listed gets no cost.
 */
const PRICES: Record<string, { input: number; output: number }> = {
  "claude-opus-5-6": { input: 4, output: 20 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
};

/** Priced by the model asked for: the answer may name a dated version of it. */
function usageOf(asked: string, model: string, usage: Anthropic.Usage | undefined): LlmUsage | undefined {
  if (!usage) return undefined;
  const input = usage.input_tokens;
  const output = usage.output_tokens;
  const price = PRICES[asked] ?? PRICES[model];
  return {
    model,
    input,
    output,
    ...(price ? { cost: (input * price.input + output * price.output) / 1_000_000 } : {}),
  };
}

export class AnthropicProvider implements LlmProvider {
  readonly name = "anthropic";
  private readonly client: Anthropic;
  private readonly model: string;
  private readonly effort: AnthropicEffort | undefined;

  /** `effort`: how much the model reasons before it answers; unset, the API's default. */
  constructor(model?: string, effort?: AnthropicEffort) {
    this.model = model ?? process.env["ANTHROPIC_MODEL"] ?? "claude-sonnet-5-5";
    this.effort = effort;
    this.client = new Anthropic();
  }

  async call(prompt: string, maxTokens: number, onUsage?: (usage: LlmUsage) => void): Promise<string> {
    const message = await this.client.messages
      .stream({
        model: this.model,
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
        ...(this.effort ? { output_config: { effort: this.effort } } : {}),
      })
      .finalMessage();
    const usage = usageOf(this.model, message.model ?? this.model, message.usage);
    if (usage) onUsage?.(usage);
    if (message.stop_reason === "max_tokens") {
      throw new TruncatedResponseError(this.name, maxTokens, message.usage);
    }
    // A reasoning model answers with a thinking block before its text.
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    if (!text) throw new EmptyResponseError(this.name, message.stop_reason, message.usage);
    return text;
  }
}
