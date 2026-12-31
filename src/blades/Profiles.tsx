import { useEffect, useRef } from "react";

import { useGridFocus } from "../shell/useGridFocus";
import { apiGet } from "../silo/api";
import { useAsync } from "../silo/useAsync";
import { Status } from "../ui/Status";

type Profile = { id: string; name: string; avatar_url?: string };
type Playing = {
  profile_id?: string | null;
  media_title?: string;
  series_title?: string;
  is_paused?: boolean;
};

export async function household(): Promise<{ profiles: Profile[]; playing: Playing[] }> {
  const [profiles, playing] = await Promise.all([
    apiGet<{ items?: Profile[] | null }>("/api/v2/profiles"),
    // What's playing is a bonus: a profile that may not see it still sees its profiles.
    apiGet<{ items?: Playing[] | null }>("/api/v2/profiles/household/sessions").catch(() => ({
      items: [],
    })),
  ]);
  return { profiles: profiles.items ?? [], playing: playing.items ?? [] };
}

const switchProfile = () => location.assign("/profiles");

function Card({
  profile,
  playing,
  focused,
}: {
  profile: Profile;
  playing?: Playing;
  focused: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [focused]);
  const title = playing && [playing.series_title, playing.media_title].filter(Boolean).join(" · ");
  return (
    <button
      ref={ref}
      type="button"
      className={`friend${focused ? " focused" : ""}`}
      onClick={switchProfile}
    >
      {profile.avatar_url ? (
        <img className="avatar" src={profile.avatar_url} alt="" />
      ) : (
        <span className="avatar avatar-initial">{profile.name.charAt(0)}</span>
      )}
      <span className="friend-text">
        <b>{profile.name}</b>
        <small className={playing ? "live" : undefined}>
          {playing ? `${playing.is_paused ? "Paused" : "Watching"}: ${title}` : "Not watching"}
        </small>
      </span>
    </button>
  );
}

/** This account's profiles and what each is watching; tap one to switch to it in Silo. */
export function Profiles() {
  const state = useAsync(household, []);
  const { profiles, playing } = state.data ?? { profiles: [], playing: [] };
  const { isFocused } = useGridFocus(
    profiles.map(() => 1),
    { onSelect: switchProfile },
  );
  if (state.error || profiles.length === 0)
    return <Status state={state} empty="No profiles yet" isEmpty={profiles.length === 0} />;
  return (
    <div className="scroll profile-list">
      {profiles.map((profile, row) => (
        <Card
          key={profile.id}
          profile={profile}
          playing={playing.find((p) => p.profile_id === profile.id)}
          focused={isFocused(row, 0)}
        />
      ))}
      <p className="empty">Tap a profile to switch to it.</p>
    </div>
  );
}
