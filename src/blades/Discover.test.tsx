import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError } from "../silo/api";
import { ArtShell } from "../test/ArtShell";
import { Discover } from "./Discover";

const apiGet = vi.fn();
const apiPost = vi.fn();
vi.mock("../silo/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../silo/api")>()),
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
}));
beforeEach(() => {
  apiGet.mockReset();
  apiPost.mockReset().mockResolvedValue({});
});

const heat = {
  tmdb_id: 949,
  title: "Heat",
  media_type: "movie",
  year: 1995,
  poster_path: "/heat.jpg",
  overview: "A heist.",
  availability: "missing",
  request: { requestable: true },
};

it("shows Silo's Discover rows, and requests a title from its sheet", async () => {
  apiGet.mockResolvedValue({
    items: [
      { key: "trending_movies", title: "Trending Movies", results: [heat] },
      { key: "empty", title: "Nothing", results: [] },
    ],
  });
  render(<Discover />);

  expect(await screen.findByText("Trending Movies")).toBeInTheDocument();
  expect(screen.queryByText("Nothing")).not.toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/requests/discover");

  fireEvent.click(screen.getByRole("button", { name: "Heat" }));
  const sheet = screen.getByRole("dialog", { name: "Heat" });
  expect(within(sheet).getByText("A heist.")).toBeInTheDocument();
  fireEvent.click(within(sheet).getByRole("button", { name: "Request" }));

  expect(await within(sheet).findByText("Requested")).toBeInTheDocument();
  expect(apiPost).toHaveBeenCalledWith("/api/v2/requests", {
    media_type: "movie",
    tmdb_id: 949,
    title: "Heat",
    year: 1995,
    poster_path: "/heat.jpg",
    backdrop_path: undefined,
    overview: "A heist.",
  });
  expect(within(sheet).queryByRole("button", { name: "Request" })).not.toBeInTheDocument();
});

it("searches for titles to request, and offers Open for one already in the library", async () => {
  apiGet.mockImplementation(async (path: string) =>
    path === "/api/v2/requests/search"
      ? {
          results: [{ ...heat, availability: "available", library_content_id: "c9", request: {} }],
        }
      : { items: [] },
  );
  render(<Discover />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "heat" } });
  fireEvent.submit(screen.getByRole("search"));

  expect(await screen.findByText("Results for “heat”")).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/requests/search", { q: "heat" });
  expect(screen.getByText("In your library")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Heat" }));
  expect(screen.getByRole("button", { name: "Open" })).toBeInTheDocument();
});

it("says when requests aren't enabled for this profile", async () => {
  apiGet.mockRejectedValue(new ApiError(403, {}));
  render(<Discover />);
  expect(await screen.findByText("Requests aren't enabled for this profile")).toBeInTheDocument();
});

it("hovering a title puts its backdrop behind the blades", async () => {
  const brazil = { ...heat, tmdb_id: 68, title: "Brazil", backdrop_path: "/brazil-bg.jpg" };
  apiGet.mockResolvedValue({
    items: [{ key: "trending_movies", title: "Trending Movies", results: [heat, brazil] }],
  });
  render(<ArtShell>{() => <Discover />}</ArtShell>);
  fireEvent.mouseEnter(await screen.findByRole("button", { name: "Brazil" }));
  await new Promise((r) => setTimeout(r, 0));
  expect(screen.getByTestId("art").textContent).toContain("/brazil-bg.jpg");
});
