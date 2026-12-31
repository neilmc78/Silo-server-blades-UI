import { Discover } from "./blades/Discover";
import { Libraries } from "./blades/Libraries";
import { Profiles } from "./blades/Profiles";
import { Search } from "./blades/Search";
import { SettingsBlade } from "./blades/SettingsBlade";
import { WhatsNew } from "./blades/WhatsNew";
import type { BladeId } from "./shell/blades";
import { Shell } from "./shell/Shell";

function Blade({ id }: { id: BladeId }) {
  switch (id) {
    case "new":
      return <WhatsNew />;
    case "libraries":
      return <Libraries />;
    case "discover":
      return <Discover />;
    case "profiles":
      return <Profiles />;
    case "settings":
      return <SettingsBlade />;
  }
}

export function App() {
  return (
    <Shell content={(id) => <Blade id={id} />} search={(close) => <Search onClose={close} />} />
  );
}
