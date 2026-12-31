import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ChannelsApp } from "./ChannelsApp";

const apiGet = vi.fn();
const apiPost = vi.fn();
vi.mock("../silo/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../silo/api")>()),
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: (...args: unknown[]) => apiPost(...args),
}));
const assign = vi.fn();

type Routes = Record<string, (query: Record<string, unknown>) => unknown>;
let routes: Routes;
const heat = {
  content_id: "m1",
  title: "Heat",
  year: 1995,
  runtime: 170,
  content_rating: "R",
  genres: ["Crime"],
  overview: "A crew of thieves and the detective on their trail.",
  backdrop_url: "/heat-bg.jpg",
};
beforeEach(() => {
  localStorage.clear();
  assign.mockReset();
  apiPost.mockReset().mockResolvedValue({});
  vi.stubGlobal("location", { ...window.location, assign });
  routes = {
    "/api/v2/user/libraries": () => ({
      items: [
        { id: "m", name: "Movies", type: "movie" },
        { id: "s", name: "Series", type: "series" },
      ],
    }),
    "/api/v2/home/sections": () => ({
      sections: [
        { id: "1", title: "Continue Watching", items: [{ content_id: "a", title: "Alien" }] },
        { id: "2", title: "Recently Added", items: [{ content_id: "b", title: "Brazil" }] },
      ],
    }),
    "/api/v2/catalog": (q) =>
      q.q
        ? { items: [{ content_id: "z", title: "Aliens" }] }
        : q.source === "library_collection"
          ? { items: [{ content_id: "g", title: "Goldfinger" }], page: { has_more: false } }
          : q.cursor
            ? { items: [{ content_id: "m2", title: "Zulu" }], page: { has_more: false } }
            : { items: [heat], page: { has_more: true, next_cursor: "c2" } },
    "/api/v2/library/m/sections": () => ({
      sections: [
        { id: "t", title: "Trending", items: [{ content_id: "t1", title: "Arrival" }] },
        { id: "e", title: "Empty", items: [] },
      ],
    }),
    "/api/v2/library/s/sections": () => ({ sections: [] }),
    "/api/v2/library/m/collections": () => ({
      collections: [{ id: "k1", title: "Bond", item_count: 25 }],
      groups: [],
    }),
    "/api/v2/library/s/collections": () => ({ collections: [], groups: [] }),
    "/api/v2/catalog/filters": () => ({ genres: ["Crime", "Drama"] }),
    "/api/v2/requests/discover": () => ({
      items: [
        {
          key: "trending_movies",
          title: "Trending Movies",
          results: [
            {
              tmdb_id: 1,
              title: "Dune",
              media_type: "movie",
              overview: "Spice.",
              availability: "missing",
              request: { requestable: true },
            },
          ],
        },
      ],
    }),
    "/api/v2/profiles": () => ({ items: [{ id: "1", name: "Neil" }] }),
    "/api/v2/account/me": () => ({ role: "admin" }),
  };
  apiGet.mockImplementation(async (path: string, query: Record<string, unknown> = {}) => {
    const route = routes[path];
    if (!route) throw new Error(path);
    return route(query);
  });
});

const tile = (name: string) => screen.findByRole("button", { name: `Open ${name}` });
const wall = () => screen.getByRole("region", { name: "Wall" });

it("opens on a grid of channel tiles with the clock in the dock", async () => {
  render(<ChannelsApp />);
  await tile("Movies");
  const names = within(screen.getByRole("navigation", { name: "Channels" }))
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label"));
  expect(names).toEqual([
    "Open What's New",
    "Open Movies",
    "Open Series",
    "Open Discover",
    "Open Search",
    "Open Profiles",
    "Open Settings",
  ]);
  expect(screen.getByRole("contentinfo")).toHaveTextContent(/\d{1,2}:\d{2}/);
});

it("moves between tiles with the arrow keys and opens one with Enter", async () => {
  render(<ChannelsApp />);
  await tile("Movies");
  fireEvent.keyDown(window, { key: "ArrowRight" });
  fireEvent.keyDown(window, { key: "Enter" });
  expect(await within(wall()).findByRole("button", { name: /Heat/ })).toBeInTheDocument();
});

it("opens a library as a wall of All titles that pages as it scrolls sideways", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("Movies"));
  expect(await within(wall()).findByRole("button", { name: /Heat/ })).toBeInTheDocument();
  const scroller = screen.getByTestId("wall-scroll");
  Object.defineProperties(scroller, {
    scrollWidth: { value: 3000, configurable: true },
    clientWidth: { value: 1000, configurable: true },
    scrollLeft: { value: 1500, configurable: true },
  });
  fireEvent.scroll(scroller);
  expect(await within(wall()).findByRole("button", { name: /Zulu/ })).toBeInTheDocument();
});

it("switches the wall between Silo's rows, Collections and All titles from the dock", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("Movies"));
  fireEvent.click(await screen.findByRole("button", { name: "Rows: All titles" }));
  const menu = await screen.findByRole("menu", { name: "Rows" });
  await within(menu).findByRole("menuitemradio", { name: "Collections" });
  expect(
    within(menu)
      .getAllByRole("menuitemradio")
      .map((m) => m.textContent),
  ).toEqual(["Trending", "Collections", "All titles"]);
  fireEvent.click(within(menu).getByRole("menuitemradio", { name: "Trending" }));
  expect(await within(wall()).findByRole("button", { name: /Arrival/ })).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Rows: Trending" }));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Collections" }));
  fireEvent.click(await within(wall()).findByRole("button", { name: /Bond/ }));
  expect(await within(wall()).findByRole("button", { name: /Goldfinger/ })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ source: "library_collection", collection_id: "k1" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to Collections" }));
  expect(await within(wall()).findByRole("button", { name: /Bond/ })).toBeInTheDocument();
});

it("sorts and filters All titles from the dock", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("Movies"));
  await within(wall()).findByRole("button", { name: /Heat/ });
  fireEvent.click(screen.getByRole("button", { name: "Sort: Title A–Z" }));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Recently added" }));
  fireEvent.click(await screen.findByRole("button", { name: "Genre: All genres" }));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Drama" }));
  await screen.findByRole("button", { name: "Genre: Drama" });
  expect(apiGet).toHaveBeenLastCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ library_id: "m", sort: "-added_at", genre: "Drama" }),
  );
});

it("pops up a title's details, plays it or opens it in Silo, and Esc steps back home", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("Movies"));
  fireEvent.click(await within(wall()).findByRole("button", { name: /Heat/ }));
  const card = screen.getByRole("dialog", { name: "Heat" });
  expect(card).toHaveTextContent("1995 · 2h 50m · R");
  expect(card).toHaveTextContent("A crew of thieves");
  fireEvent.click(within(card).getByRole("button", { name: "Play" }));
  expect(assign).toHaveBeenLastCalledWith("/watch/m1");
  fireEvent.click(within(card).getByRole("button", { name: "More" }));
  expect(assign).toHaveBeenLastCalledWith("/item/m1");

  fireEvent.keyDown(window, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.keyDown(window, { key: "Escape" });
  expect(await tile("Movies")).toBeInTheDocument();
});

it("shows What's New by Silo's Home rows", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("What's New"));
  expect(await within(wall()).findByRole("button", { name: /Alien/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Rows: Continue Watching" }));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Recently Added" }));
  expect(await within(wall()).findByRole("button", { name: /Brazil/ })).toBeInTheDocument();
});

it("opens a Discover title's request sheet", async () => {
  render(<ChannelsApp />);
  fireEvent.click(await tile("Discover"));
  fireEvent.click(await within(wall()).findByRole("button", { name: /Dune/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Request" }));
  expect(apiPost).toHaveBeenCalled();
});

it("searches every library as you type", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  render(<ChannelsApp />);
  fireEvent.click(await tile("Search"));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search your libraries" }), {
    target: { value: "ali" },
  });
  await act(() => vi.advanceTimersByTimeAsync(400));
  expect(await within(wall()).findByRole("button", { name: /Aliens/ })).toBeInTheDocument();
  vi.useRealTimers();
});
