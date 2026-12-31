import { useCallback, useEffect, useRef, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import {
  type CatalogItem,
  type CollectionCard,
  itemUrl,
  libraryCollections,
  libraryGenres,
  libraryItems,
  type LibraryView,
  playUrl,
  userLibraries,
} from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { PosterTile } from "../ui/PosterTile";
import { Status } from "../ui/Status";
import { useNearEnd } from "../ui/useNearEnd";

const WIDE = 6;
const SORTS: [string, string][] = [
  ["title", "Title A–Z"],
  ["-added_at", "Recently added"],
  ["-release_date", "Newest"],
  ["-rating_imdb", "IMDb rating"],
];

type Tile = { key: string; item: CatalogItem; open: () => void; play?: () => void };

/** A grid of posters, six to a row, that pages as it nears its end. */
function TileGrid({
  tiles,
  more,
  empty,
  onTab,
}: {
  tiles: Tile[];
  more?: () => void;
  empty: string;
  onTab?: (dir: "prev" | "next") => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  useNearEnd(grid, more ?? (() => {}));
  const rows = Array.from({ length: Math.ceil(tiles.length / WIDE) }, (_, r) =>
    Math.min(WIDE, tiles.length - r * WIDE),
  );
  const pick = (row: number, col: number) => tiles[row * WIDE + col];
  const { at, isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => pick(row, col)?.open(),
    onPlay: ({ row, col }) => pick(row, col)?.play?.(),
    onTab,
  });
  useEffect(() => {
    if (at.row >= rows.length - 2) more?.();
  }, [at.row, rows.length, more]);
  const { setArt } = useShell();
  const focused = pick(at.row, at.col);
  // Keyed on the address, not the tile: tiles are rebuilt on every draw, and re-setting
  // the art then would undo the art a hovered poster just put up.
  const focusedArt = focused?.item.backdrop_url ?? null;
  useEffect(() => setArt(focusedArt), [focusedArt, setArt]);
  return (
    <div className="poster-grid scroll" ref={grid}>
      {tiles.map((tile, i) => (
        <PosterTile
          key={tile.key}
          item={tile.item}
          focused={isFocused(Math.floor(i / WIDE), i % WIDE)}
          onClick={tile.open}
        />
      ))}
      {tiles.length === 0 && <p className="empty">{empty}</p>}
    </div>
  );
}

/** One library's titles for a sort, genre and collection, paged as they scroll. */
function Titles({
  libraryId,
  view,
  onTab,
}: {
  libraryId: string;
  view: LibraryView;
  onTab: (dir: "prev" | "next") => void;
}) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const { sort, genre, collection } = view;

  useEffect(() => {
    let live = true;
    setItems([]);
    setLoading(true);
    libraryItems(libraryId, undefined, { sort, genre, collection }).then(
      (page) => live && (setItems(page.items), setNext(page.next), setLoading(false)),
      () => live && setLoading(false),
    );
    return () => {
      live = false;
    };
  }, [libraryId, sort, genre, collection]);

  const more = useCallback(() => {
    if (!next || loading) return;
    setLoading(true);
    libraryItems(libraryId, next, { sort, genre, collection }).then(
      (page) => (setItems((cur) => [...cur, ...page.items]), setNext(page.next), setLoading(false)),
      () => setLoading(false),
    );
  }, [libraryId, next, loading, sort, genre, collection]);

  const tiles = items.map((item) => ({
    key: item.content_id,
    item,
    open: () => location.assign(itemUrl(item)),
    play: () => location.assign(playUrl(item)),
  }));
  return (
    <TileGrid tiles={tiles} more={more} empty={loading ? "" : "Nothing matches"} onTab={onTab} />
  );
}

function Collections({
  libraryId,
  open,
  onTab,
}: {
  libraryId: string;
  open: (c: CollectionCard) => void;
  onTab: (dir: "prev" | "next") => void;
}) {
  const state = useAsync(() => libraryCollections(libraryId), [libraryId]);
  if (!state.data) return <Status state={state} empty="" isEmpty={false} />;
  const tiles = state.data.map((c) => ({
    key: c.id,
    item: { content_id: c.id, title: c.title, poster_url: c.poster_url } as CatalogItem,
    open: () => open(c),
  }));
  return <TileGrid tiles={tiles} empty="This library has no collections" onTab={onTab} />;
}

/** A library's titles or collections, sorted and filtered, with a tab per library. */
export function Libraries() {
  const libs = useAsync(userLibraries, []);
  const libraries = libs.data ?? [];
  const [tab, setTab] = useState(0);
  const [mode, setMode] = useState<"titles" | "collections">("titles");
  const [sort, setSort] = useState("title");
  const [genre, setGenre] = useState("");
  const [collection, setCollection] = useState<CollectionCard | null>(null);
  const library = libraries[tab];
  const genres = useAsync(
    () => (library ? libraryGenres(library.id).catch(() => []) : Promise.resolve([])),
    [library?.id],
  );

  const openCollection = (c: CollectionCard | null) => {
    setCollection(c);
    // A collection opens in its own order; leaving it goes back to A–Z.
    setSort(c ? "" : "title");
  };
  const choose = (i: number) => {
    setTab(i);
    setGenre("");
    openCollection(null);
  };

  const onTab = (dir: "prev" | "next") =>
    choose((tab + (dir === "next" ? 1 : -1) + libraries.length) % libraries.length);

  if (libs.error || libraries.length === 0)
    return <Status state={libs} empty="No libraries yet" isEmpty={libraries.length === 0} />;
  const showingCollections = mode === "collections" && !collection;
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
            onClick={() => choose(i)}
          >
            {lib.name}
          </button>
        ))}
      </div>
      <div className="library-bar">
        <div className="segmented" role="radiogroup" aria-label="Show">
          {(["titles", "collections"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              className={mode === m ? "on" : undefined}
              onClick={() => (setMode(m), openCollection(null))}
            >
              {m === "titles" ? "Titles" : "Collections"}
            </button>
          ))}
        </div>
        {collection && (
          <>
            <button type="button" className="chip" onClick={() => openCollection(null)}>
              ‹ Collections
            </button>
            <b className="bar-title">{collection.title}</b>
          </>
        )}
        {!showingCollections && (
          <>
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
              {collection && <option value="">Collection order</option>}
              {SORTS.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
            {(genres.data?.length ?? 0) > 0 && (
              <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)}>
                <option value="">All genres</option>
                {genres.data!.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </>
        )}
      </div>
      {showingCollections ? (
        <Collections key={library.id} libraryId={library.id} open={openCollection} onTab={onTab} />
      ) : (
        <Titles
          libraryId={library.id}
          view={{ sort, genre, collection: collection?.id }}
          onTab={onTab}
        />
      )}
    </div>
  );
}
