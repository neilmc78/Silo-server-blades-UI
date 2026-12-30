import { beforeEach, expect, it } from "vitest";

import { DEFAULT_SETTINGS, loadSettings, saveSettings } from "./settings";

beforeEach(() => localStorage.clear());

it("starts from the defaults", () => {
  expect(loadSettings()).toEqual({ background: "art", glass: 0.55, blobs: "ember" });
  expect(DEFAULT_SETTINGS.glass).toBe(0.55);
});

it("keeps what was saved, with the glass held between 0.2 and 0.9", () => {
  saveSettings({ background: "blobs", glass: 1.4, blobs: "jade" });
  expect(loadSettings()).toEqual({ background: "blobs", glass: 0.9, blobs: "jade" });
  saveSettings({ background: "plain", glass: 0, blobs: "dusk" });
  expect(loadSettings().glass).toBe(0.2);
});

it("falls back to the defaults for anything it can't read", () => {
  localStorage.setItem("neilflix-blades:settings", "{not json");
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  localStorage.setItem(
    "neilflix-blades:settings",
    JSON.stringify({ background: "neon", glass: "lots" }),
  );
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
});
