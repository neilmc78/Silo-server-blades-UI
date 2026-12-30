import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError } from "../silo/api";
import { Store } from "./Store";

const apiGet = vi.fn();
const apiPost = vi.fn();
vi.mock("../silo/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../silo/api")>()),
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
}));

const heat = {
  tmdb_id: 949,
  title: "Heat",
  media_type: "movie",
  year: 1995,
  overview: "LA crime.",
  poster_path: "/heat.jpg",
  backdrop_path: "/heat-bg.jpg",
  availability: "missing",
  request: { requestable: true },
};

beforeEach(() => {
  apiGet.mockReset();
  apiPost.mockReset();
});

it("searches, then requests the focused title with its details", async () => {
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/v2/requests/mine" ? { items: [] } : { results: [heat] },
  );
  apiPost.mockResolvedValue({ id: "r1", state: "pending" });
  render(<Store />);

  const box = await screen.findByRole("searchbox");
  fireEvent.change(box, { target: { value: "heat" } });
  fireEvent.keyDown(box, { key: "Enter" });
  expect(await screen.findByRole("button", { name: "Heat" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/requests/search", { q: "heat" });

  fireEvent.keyDown(window, { key: "ArrowDown" });
  fireEvent.keyDown(window, { key: "Enter" });

  expect(await screen.findByText("Requested")).toBeInTheDocument();
  expect(apiPost).toHaveBeenCalledWith("/api/v2/requests", {
    media_type: "movie",
    tmdb_id: 949,
    title: "Heat",
    year: 1995,
    poster_path: "/heat.jpg",
    backdrop_path: "/heat-bg.jpg",
    overview: "LA crime.",
  });
});

it("shows the profile's requests with their state", async () => {
  apiGet.mockResolvedValue({
    items: [{ id: "r1", title: "Dune", state: "processing", poster_path: "/d.jpg" }],
  });
  render(<Store />);
  expect(await screen.findByRole("button", { name: "Dune" })).toBeInTheDocument();
  expect(screen.getByText("Processing")).toBeInTheDocument();
});

it("says so when this profile may not request", async () => {
  apiGet.mockImplementation(async () => {
    throw new ApiError(403, {});
  });
  render(<Store />);
  expect(await screen.findByText("Requests aren't enabled for this profile")).toBeInTheDocument();
});
