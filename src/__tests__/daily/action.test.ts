import { describe, expect, it } from "vitest";
import { actionTerms, lostLimits } from "../../daily/action.ts";

// Rows of the Action required table, December 2026.
const ARRAY_CONTAINS =
  "Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results: starting on or after January 15, 2027, " +
  "with ANSI mode enabled in Databricks Runtime 19 and above, `array_contains(arr, value)` returns NULL instead of false.";
const ROW_KEYS =
  "Rename the `text` or `path` row key to `content` before January 31, 2027. The API will no longer accept `path` for " +
  "`ai_parse_document`, though `ai_parse_document` batches reading a volume directory need no changes.";

describe("actionTerms", () => {
  it("splits the step from the versions it holds for", () => {
    expect(actionTerms(ARRAY_CONTAINS)).toEqual({
      step: "Use `size(arr) > 0 AND array_contains(arr, value)` to keep prior results",
      limits: [
        "Starting on or after January 15, 2027, with ANSI mode enabled in Databricks Runtime 19 and above, " +
          "`array_contains(arr, value)` returns NULL instead of false",
      ],
    });
  });

  it("takes the exemption alone out of a sentence that first repeats the change", () => {
    expect(actionTerms(ROW_KEYS).limits).toEqual([
      "`ai_parse_document` batches reading a volume directory need no changes",
    ]);
  });

  it.each([
    ["Rotate the tokens. Tokens issued before 1 May are exempt.", "Tokens issued before 1 May are exempt"],
    ["Add a rule. This applies in public regions only.", "This applies in public regions only"],
    ["Test your tools. Runtime 14.3 LTS+ drops the field.", "Runtime 14.3 LTS+ drops the field"],
  ])("finds the limit in %s", (text, limit) => {
    expect(actionTerms(text).limits).toEqual([limit]);
  });

  it("has no limits for a plain step, and no step for an empty text", () => {
    expect(actionTerms("Recommended: migrate to v2. The old endpoint stops on 1 May.")).toEqual({
      step: "Migrate to v2",
      limits: [],
    });
    expect(actionTerms("")).toEqual({ step: "", limits: [] });
  });
});

describe("lostLimits", () => {
  it("names a limit the story leaves out", () => {
    expect(lostLimits("Rename the `path` row key to `content` before January 31, 2027.", ROW_KEYS)).toEqual([
      "`ai_parse_document` batches reading a volume directory need no changes",
    ]);
  });

  it("accepts a limit told in other words", () => {
    const told =
      "Rename the `path` row key to `content` before January 31, 2027, unless `ai_parse_document` reads a volume directory.";
    expect(lostLimits(told, ROW_KEYS)).toEqual([]);
  });
});
