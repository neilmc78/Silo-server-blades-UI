import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ShellContext } from "../shell/context";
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
    if (path === "/api/v2/user/libraries") return { items: libraries };
    if (path === "/api/v2/catalog")
      return {
        items: [{ content_id: `${query?.library_id}-x`, title: `In ${query?.library_id}` }],
        page: { has_more: false },
      };
    throw new Error(path);
  });
}

it("opens straight on the first library's grid, and a tapped tab shows that library", async () => {
  serve([
    { id: "m", name: "Movies", type: "movie" },
    { id: "s", name: "Shows", type: "series" },
  ]);
  render(<Libraries />);

  expect(await screen.findByRole("button", { name: "In m" })).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Movies" })).toHaveAttribute("aria-selected", "true");

  fireEvent.click(screen.getByRole("tab", { name: "Shows" }));
  expect(await screen.findByRole("button", { name: "In s" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ library_id: "s", sort: "title" }),
  );

  fireEvent.click(screen.getByRole("button", { name: "In s" }));
  expect(assign).toHaveBeenCalledWith("/item/s-x");
});

it("loads the next page when the grid is scrolled near its end", async () => {
  apiGet.mockImplementation(async (path: string, query?: Record<string, unknown>) => {
    if (path === "/api/v2/user/libraries") return { items: [{ id: "m", name: "Movies" }] };
    return query?.cursor
      ? { items: [{ content_id: "z", title: "Zulu" }], page: { has_more: false } }
      : {
          items: [{ content_id: "a", title: "Alien" }],
          page: { has_more: true, next_cursor: "c2" },
        };
  });
  render(<Libraries />);
  await screen.findByRole("button", { name: "Alien" });

  const grid = screen.getByRole("button", { name: "Alien" }).parentElement!;
  Object.defineProperties(grid, {
    scrollHeight: { value: 1000 },
    clientHeight: { value: 400 },
    scrollTop: { value: 500 },
  });
  fireEvent.scroll(grid);

  expect(await screen.findByRole("button", { name: "Zulu" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog", expect.objectContaining({ cursor: "c2" }));
});

it("says so when there are no libraries", async () => {
  serve([]);
  render(<Libraries />);
  expect(await screen.findByText("No libraries yet")).toBeInTheDocument();
});

function serveRich() {
  apiGet.mockImplementation(async (path: string, query?: Record<string, unknown>) => {
    if (path === "/api/v2/user/libraries") return { items: [{ id: "m", name: "Movies" }] };
    if (path === "/api/v2/catalog/filters") return { genres: ["Drama", "Horror"] };
    if (path === "/api/v2/library/m/collections")
      return {
        collections: [{ id: "k1", title: "Bond", item_count: 25, poster_url: "/b.jpg" }],
        groups: [],
      };
    if (path === "/api/v2/catalog") {
      const label = [query?.source, query?.sort, query?.genre, query?.collection_id]
        .filter(Boolean)
        .join("|");
      return { items: [{ content_id: label, title: `Got ${label}` }], page: { has_more: false } };
    }
    throw new Error(path);
  });
}

it("offers only sorts Silo's catalog accepts", async () => {
  serveRich();
  render(<Libraries />);
  await screen.findByRole("button", { name: "Got title" });
  const values = [...(screen.getByLabelText("Sort") as HTMLSelectElement).options].map(
    (o) => o.value,
  );
  expect(values).toEqual(["title", "-added_at", "-release_date", "-rating_imdb"]);
});

it("sorts and filters by genre from the bar under the tabs", async () => {
  serveRich();
  render(<Libraries />);
  await screen.findByRole("button", { name: "Got title" });

  fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "-added_at" } });
  expect(await screen.findByRole("button", { name: "Got -added_at" })).toBeInTheDocument();

  fireEvent.change(await screen.findByLabelText("Genre"), { target: { value: "Horror" } });
  expect(await screen.findByRole("button", { name: "Got -added_at|Horror" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog/filters", { library_id: "m" });
});

it("shows the library's collections, and a tapped collection's titles", async () => {
  serveRich();
  render(<Libraries />);
  await screen.findByRole("button", { name: "Got title" });

  fireEvent.click(screen.getByRole("radio", { name: "Collections" }));
  fireEvent.click(await screen.findByRole("button", { name: "Bond" }));
  // The collection's own order first; Silo needs the source named to read collection_id.
  expect(
    await screen.findByRole("button", { name: "Got library_collection|k1" }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "title" } });
  expect(
    await screen.findByRole("button", { name: "Got library_collection|title|k1" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Bond")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "‹ Collections" }));
  expect(await screen.findByRole("button", { name: "Bond" })).toBeInTheDocument();
});

it("hovering a poster puts its art behind the blades", async () => {
  const setArt = vi.fn();
  apiGet.mockImplementation(async (path: string) => {
    if (path === "/api/v2/user/libraries") return { items: [{ id: "m", name: "Movies" }] };
    if (path === "/api/v2/catalog")
      return {
        items: [
          { content_id: "a", title: "Alien", backdrop_url: "/a.jpg" },
          { content_id: "b", title: "Brazil", backdrop_url: "/b.jpg" },
        ],
        page: { has_more: false },
      };
    throw new Error(path);
  });
  render(
    <ShellContext.Provider value={{ active: "libraries", edge: () => {}, setArt }}>
      <Libraries />
    </ShellContext.Provider>,
  );
  fireEvent.mouseEnter(await screen.findByRole("button", { name: "Brazil" }));
  expect(setArt).toHaveBeenLastCalledWith("/b.jpg");
});
