import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { WhatsNew } from "./WhatsNew";

const apiGet = vi.fn();
vi.mock("../silo/api", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));
beforeEach(() => {
  apiGet.mockReset();
});

it("shows a row for each Home section that has titles", async () => {
  apiGet.mockResolvedValue({
    sections: [
      { id: "s1", title: "Continue Watching", items: [{ content_id: "a", title: "Alien" }] },
      { id: "s2", title: "Nothing In It", items: [] },
    ],
  });
  render(<WhatsNew />);
  expect(await screen.findByText("Continue Watching")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Alien" })).toHaveClass("focused");
  expect(screen.queryByText("Nothing In It")).not.toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/home/sections",
    expect.objectContaining({ item_limit: 20 }),
  );
});

it("says so when Home is empty", async () => {
  apiGet.mockResolvedValue({ sections: [] });
  render(<WhatsNew />);
  expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
});

it("says so when Silo can't be reached", async () => {
  apiGet.mockImplementation(async () => {
    throw new Error("down");
  });
  render(<WhatsNew />);
  expect(await screen.findByText(/couldn't reach Silo/i)).toBeInTheDocument();
});
