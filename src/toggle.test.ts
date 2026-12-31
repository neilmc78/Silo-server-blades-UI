import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, beforeEach, expect, it, vi } from "vitest";

// deploy/toggle.js is added to Silo's own pages by nginx.
const script = readFileSync(resolve(__dirname, "../deploy/toggle.js"), "utf8");

// The shape of Silo's admin sidebar (web/src/components/AdminSidebar.tsx): nav, then a
// footer whose first child is the Build card.
const sidebar = (layout: string) => `
  <aside data-layout="${layout}">
    <nav><a href="/admin/plugins">Siloscope</a></nav>
    <div><div class="build"><div>Build</div><div>110 · 90b520bf</div></div><a href="/">Back to App</a></div>
  </aside>`;
const flush = () => new Promise((r) => setTimeout(r, 0));
const assign = vi.fn();

beforeEach(() => {
  document.body.innerHTML = "";
  document.cookie = "neilflix_ui=; path=/; max-age=0";
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, pathname: "/admin/users", assign });
});
afterEach(() => vi.unstubAllGlobals());

it("puts the look choices inside the admin sidebar's Build card, and nowhere else", async () => {
  new Function(script)();
  document.body.insertAdjacentHTML("beforeend", sidebar("drawer"));
  await flush();

  const card = document.querySelector(".build")!;
  const choices = [...card.querySelectorAll("button")].map((b) => b.textContent);
  expect(choices).toEqual(["NeilFlix", "Blades", "XMB", "Channels"]);
  expect(card.querySelector('[aria-pressed="true"]')?.textContent).toBe("NeilFlix");
  expect(document.querySelectorAll("body > :not(aside)")).toHaveLength(0);

  (card.querySelectorAll("button")[2] as HTMLButtonElement).click();
  expect(document.cookie).toContain("neilflix_ui=xmb");
  expect(assign).toHaveBeenCalledWith("/blades/");
});

it("adds nothing outside the admin pages", async () => {
  vi.stubGlobal("location", { ...window.location, pathname: "/item/7", assign });
  new Function(script)();
  document.body.insertAdjacentHTML("beforeend", sidebar("desktop"));
  await flush();
  expect(document.querySelectorAll("button")).toHaveLength(0);
});
