import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { PosterTile } from "./PosterTile";

it("shows the poster when there is one", () => {
  render(
    <PosterTile item={{ content_id: "1", title: "Heat", poster_url: "/p.jpg" }} focused={false} />,
  );
  expect(screen.getByRole("img", { name: "Heat" })).toHaveAttribute("src", "/p.jpg");
});

it("shows the title in place of a missing poster", () => {
  render(<PosterTile item={{ content_id: "1", title: "Heat" }} focused />);
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
  expect(screen.getByText("Heat")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Heat" })).toHaveClass("focused");
});

it("falls back to the title when the poster fails to load", async () => {
  const { container } = render(
    <PosterTile
      item={{ content_id: "1", title: "Heat", poster_url: "/gone.jpg" }}
      focused={false}
    />,
  );
  container.querySelector("img")!.dispatchEvent(new Event("error"));
  expect(await screen.findByText("Heat")).toBeInTheDocument();
});
