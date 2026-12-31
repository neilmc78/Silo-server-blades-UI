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
          title: "Collections",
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
        { content_id: "t2", title: "Sicario" },
      ],
    }),
    "/api/v2/library/s/sections": () => ({ sections: [] }),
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
  expect(await screen.findByRole("button", { name: /Heat/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Profiles" }));
  expect(await screen.findByRole("button", { name: /Neil/ })).toBeInTheDocument();
});

function scrolledToEnd(el: HTMLElement) {
  Object.defineProperties(el, {
    scrollWidth: { value: 1000, configurable: true },
    clientWidth: { value: 400, configurable: true },
    scrollLeft: { value: 500, configurable: true },
  });
  fireEvent.scroll(el);
}
const rowOf = (name: string) =>
  screen.getByRole("region", { name }).querySelector(".xmb-row-scroll") as HTMLElement;

it("shows a library as Silo's rows, then All titles A–Z", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  expect(await screen.findByRole("region", { name: "Trending" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Collections" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Empty" })).not.toBeInTheDocument();
  const titles = screen.getAllByRole("region").map((r) => r.getAttribute("aria-label"));
  expect(titles.slice(-3)).toEqual(["Trending", "Collections", "All titles A–Z"]);

  fireEvent.click(screen.getByRole("button", { name: "Bond" }));
  expect(assign).toHaveBeenCalledWith("/collections/k1");
  fireEvent.click(screen.getByRole("button", { name: "Arrival" }));
  expect(assign).toHaveBeenCalledWith("/item/t1");
});

it("pages All titles as it scrolls sideways, and fills a row that has more at its end", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  await screen.findByRole("button", { name: "Heat" });
  scrolledToEnd(rowOf("All titles A–Z"));
  expect(await screen.findByRole("button", { name: "Zulu" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog", expect.objectContaining({ cursor: "c2" }));

  scrolledToEnd(rowOf("Trending"));
  expect(await screen.findByRole("button", { name: "Sicario" })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/library/m/sections/t/items", expect.anything());
});

it("still shows All titles when the library's rows can't be read", async () => {
  routes["/api/v2/library/m/sections"] = () => {
    throw new Error("down");
  };
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  expect(await screen.findByRole("button", { name: "Heat" })).toBeInTheDocument();
});

it("moves between rows with the arrow keys and captions the focused title", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  await screen.findByRole("region", { name: "Trending" });
  expect(
    within(screen.getByRole("region", { name: "Trending" })).getByText("2016"),
  ).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(within(screen.getByRole("region", { name: "Collections" })).getByText("Bond")).toHaveClass(
    "xmb-caption-title",
  );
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
