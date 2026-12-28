import { expect, it } from "vitest";
import { actionable, alreadyHappened, isForReader, isReminderDay } from "../../daily/policy.ts";

it.each([
  "No breaking changes.",
  "The connector will not drop support for existing fields.",
  "The endpoint will not be replaced by another service.",
  "The API will not be retired.",
  "The feature no longer requires a migration.",
  "Renamed without a required migration.",
  "No deprecation is planned.",
  "The page is now called Workspace. No action is required.",
])("keeps an informational notice out of alerts: %s", (text) => {
  expect(actionable(text, true)).toBe(false);
});

it.each([
  "Starting January 31, 2027, the BigQuery Data Transfer Service for Shopify connector will drop support for the `legacyMode` field in the DeliveryProfile dataset schema and the `permitSkuSharing` field in the FulfillmentService dataset schema.",
  "The connector drops the legacy field.",
  "The service ends support for v1.",
  "The old API is replaced by the new endpoint.",
  "The old endpoint will stop working.",
  "GPT-5 mini will be retired on 15 January, with no change to other models.",
  "The v1 API will be retired without a migration path.",
  "No change to the SDK, although the old API will be retired.",
  "Recommended: add Spark configuration to test log-analysis tools. Spark event logs will no longer record SQL configuration properties.",
  "The upgrade has no breaking changes, but v1 is retired.",
  "The server rejects legacy clients. You must update the client.",
])("keeps an operational warning eligible: %s", (text) => {
  expect(actionable(text)).toBe(true);
  expect(actionable(text, true)).toBe(true);
});

it.each([
  ["Web search will be on by default for HIPAA-only workspaces.", false],
  ["The connector is available in AWS GovCloud and FedRAMP workspaces.", false],
  ["Workspaces with the compliance security profile get Git commands.", true],
  ["New tokens expire after 14 days by default.", true],
])("tells what a Dutch practitioner is not under: %s", (text, expected) => {
  expect(isForReader(text)).toBe(expected);
});

// 18 December: three models retired on the 11th led Needs attention a week later.
it.each([
  ["Recommended: migrate to X; GPT-5 is retired and no longer available.", "2026-12-11", true],
  ["Recommended: migrate to X; GPT-5 is retired and no longer available.", "2026-12-16", false],
  ["Migrate your queries before January 1, 2027: the page is retired then.", "2026-12-11", false],
  ["GLM 5.2 is deprecated and will be retired.", "2026-12-11", false],
  ["GPT-5 is retired.", "", false],
])("knows a change that is over: %s (dated %s)", (text, changed, expected) => {
  expect(alreadyHappened(text, changed, "2026-12-18")).toBe(expected);
});

it("reminds 60, 30 and 3 days ahead, each for three runs, and on the day itself", () => {
  const days = Array.from({ length: 70 }, (_, left) => left).filter(isReminderDay);
  expect(days).toEqual([0, 1, 2, 3, 28, 29, 30, 58, 59, 60]);
  expect(isReminderDay(-1)).toBe(false);
});
