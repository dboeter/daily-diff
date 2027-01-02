import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deliverOnce,
  isDelivered,
  missingDeliveries,
  recordDelivery,
  waitForSite,
  type Outcome,
} from "../../cli/delivery.ts";

const DAY = "2027-01-02";
let file: string;

beforeEach(() => {
  file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "delivery-")), "delivery-state.json");
  for (const level of ["log", "error"] as const) vi.spyOn(console, level).mockImplementation(() => {});
});
afterEach(() => {
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const sender = (outcome: Outcome) => vi.fn(async () => outcome);

describe("deliverOnce", () => {
  it("sends a day once, however often it runs", async () => {
    const send = sender("sent");
    expect(await deliverOnce(DAY, "telegram", send, { file })).toBe("sent");
    expect(await deliverOnce(DAY, "telegram", send, { file })).toBe("sent");
    expect(send).toHaveBeenCalledOnce();
  });

  it("repeats only the channel that failed", async () => {
    const telegram = sender("sent");
    const broken = vi.fn(async (): Promise<Outcome> => {
      throw new Error("HTTP 500");
    });
    expect(await deliverOnce(DAY, "teams", broken, { file })).toBe("failed");
    expect(await deliverOnce(DAY, "telegram", telegram, { file })).toBe("sent");

    const teams = sender("sent");
    await deliverOnce(DAY, "teams", teams, { file });
    await deliverOnce(DAY, "telegram", telegram, { file });
    expect(teams).toHaveBeenCalledOnce();
    expect(telegram).toHaveBeenCalledOnce();
  });

  it("does not record a failure the channel reports itself", async () => {
    expect(await deliverOnce(DAY, "teams", sender("failed"), { file })).toBe("failed");
    expect(isDelivered(DAY, "teams", file)).toBe(false);
  });

  it("sends again when asked, and on the next day", async () => {
    const send = sender("sent");
    await deliverOnce(DAY, "telegram", send, { file });
    await deliverOnce(DAY, "telegram", send, { file, again: true });
    await deliverOnce("2027-01-03", "telegram", send, { file });
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("counts a day as not sent when the second message fails, so a re-run sends that one", async () => {
    await deliverOnce(DAY, "teams", sender("sent"), { file });
    await deliverOnce(DAY, "teams", sender("failed"), { file, again: true });
    const rerun = sender("sent");
    await deliverOnce(DAY, "teams", rerun, { file });
    expect(rerun).toHaveBeenCalledOnce();
  });

  it("asks a channel that was off again, as it may be set up since", async () => {
    await deliverOnce(DAY, "teams", sender("off"), { file });
    expect(missingDeliveries(DAY, file)).not.toContain("teams");
    const send = sender("sent");
    await deliverOnce(DAY, "teams", send, { file });
    expect(send).toHaveBeenCalledOnce();
  });
});

describe("the delivery state", () => {
  it("names what a day has not reached, and keeps a month of days", () => {
    recordDelivery("2026-11-30", "issues", "sent", file);
    recordDelivery("2026-12-03", "issues", "sent", file);
    recordDelivery(DAY, "issues", "sent", file);
    recordDelivery(DAY, "site", "sent", file);
    expect(missingDeliveries(DAY, file)).toEqual(["telegram", "teams"]);
    const { items } = JSON.parse(fs.readFileSync(file, "utf8")) as { items: object };
    expect(Object.keys(items)).toEqual(["2026-12-03", DAY]);
  });

  it("reads a malformed file as nothing delivered", () => {
    fs.writeFileSync(file, "{");
    expect(isDelivered(DAY, "issues", file)).toBe(false);
  });
});

describe("waitForSite", () => {
  const WAIT = { tries: 3, delayMs: 0 };
  const serve = (...answers: (string | number)[]) => {
    const fetchMock = vi.fn(async (_url: string) => {
      const next = answers.length > 1 ? answers.shift() : answers[0];
      return typeof next === "number"
        ? new Response("", { status: next })
        : new Response(JSON.stringify({ generated: next, dates: [] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };
  const SAVED = "2027-01-02T06:41:40.319Z";
  const url = "https://site.example/manifest.json";

  it("waits for the saved manifest, through an older one and an error", async () => {
    const fetchMock = serve("2027-01-01T06:41:40.319Z", 503, SAVED);
    await waitForSite(SAVED, url, WAIT);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[0]).toMatch(/manifest\.json\?t=\d+$/);
  });

  it("takes a later manifest for the same digest", async () => {
    serve("2027-01-02T09:00:00.000Z");
    await expect(waitForSite(SAVED, url, WAIT)).resolves.toBeUndefined();
  });

  it("fails when the site keeps the older one", async () => {
    serve("2027-01-01T06:41:40.319Z");
    await expect(waitForSite(SAVED, url, WAIT)).rejects.toThrow(/last answer: 2027-01-01/);
  });
});
