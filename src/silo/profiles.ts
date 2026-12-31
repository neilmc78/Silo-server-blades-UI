import { apiGet, apiPost } from "./api";
import { readProfile } from "./session";

export type Profile = { id: string; name: string; avatar_url?: string; has_pin?: boolean };
type Playing = {
  profile_id?: string | null;
  media_title?: string;
  series_title?: string;
  is_paused?: boolean;
};

export async function listProfiles(): Promise<Profile[]> {
  return (await apiGet<{ items?: Profile[] | null }>("/api/v2/profiles")).items ?? [];
}

/** This account's profiles and what each is watching. */
export async function household(): Promise<{ profiles: Profile[]; playing: Playing[] }> {
  const [profiles, playing] = await Promise.all([
    listProfiles(),
    // What's playing is a bonus: a profile that may not see it still sees its profiles.
    apiGet<{ items?: Playing[] | null }>("/api/v2/profiles/household/sessions").catch(() => ({
      items: [],
    })),
  ]);
  return { profiles, playing: playing.items ?? [] };
}

export const currentProfileId = () => readProfile()?.id ?? null;

/** Whether the signed-in account is a server admin. */
export async function isAdmin(): Promise<boolean> {
  return (await apiGet<{ role?: string }>("/api/v2/account/me")).role === "admin";
}

/** Checks a locked profile's PIN; the proof to store with it, or null when wrong. */
export async function verifyPin(id: string, pin: string): Promise<string | null> {
  const res = await apiPost<{ valid: boolean; profile_token?: string }>(
    `/api/v2/profiles/${encodeURIComponent(id)}/verify-pin`,
    { pin },
  );
  return res.valid ? (res.profile_token ?? null) : null;
}

/**
 * Makes `profile` this tab's profile, stored exactly as Silo's web app stores a choice
 * (web/src/utils/storage.ts): the tab's own copy in sessionStorage under the current
 * epoch, and the browser's remembered one in localStorage unless this tab asks who
 * is watching. Then reloads, so every page starts again as that profile.
 */
export function chooseProfile(profile: Profile, token: string | null): void {
  const epoch = localStorage.getItem("silo-profile-epoch") ?? "";
  const values: [string, string | null][] = [
    ["profile_id", profile.id],
    ["profile_token", token],
    ["current_profile", JSON.stringify(profile)],
  ];
  sessionStorage.setItem("silo-tab-profile:epoch", epoch);
  const scope =
    sessionStorage.getItem("silo-profile-scope") ??
    (localStorage.getItem("silo-profile-launch") === "ask" ? "tab" : "shared");
  for (const [key, value] of values) {
    if (value === null) sessionStorage.removeItem(`silo-tab-profile:${key}`);
    else sessionStorage.setItem(`silo-tab-profile:${key}`, value);
    if (scope === "tab") continue;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  }
  location.assign("/blades/");
}
