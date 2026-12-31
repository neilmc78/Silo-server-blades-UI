import { type ReactNode, useEffect, useRef, useState } from "react";

import { useGridFocus } from "../shell/useGridFocus";
import { useDragScroll } from "../ui/useDragScroll";
import type { XmbItem } from "./ItemList";

export type XmbRow = { key: string; title: string; items: XmbItem[]; onEnd?: () => void };

function Poster({ item, focused }: { item: XmbItem; focused: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (focused)
      ref.current?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [focused]);
  return (
    <button
      ref={ref}
      type="button"
      aria-label={item.title}
      className={`xmb-poster${focused ? " focused" : ""}`}
      onClick={item.open}
    >
      {item.poster && !broken ? (
        <img src={item.poster} alt="" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        <span className="xmb-poster-title">{item.title}</span>
      )}
    </button>
  );
}

/** A row's sideways scroller; tells its row when it nears the end. */
function Scroller({ onEnd, children }: { onEnd?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDragScroll(ref);
  useEffect(() => {
    const el = ref.current;
    if (!el || !onEnd) return;
    const check = () => {
      if (el.scrollWidth - el.scrollLeft - el.clientWidth < el.clientWidth) onEnd();
    };
    el.addEventListener("scroll", check, { passive: true });
    return () => el.removeEventListener("scroll", check);
  }, [onEnd]);
  return (
    <div className="xmb-row-scroll" ref={ref}>
      {children}
    </div>
  );
}

/** Rows of posters stacked down the screen: up/down between rows, left/right along one. */
export function RowStack({
  rows,
  active,
  status,
  empty,
  header,
}: {
  rows: XmbRow[];
  active: boolean;
  status: "loading" | "error" | "done";
  empty: string;
  header?: ReactNode;
}) {
  const { at, isFocused } = useGridFocus(
    rows.map((row) => row.items.length),
    { enabled: active, onSelect: ({ row, col }) => rows[row]?.items[col]?.open() },
  );
  const focusedRow = rows[at.row]?.items.length ? at.row : -1;
  return (
    <div className="xmb-list xmb-rows">
      {header}
      {rows.map((row, r) => {
        const caption = r === focusedRow ? row.items[Math.min(at.col, row.items.length - 1)] : null;
        return (
          <section key={row.key} className="xmb-row" aria-label={row.title}>
            <h3 className="xmb-heading">{row.title}</h3>
            <Scroller onEnd={row.onEnd}>
              {row.items.map((item, c) => (
                <Poster key={item.key} item={item} focused={isFocused(r, c)} />
              ))}
            </Scroller>
            <p className="xmb-caption">
              {caption && (
                <>
                  <span className="xmb-caption-title">{caption.title}</span>
                  {caption.line && <span className="xmb-caption-line">{caption.line}</span>}
                </>
              )}
            </p>
          </section>
        );
      })}
      {rows.length === 0 && (
        <p className="xmb-note">
          {status === "loading"
            ? "Loading…"
            : status === "error"
              ? "Couldn't reach Silo. Try again in a moment."
              : empty}
        </p>
      )}
    </div>
  );
}
