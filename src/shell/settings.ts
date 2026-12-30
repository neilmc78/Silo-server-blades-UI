import { useSyncExternalStore } from "react";

export type Settings = {
  background: "art" | "blobs" | "plain";
  glass: number;
  blobs: "ember" | "jade" | "dusk";
};

export const DEFAULT_SETTINGS: Settings = { background: "art", glass: 0.55, blobs: "ember" };
const KEY = "neilflix-blades:settings";

const clampGlass = (glass: number) => Math.min(0.9, Math.max(0.2, glass));

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Settings> | null;
    if (!raw) return DEFAULT_SETTINGS;
    const background = ["art", "blobs", "plain"].includes(raw.background as string)
      ? raw.background
      : null;
    const blobs = ["ember", "jade", "dusk"].includes(raw.blobs as string) ? raw.blobs : null;
    if (!background || !blobs || typeof raw.glass !== "number") return DEFAULT_SETTINGS;
    return { background, blobs, glass: clampGlass(raw.glass) } as Settings;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  current = { ...settings, glass: clampGlass(settings.glass) };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

let current: Settings | null = null;
const listeners = new Set<() => void>();

/** This device's settings, and a way to change them. */
export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const settings = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (current ??= loadSettings()),
  );
  return [settings, (change) => saveSettings({ ...settings, ...change })];
}
