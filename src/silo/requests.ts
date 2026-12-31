import { apiGet, apiPost } from "./api";

export type RequestResult = {
  tmdb_id: number;
  title: string;
  media_type: string;
  year?: number;
  overview?: string;
  poster_path?: string;
  backdrop_path?: string;
  availability?: string;
  library_content_id?: string;
  request?: { requestable?: boolean; state?: string; reason?: string };
};
export type DiscoverRow = { key: string; title: string; results: RequestResult[] };

export const tmdbImage = (path: string | undefined, size = "w300") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined;

export const resultKey = (r: RequestResult) => `${r.media_type}-${r.tmdb_id}`;

/** Titles to request, matching the words: the TMDB search Silo's Requests page uses. */
export async function searchRequests(q: string): Promise<RequestResult[]> {
  const res = await apiGet<{ results?: RequestResult[] | null }>("/api/v2/requests/search", { q });
  return res.results ?? [];
}

/** The rows of Silo's Requests Discover page, in the order the admin set. */
export async function discoverRows(): Promise<DiscoverRow[]> {
  const res = await apiGet<{ items?: DiscoverRow[] | null }>("/api/v2/requests/discover");
  return (res.items ?? []).filter((row) => row.results?.length);
}

export function createRequest(r: RequestResult): Promise<unknown> {
  return apiPost("/api/v2/requests", {
    media_type: r.media_type,
    tmdb_id: r.tmdb_id,
    title: r.title,
    year: r.year,
    poster_path: r.poster_path,
    backdrop_path: r.backdrop_path,
    overview: r.overview,
  });
}

/** A request state as words: "partially_available" → "Partially available". */
export const stateLabel = (state?: string) =>
  state ? state.charAt(0).toUpperCase() + state.slice(1).replace(/_/g, " ") : "";

/** What a title's status line says, and whether it can be asked for now. */
export function requestStatus(r: RequestResult, requested: boolean) {
  if (r.availability === "available") return { label: "In your library", canRequest: false };
  if (requested) return { label: "Requested", canRequest: false };
  if (r.request?.state) return { label: stateLabel(r.request.state), canRequest: false };
  if (r.request?.requestable === false)
    return { label: r.request.reason || "Can't be requested", canRequest: false };
  return { label: r.availability === "partial" ? "Partly in your library" : "", canRequest: true };
}
