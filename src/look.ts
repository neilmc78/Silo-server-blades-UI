/** Which look this device uses: Silo's own (NeilFlix), Blades, XMB or Channels. */
export type Look = "neilflix" | "blades" | "xmb" | "channels";

export const LOOK_NAMES: Record<Look, string> = {
  neilflix: "NeilFlix",
  blades: "Blades",
  xmb: "XMB",
  channels: "Channels",
};
export const LOOKS: Look[] = ["neilflix", "blades", "xmb", "channels"];

/** Inside this app it's Blades, XMB or Channels; anything else in the cookie means Blades. */
export function currentLook(): Look {
  const look = /(?:^|;\s*)neilflix_ui=(xmb|channels)(?:;|$)/.exec(document.cookie)?.[1];
  return (look as Look | undefined) ?? "blades";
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
