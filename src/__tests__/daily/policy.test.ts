import { expect, it } from "vitest";
import { actionable } from "../../daily/policy.ts";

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
