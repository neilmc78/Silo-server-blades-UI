export const BLADES = ["new", "libraries", "store", "friends", "settings"] as const;
export type BladeId = (typeof BLADES)[number];

export const BLADE_LABELS: Record<BladeId, string> = {
  new: "what's new",
  libraries: "libraries",
  store: "store",
  friends: "friends",
  settings: "settings",
};

export const BLADE_TITLES: Record<BladeId, string> = {
  new: "What's New",
  libraries: "Libraries",
  store: "Store",
  friends: "Friends",
  settings: "Settings",
};
