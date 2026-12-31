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

it("loads the next page of a library as its list is scrolled near the end", async () => {
  render(<XmbApp />);
  fireEvent.click(await screen.findByRole("tab", { name: "Movies" }));
  const heat = await screen.findByRole("button", { name: /Heat/ });
  const list = heat.closest(".xmb-list") as HTMLElement;
  Object.defineProperties(list, {
    scrollHeight: { value: 1000 },
    clientHeight: { value: 400 },
    scrollTop: { value: 500 },
  });
  fireEvent.scroll(list);
  expect(await screen.findByRole("button", { name: /Zulu/ })).toBeInTheDocument();
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog", expect.objectContaining({ cursor: "c2" }));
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
