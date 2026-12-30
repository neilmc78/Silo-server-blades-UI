// Silo's own login, read from what its web app keeps in this browser. Blades is
// served from the same address, so it shares that storage; it never signs in itself.

/** Thrown once the browser has been sent to Silo's sign-in page. */
export class SignInRequired extends Error {
  constructor() {
    super("Silo needs you to sign in");
  }
}

const read = (store: Storage, key: string): string | null => {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
};

/**
 * The profile Silo's web app is using here. A tab keeps its own choice in
 * sessionStorage, valid only while its epoch is the browser's current one
 * (Silo's web/src/utils/storage.ts); otherwise the remembered choice counts.
 */
export function readProfile(): { id: string; token: string | null } | null {
  const tab = "silo-tab-profile:";
  const epoch = read(localStorage, "silo-profile-epoch") ?? "";
  const own =
    read(sessionStorage, `${tab}epoch`) === epoch && read(sessionStorage, `${tab}profile_id`);
  const id = own ? read(sessionStorage, `${tab}profile_id`) : read(localStorage, "profile_id");
  if (!id) return null;
  const token = own
    ? read(sessionStorage, `${tab}profile_token`)
    : read(localStorage, "profile_token");
  return { id, token };
}

let access: string | null = null;
let inFlight: Promise<string> | null = null;

/** Forgets the access token; the next request refreshes. */
export function dropAccessToken(stale: string): void {
  if (access === stale) access = null;
}

export function resetSessionForTests(): void {
  access = null;
  inFlight = null;
}

function signIn(): never {
  location.assign("/login");
  throw new SignInRequired();
}

/**
 * An access token, kept in memory only, as Silo keeps it. Requests that ask
 * together share one refresh. The rotated refresh token is stored only if the
 * one sent is still the stored one: another tab may have rotated it meanwhile.
 */
export function getAccessToken(): Promise<string> {
  if (access) return Promise.resolve(access);
  inFlight ??= (async () => {
    const sent = read(localStorage, "refresh_token");
    if (!sent) signIn();
    const res = await fetch("/api/v2/auth/refresh", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: sent }),
    });
    if (res.status === 401) signIn();
    if (!res.ok) throw new Error(`Silo could not renew the session (${res.status})`);
    const tokens = (await res.json()) as { access_token: string; refresh_token: string };
    if (read(localStorage, "refresh_token") === sent) {
      localStorage.setItem("refresh_token", tokens.refresh_token);
    }
    access = tokens.access_token;
    return access;
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
