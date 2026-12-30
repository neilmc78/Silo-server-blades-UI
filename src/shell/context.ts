import { createContext, useContext } from "react";

import type { BladeId } from "./blades";

export type ShellApi = {
  active: BladeId;
  /** Focus ran off the side of the blade. */
  edge: (dir: "prev" | "next") => void;
  /** The art behind everything, when the background follows the selection. */
  setArt: (url: string | null) => void;
};

export const ShellContext = createContext<ShellApi>({
  active: "new",
  edge: () => {},
  setArt: () => {},
});
export const useShell = () => useContext(ShellContext);
