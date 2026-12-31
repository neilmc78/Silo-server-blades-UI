import { useCallback, useEffect, useRef, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import { type CatalogItem, itemUrl, libraryItems, playUrl, userLibraries } from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { PosterTile } from "../ui/PosterTile";
import { Status } from "../ui/Status";
import { useNearEnd } from "../ui/useNearEnd";

const WIDE = 6;

/** Every title in a library, six to a row, with a tab per library. */
export function Libraries() {
  const libs = useAsync(userLibraries, []);
  const libraries = libs.data ?? [];
  const [tab, setTab] = useState(0);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const grid = useRef<HTMLDivElement>(null);
  const library = libraries[tab];

  useEffect(() => {
    if (!library) return;
    let live = true;
    setItems([]);
    setLoading(true);
    grid.current?.scrollTo?.({ top: 0 });
    libraryItems(library.id).then(
      (page) => live && (setItems(page.items), setNext(page.next), setLoading(false)),
      () => live && setLoading(false),
    );
    return () => {
      live = false;
    };
  }, [library]);

  const more = useCallback(() => {
    if (!next || loading || !library) return;
    setLoading(true);
    libraryItems(library.id, next).then(
      (page) => (setItems((cur) => [...cur, ...page.items]), setNext(page.next), setLoading(false)),
      () => setLoading(false),
    );
  }, [library, next, loading]);
  useNearEnd(grid, more);

  const rows = Array.from({ length: Math.ceil(items.length / WIDE) }, (_, r) =>
    Math.min(WIDE, items.length - r * WIDE),
  );
  const pick = (row: number, col: number) => items[row * WIDE + col];
  const { at, isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => location.assign(itemUrl(pick(row, col))),
    onPlay: ({ row, col }) => location.assign(playUrl(pick(row, col))),
    onTab: (dir) =>
      setTab((cur) => (cur + (dir === "next" ? 1 : -1) + libraries.length) % libraries.length),
  });
  useEffect(() => {
    if (at.row >= rows.length - 2) more();
  }, [at.row, rows.length, more]);
  const { setArt } = useShell();
  const focused = pick(at.row, at.col);
  useEffect(() => setArt(focused?.backdrop_url ?? null), [focused, setArt]);

  if (libs.error || libraries.length === 0)
    return <Status state={libs} empty="No libraries yet" isEmpty={libraries.length === 0} />;
  return (
    <div className="grid-view">
      <div className="tabbar" role="tablist" aria-label="Libraries">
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
      </div>
      <div className="poster-grid scroll" ref={grid}>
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
