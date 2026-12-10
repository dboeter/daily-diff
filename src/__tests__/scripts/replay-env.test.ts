import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { execFileSync } = vi.hoisted(() => ({ execFileSync: vi.fn() }));
vi.mock("node:child_process", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:child_process")>()),
  execFileSync,
}));

import { childEnv } from "../../../scripts/replay.ts";
import type { Recording } from "../../core/recording.ts";

const rec = { keys: [], forceWeekly: false } as unknown as Recording;
const saved = { ...process.env };

beforeEach(() => {
  delete process.env["GITHUB_REPOSITORY"];
  delete process.env["DIGEST_REPO"];
  delete process.env["DIGEST_FOOTER_REPO"];
  execFileSync.mockReset();
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  process.env = { ...saved };
  vi.restoreAllMocks();
});

describe("childEnv", () => {
  it("names the repo for the footer while the pipeline gets no DIGEST_REPO", () => {
    process.env["DIGEST_REPO"] = "owner/repo";

    const env = childEnv("rec.json.gz", rec, false);

    expect(env["DIGEST_FOOTER_REPO"]).toBe("owner/repo");
    expect(env["DIGEST_REPO"]).toBeUndefined();
    expect(execFileSync).not.toHaveBeenCalled();
  });

  it("asks gh for the repo when no variable names it", () => {
    execFileSync.mockReturnValue("owner/from-gh\n");

    expect(childEnv("rec.json.gz", rec, false)["DIGEST_FOOTER_REPO"]).toBe("owner/from-gh");
  });

  it("goes on without the footer when gh cannot name the repo", () => {
    execFileSync.mockImplementation(() => {
      throw new Error("spawn gh ENOENT");
    });

    const env = childEnv("rec.json.gz", rec, false);

    expect(env["DIGEST_FOOTER_REPO"]).toBeUndefined();
    expect(env["DIGEST_REPLAY"]).toBe("rec.json.gz");
  });
});
