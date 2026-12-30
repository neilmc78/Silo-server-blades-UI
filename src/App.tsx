import { Friends } from "./blades/Friends";
import { Libraries } from "./blades/Libraries";
import { SettingsBlade } from "./blades/SettingsBlade";
import { Store } from "./blades/Store";
import { WhatsNew } from "./blades/WhatsNew";
import type { BladeId } from "./shell/blades";
import { Shell } from "./shell/Shell";

function Blade({ id }: { id: BladeId }) {
  switch (id) {
    case "new":
      return <WhatsNew />;
    case "libraries":
      return <Libraries />;
    case "store":
      return <Store />;
    case "friends":
      return <Friends />;
    case "settings":
      return <SettingsBlade />;
  }
}

export function App() {
  return <Shell content={(id) => <Blade id={id} />} />;
}
