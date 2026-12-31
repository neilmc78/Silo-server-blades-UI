import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { Profiles } from "./Profiles";

const apiGet = vi.fn();
vi.mock("../silo/api", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));
beforeEach(() => {
  apiGet.mockReset();
});

const profiles = {
  items: [
    { id: "1", name: "Neil" },
    { id: "2", name: "Kid", avatar_url: "/a.png" },
  ],
};

it("shows each profile and what it is watching", async () => {
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/v2/profiles"
      ? profiles
      : { items: [{ profile_id: "2", media_title: "Bluey", is_paused: true }] },
  );
  render(<Profiles />);
  expect(await screen.findByText("Kid")).toBeInTheDocument();
  expect(screen.getByText("Paused: Bluey")).toBeInTheDocument();
  expect(screen.getAllByText("Not watching")).toHaveLength(1);
});

it("still shows the profiles when what's playing can't be read", async () => {
  apiGet.mockImplementation(async (path: string) => {
    if (path === "/api/v2/profiles") return profiles;
    throw new Error("forbidden");
  });
  render(<Profiles />);
  expect(await screen.findByText("Neil")).toBeInTheDocument();
  expect(screen.getByText("Kid")).toBeInTheDocument();
});
