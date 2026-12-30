import { useEffect, useRef, useState } from "react";

import { useShell } from "../shell/context";
import { useGridFocus } from "../shell/useGridFocus";
import { ApiError } from "../silo/api";
import { itemUrl } from "../silo/catalog";
import {
  createRequest,
  myRequests,
  type RequestResult,
  searchRequests,
  stateLabel,
  tmdbImage,
} from "../silo/requests";
import { useAsync } from "../silo/useAsync";
import { PosterTile } from "../ui/PosterTile";

function resultLabel(r: RequestResult, requested: boolean): string {
  if (requested) return "Requested";
  if (r.availability === "available") return "In library";
  if (r.request?.state) return stateLabel(r.request.state);
  return r.request?.requestable === false ? "Unavailable" : "";
}

/** Requests: search for a title and ask for it, and see what this profile asked for. */
export function Store() {
  const mine = useAsync(myRequests, []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RequestResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [requested, setRequested] = useState<Set<number>>(new Set());
  const box = useRef<HTMLInputElement>(null);
  const requests = mine.data ?? [];

  const search = async () => {
    box.current?.blur();
    if (!query.trim()) return;
    setSearching(true);
    try {
      setResults(await searchRequests(query.trim()));
    } finally {
      setSearching(false);
    }
  };

  const pickResult = async (r: RequestResult) => {
    if (r.availability === "available" && r.library_content_id) {
      location.assign(itemUrl({ content_id: r.library_content_id, title: r.title }));
    } else if (r.request?.requestable !== false && !requested.has(r.tmdb_id) && !r.request?.state) {
      await createRequest(r);
      setRequested((cur) => new Set(cur).add(r.tmdb_id));
    }
  };

  const rows = [1, results.length, requests.length];
  const { at, isFocused } = useGridFocus(rows, {
    onSelect: ({ row, col }) => {
      if (row === 0) box.current?.focus();
      if (row === 1) void pickResult(results[col]);
      if (row === 2 && requests[col].library_content_id)
        location.assign(
          itemUrl({ content_id: requests[col].library_content_id!, title: requests[col].title }),
        );
    },
  });
  const { setArt } = useShell();
  const focusedResult = at.row === 1 ? results[at.col] : undefined;
  useEffect(
    () => setArt(tmdbImage(focusedResult?.backdrop_path, "w1280") ?? null),
    [focusedResult, setArt],
  );

  if (mine.error instanceof ApiError && mine.error.status === 403) {
    return <p className="empty">Requests aren't enabled for this profile</p>;
  }
  return (
    <div className="scroll">
      <input
        ref={box}
        type="search"
        className={`search-box${isFocused(0, 0) ? " focused" : ""}`}
        placeholder="Search for a film or series to request"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.stopPropagation();
            void search();
          }
        }}
      />
      {searching && <p className="empty">Searching…</p>}
      {results.length > 0 && (
        <>
          <h2 className="row-title">Results</h2>
          <div className="row">
            {results.map((r, col) => (
              <figure key={`${r.media_type}-${r.tmdb_id}`} className="captioned">
                <PosterTile
                  item={{
                    content_id: `${r.tmdb_id}`,
                    title: r.title,
                    poster_url: tmdbImage(r.poster_path),
                  }}
                  focused={isFocused(1, col)}
                  onClick={() => void pickResult(r)}
                />
                <figcaption>{resultLabel(r, requested.has(r.tmdb_id))}</figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
      <h2 className="row-title">My requests</h2>
      {mine.error ? (
        <p className="empty">Couldn't reach Silo. Try again in a moment.</p>
      ) : requests.length === 0 ? (
        <p className="empty">{mine.loading ? "Loading…" : "Nothing requested yet"}</p>
      ) : (
        <div className="row">
          {requests.map((r, col) => (
            <figure key={r.id} className="captioned">
              <PosterTile
                item={{ content_id: r.id, title: r.title, poster_url: tmdbImage(r.poster_path) }}
                focused={isFocused(2, col)}
              />
              <figcaption>{stateLabel(r.state)}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
