/** Which look this device uses: Silo's own (NeilFlix), Blades or XMB. */
export type Look = "neilflix" | "blades" | "xmb";

export const LOOK_NAMES: Record<Look, string> = {
  neilflix: "NeilFlix",
  blades: "Blades",
  xmb: "XMB",
};
export const LOOKS: Look[] = ["neilflix", "blades", "xmb"];

/** Inside this app it's Blades or XMB; anything else in the cookie means Blades. */
export function currentLook(): Look {
  return /(?:^|;\s*)neilflix_ui=xmb(?:;|$)/.test(document.cookie) ? "xmb" : "blades";
}

/** Remembers the look for this device and loads it. */
export function chooseLook(look: Look): void {
  if (look === "neilflix") {
    document.cookie = "neilflix_ui=; path=/; max-age=0; SameSite=Lax";
    location.assign("/");
  } else {
    document.cookie = `neilflix_ui=${look}; path=/; max-age=31536000; SameSite=Lax`;
    location.assign("/blades/");
  }
}
