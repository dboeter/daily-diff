import { describe, expect, it } from "vitest";
import { OLD_REPORT_IDS } from "../../core/strings.ts";
import { reportFile } from "../../../mcp/src/index.ts";

// The MCP server's report type: a client may ask with an id from before the 2026-12-13 rename or after.
describe("the MCP server's report file", () => {
  const before = ["ai-data", "data-stack", "ai-agents", "ai-policy"];
  const after = ["data-platforms", "data-stack", "ai-agents", "policy"];

  it("finds a renamed page under either id, on a day before and after the rename", () => {
    expect(reportFile(after, "ai-data", OLD_REPORT_IDS)).toBe("data-platforms");
    expect(reportFile(after, "data-platforms", OLD_REPORT_IDS)).toBe("data-platforms");
    expect(reportFile(before, "data-platforms", OLD_REPORT_IDS)).toBe("ai-data");
    expect(reportFile(before, "ai-data", OLD_REPORT_IDS)).toBe("ai-data");
  });

  it("keeps the other ids, and finds nothing for a page the day lacks", () => {
    expect(reportFile(after, "ai-agents", OLD_REPORT_IDS)).toBe("ai-agents");
    expect(reportFile(after, "trends", OLD_REPORT_IDS)).toBeUndefined();
    expect(reportFile(after, "ai-trends", OLD_REPORT_IDS)).toBeUndefined();
    // A manifest from before the rename has no aliases: the type is the file name.
    expect(reportFile(before, "ai-data")).toBe("ai-data");
  });
});
