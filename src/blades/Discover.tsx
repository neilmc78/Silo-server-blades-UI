import { useEffect, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import { ApiError } from "../silo/api";
import {
  discoverRows,
  type RequestResult,
  requestStatus,
  resultKey,
  searchRequests,
  tmdbImage,
} from "../silo/requests";
import { useAsync } from "../silo/useAsync";
import { PosterTile } from "../ui/PosterTile";
import { DragRow } from "../ui/useDragScroll";
import { TitleSheet } from "./TitleSheet";

function Row({
  title,
  results,
  row,
  requested,
  isFocused,
  open,
}: {
  title: string;
  results: RequestResult[];
  row: number;
  requested: Set<string>;
  isFocused: (row: number, col: number) => boolean;
  open: (r: RequestResult) => void;
}) {
  return (
    <>
      <h2 className="row-title">{title}</h2>
      <DragRow className="row">
        {results.map((r, col) => (
          <figure key={resultKey(r)} className="captioned">
            <PosterTile
              item={{
                content_id: resultKey(r),
                title: r.title,
                poster_url: tmdbImage(r.poster_path),
                backdrop_url: tmdbImage(r.backdrop_path, "w1280"),
              }}
              focused={isFocused(row, col)}
              onClick={() => open(r)}
            />
            <figcaption>{requestStatus(r, requested.has(resultKey(r))).label}</figcaption>
          </figure>
        ))}
      </DragRow>
    </>
  );
}

/** Titles not in the library yet: Silo's Discover rows, and a search to request anything. */
export function Discover() {
  const discover = useAsync(discoverRows, []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RequestResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [requested, setRequested] = useState<Set<string>>(new Set());
  const [sheet, setSheet] = useState<RequestResult | null>(null);

  const search = async () => {
    const q = query.trim();
    if (!q) return setResults(null);
    setSearching(true);
    setSearchFailed(false);
    try {
      setResults(await searchRequests(q));
    } catch {
      setSearchFailed(true);
    } finally {
      setSearching(false);
    }
  };

  const rows = results
    ? [{ key: "results", title: `Results for “${query.trim()}”`, results }]
    : (discover.data ?? []);
  const { at, isFocused } = useGridFocus(
    rows.map((r) => r.results.length),
    { enabled: sheet === null, onSelect: ({ row, col }) => setSheet(rows[row].results[col]) },
  );
  const { setArt } = useShell();
  const focused = rows[at.row]?.results[at.col];
  const focusedArt = tmdbImage(focused?.backdrop_path, "w1280") ?? null;
  useEffect(() => setArt(focusedArt), [focusedArt, setArt]);

  const forbidden = discover.error instanceof ApiError && discover.error.status === 403;
  const failed = !results && Boolean(discover.error) && !forbidden;
  if (forbidden) return <p className="empty">Requests aren't enabled for this profile</p>;
  return (
    <div className="scroll">
      <form
        className="search-bar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          (document.activeElement as HTMLElement | null)?.blur();
          void search();
        }}
      >
        <input
          type="search"
          className="search-box"
          placeholder="Search for a film or series"
          aria-label="Search for a film or series"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value) setResults(null);
          }}
        />
        {results && (
          <button
            type="button"
            className="text-button"
            onClick={() => (setQuery(""), setResults(null))}
          >
            Clear
          </button>
        )}
      </form>
      {searching && <p className="empty">Searching…</p>}
      {searchFailed && <p className="empty">Couldn't reach Silo. Try again in a moment.</p>}
      {results && results.length === 0 && !searching && (
        <p className="empty">Nothing matches “{query.trim()}”</p>
      )}
      {!results && discover.loading && <p className="empty">Loading…</p>}
      {failed && <p className="empty">Couldn't reach Silo. Try again in a moment.</p>}
      {rows.map((row, i) => (
        <Row
          key={row.key}
          title={row.title}
          results={row.results}
          row={i}
          requested={requested}
          isFocused={isFocused}
          open={setSheet}
        />
      ))}
      {sheet && (
        <TitleSheet
          result={sheet}
          requested={requested.has(resultKey(sheet))}
          onRequested={() => setRequested((cur) => new Set(cur).add(resultKey(sheet)))}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
