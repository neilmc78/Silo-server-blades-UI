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
  const { at, setAt, isFocused } = useGridFocus(
    OPTIONS.map(() => 1),
    {
      enabled: editing === null,
      onSelect: ({ row }) => (OPTIONS[row].key === "back" ? leave() : setEditing(OPTIONS[row].key)),
    },
  );

  const adjust = (key: string, by: number) => {
    if (key === "background") change({ background: step(BACKGROUNDS, settings.background, by) });
    if (key === "blobs") change({ blobs: step(BLOBS, settings.blobs, by) });
    if (key === "glass") change({ glass: Math.round((settings.glass + by * 0.1) * 100) / 100 });
  };
  useInput((action) => {
    if (action === "back" || action === "select") setEditing(null);
    if (editing && (action === "left" || action === "right"))
      adjust(editing, action === "right" ? 1 : -1);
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
            onClick={() => (option.key === "back" ? leave() : setAt({ row, col: 0 }))}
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
            <button
              type="button"
              className="step-button"
              aria-label={`Previous ${shown.title.toLowerCase()}`}
              onClick={() => adjust(shown.key, -1)}
            >
              ‹
            </button>
            <span>{value}</span>
            <button
              type="button"
              className="step-button"
              aria-label={`Next ${shown.title.toLowerCase()}`}
              onClick={() => adjust(shown.key, 1)}
            >
              ›
            </button>
          </p>
        )}
        {shown.key === "glass" && (
          <div className="meter">
            <i style={{ width: `${((settings.glass - 0.2) / 0.7) * 100}%` }} />
          </div>
        )}
        <p className="empty">{shown.key === "back" ? shown.sub : "Tap the arrows to change it."}</p>
      </div>
    </div>
  );
}
