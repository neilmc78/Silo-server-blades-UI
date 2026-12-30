import { useCallback, useEffect, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import {
  type CatalogItem,
  itemUrl,
  libraryItems,
  playUrl,
  type UserLibrary,
} from "../silo/catalog";
import { PosterTile } from "../ui/PosterTile";

const WIDE = 6;

/** Every title in a library, six to a row, with a tab per library (LB/RB). */
export function LibraryGrid({
  libraries,
  start,
  onClose,
}: {
  libraries: UserLibrary[];
  start: number;
  onClose: () => void;
}) {
  const [tab, setTab] = useState(start);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const library = libraries[tab];

  useEffect(() => {
    let live = true;
    setItems([]);
    setLoading(true);
    libraryItems(library.id).then(
      (page) => live && (setItems(page.items), setNext(page.next), setLoading(false)),
      () => live && setLoading(false),
    );
    return () => {
      live = false;
    };
  }, [library.id]);

  const more = useCallback(() => {
    if (!next || loading) return;
    setLoading(true);
    libraryItems(library.id, next).then(
      (page) => (setItems((cur) => [...cur, ...page.items]), setNext(page.next), setLoading(false)),
      () => setLoading(false),
    );
  }, [library.id, next, loading]);

  const rows = Array.from({ length: Math.ceil(items.length / WIDE) }, (_, r) =>
    Math.min(WIDE, items.length - r * WIDE),
  );
  const pick = (row: number, col: number) => items[row * WIDE + col];
  const { at, isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => location.assign(itemUrl(pick(row, col))),
    onPlay: ({ row, col }) => location.assign(playUrl(pick(row, col))),
    onBack: onClose,
    onTab: (dir) =>
      setTab((cur) => (cur + (dir === "next" ? 1 : -1) + libraries.length) % libraries.length),
  });
  useEffect(() => {
    if (at.row >= rows.length - 2) more();
  }, [at.row, rows.length, more]);
  const { setArt } = useShell();
  const focused = pick(at.row, at.col);
  useEffect(() => setArt(focused?.backdrop_url ?? null), [focused, setArt]);

  return (
    <div className="grid-view">
      <div className="tabbar" role="tablist" aria-label="Libraries">
        <span className="glyph glyph-lb" aria-hidden>
          LB
        </span>
        {libraries.map((lib, i) => (
          <button
            key={lib.id}
            type="button"
            role="tab"
            aria-selected={i === tab}
            className={`tab${i === tab ? " tab-on" : ""}`}
            onClick={() => setTab(i)}
          >
            {lib.name}
          </button>
        ))}
        <span className="glyph glyph-rb" aria-hidden>
          RB
        </span>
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
        {!loading && items.length === 0 && <p className="empty">This library is empty</p>}
      </div>
    </div>
  );
}
