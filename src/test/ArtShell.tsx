import { type ReactNode, useState } from "react";

import { ShellContext } from "../shell/context";

/**
 * A shell that keeps the art in state and redraws its blade, as the real one does: it
 * builds the blade afresh on each render (Shell's content(id)), so the blade redraws too.
 */
export function ArtShell({ children }: { children: () => ReactNode }) {
  const [art, setArt] = useState<string | null>(null);
  return (
    <ShellContext.Provider value={{ active: "libraries", edge: () => {}, setArt }}>
      <output data-testid="art">{art ?? ""}</output>
      {children()}
    </ShellContext.Provider>
  );
}
