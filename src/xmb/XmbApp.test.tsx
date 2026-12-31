import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { ApiError } from "../silo/api";
import { loadXmb, resetXmbForTests } from "./settings";
import { XmbApp } from "./XmbApp";

const apiGet = vi.fn();
vi.mock("../silo/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../silo/api")>()),
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiPost: vi.fn().mockResolvedValue({}),
}));
const assign = vi.fn();

type Routes = Record<string, (query: Record<string, unknown>) => unknown>;
let routes: Routes;
beforeEach(() => {
  localStorage.clear();
  resetXmbForTests();
  assign.mockReset();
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
        {
          id: "1",
          title: "Continue Watching",
          items: [{ content_id: "a", title: "Alien", year: 1979 }],
        },
        { id: "2", title: "Recently Added", items: [{ content_id: "b", title: "Brazil" }] },
      ],
    }),
    "/api/v2/catalog": (q) =>
      q.q
        ? { items: [{ content_id: "z", title: "Aliens" }] }
        : q.source === "library_collection"
          ? { items: [{ content_id: "g", title: "Goldfinger" }], page: { has_more: false } }
          : q.library_id === "s"
            ? { items: [], page: { has_more: false } }
            : q.cursor
              ? { items: [{ content_id: "m2", title: "Zulu" }], page: { has_more: false } }
              : {
                  items: [{ content_id: "m1", title: "Heat" }],
                  page: { has_more: true, next_cursor: "c2" },
                },
    "/api/v2/library/m/sections": () => ({
      sections: [
        {
          id: "t",
          title: "Trending",
          has_more: true,
          items: [{ content_id: "t1", title: "Arrival", year: 2016 }],
        },
        {
          id: "c",
          title: "Franchises",
          items: [],
          collections: [{ id: "k1", title: "Bond", item_count: 25, poster_url: "/b.jpg" }],
        },
        { id: "e", title: "Empty", items: [] },
      ],
    }),
    "/api/v2/library/m/sections/t/items": () => ({
      id: "t",
      title: "Trending",
      items: [
        { content_id: "t1", title: "Arrival", year: 2016 },
        {
          content_id: "t2",
          title: "Sicario",
          year: 2015,
          runtime: 121,
          content_rating: "R",
          rating_imdb: 7.6,
          genres: ["Crime", "Thriller"],
          overview: "An idealistic agent is enlisted to aid in the war on drugs.",
        },
      ],
    }),
    "/api/v2/library/s/sections": () => ({ sections: [] }),
    "/api/v2/library/m/collections": () => ({
      collections: [{ id: "k1", title: "Bond", item_count: 25, poster_url: "/b.jpg" }],
      groups: [],
    }),
    "/api/v2/library/s/collections": () => ({ collections: [], groups: [] }),
    "/api/v2/catalog/filters": (q) => ({ genres: q.library_id === "m" ? ["Drama"] : [] }),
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
              availability: "missing",
              request: { requestable: true },
            },
          ],
        },
      ],
    }),
    "/api/v2/profiles": () => ({ items: [{ id: "1", name: "Neil" }] }),
    "/api/v2/profiles/household/sessions": () => ({ items: [] }),
  };
  apiGet.mockImplementation(async (path: string, query: Record<string, unknown> = {}) => {
    const route = routes[path];
    if (!route) throw new Error(path);
    return route(query);
  });
});

it("opens on What's New, with its sections, and opens a title in Silo", async () => {
  render(<XmbApp />);
  expect(await screen.findByRole("tab", { name: "What's New" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(await screen.findByText("Continue Watching")).toBeInTheDocument();
  expect(screen.getByText("Recently Added")).toBeInTheDocument();
  expect(screen.getByText("1979")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Alien/ }));
  expect(assign).toHaveBeenCalledWith("/item/a");
});

it("lays the categories out in order, and moves between them by tap and by arrow key", async () => {
  render(<XmbApp />);
  await screen.findByRole("tab", { name: "Movies" });
  expect(screen.getAllByRole("tab").map((t) => t.getAttribute("aria-label"))).toEqual([
    "Profiles",
    "Settings",
    "What's New",
    "Movies",
    "Series",
    "Discover",
    "Search",
  ]);
  fireEvent.keyDown(window, { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Movies" })).toHaveAttribute("aria-selected", "true");
  expect(await screen.findByRole("listbox", { name: /Movies$/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Profiles" }));
  expect(await screen.findByRole("button", { name: /Neil/ })).toBeInTheDocument();
});

const column = () => screen.getByRole("listbox", { name: /Movies$/ });
const titlesColumn = (name: string) => screen.getByRole("listbox", { name });
const optionNames = (list: HTMLElement) =>
  within(list)
    .getAllByRole("option")
    .map((o) => o.getAttribute("aria-label"));

async function openMovies() {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  await within(await screen.findByRole("listbox", { name: /Movies$/ })).findByRole("option", {
    name: "Trending",
  });
}

it("shows a library as a column of its rows, then All titles, Sort and Genre", async () => {
  await openMovies();
  await within(column()).findByRole("option", { name: "Collections" });
  await within(column()).findByRole("option", { name: "Genre" });
  expect(optionNames(column())).toEqual([
    "Collections",
    "Trending",
    "Franchises",
    "All titles",
    "Sort",
    "Genre",
  ]);
});

it("previews the selected row's titles beside the column, and opens it into a list", async () => {
  await openMovies();
  await within(column()).findByRole("option", { name: "Collections" });
  fireEvent.keyDown(window, { key: "ArrowDown" }); // Trending
  expect(
    await within(titlesColumn("Trending")).findByRole("option", { name: /Arrival/ }),
  ).toBeInTheDocument();

  fireEvent.keyDown(window, { key: "Enter" });
  // Opened: the whole row loads, and the arrows now move through its titles.
  expect(
    await within(titlesColumn("Trending")).findByRole("option", { name: /Sicario/ }),
  ).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "ArrowDown" });
  fireEvent.keyDown(window, { key: "Enter" });
  expect(assign).toHaveBeenCalledWith("/item/t2");

  fireEvent.keyDown(window, { key: "Escape" });
  fireEvent.keyDown(window, { key: "ArrowDown" }); // back in the column: Franchises
  expect(
    await within(titlesColumn("Franchises")).findByRole("option", { name: /Bond/ }),
  ).toBeInTheDocument();
});

it("shows the details of the title under the mouse beside an opened list", async () => {
  await openMovies();
  await within(column()).findByRole("option", { name: "Collections" });
  fireEvent.keyDown(window, { key: "ArrowDown" }); // Trending
  fireEvent.keyDown(window, { key: "Enter" });
  const sicario = await within(titlesColumn("Trending")).findByRole("option", { name: /Sicario/ });
  fireEvent.mouseEnter(sicario);
  const details = screen.getByRole("region", { name: "Details" });
  expect(within(details).getByRole("heading", { name: "Sicario" })).toBeInTheDocument();
  expect(details).toHaveTextContent("An idealistic agent is enlisted");
  expect(details).toHaveTextContent("2015 · 2h 1m · R · IMDb 7.6");
  expect(details).toHaveTextContent("Crime, Thriller");
  expect(sicario).toHaveAttribute("aria-selected", "true");
});

it("opens Collections, then a collection's titles, and steps back with the back button", async () => {
  await openMovies();
  fireEvent.click(await within(column()).findByRole("option", { name: "Collections" }));
  fireEvent.click(await within(titlesColumn("Collections")).findByRole("option", { name: /Bond/ }));
  expect(
    await within(titlesColumn("Bond")).findByRole("option", { name: /Goldfinger/ }),
  ).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ source: "library_collection", collection_id: "k1" }),
  );
  // A collection keeps its curated order.
  expect(apiGet).not.toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ source: "library_collection", sort: expect.anything() }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Back to Collections" }));
  expect(
    await within(titlesColumn("Collections")).findByRole("option", { name: /Bond/ }),
  ).toBeInTheDocument();
});

it("sorts and filters All titles from Sort and Genre, and pages it as it scrolls", async () => {
  await openMovies();
  fireEvent.click(await within(column()).findByRole("option", { name: "Sort" }));
  fireEvent.click(
    await within(titlesColumn("Sort")).findByRole("option", { name: /Recently added/ }),
  );
  fireEvent.click(await within(column()).findByRole("option", { name: "Genre" }));
  fireEvent.click(await within(titlesColumn("Genre")).findByRole("option", { name: /Drama/ }));
  fireEvent.click(within(column()).getByRole("option", { name: "All titles" }));

  const list = titlesColumn("All titles");
  expect(await within(list).findByRole("option", { name: /Heat/ })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith(
    "/api/v2/catalog",
    expect.objectContaining({ library_id: "m", sort: "-added_at", genre: "Drama" }),
  );
  Object.defineProperties(list, {
    scrollHeight: { value: 1000, configurable: true },
    clientHeight: { value: 400, configurable: true },
    scrollTop: { value: 500, configurable: true },
  });
  fireEvent.scroll(list);
  expect(await within(list).findByRole("option", { name: /Zulu/ })).toBeInTheDocument();
});

it("still offers All titles when the library's rows can't be read", async () => {
  routes["/api/v2/library/m/sections"] = () => {
    throw new Error("down");
  };
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  expect(
    await within(await screen.findByRole("listbox", { name: /Movies$/ })).findByRole("option", {
      name: "All titles",
    }),
  ).toBeInTheDocument();
});

it("moves between What's New rows with the arrow keys and captions the focused title", async () => {
  render(<XmbApp />);
  await screen.findByRole("region", { name: "Continue Watching" });
  expect(
    within(screen.getByRole("region", { name: "Continue Watching" })).getByText("1979"),
  ).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(
    within(screen.getByRole("region", { name: "Recently Added" })).getByText("Brazil", {
      selector: ".xmb-caption-title",
    }),
  ).toBeInTheDocument();
});

it("says so for an empty library and when requests are off", async () => {
  routes["/api/v2/requests/discover"] = () => {
    throw new ApiError(403, {});
  };
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Series" }));
  expect(await screen.findByText("This library is empty")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Discover" }));
  expect(await screen.findByText("Requests aren't enabled for this profile")).toBeInTheDocument();
});

it("opens a Discover title's request sheet", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Discover" }));
  fireEvent.click(await screen.findByRole("button", { name: /Dune/ }));
  const sheet = screen.getByRole("dialog", { name: "Dune" });
  expect(within(sheet).getByRole("button", { name: "Request" })).toBeInTheDocument();
});

it("searches every library as you type", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Search" }));
  fireEvent.change(screen.getByRole("searchbox", { name: "Search your libraries" }), {
    target: { value: "ali" },
  });
  await act(() => vi.advanceTimersByTimeAsync(400));
  expect(await screen.findByRole("button", { name: /Aliens/ })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog", expect.objectContaining({ q: "ali" }));
  vi.useRealTimers();
});

it("changes the wave colour from Settings", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Settings" }));
  fireEvent.click(screen.getByRole("button", { name: /Wave colour/ }));
  fireEvent.click(screen.getByRole("button", { name: "Next wave colour" }));
  expect(loadXmb().colour).toBe("purple");
});

it("a sideways swipe on the bar moves one category, even when it ends on the tab it began on", async () => {
  render(<XmbApp />);
  const tab = await screen.findByRole("tab", { name: "What's New" });
  await screen.findByRole("tab", { name: "Movies" });
  fireEvent.pointerDown(tab, { clientX: 200 });
  fireEvent.pointerUp(tab, { clientX: 140 });
  fireEvent.click(tab);
  expect(screen.getByRole("tab", { name: "Movies" })).toHaveAttribute("aria-selected", "true");
});
