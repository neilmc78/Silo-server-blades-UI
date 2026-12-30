import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import type { BladeId } from "./blades";
import { Shell } from "./Shell";
import { useGridFocus } from "./useGridFocus";

function Row({ id }: { id: BladeId }) {
  const { isFocused } = useGridFocus([3]);
  return (
    <div data-testid={`panel-${id}`}>
      {[0, 1, 2].map((col) => (
        <span key={col} data-focused={isFocused(0, col)}>
          {id}-{col}
        </span>
      ))}
    </div>
  );
}

it("opens the next blade when focus runs off the end of a row", () => {
  render(<Shell initial="new" content={(id) => <Row id={id} />} />);
  expect(screen.getByTestId("panel-new")).toBeInTheDocument();

  for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: "ArrowRight" });

  expect(screen.getByTestId("panel-libraries")).toBeInTheDocument();
  expect(screen.queryByTestId("panel-new")).not.toBeInTheDocument();
  expect(screen.getByText("libraries-0")).toHaveAttribute("data-focused", "true");
});

it("goes back a blade from the start of a row, and not past the first", () => {
  render(<Shell initial="libraries" content={(id) => <Row id={id} />} />);
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(screen.getByTestId("panel-new")).toBeInTheDocument();
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  expect(screen.getByTestId("panel-new")).toBeInTheDocument();
});

it("opens a blade that is clicked", () => {
  render(<Shell initial="new" content={(id) => <Row id={id} />} />);
  fireEvent.click(screen.getByRole("tab", { name: "friends" }));
  expect(screen.getByTestId("panel-friends")).toBeInTheDocument();
});
