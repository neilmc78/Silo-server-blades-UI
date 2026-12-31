import { App } from "./App";
import { currentLook } from "./look";
import { LookSwitcher } from "./ui/LookSwitcher";
import { XmbApp } from "./xmb/XmbApp";

/** Blades or XMB, whichever this device chose, with the look switcher on top. */
export function LookRoot() {
  const look = currentLook();
  return (
    <>
      {look === "xmb" ? <XmbApp /> : <App />}
      <LookSwitcher current={look} />
    </>
  );
}
