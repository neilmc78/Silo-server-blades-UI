import { useEffect, useRef } from "react";

export type Action =
  "up" | "down" | "left" | "right" | "select" | "back" | "play" | "tabPrev" | "tabNext";

const KEYS: Record<string, Action> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Enter: "select",
  Escape: "back",
  Backspace: "back",
  p: "play",
  q: "tabPrev",
  "[": "tabPrev",
  e: "tabNext",
  "]": "tabNext",
};
// While typing, only these leave the text box.
const WHILE_TYPING = new Set(["ArrowUp", "ArrowDown", "Escape", "Enter"]);

// Standard gamepad mapping: A, B, X, LB, RB, and the d-pad.
const BUTTONS: [number, Action][] = [
  [0, "select"],
  [1, "back"],
  [2, "play"],
  [4, "tabPrev"],
  [5, "tabNext"],
  [12, "up"],
  [13, "down"],
  [14, "left"],
  [15, "right"],
];
const REPEAT_MS = 180;
const DEAD_ZONE = 0.5;

/** Calls handler for each key press or gamepad press while enabled. */
export function useInput(handler: (action: Action) => void, enabled = true): void {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      const action = KEYS[event.key];
      if (!action) return;
      const typing =
        event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if (typing && !WHILE_TYPING.has(event.key)) return;
      event.preventDefault();
      latest.current(action);
    };
    window.addEventListener("keydown", onKey);

    let frame = 0;
    const last = new Map<Action, number>();
    const poll = () => {
      frame = requestAnimationFrame(poll);
      const now = performance.now();
      const held = new Set<Action>();
      for (const pad of navigator.getGamepads?.() ?? []) {
        if (!pad) continue;
        for (const [index, action] of BUTTONS) if (pad.buttons[index]?.pressed) held.add(action);
        const [x = 0, y = 0] = pad.axes;
        if (x < -DEAD_ZONE) held.add("left");
        if (x > DEAD_ZONE) held.add("right");
        if (y < -DEAD_ZONE) held.add("up");
        if (y > DEAD_ZONE) held.add("down");
      }
      for (const action of [...last.keys()]) if (!held.has(action)) last.delete(action);
      for (const action of held) {
        const at = last.get(action);
        if (at === undefined || now - at > REPEAT_MS) {
          last.set(action, now);
          latest.current(action);
        }
      }
    };
    if (typeof navigator.getGamepads === "function") frame = requestAnimationFrame(poll);
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, [enabled]);
}
