import { useEffect, useRef, useState } from "react";

import { useGridFocus } from "../shell/useGridFocus";
import { type CatalogItem, itemUrl, playUrl, searchLibraries } from "../silo/catalog";
import { PosterTile } from "../ui/PosterTile";

const WIDE = 6;

/** Search every library this profile can see; results update as you type. */
export function Search({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => box.current?.focus(), []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setItems([]);
      setState("idle");
      return;
    }
    let live = true;
    setState("loading");
    const timer = setTimeout(() => {
      searchLibraries(q).then(
        (found) => live && (setItems(found), setState("done")),
        () => live && setState("error"),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query]);

  const rows = Array.from({ length: Math.ceil(items.length / WIDE) }, (_, r) =>
    Math.min(WIDE, items.length - r * WIDE),
  );
  const pick = (row: number, col: number) => items[row * WIDE + col];
  const { isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => location.assign(itemUrl(pick(row, col))),
    onPlay: ({ row, col }) => location.assign(playUrl(pick(row, col))),
    onBack: onClose,
  });

  return (
    <div className="grid-view">
      <div className="search-bar">
        <input
          ref={box}
          type="search"
          className="search-box"
          placeholder="Search your libraries"
          aria-label="Search your libraries"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            if (e.key === "Enter") box.current?.blur();
          }}
        />
        <button type="button" className="text-button" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="poster-grid scroll">
        {items.map((item, i) => (
          <PosterTile
            key={item.content_id}
            item={item}
            focused={isFocused(Math.floor(i / WIDE), i % WIDE)}
            onClick={() => location.assign(itemUrl(item))}
          />
        ))}
        {state === "loading" && items.length === 0 && <p className="empty">Searching…</p>}
        {state === "done" && items.length === 0 && (
          <p className="empty">Nothing in your libraries matches “{query.trim()}”</p>
        )}
        {state === "error" && <p className="empty">Couldn't reach Silo. Try again in a moment.</p>}
      </div>
    </div>
  );
}
