import { type FormEvent, useState } from "react";

import { useInput } from "../shell/input";
import { type Settings, useSettings } from "../shell/settings";
import { useGridFocus } from "../shell/useGridFocus";
import {
  chooseProfile,
  currentProfileId,
  isAdmin,
  listProfiles,
  type Profile,
  verifyPin,
} from "../silo/profiles";
import { useAsync } from "../silo/useAsync";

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
const PROFILE: Option = {
  key: "profile",
  icon: "☺",
  title: "Profile",
  sub: "Who's watching on this device",
};
const ADMIN: Option = { key: "admin", icon: "⚙", title: "Admin", sub: "Silo's admin pages" };
const LOOK_OPTIONS: Option[] = [
  { key: "background", icon: "▣", title: "Background", sub: "What sits behind the blades" },
  { key: "glass", icon: "◐", title: "Glass", sub: "How see-through the blades are" },
  { key: "blobs", icon: "●", title: "Blob colours", sub: "The colour set for colour blobs" },
];

/** The household's profiles; tapping one switches to it, asking for its PIN if it has one. */
export function ProfilePicker() {
  const state = useAsync(listProfiles, []);
  const current = currentProfileId();
  const [locked, setLocked] = useState<Profile | null>(null);
  const [pin, setPin] = useState("");
  const [problem, setProblem] = useState("");

  const pick = (profile: Profile) => {
    if (!profile.has_pin) return chooseProfile(profile, null);
    setLocked(profile);
    setPin("");
    setProblem("");
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!locked) return;
    try {
      const token = await verifyPin(locked.id, pin);
      if (token) chooseProfile(locked, token);
      else setProblem("Wrong PIN");
    } catch {
      setProblem("Couldn't check the PIN. Try again in a moment.");
    }
  };

  if (state.error) return <p className="empty">Couldn't load profiles.</p>;
  if (!state.data) return <p className="empty">Loading…</p>;
  return (
    <div className="profile-picker">
      {state.data.map((profile) => (
        <button
          key={profile.id}
          type="button"
          className={`friend${profile.id === current ? " friend-current" : ""}`}
          aria-current={profile.id === current}
          onClick={() => pick(profile)}
        >
          {profile.avatar_url ? (
            <img className="avatar" src={profile.avatar_url} alt="" />
          ) : (
            <span className="avatar avatar-initial">{profile.name.charAt(0)}</span>
          )}
          <span className="friend-text">
            <b>{profile.name}</b>
            <small>{profile.id === current ? "Watching now" : profile.has_pin ? "PIN" : ""}</small>
          </span>
        </button>
      ))}
      {locked && (
        <form className="pin-form" onSubmit={submit}>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            aria-label={`PIN for ${locked.name}`}
            placeholder={`PIN for ${locked.name}`}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
          <button type="submit" className="pill-button">
            Switch
          </button>
          {problem && <p className="empty">{problem}</p>}
        </form>
      )}
    </div>
  );
}

/** Who's watching, Silo's admin pages for admins, and this device's look. */
export function SettingsBlade() {
  const [settings, change] = useSettings();
  const admin = useAsync(() => isAdmin().catch(() => false), []);
  const OPTIONS = [PROFILE, ...(admin.data ? [ADMIN] : []), ...LOOK_OPTIONS];
  const [editing, setEditing] = useState<string | null>(null);
  const { at, setAt, isFocused } = useGridFocus(
    OPTIONS.map(() => 1),
    {
      enabled: editing === null,
      onSelect: ({ row }) => {
        const key = OPTIONS[row].key;
        if (key === "admin") location.assign("/admin");
        else if (key !== "profile") setEditing(key);
      },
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

  const shown = OPTIONS[Math.min(at.row, OPTIONS.length - 1)];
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
            onClick={() => setAt({ row, col: 0 })}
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
        {shown.key === "profile" && <ProfilePicker />}
        {shown.key === "admin" && (
          <button type="button" className="pill-button" onClick={() => location.assign("/admin")}>
            Open Silo admin
          </button>
        )}
        {value && <p className="empty">Tap the arrows to change it.</p>}
      </div>
    </div>
  );
}
