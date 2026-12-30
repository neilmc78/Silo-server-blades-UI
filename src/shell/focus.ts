export type Cell = { row: number; col: number };
export type Direction = "up" | "down" | "left" | "right";

/**
 * Where focus goes from `at` in a grid whose rows have the given lengths. Off
 * the side of a row it leaves for the blade before or after. Up and down skip
 * empty rows, keep the column where the row is long enough, and stop at the ends.
 */
export function moveFocus(
  grid: { rows: number[] },
  at: Cell,
  dir: Direction,
): Cell | "prev-blade" | "next-blade" {
  const length = grid.rows[at.row] ?? 0;
  if (dir === "left")
    return at.col <= 0 || length === 0 ? "prev-blade" : { ...at, col: at.col - 1 };
  if (dir === "right") return at.col >= length - 1 ? "next-blade" : { ...at, col: at.col + 1 };
  const step = dir === "down" ? 1 : -1;
  for (let row = at.row + step; row >= 0 && row < grid.rows.length; row += step) {
    if (grid.rows[row] > 0) return { row, col: Math.min(at.col, grid.rows[row] - 1) };
  }
  return at;
}
