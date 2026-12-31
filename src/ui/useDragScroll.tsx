import { type ReactNode, type RefObject, useEffect, useRef } from "react";

/**
 * Click-and-drag sideways scrolling for a row, with a mouse. Touch keeps the browser's
 * own swiping. A drag of more than a few pixels swallows the click that ends it, so
 * letting go over a poster doesn't open it, and posters can't be dragged off as images.
 */
export function useDragScroll(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; left: number } | null = null;
    let dragged = false;

    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      start = { x: e.clientX, left: el.scrollLeft };
      dragged = false;
    };
    const move = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      if (!dragged && Math.abs(dx) < 5) return;
      dragged = true;
      el.scrollLeft = start.left - dx;
      el.classList.add("dragging");
    };
    const up = () => {
      start = null;
      el.classList.remove("dragging");
    };
    const click = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("click", click, true);
    el.addEventListener("dragstart", noDrag);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("dragstart", noDrag);
    };
  }, [ref]);
}

/** A sideways row of posters that a mouse can drag. */
export function DragRow({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  return (
    <div className={className} ref={ref}>
      {children}
    </div>
  );
}
