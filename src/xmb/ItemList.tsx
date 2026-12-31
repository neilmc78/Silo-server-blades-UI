import { type ReactNode, useEffect, useRef, useState } from "react";

import { useGridFocus } from "../shell/useGridFocus";
import { useNearEnd } from "../ui/useNearEnd";

export type XmbItem = {
  key: string;
  title: string;
  line?: string;
  poster?: string;
  /** Round, with this letter, instead of a poster (profiles). */
  initial?: string;
  /** A small heading shown above this item. */
  heading?: string;
  open: () => void;
};

function Item({ item, focused }: { item: XmbItem; focused: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [focused]);
  return (
    <button
      ref={ref}
      type="button"
      className={`xmb-item${focused ? " focused" : ""}`}
      onClick={item.open}
    >
      {item.initial !== undefined ? (
        <span className="xmb-thumb xmb-initial">{item.initial}</span>
      ) : item.poster && !broken ? (
        <img
          className="xmb-thumb"
          src={item.poster}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="xmb-thumb xmb-blank" />
      )}
      <span className="xmb-item-text">
        <span className="xmb-title">{item.title}</span>
        {item.line && <span className="xmb-line">{item.line}</span>}
      </span>
    </button>
  );
}

/** A category's items, falling down from the bar; arrows move, Enter opens. */
export function ItemList({
  items,
  active,
  status,
  empty,
  header,
  onNearEnd,
}: {
  items: XmbItem[];
  active: boolean;
  status: "loading" | "error" | "done";
  empty: string;
  header?: ReactNode;
  onNearEnd?: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useNearEnd(list, onNearEnd ?? noop);
  const { isFocused } = useGridFocus(
    items.map(() => 1),
    { enabled: active, onSelect: ({ row }) => items[row]?.open() },
  );
  return (
    <div className="xmb-list" ref={list}>
      {header}
      {items.map((item, row) => (
        <div key={item.key} className="xmb-entry">
          {item.heading && <h3 className="xmb-heading">{item.heading}</h3>}
          <Item item={item} focused={isFocused(row, 0)} />
        </div>
      ))}
      {items.length === 0 && (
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

const noop = () => {};
