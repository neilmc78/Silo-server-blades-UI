import { App } from "./App";
import { ChannelsApp } from "./channels/ChannelsApp";
import { currentLook } from "./look";
import { LookSwitcher } from "./ui/LookSwitcher";
import { XmbApp } from "./xmb/XmbApp";

/** Blades, XMB or Channels, whichever this device chose, with the look switcher on top. */
export function LookRoot() {
  const look = currentLook();
  return (
    <>
      {look === "xmb" ? <XmbApp /> : look === "channels" ? <ChannelsApp /> : <App />}
      {/* Channels has its look choices in Settings; the corner button would cover its dock. */}
      {look !== "channels" && <LookSwitcher current={look} />}
    </>
  );
}
