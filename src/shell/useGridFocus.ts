import { useEffect, useState } from "react";

import { useShell } from "./context";
import { type Cell, moveFocus } from "./focus";
import { type Action, useInput } from "./input";

type Handlers = {
  onSelect?: (at: Cell) => void;
  onPlay?: (at: Cell) => void;
  onBack?: () => void;
  onTab?: (dir: "prev" | "next") => void;
  enabled?: boolean;
};

/** Focus over rows of the given lengths, moved by keys and gamepads. */
export function useGridFocus(rows: number[], handlers: Handlers = {}) {
  const { edge } = useShell();
  const [at, setAt] = useState<Cell>({ row: 0, col: 0 });

  // Rows can shrink as data comes in: keep focus on something that exists.
  const key = rows.join(",");
  useEffect(() => {
    setAt((cur) => {
      if (rows[cur.row] > 0 && cur.col < rows[cur.row]) return cur;
      const row = rows.findIndex((length) => length > 0);
      return row < 0 ? { row: 0, col: 0 } : { row, col: Math.min(cur.col, rows[row] - 1) };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useInput((action: Action) => {
    switch (action) {
      case "up":
      case "down":
      case "left":
      case "right": {
        const next = moveFocus({ rows }, at, action);
        if (next === "prev-blade") edge("prev");
        else if (next === "next-blade") edge("next");
        else setAt(next);
        return;
      }
      case "select":
        if (rows[at.row] > 0) handlers.onSelect?.(at);
        return;
      case "play":
        if (rows[at.row] > 0) handlers.onPlay?.(at);
        return;
      case "back":
        handlers.onBack?.();
        return;
      case "tabPrev":
      case "tabNext":
        handlers.onTab?.(action === "tabPrev" ? "prev" : "next");
    }
  }, handlers.enabled ?? true);

  return { at, setAt, isFocused: (row: number, col: number) => at.row === row && at.col === col };
}
