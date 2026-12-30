import { Libraries } from "./blades/Libraries";
import { WhatsNew } from "./blades/WhatsNew";
import type { BladeId } from "./shell/blades";
import { Shell } from "./shell/Shell";

function Blade({ id }: { id: BladeId }) {
  switch (id) {
    case "new":
      return <WhatsNew />;
    case "libraries":
      return <Libraries />;
    default:
      return <p className="empty">{id}</p>;
  }
}

export function App() {
  return <Shell content={(id) => <Blade id={id} />} />;
}
