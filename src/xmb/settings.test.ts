import { beforeEach, expect, it } from "vitest";

import { DEFAULT_XMB, hueFor, loadXmb, saveXmb } from "./settings";

beforeEach(() => localStorage.clear());

it("keeps a valid colour and falls back to the default for an unknown one", () => {
  saveXmb({ colour: "green", motion: false });
  expect(loadXmb()).toEqual({ colour: "green", motion: false });
  localStorage.setItem("neilflix-xmb:settings", JSON.stringify({ colour: "teal", motion: true }));
  expect(loadXmb()).toEqual(DEFAULT_XMB);
});

it("gives each colour its hue, and by time of day follows the hour", () => {
  expect(hueFor("green", new Date(2026, 0, 1, 12))).toBe(140);
  expect(hueFor("time", new Date(2026, 0, 1, 6))).toBe(290);
  expect(hueFor("time", new Date(2026, 0, 1, 12))).toBe(20);
});
