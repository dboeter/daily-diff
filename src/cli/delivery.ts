/**
 * Which destinations have a day's digest: `digests/delivery-state.json`. The digest is saved before it is
 * delivered, so a failed destination is repeated from the saved files, without building the day again. A
 * message cannot be taken back or edited, so the state is what keeps a repeat from sending it twice.
 *
 * Usage:
 *   pnpm delivery site     wait until the published site has the saved manifest, and record it
 *   pnpm delivery report   say what the newest day still lacks, in the log and on the Actions run page
 */

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { daysBefore, sleep } from "../core/date.ts";
import { loadItemsFile, saveItemsFile } from "../core/jev.ts";
import { MANIFEST_FILE } from "./manifest.ts";
import { resolvePagesUrl } from "./pages-url.ts";

export const DESTINATIONS = ["issues", "telegram", "teams", "site"] as const;
export type Destination = (typeof DESTINATIONS)[number];

/** `off`: the channel is not set up, or has nothing to say that day. */
export type Outcome = "sent" | "off" | "failed";

/** Destination → when it got the day's digest (ISO), or "off". */
type DayDeliveries = Partial<Record<Destination, string>>;

export const DELIVERY_STATE_FILE = path.join("digests", "delivery-state.json");
/** Only the newest day is ever delivered; the others are a record to look back on. */
const DELIVERY_KEEP_DAYS = 30;
const OFF = "off";

/** A missing or malformed file reads as nothing delivered. */
const loadDeliveries = (file: string): Record<string, DayDeliveries> =>
  loadItemsFile<DayDeliveries>(file, "delivery")?.items ?? {};

/** Whether a destination has the day's digest. One that was off is asked again: it may be set up since. */
export function isDelivered(date: string, to: Destination, file = DELIVERY_STATE_FILE): boolean {
  const at = loadDeliveries(file)[date]?.[to];
  return at !== undefined && at !== OFF;
}

/** Records a delivery at once, so a later step that fails does not lose it. */
export function recordDelivery(
  date: string,
  to: Destination,
  outcome: Exclude<Outcome, "failed">,
  file = DELIVERY_STATE_FILE,
): void {
  const days = loadDeliveries(file);
  const oldest = daysBefore(date, DELIVERY_KEEP_DAYS);
  const kept = Object.entries(days).filter(([day]) => day >= oldest && day !== date);
  const today = { ...days[date], [to]: outcome === OFF ? OFF : new Date().toISOString() };
  saveItemsFile({ items: Object.fromEntries([...kept, [date, today]]) }, file);
}

function forgetDelivery(date: string, to: Destination, file: string): void {
  const days = loadDeliveries(file);
  if (!days[date]?.[to]) return;
  const { [to]: _sent, ...others } = days[date];
  saveItemsFile({ items: { ...days, [date]: others } }, file);
}

/**
 * Sends a day's message unless the state says it was sent, and records it. `again` takes the earlier record
 * away first: when the second message fails, the day counts as not sent. A failure is logged and returned,
 * so one channel's never costs the next its message.
 */
export async function deliverOnce(
  date: string,
  to: Destination,
  send: () => Promise<Outcome>,
  { again = false, file = DELIVERY_STATE_FILE }: { again?: boolean; file?: string } = {},
): Promise<Outcome> {
  if (!again && isDelivered(date, to, file)) {
    console.log(`[delivery] ${to} already has ${date}: not sent again`);
    return "sent";
  }
  if (again) forgetDelivery(date, to, file);
  let outcome: Outcome;
  try {
    outcome = await send();
  } catch (err) {
    console.error(`[delivery] ${to}: ${err instanceof Error ? err.message : err}`);
    return "failed";
  }
  if (outcome !== "failed") recordDelivery(date, to, outcome, file);
  return outcome;
}

/** The destinations a day's digest has not reached. */
export const missingDeliveries = (date: string, file = DELIVERY_STATE_FILE): Destination[] =>
  DESTINATIONS.filter((to) => loadDeliveries(file)[date]?.[to] === undefined);

interface SavedManifest {
  generated: string;
  dates: { date: string }[];
}

function readManifest(value: unknown): SavedManifest {
  const m = value as Partial<SavedManifest> | null;
  if (typeof m?.generated !== "string" || !Array.isArray(m.dates)) throw new Error("not a manifest");
  return { generated: m.generated, dates: m.dates };
}

/** A deploy takes 30 to 80 seconds, its one retry included about three minutes. */
const SITE_WAIT = { tries: 24, delayMs: 15_000 };
/** With the waits between them, every request hanging still ends well within the job's time. */
const SITE_TIMEOUT_MS = 10_000;

/** Waits until the site serves this manifest or a later one; throws when it does not in time. */
export async function waitForSite(
  generated: string,
  url = `${resolvePagesUrl()}/manifest.json`,
  { tries, delayMs } = SITE_WAIT,
): Promise<void> {
  let last = "";
  for (let attempt = 1; attempt <= tries; attempt++) {
    try {
      // Pages lets a cache keep the file for ten minutes: each request asks for an address of its own.
      const res = await fetch(`${url}?t=${Date.now()}`, { signal: AbortSignal.timeout(SITE_TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      last = readManifest(await res.json()).generated;
      if (last >= generated) return;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    if (attempt < tries) await sleep(delayMs);
  }
  throw new Error(`the site does not have the manifest of ${generated} (last answer: ${last})`);
}

async function main(command: string | undefined): Promise<void> {
  const { generated, dates } = readManifest(JSON.parse(fs.readFileSync(MANIFEST_FILE, "utf8")));
  const date = dates[0]?.date;
  if (!date) throw new Error("the manifest lists no day");
  if (command === "site") {
    await waitForSite(generated);
    recordDelivery(date, "site", "sent");
    console.log(`[delivery] The site has ${date}`);
  } else if (command === "report") {
    const missing = missingDeliveries(date);
    const line = missing.length
      ? `⚠️ ${date} has not reached: ${missing.join(", ")}. "Re-run failed jobs" repeats only these.`
      : `${date} is delivered.`;
    console.log(`[delivery] ${line}`);
    const summaryPath = process.env["GITHUB_STEP_SUMMARY"];
    if (summaryPath) fs.appendFileSync(summaryPath, `${line}\n`, "utf-8");
  } else {
    throw new Error("usage: delivery.ts site|report");
  }
}

// Imported by the other commands: run only as the script.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).catch((err: unknown) => {
    console.error("[delivery]", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
