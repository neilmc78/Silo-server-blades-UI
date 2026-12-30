import type { Async } from "../silo/useAsync";

/** What to show while loading, after an error, or when there is nothing. */
export function Status({
  state,
  empty,
  isEmpty,
}: {
  state: Async<unknown>;
  empty: string;
  isEmpty: boolean;
}) {
  if (state.error) return <p className="empty">Couldn't reach Silo. Try again in a moment.</p>;
  if (state.loading && state.data === undefined) return <p className="empty">Loading…</p>;
  if (isEmpty) return <p className="empty">{empty}</p>;
  return null;
}
