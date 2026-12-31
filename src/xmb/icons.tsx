// Line icons drawn for this app: no Sony artwork.
export type IconName =
  | "profiles"
  | "settings"
  | "new"
  | "film"
  | "tv"
  | "music"
  | "book"
  | "library"
  | "discover"
  | "search";

const PATHS: Record<IconName, string> = {
  profiles: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c0-3.3 3.1-6 7-6s7 2.7 7 6",
  settings:
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0-12v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1",
  new: "m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7Z",
  film: "M4 5h16v14H4Zm0 4h16M4 15h16M8 5v4m0 6v4m8-14v4m0 6v4",
  tv: "M3 7h18v11H3Zm6 14h6M8 3l4 4 4-4",
  music: "M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm11-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Zm0 0v16",
  library: "M4 4h7v7H4Zm9 0h7v7h-7ZM4 13h7v7H4Zm9 0h7v7h-7Z",
  discover: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.5-12.5-2 5-5 2 2-5Z",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21",
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="xmb-icon" viewBox="0 0 24 24" aria-hidden>
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A library's icon, from its kind. */
export function libraryIcon(type: string): IconName {
  if (type === "movie" || type === "movies") return "film";
  if (type === "series" || type === "tv" || type === "show") return "tv";
  if (type === "music") return "music";
  if (type === "audiobook" || type === "book" || type === "ebook") return "book";
  return "library";
}
