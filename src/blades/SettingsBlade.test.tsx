import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { loadSettings, saveSettings, DEFAULT_SETTINGS } from "../shell/settings";
import { SettingsBlade } from "./SettingsBlade";

const assign = vi.fn();
beforeEach(() => {
  localStorage.clear();
  saveSettings(DEFAULT_SETTINGS);
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

it("changes the background from its detail pane, and keeps it", () => {
  render(<SettingsBlade />);
  fireEvent.keyDown(window, { key: "Enter" });
  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(loadSettings().background).toBe("blobs");
  fireEvent.keyDown(window, { key: "Escape" });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  fireEvent.keyDown(window, { key: "Enter" });
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(loadSettings().glass).toBeCloseTo(0.45);
});

it("changes a setting by tapping it and then its arrows", () => {
  render(<SettingsBlade />);
  fireEvent.click(screen.getByRole("button", { name: /Glass/ }));
  expect(screen.getByRole("heading", { name: "Glass" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next glass" }));
  expect(loadSettings().glass).toBeCloseTo(0.65);
});

it("leaves switching looks to the look switcher", () => {
  render(<SettingsBlade />);
  expect(screen.queryByRole("button", { name: /Back to NeilFlix/ })).not.toBeInTheDocument();
});
