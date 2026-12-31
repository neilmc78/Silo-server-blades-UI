export const BLADES = ["new", "libraries", "discover", "settings"] as const;
export type BladeId = (typeof BLADES)[number];

export const BLADE_LABELS: Record<BladeId, string> = {
  new: "what's new",
  libraries: "libraries",
  discover: "discover",
  settings: "settings",
};

export const BLADE_TITLES: Record<BladeId, string> = {
  new: "What's New",
  libraries: "Libraries",
  discover: "Discover",
  settings: "Settings",
};
