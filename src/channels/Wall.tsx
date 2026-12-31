import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useInput } from "../shell/input";
import { useDragScroll } from "../ui/useDragScroll";

export type Cover = { key: string; title: string; line?: string; poster?: string };

// Three rows of covers, unless the screen is too short for them (a phone held sideways).
const rowsFor = () => (typeof window !== "undefined" && window.innerHeight < 560 ? 2 : 3);

/**
 * A wall of covers in columns, scrolling sideways. The columns turn toward the middle of the
 * screen as they scroll, so the wall reads as the inside of a gentle curve.
 */
export function Wall({
  covers,
  status,
  empty,
  active,
  onOpen,
  onEnd,
}: {
  covers: Cover[];
  status: "loading" | "error" | "done";
  empty: string;
  active: boolean;
  onOpen: (i: number) => void;
  onEnd?: () => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useDragScroll(scroller);
  const [rows] = useState(rowsFor);
  const [at, setAt] = useState(0);
  const focused = Math.min(at, Math.max(0, covers.length - 1));

  const curve = () => {
    const el = scroller.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    const half = el.clientWidth / 2 || 1;
    for (const col of el.children as HTMLCollectionOf<HTMLElement>) {
      const d = Math.max(-1.4, Math.min(1.4, (col.offsetLeft + col.offsetWidth / 2 - mid) / half));
      col.style.transform = `perspective(1100px) rotateY(${-d * 16}deg) scale(${1 + Math.abs(d) * 0.1})`;
    }
  };
  useLayoutEffect(curve, [covers.length]);
  useEffect(() => {
    window.addEventListener("resize", curve);
    return () => window.removeEventListener("resize", curve);
  });

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    requestAnimationFrame(curve);
    if (onEnd && el.scrollWidth - el.scrollLeft - el.clientWidth < el.clientWidth) onEnd();
  };

  useInput((action) => {
    const by = { left: -rows, right: rows, up: -1, down: 1 }[action as string];
    if (by !== undefined) {
      const next = Math.max(0, Math.min(covers.length - 1, focused + by));
      setAt(next);
      if (onEnd && next >= covers.length - rows * 4) onEnd();
    }
    if (action === "select" && covers[focused]) onOpen(focused);
  }, active);
  useEffect(() => {
    if (!active) return;
    scroller.current
      ?.querySelector<HTMLElement>(".ch-cover.focused")
      ?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active, focused]);

  const columns: Cover[][] = [];
  for (let i = 0; i < covers.length; i += rows) columns.push(covers.slice(i, i + rows));

  return (
    <section className="ch-wall" aria-label="Wall">
      {covers.length === 0 && (
        <p className="ch-note">
          {status === "loading"
            ? "Loading…"
            : status === "error"
              ? "Couldn't reach Silo. Try again in a moment."
              : empty}
        </p>
      )}
      <div
        className="ch-wall-scroll"
        data-testid="wall-scroll"
        ref={scroller}
        style={{ "--rows": rows } as React.CSSProperties}
        onScroll={onScroll}
        onWheel={(e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && scroller.current)
            scroller.current.scrollLeft += e.deltaY;
        }}
      >
        {columns.map((col, c) => (
          <div className="ch-col" key={col[0].key}>
            {col.map((cover, r) => {
              const i = c * rows + r;
              return (
                <button
                  key={cover.key}
                  type="button"
                  aria-label={cover.title}
                  className={`ch-cover${active && i === focused ? " focused" : ""}`}
                  onClick={() => (setAt(i), onOpen(i))}
                >
                  {cover.poster ? (
                    <img src={cover.poster} alt="" loading="lazy" draggable={false} />
                  ) : (
                    <span className="ch-cover-title">{cover.title}</span>
                  )}
                  {cover.line && <span className="ch-cover-line">{cover.line}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
