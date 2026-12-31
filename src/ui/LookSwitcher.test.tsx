import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { currentLook } from "../look";
import { LookSwitcher } from "./LookSwitcher";

const assign = vi.fn();
beforeEach(() => {
  document.cookie = "neilflix_ui=; path=/; max-age=0";
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

it("opens a menu of the four looks and switches to XMB", () => {
  render(<LookSwitcher current="blades" />);
  fireEvent.click(screen.getByRole("button", { name: "Look: Blades" }));
  const names = screen.getAllByRole("menuitemradio").map((item) => item.textContent);
  expect(names).toEqual(["NeilFlix", "Blades", "XMB", "Channels"]);
  expect(screen.getByRole("menuitemradio", { name: "Blades" })).toHaveAttribute(
    "aria-checked",
    "true",
  );

  fireEvent.click(screen.getByRole("menuitemradio", { name: "XMB" }));
  expect(document.cookie).toContain("neilflix_ui=xmb");
  expect(assign).toHaveBeenCalledWith("/blades/");
});

it("going back to NeilFlix clears the cookie", () => {
  document.cookie = "neilflix_ui=xmb; path=/";
  render(<LookSwitcher current="xmb" />);
  fireEvent.click(screen.getByRole("button", { name: "Look: XMB" }));
  fireEvent.click(screen.getByRole("menuitemradio", { name: "NeilFlix" }));
  expect(document.cookie).not.toContain("neilflix_ui=");
  expect(assign).toHaveBeenCalledWith("/");
});

it("an unknown cookie value means Blades", () => {
  document.cookie = "neilflix_ui=zzz; path=/";
  expect(currentLook()).toBe("blades");
  document.cookie = "neilflix_ui=xmb; path=/";
  expect(currentLook()).toBe("xmb");
});
