import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { expect, it, vi } from "vitest";

import { useDragScroll } from "./useDragScroll";

const clicked = vi.fn();
function Row() {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  return (
    <div ref={ref} data-testid="row">
      <button type="button" onClick={clicked}>
        Alien
      </button>
    </div>
  );
}

it("a mouse drag scrolls the row and isn't taken as a click", () => {
  render(<Row />);
  const row = screen.getByTestId("row");
  row.scrollLeft = 200;
  const poster = screen.getByRole("button", { name: "Alien" });

  fireEvent.pointerDown(poster, { pointerType: "mouse", button: 0, clientX: 300 });
  fireEvent.pointerMove(row, { pointerType: "mouse", clientX: 220 });
  expect(row.scrollLeft).toBe(280);
  fireEvent.pointerUp(row, { pointerType: "mouse", clientX: 220 });
  fireEvent.click(poster);
  expect(clicked).not.toHaveBeenCalled();

  // A plain click still works, and the poster image can't be dragged off.
  fireEvent.pointerDown(poster, { pointerType: "mouse", button: 0, clientX: 300 });
  fireEvent.pointerUp(row, { pointerType: "mouse", clientX: 301 });
  fireEvent.click(poster);
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(fireEvent.dragStart(poster)).toBe(false);
});

it("leaves touch to the browser's own swiping", () => {
  render(<Row />);
  const row = screen.getByTestId("row");
  row.scrollLeft = 200;
  fireEvent.pointerDown(row, { pointerType: "touch", clientX: 300 });
  fireEvent.pointerMove(row, { pointerType: "touch", clientX: 200 });
  expect(row.scrollLeft).toBe(200);
});
