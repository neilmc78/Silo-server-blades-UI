import { useEffect, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import { itemUrl, playUrl, recentlyAdded, userLibraries } from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { LibraryTile } from "../ui/LibraryTile";
import { PosterTile } from "../ui/PosterTile";
import { Status } from "../ui/Status";
import { LibraryGrid } from "./LibraryGrid";

const WIDE = 6;

/** Recent titles, then a tile per library; a tile opens that library's grid. */
export function Libraries() {
  const state = useAsync(() => Promise.all([recentlyAdded(), userLibraries()]), []);
  const [recent, libraries] = state.data ?? [[], []];
  const [open, setOpen] = useState<number | null>(null);

  const tileRows = Array.from({ length: Math.ceil(libraries.length / WIDE) }, (_, r) =>
    Math.min(WIDE, libraries.length - r * WIDE),
  );
  const rows = [recent.length, ...tileRows];
  const { at, isFocused } = useGridFocus(rows, {
    enabled: open === null,
    onSelect: ({ row, col }) =>
      row === 0 ? location.assign(itemUrl(recent[col])) : setOpen((row - 1) * WIDE + col),
    onPlay: ({ row, col }) => row === 0 && location.assign(playUrl(recent[col])),
  });
  const { setArt } = useShell();
  const focused = at.row === 0 ? recent[at.col] : undefined;
  useEffect(() => {
    if (open === null) setArt(focused?.backdrop_url ?? null);
  }, [focused, open, setArt]);

  if (open !== null)
    return <LibraryGrid libraries={libraries} start={open} onClose={() => setOpen(null)} />;
  if (state.error || state.loading) return <Status state={state} empty="" isEmpty={false} />;
  return (
    <div className="scroll">
      {recent.length > 0 && (
        <>
          <h2 className="row-title">Recent</h2>
          <div className="row">
            {recent.map((item, col) => (
              <PosterTile
                key={item.content_id}
                item={item}
                focused={isFocused(0, col)}
                onClick={() => location.assign(itemUrl(item))}
              />
            ))}
          </div>
        </>
      )}
      <h2 className="row-title">Library</h2>
      {libraries.length === 0 ? (
        <p className="empty">No libraries yet</p>
      ) : (
        <div className="tiles">
          {libraries.map((library, i) => (
            <LibraryTile
              key={library.id}
              library={library}
              focused={isFocused(1 + Math.floor(i / WIDE), i % WIDE)}
              onClick={() => setOpen(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
