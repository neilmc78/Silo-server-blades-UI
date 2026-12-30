import { dropAccessToken, getAccessToken, readProfile } from "./session";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`Silo answered ${status}`);
  }
}

type Query = Record<string, string | number | boolean | undefined>;

function withQuery(path: string, query?: Query): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

async function send<T>(url: string, init: RequestInit, retried = false): Promise<T> {
  const token = await getAccessToken();
  const profile = readProfile();
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  };
  if (init.body) headers["Content-Type"] = "application/json";
  if (profile) {
    headers["X-Profile-Id"] = profile.id;
    if (profile.token) headers["X-Profile-Token"] = profile.token;
  }
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && !retried) {
    dropAccessToken(token);
    return send<T>(url, init, true);
  }
  const body = res.status === 204 ? undefined : await res.json().catch(() => undefined);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export function apiGet<T>(path: string, query?: Query): Promise<T> {
  return send<T>(withQuery(path, query), { method: "GET" });
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return send<T>(path, { method: "POST", body: JSON.stringify(body) });
}
