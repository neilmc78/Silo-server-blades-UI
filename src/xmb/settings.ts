import { useSyncExternalStore } from "react";

export type WaveColour = "blue" | "purple" | "green" | "red" | "gold" | "time";
export type XmbSettings = { colour: WaveColour; motion: boolean };

export const DEFAULT_XMB: XmbSettings = { colour: "blue", motion: true };
export const COLOURS: WaveColour[] = ["blue", "purple", "green", "red", "gold", "time"];
export const COLOUR_NAMES: Record<WaveColour, string> = {
  blue: "Blue",
  purple: "Purple",
  green: "Green",
  red: "Red",
  gold: "Gold",
  time: "By time of day",
};
const HUES: Record<Exclude<WaveColour, "time">, number> = {
  blue: 215,
  purple: 275,
  green: 140,
  red: 0,
  gold: 42,
};
const KEY = "neilflix-xmb:settings";

/** The wave's hue; by time of day it goes once round the colour wheel each day. */
export function hueFor(colour: WaveColour, now: Date): number {
  return colour === "time" ? (now.getHours() * 15 + 200) % 360 : HUES[colour];
}

export function loadXmb(): XmbSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<XmbSettings> | null;
    if (!raw || !COLOURS.includes(raw.colour as WaveColour) || typeof raw.motion !== "boolean")
      return DEFAULT_XMB;
    return { colour: raw.colour as WaveColour, motion: raw.motion };
  } catch {
    return DEFAULT_XMB;
  }
}

let current: XmbSettings | null = null;
const listeners = new Set<() => void>();

export function saveXmb(settings: XmbSettings): void {
  current = settings;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

/** This device's XMB settings, and a way to change them. */
export function useXmbSettings(): [XmbSettings, (change: Partial<XmbSettings>) => void] {
  const settings = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (current ??= loadXmb()),
  );
  return [settings, (change) => saveXmb({ ...settings, ...change })];
}

export function resetXmbForTests() {
  current = null;
}
