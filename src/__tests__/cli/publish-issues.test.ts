import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { missingDeliveries } from "../../cli/delivery.ts";
import { dayIssues, publishIssues } from "../../cli/publish-issues.ts";
import { DAILY_EDITION, reportIssueTitle } from "../../core/strings.ts";

const NEWEST = "2026-12-21";
const OLDER = "2026-12-20";
const originalRepo = process.env["DIGEST_REPO"];
let digests: string;

beforeEach(() => {
  digests = fs.mkdtempSync(path.join(os.tmpdir(), "publish-issues-"));
  for (const day of [OLDER, NEWEST]) {
    fs.mkdirSync(path.join(digests, day));
    fs.writeFileSync(path.join(digests, day, "ai-agents.md"), `Agents of ${day}`);
  }
  process.env["DIGEST_REPO"] = "owner/repo";
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  fs.rmSync(digests, { recursive: true, force: true });
  if (originalRepo === undefined) delete process.env["DIGEST_REPO"];
  else process.env["DIGEST_REPO"] = originalRepo;
  vi.restoreAllMocks();
});

/** Serves `titles` as the repo's issues and returns the issue writes made: "METHOD path body". */
function stubGitHub(titles: string[]): string[] {
  const writes: string[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    if (method !== "GET" && !url.pathname.endsWith("/labels")) {
      const { body } = JSON.parse(String(init?.body)) as { body: string };
      writes.push(`${method} ${url.pathname} ${body}`);
    }
    const issues = titles.map((title, i) => ({ number: i + 1, title, html_url: `https://x/${i + 1}` }));
    return new Response(JSON.stringify(method === "GET" ? issues : { html_url: "https://x/new" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  return writes;
}

describe("dayIssues", () => {
  const HEAD =
    "## Action required\n\n| Date | Item | Platform | What to do |\n| :--- | :--- | :--- | :--- |\n";
  const open = (n: number) =>
    `| 2027-0${n}-01 | [Old ${n}](https://x/${n}) | Azure Databricks | Migrate. |\n`;
  const fresh =
    "| 2027-03-15 | 🆕 [14-day tokens](https://x/tokens) | Azure Databricks | Check the scripts. |\n";
  const page = (rows: string) =>
    `# Data Platforms\n\n## Highlights\n\n- H.\n\n---\n\n${HEAD}${rows}\n---\n\n## Databricks\n\n| Date | Item |\n`;
  const issueOf = (rows: string) => {
    fs.writeFileSync(path.join(digests, NEWEST, "data-platforms.md"), page(rows));
    return dayIssues(NEWEST, digests).find((i) => i.id === "data-platforms")!.body;
  };
  const link = (n: number) =>
    `Dates reported earlier are on the page: [all ${n} open dates](https://dboeter.github.io/daily-diff/#2026-12-21/data-platforms).\n`;

  it("shows only the new rows of Action required, and links the page for all of them", () => {
    expect(issueOf(open(1) + fresh + open(4))).toBe(page("ROWS").replace("ROWS", `${fresh}\n${link(3)}`));
  });

  it("has the link alone on a day without a new row", () => {
    expect(issueOf(open(1) + open(4))).toBe(page("").replace(HEAD, `## Action required\n\n${link(2)}`));
  });

  it("keeps a table of which every row is new, and a page without the section", () => {
    expect(issueOf(fresh)).toBe(page(fresh));
    fs.writeFileSync(path.join(digests, NEWEST, "data-platforms.md"), "## Databricks\n");
    expect(dayIssues(NEWEST, digests).find((i) => i.id === "data-platforms")!.body).toBe("## Databricks\n");
  });
});

describe("publishIssues", () => {
  it("opens an issue for a page of the newest day that has none", async () => {
    const writes = stubGitHub([]);
    await publishIssues(NEWEST, digests);
    expect(writes).toEqual([`POST /repos/owner/repo/issues Agents of ${NEWEST}`]);
  });

  it("edits the page's issue instead of opening a second one", async () => {
    const writes = stubGitHub([reportIssueTitle("ai-agents", NEWEST)]);
    await publishIssues(NEWEST, digests);
    expect(writes).toEqual([`PATCH /repos/owner/repo/issues/1 Agents of ${NEWEST}`]);
  });

  it("records the day once every issue is there, and not after a failed request", async () => {
    const state = path.join(digests, "delivery-state.json");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("no", { status: 403 }));
    await expect(publishIssues(NEWEST, digests)).rejects.toThrow();
    expect(missingDeliveries(NEWEST, state)).toContain("issues");
    stubGitHub([]);
    await publishIssues(NEWEST, digests);
    expect(missingDeliveries(NEWEST, state)).not.toContain("issues");
  });

  it("edits an older day's issue", async () => {
    const writes = stubGitHub([reportIssueTitle("ai-agents", OLDER)]);
    await publishIssues(OLDER, digests);
    expect(writes).toEqual([`PATCH /repos/owner/repo/issues/1 Agents of ${OLDER}`]);
  });

  it("reads a page saved under its id from before the rename", async () => {
    fs.renameSync(path.join(digests, OLDER, "ai-agents.md"), path.join(digests, OLDER, "ai-policy.md"));
    const writes = stubGitHub([reportIssueTitle("policy", OLDER)]);
    await publishIssues(OLDER, digests);
    expect(writes).toEqual([`PATCH /repos/owner/repo/issues/1 Agents of ${OLDER}`]);
  });

  it.each([
    ["ai-policy.md", "🟧 AI Policy"],
    ["ai-data.md", "🟨 Data Engineering"],
    ["ai-data.md", "🗄️ Data Engineering Watch"],
  ])("edits the issue of an archived %s under its old title, %s", async (file, name) => {
    fs.renameSync(path.join(digests, OLDER, "ai-agents.md"), path.join(digests, OLDER, file));
    const writes = stubGitHub([`${name} ${NEWEST}`, `${name} ${OLDER}`]);
    await publishIssues(OLDER, digests);
    expect(writes).toEqual([`PATCH /repos/owner/repo/issues/2 Agents of ${OLDER}`]);
  });

  it("opens no issue for an older day", async () => {
    const writes = stubGitHub([]);
    await publishIssues(OLDER, digests);
    expect(writes).toEqual([]);
  });

  it("publishes the newest day when no date is given", async () => {
    const writes = stubGitHub([]);
    await publishIssues(undefined, digests);
    expect(writes).toEqual([`POST /repos/owner/repo/issues Agents of ${NEWEST}`]);
  });

  it("publishes the morning edition last, with links that work outside the site and a question", async () => {
    fs.writeFileSync(
      path.join(digests, NEWEST, "daily.md"),
      `# A lead\n\n[Fabric](https://x.example/a) changes, says [the page](#${NEWEST}/policy).\n`,
    );
    const writes = stubGitHub([]);
    await publishIssues(NEWEST, digests);
    expect(writes).toEqual([
      `POST /repos/owner/repo/issues Agents of ${NEWEST}`,
      `POST /repos/owner/repo/issues # A lead\n\n[Fabric](https://x.example/a) changes, says ` +
        `[the page](https://dboeter.github.io/daily-diff/#${NEWEST}/policy).\n\n---\n\n${DAILY_EDITION.feedback.issue}\n`,
    ]);
  });

  it("edits the morning edition's issue on a second run", async () => {
    fs.writeFileSync(path.join(digests, NEWEST, "daily.md"), "# A lead\n\nText.\n");
    const writes = stubGitHub([reportIssueTitle("ai-agents", NEWEST), DAILY_EDITION.issueTitle(NEWEST)]);
    await publishIssues(NEWEST, digests);
    expect(writes.map((w) => w.split(" ").slice(0, 2).join(" "))).toEqual([
      "PATCH /repos/owner/repo/issues/1",
      "PATCH /repos/owner/repo/issues/2",
    ]);
  });

  it("throws on a day without a digest, a malformed date and an unset DIGEST_REPO", async () => {
    const writes = stubGitHub([]);
    await expect(publishIssues("2026-12-19", digests)).rejects.toThrow("No digest of 2026-12-19");
    await expect(publishIssues("../x", digests)).rejects.toThrow("YYYY-MM-DD");
    delete process.env["DIGEST_REPO"];
    await expect(publishIssues(NEWEST, digests)).rejects.toThrow("DIGEST_REPO");
    expect(writes).toEqual([]);
  });
});
