import { useEffect, useRef, useState } from "react";

import { useShell } from "../shell/context";
import type { CatalogItem } from "../silo/catalog";

export function PosterTile({
  item,
  focused,
  onClick,
}: {
  item: CatalogItem;
  focused: boolean;
  onClick?: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const { setArt } = useShell();
  useEffect(() => {
    if (focused)
      ref.current?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [focused]);
  return (
    <button
      ref={ref}
      type="button"
      className={`poster${focused ? " focused" : ""}`}
      aria-label={item.title}
      onClick={onClick}
      // Pointing at a poster puts its art behind the blades, as focusing it does.
      onMouseEnter={item.backdrop_url ? () => setArt(item.backdrop_url!) : undefined}
    >
      {item.poster_url && !broken ? (
        <img
          src={item.poster_url}
          alt={item.title}
          loading="lazy"
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="poster-title">{item.title}</span>
      )}
    </button>
  );
}
