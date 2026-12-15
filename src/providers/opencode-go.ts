/**
 * OpenCode Go provider — OpenAI-compatible endpoint of the OpenCode Go subscription.
 *
 * Env vars:
 *   OPENCODE_API_KEY          - API key, or the token the workflows' "Sign in to OpenCode" step gets
 *   OPENCODE_MODEL            - model name (default: deepseek-v4.1-flash, the 2026-12-14 build,
 *                               "DeepSeek V4.1 Flash 1214" in opencode.ai/zen/go/v1/models)
 *   OPENCODE_REASONING_EFFORT - optional reasoning effort; this model takes low, high or max
 */

import { randomUUID } from "node:crypto";
import { OpenAICompatibleProvider } from "./openai-compatible.ts";

const OPENCODE_GO_BASE_URL = "https://opencode.ai/inference/go/openai/v1";

export class OpenCodeGoProvider extends OpenAICompatibleProvider {
  readonly name = "opencode-go";

  constructor(opts?: { apiKey?: string; model?: string }) {
    const effort = process.env["OPENCODE_REASONING_EFFORT"];
    super({
      apiKey: opts?.apiKey ?? process.env["OPENCODE_API_KEY"],
      baseURL: OPENCODE_GO_BASE_URL,
      model: opts?.model ?? process.env["OPENCODE_MODEL"] ?? "deepseek-v4.1-flash",
      ...(effort ? { extraBody: { reasoning_effort: effort } } : {}),
      // Go answers HTTP 400 (MissingSessionID) without a session id, and asks a client to name
      // itself rather than its SDK. One id per run: the provider is made once.
      headers: { "x-opencode-session": randomUUID(), "User-Agent": "daily-diff/1.0" },
    });
  }
}
