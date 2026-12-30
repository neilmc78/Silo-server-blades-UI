import { useState } from "react";

import { useInput } from "../shell/input";
import { type Settings, useSettings } from "../shell/settings";
import { useGridFocus } from "../shell/useGridFocus";

const BACKGROUNDS: Settings["background"][] = ["art", "blobs", "plain"];
const BLOBS: Settings["blobs"][] = ["ember", "jade", "dusk"];
const NAMES: Record<string, string> = {
  art: "Title art",
  blobs: "Colour blobs",
  plain: "Plain",
  ember: "Ember",
  jade: "Jade",
  dusk: "Dusk",
};

const step = <T,>(list: T[], value: T, by: number) =>
  list[(list.indexOf(value) + by + list.length) % list.length];

type Option = { key: string; icon: string; title: string; sub: string };
const OPTIONS: Option[] = [
  { key: "background", icon: "▣", title: "Background", sub: "What sits behind the blades" },
  { key: "glass", icon: "◐", title: "Glass", sub: "How see-through the blades are" },
  { key: "blobs", icon: "●", title: "Blob colours", sub: "The colour set for colour blobs" },
  { key: "back", icon: "↩", title: "Back to NeilFlix", sub: "Use the usual look on this device" },
];

function leave() {
  document.cookie = "neilflix_ui=; path=/; max-age=0; SameSite=Lax";
  location.assign("/");
}

/** This device's look: background, glass and colours, and the way back to NeilFlix. */
export function SettingsBlade() {
  const [settings, change] = useSettings();
  const [editing, setEditing] = useState<string | null>(null);
  const { at, isFocused } = useGridFocus(
    OPTIONS.map(() => 1),
    {
      enabled: editing === null,
      onSelect: ({ row }) => (OPTIONS[row].key === "back" ? leave() : setEditing(OPTIONS[row].key)),
    },
  );

  useInput((action) => {
    const by = action === "right" ? 1 : action === "left" ? -1 : 0;
    if (action === "back" || action === "select") setEditing(null);
    if (!by) return;
    if (editing === "background")
      change({ background: step(BACKGROUNDS, settings.background, by) });
    if (editing === "blobs") change({ blobs: step(BLOBS, settings.blobs, by) });
    if (editing === "glass") change({ glass: Math.round((settings.glass + by * 0.1) * 100) / 100 });
  }, editing !== null);

  const shown = OPTIONS[at.row];
  const value =
    shown.key === "background"
      ? NAMES[settings.background]
      : shown.key === "blobs"
        ? NAMES[settings.blobs]
        : shown.key === "glass"
          ? `${Math.round(settings.glass * 100)}%`
          : "";
  return (
    <div className="options">
      <div className="option-list">
        {OPTIONS.map((option, row) => (
          <button
            key={option.key}
            type="button"
            className={`option${isFocused(row, 0) ? " focused" : ""}`}
            onClick={() => (option.key === "back" ? leave() : setEditing(option.key))}
          >
            <span className="option-icon" aria-hidden>
              {option.icon}
            </span>
            <span>
              <b>{option.title}</b>
              <small>{option.sub}</small>
            </span>
          </button>
        ))}
      </div>
      <div className={`detail${editing ? " detail-editing" : ""}`}>
        <h2>{shown.title}</h2>
        {value && (
          <p className="setting-value">
            <span aria-hidden>‹</span> {value} <span aria-hidden>›</span>
          </p>
        )}
        {shown.key === "glass" && (
          <div className="meter">
            <i style={{ width: `${((settings.glass - 0.2) / 0.7) * 100}%` }} />
          </div>
        )}
        <p className="empty">
          {editing
            ? "Left and right change it. A or B when done."
            : shown.key === "back"
              ? shown.sub
              : "Press A to change."}
        </p>
      </div>
    </div>
  );
}
