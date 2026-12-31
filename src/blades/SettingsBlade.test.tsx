import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { loadSettings, saveSettings, DEFAULT_SETTINGS } from "../shell/settings";
import { SettingsBlade } from "./SettingsBlade";

const apiGet = vi.fn();
const apiPost = vi.fn();
vi.mock("../silo/api", () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
}));

const PROFILES = [
  { id: "1", name: "Neil", has_pin: false },
  { id: "2", name: "Kids", has_pin: false },
  { id: "3", name: "Sam", has_pin: true },
];
let role = "user";
const assign = vi.fn();
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  saveSettings(DEFAULT_SETTINGS);
  localStorage.setItem("profile_id", "1");
  localStorage.setItem("silo-profile-epoch", "e1");
  role = "user";
  apiGet.mockReset();
  apiPost.mockReset();
  apiGet.mockImplementation(async (path: string) => {
    if (path === "/api/v2/profiles") return { items: PROFILES };
    if (path === "/api/v2/account/me") return { id: "u", role };
    throw new Error(path);
  });
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

it("changes the background from its detail pane, and keeps it", () => {
  render(<SettingsBlade />);
  fireEvent.keyDown(window, { key: "ArrowDown" }); // past Profile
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

it("switches profile from Settings the way Silo's own picker stores it", async () => {
  render(<SettingsBlade />);
  fireEvent.click(screen.getByRole("button", { name: /Profile/ }));
  expect(await screen.findByRole("button", { name: /Neil/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  fireEvent.click(screen.getByRole("button", { name: /Kids/ }));

  expect(sessionStorage.getItem("silo-tab-profile:profile_id")).toBe("2");
  expect(sessionStorage.getItem("silo-tab-profile:epoch")).toBe("e1");
  expect(localStorage.getItem("profile_id")).toBe("2");
  expect(JSON.parse(localStorage.getItem("current_profile")!).name).toBe("Kids");
  expect(localStorage.getItem("profile_token")).toBeNull();
  expect(assign).toHaveBeenCalledWith("/blades/");
});

it("a tab that asks who is watching keeps the choice to itself", async () => {
  sessionStorage.setItem("silo-profile-scope", "tab");
  render(<SettingsBlade />);
  fireEvent.click(screen.getByRole("button", { name: /Profile/ }));
  fireEvent.click(await screen.findByRole("button", { name: /Kids/ }));
  expect(sessionStorage.getItem("silo-tab-profile:profile_id")).toBe("2");
  expect(localStorage.getItem("profile_id")).toBe("1");
});

it("asks for a locked profile's PIN, and refuses a wrong one", async () => {
  apiPost.mockResolvedValueOnce({ valid: false }).mockResolvedValueOnce({
    valid: true,
    profile_token: "pt3",
  });
  render(<SettingsBlade />);
  fireEvent.click(screen.getByRole("button", { name: /Profile/ }));
  fireEvent.click(await screen.findByRole("button", { name: /Sam/ }));
  const pin = screen.getByLabelText("PIN for Sam");

  fireEvent.change(pin, { target: { value: "0000" } });
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
  expect(await screen.findByText("Wrong PIN")).toBeInTheDocument();
  expect(localStorage.getItem("profile_id")).toBe("1");

  fireEvent.change(pin, { target: { value: "1234" } });
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
  await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/blades/"));
  expect(apiPost).toHaveBeenLastCalledWith("/api/v2/profiles/3/verify-pin", { pin: "1234" });
  expect(localStorage.getItem("profile_id")).toBe("3");
  expect(localStorage.getItem("profile_token")).toBe("pt3");
});

it("offers Silo's admin pages to admins only", async () => {
  const { unmount } = render(<SettingsBlade />);
  await screen.findByRole("button", { name: /Profile/ });
  await vi.waitFor(() => expect(apiGet).toHaveBeenCalledWith("/api/v2/account/me"));
  expect(screen.queryByRole("button", { name: /^Admin/ })).not.toBeInTheDocument();
  unmount();

  role = "admin";
  render(<SettingsBlade />);
  fireEvent.click(await screen.findByRole("button", { name: /^Admin/ }));
  fireEvent.click(screen.getByRole("button", { name: "Open Silo admin" }));
  expect(assign).toHaveBeenCalledWith("/admin");
});

it("leaves switching looks to the look switcher", () => {
  render(<SettingsBlade />);
  expect(screen.queryByRole("button", { name: /Back to NeilFlix/ })).not.toBeInTheDocument();
});
