import { Shell } from "./shell/Shell";

export function App() {
  return <Shell content={(id) => <p className="empty">{id}</p>} />;
}
