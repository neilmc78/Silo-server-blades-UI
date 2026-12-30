import { expect, it } from "vitest";

import { moveFocus } from "./focus";

const grid = { rows: [6, 6, 3] };

it("moves within a row and stops at the blade edges", () => {
  expect(moveFocus(grid, { row: 0, col: 2 }, "right")).toEqual({ row: 0, col: 3 });
  expect(moveFocus(grid, { row: 0, col: 5 }, "right")).toBe("next-blade");
  expect(moveFocus(grid, { row: 1, col: 0 }, "left")).toBe("prev-blade");
});

it("keeps the column where the next row is long enough, and clamps where it is not", () => {
  expect(moveFocus(grid, { row: 0, col: 4 }, "down")).toEqual({ row: 1, col: 4 });
  expect(moveFocus(grid, { row: 1, col: 5 }, "down")).toEqual({ row: 2, col: 2 });
});

it("stops at the top and bottom rows", () => {
  expect(moveFocus(grid, { row: 0, col: 1 }, "up")).toEqual({ row: 0, col: 1 });
  expect(moveFocus(grid, { row: 2, col: 1 }, "down")).toEqual({ row: 2, col: 1 });
});

it("steps over empty rows", () => {
  expect(moveFocus({ rows: [4, 0, 2] }, { row: 0, col: 3 }, "down")).toEqual({ row: 2, col: 1 });
  expect(moveFocus({ rows: [4, 0, 2] }, { row: 2, col: 0 }, "up")).toEqual({ row: 0, col: 0 });
});

it("hands a blade with nothing in it straight on", () => {
  expect(moveFocus({ rows: [] }, { row: 0, col: 0 }, "right")).toBe("next-blade");
  expect(moveFocus({ rows: [0] }, { row: 0, col: 0 }, "left")).toBe("prev-blade");
  expect(moveFocus({ rows: [] }, { row: 0, col: 0 }, "down")).toEqual({ row: 0, col: 0 });
});
