import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { Libraries } from "./Libraries";

const apiGet = vi.fn();
vi.mock("../silo/api", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));

const assign = vi.fn();
beforeEach(() => {
  apiGet.mockReset();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

function serve(libraries: unknown[]) {
  apiGet.mockImplementation(async (path: string, query?: Record<string, unknown>) => {
    if (path === "/api/v2/recommendations/recently-added")
      return {
        items: [
          { content_id: "a", title: "Alien" },
          { content_id: "b", title: "Brazil", play_content_id: "b1" },
        ],
      };
    if (path === "/api/v2/user/libraries") return { items: libraries };
    if (path === "/api/v2/catalog")
      return {
        items: [{ content_id: `${query?.library_id}-x`, title: `In ${query?.library_id}` }],
        page: { has_more: false },
      };
    throw new Error(path);
  });
}

it("shows recent titles and library tiles, and opens a library's grid with a tab per library", async () => {
  serve([
    { id: "m", name: "Movies", type: "movie" },
    { id: "s", name: "Shows", type: "series" },
  ]);
  render(<Libraries />);

  expect(await screen.findByRole("button", { name: "Alien" })).toHaveClass("focused");
  expect(screen.getByText("Recent")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Shows" })).toBeInTheDocument();

  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(screen.getByRole("button", { name: "Movies" })).toHaveClass("focused");
  fireEvent.keyDown(window, { key: "Enter" });

  expect(await screen.findByRole("button", { name: "In m" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Movies" })).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(window, { key: "e" });
  expect(await screen.findByRole("button", { name: "In s" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ library_id: "s", sort: "title" }),
  );

  fireEvent.keyDown(window, { key: "Escape" });
  expect(await screen.findByText("Recent")).toBeInTheDocument();
});

it("opens Silo's page for a title, and plays it with X", async () => {
  serve([]);
  render(<Libraries />);
  await screen.findByRole("button", { name: "Alien" });

  fireEvent.keyDown(window, { key: "Enter" });
  expect(assign).toHaveBeenLastCalledWith("/item/a");
  fireEvent.keyDown(window, { key: "ArrowRight" });
  fireEvent.keyDown(window, { key: "p" });
  expect(assign).toHaveBeenLastCalledWith("/watch/b1");
});

it("says so when there are no libraries", async () => {
  serve([]);
  render(<Libraries />);
  expect(await screen.findByText("No libraries yet")).toBeInTheDocument();
});
