import { useEffect, useRef } from "react";

import type { UserLibrary } from "../silo/catalog";

const GLYPHS: Record<string, string> = {
  movie: "🎬",
  series: "📺",
  audiobook: "🎧",
  music: "🎵",
  ebook: "📖",
  manga: "📚",
};

export function LibraryTile({
  library,
  focused,
  onClick,
}: {
  library: UserLibrary;
  focused: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [focused]);
  return (
    <button
      ref={ref}
      type="button"
      className={`tile${focused ? " focused" : ""}`}
      aria-label={library.name}
      onClick={onClick}
    >
      {library.poster_url ? (
        <img className="tile-icon" src={library.poster_url} alt="" />
      ) : (
        <span className="tile-glyph" aria-hidden>
          {GLYPHS[library.type] ?? "▦"}
        </span>
      )}
      <span>{library.name}</span>
    </button>
  );
}
