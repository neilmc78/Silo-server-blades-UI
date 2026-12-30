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
export type MyRequest = {
  id: string;
  title: string;
  state?: string;
  poster_path?: string;
  library_content_id?: string;
};

export const tmdbImage = (path: string | undefined, size = "w300") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined;

export async function searchRequests(q: string): Promise<RequestResult[]> {
  const res = await apiGet<{ results?: RequestResult[] | null }>("/api/v2/requests/search", { q });
  return res.results ?? [];
}

export async function myRequests(): Promise<MyRequest[]> {
  const res = await apiGet<{ items?: MyRequest[] | null }>("/api/v2/requests/mine", { limit: 30 });
  return res.items ?? [];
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
