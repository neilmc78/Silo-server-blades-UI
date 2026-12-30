import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { getAccessToken, readProfile, resetSessionForTests } from "./session";

const assign = vi.fn();

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  resetSessionForTests();
  assign.mockReset();
  vi.stubGlobal("location", { ...window.location, assign });
});

afterEach(() => vi.unstubAllGlobals());

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

it("takes the tab's own profile only while its epoch is the current one", () => {
  localStorage.setItem("profile_id", "shared");
  localStorage.setItem("profile_token", "shared-proof");
  localStorage.setItem("silo-profile-epoch", "e2");
  sessionStorage.setItem("silo-tab-profile:epoch", "e1");
  sessionStorage.setItem("silo-tab-profile:profile_id", "tab");
  expect(readProfile()).toEqual({ id: "shared", token: "shared-proof" });

  sessionStorage.setItem("silo-tab-profile:epoch", "e2");
  expect(readProfile()).toEqual({ id: "tab", token: null });
});

it("has no profile when none was chosen", () => {
  expect(readProfile()).toBeNull();
});

it("refreshes once for callers that ask together, and stores the rotated token", async () => {
  localStorage.setItem("refresh_token", "r1");
  const fetchMock = vi.fn(async () => respond(200, { access_token: "a1", refresh_token: "r2" }));
  vi.stubGlobal("fetch", fetchMock);

  const [one, two] = await Promise.all([getAccessToken(), getAccessToken()]);

  expect([one, two]).toEqual(["a1", "a1"]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/v2/auth/refresh",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ refresh_token: "r1" }),
    }),
  );
  expect(localStorage.getItem("refresh_token")).toBe("r2");
});

it("leaves a refresh token that Silo rotated in another tab meanwhile", async () => {
  localStorage.setItem("refresh_token", "r1");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      localStorage.setItem("refresh_token", "other-tab");
      return respond(200, { access_token: "a1", refresh_token: "r2" });
    }),
  );

  await getAccessToken();

  expect(localStorage.getItem("refresh_token")).toBe("other-tab");
});

it("sends the browser to Silo's sign-in when the refresh is refused", async () => {
  localStorage.setItem("refresh_token", "r1");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => respond(401, { code: "session_expired" })),
  );

  await expect(getAccessToken()).rejects.toThrow("sign in");
  expect(assign).toHaveBeenCalledWith("/login");
});

it("sends the browser to Silo's sign-in when nobody is signed in", async () => {
  vi.stubGlobal("fetch", vi.fn());
  await expect(getAccessToken()).rejects.toThrow("sign in");
  expect(assign).toHaveBeenCalledWith("/login");
});
