import { useEffect, useRef, useState } from "react";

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
