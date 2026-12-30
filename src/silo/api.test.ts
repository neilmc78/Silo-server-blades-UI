import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { apiGet, apiPost } from "./api";
import { resetSessionForTests } from "./session";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetSessionForTests();
  localStorage.setItem("refresh_token", "r1");
  localStorage.setItem("profile_id", "p1");
  localStorage.setItem("profile_token", "pt");
  vi.stubGlobal("location", { ...window.location, assign: vi.fn() });
});

afterEach(() => vi.unstubAllGlobals());

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

it("sends the token and the profile, and leaves out empty query values", async () => {
  let tokens = 0;
  const fetchMock = vi.fn(async (url: string) =>
    url === "/api/v2/auth/refresh"
      ? json(200, { access_token: `a${++tokens}`, refresh_token: "r1" })
      : json(200, { ok: true }),
  );
  vi.stubGlobal("fetch", fetchMock);

  await expect(
    apiGet("/api/v2/catalog", { library_id: "7", cursor: undefined, limit: 60 }),
  ).resolves.toEqual({ ok: true });

  const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
  expect(url).toBe("/api/v2/catalog?library_id=7&limit=60");
  expect(init.headers).toMatchObject({
    Authorization: "Bearer a1",
    "X-Profile-Id": "p1",
    "X-Profile-Token": "pt",
  });
});

it("refreshes and tries once more when Silo answers 401", async () => {
  let tokens = 0;
  let calls = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      if (url === "/api/v2/auth/refresh")
        return json(200, { access_token: `a${++tokens}`, refresh_token: "r1" });
      calls++;
      const auth = (init.headers as Record<string, string>).Authorization;
      return auth === "Bearer a2" ? json(200, { ok: calls }) : json(401, {});
    }),
  );

  await expect(apiGet("/api/v2/home/sections")).resolves.toEqual({ ok: 2 });
});

it("posts JSON and throws with the status on an error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/v2/auth/refresh"
        ? json(200, { access_token: "a", refresh_token: "r1" })
        : json(403, { detail: "no" }),
    ),
  );

  await expect(apiPost("/api/v2/requests", { tmdb_id: 1 })).rejects.toMatchObject({ status: 403 });
});
