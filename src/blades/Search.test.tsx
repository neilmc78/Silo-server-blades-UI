import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { Search } from "./Search";

const apiGet = vi.fn();
vi.mock("../silo/api", () => ({ apiGet: (...args: unknown[]) => apiGet(...args) }));
const assign = vi.fn();
beforeEach(() => {
  apiGet.mockReset();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

it("searches every library as you type and opens a result in Silo", async () => {
  apiGet.mockResolvedValue({ items: [{ content_id: "a1", title: "Alien" }] });
  render(<Search onClose={() => {}} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ali" } });

  fireEvent.click(await screen.findByRole("button", { name: "Alien" }));
  expect(apiGet).toHaveBeenCalledWith("/api/v2/catalog", expect.objectContaining({ q: "ali" }));
  expect(apiGet.mock.calls[0][1]).not.toHaveProperty("library_id");
  expect(assign).toHaveBeenCalledWith("/item/a1");
});

it("says when nothing matches, and closes", async () => {
  apiGet.mockResolvedValue({ items: [] });
  const onClose = vi.fn();
  render(<Search onClose={onClose} />);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
  expect(await screen.findByText("Nothing in your libraries matches “zzz”")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(onClose).toHaveBeenCalled();
});
