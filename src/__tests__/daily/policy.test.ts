import { expect, it } from "vitest";
import { actionable } from "../../daily/policy.ts";

it.each([
  "No breaking changes.",
  "Renamed without a required migration.",
  "No deprecation is planned.",
  "The page is now called Workspace. No action is required.",
])("keeps an informational notice out of alerts: %s", (text) => {
  expect(actionable(text, true)).toBe(false);
});

it.each([
  "The old endpoint will stop working.",
  "The upgrade has no breaking changes, but v1 is retired.",
  "The server rejects legacy clients. You must update the client.",
])("keeps an operational warning eligible: %s", (text) => {
  expect(actionable(text)).toBe(true);
});
