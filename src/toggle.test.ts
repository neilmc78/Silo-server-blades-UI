import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, expect, it, vi } from "vitest";

// deploy/toggle.js is added to Silo's own pages by nginx.
const script = readFileSync(resolve(__dirname, "../deploy/toggle.js"), "utf8");
const shown = () => document.getElementById("neilflix-look")?.style.display === "flex";

afterEach(() => {
  document.getElementById("neilflix-look")?.remove();
  vi.useRealTimers();
});

it("shows the look button on Silo's admin pages only, following in-app navigation", () => {
  vi.useFakeTimers();
  history.pushState(null, "", "/");
  new Function(script)();
  expect(shown()).toBe(false);

  history.pushState(null, "", "/admin/users");
  vi.advanceTimersByTime(1000);
  expect(shown()).toBe(true);

  history.pushState(null, "", "/item/7");
  vi.advanceTimersByTime(1000);
  expect(shown()).toBe(false);

  history.pushState(null, "", "/administrator");
  vi.advanceTimersByTime(1000);
  expect(shown()).toBe(false);
});
