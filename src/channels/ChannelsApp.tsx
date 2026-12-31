import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { TitleSheet } from "../blades/TitleSheet";
import { ProfilePicker } from "../blades/SettingsBlade";
import { chooseLook, LOOK_NAMES, LOOKS } from "../look";
import { useInput } from "../shell/input";
import {
  type CatalogItem,
  type CollectionCard,
  homeSections,
  itemUrl,
  libraryCollections,
  libraryGenres,
  libraryItems,
  type LibrarySection,
  librarySectionItems,
  librarySections,
  playUrl,
  searchLibraries,
  type UserLibrary,
  userLibraries,
} from "../silo/catalog";
import { isAdmin } from "../silo/profiles";
import { discoverRows, type RequestResult, resultKey, tmdbImage } from "../silo/requests";
import { useAsync } from "../silo/useAsync";
import { Icon, type IconName, libraryIcon } from "../xmb/icons";
import { type Cover, Wall } from "./Wall";

type Channel =
  | { kind: "new" | "discover" | "search" | "profiles" | "settings"; key: string; label: string }
  | { kind: "library"; key: string; label: string; library: UserLibrary };

const PER_PAGE = 12;
const SORTS: [string, string][] = [
  ["title", "Title A–Z"],
  ["-added_at", "Recently added"],
  ["-release_date", "Newest"],
  ["-rating_imdb", "IMDb rating"],
];

const fromTitle = (item: CatalogItem): Cover => ({
  key: item.content_id,
  title: item.title,
  poster: item.poster_url,
});

function Clock({ compact }: { compact?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className={`ch-clock${compact ? " ch-clock-compact" : ""}`}>
      <b>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</b>
      <span>
        {now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "numeric" })}
      </span>
    </div>
  );
}

/** The curved bar along the foot of the screen. */
function Dock({
  left,
  right,
  children,
}: {
  left?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <footer className="ch-dock">
      <div className="ch-dock-side">{left}</div>
      <div className="ch-dock-middle">{children}</div>
      <div className="ch-dock-side ch-dock-right">{right}</div>
    </footer>
  );
}

/** A dock button that opens a short menu of choices above it. */
function DockMenu({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onPick: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [open]);
  const name = options.find(([v]) => v === value)?.[1] ?? value;
  return (
    <div className="ch-menu-wrap" ref={root}>
      {open && (
        <div className="ch-menu" role="menu" aria-label={label}>
          {options.map(([v, n]) => (
            <button
              key={v || "all"}
              type="button"
              role="menuitemradio"
              aria-checked={v === value}
              onClick={() => (setOpen(false), onPick(v))}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="ch-tool"
        aria-label={`${label}: ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <small>{label}</small>
        <span>{name}</span>
      </button>
    </div>
  );
}

/** A list fetched a page at a time; load(undefined) is the first page. */
function usePaged(
  load: (cursor?: string) => Promise<{ items: CatalogItem[]; next?: string }>,
  deps: unknown[],
) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [status, setStatus] = useState<"loading" | "error" | "done">("loading");
  const busy = useRef(false);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    let live = true;
    setItems([]);
    setNext(undefined);
    setStatus("loading");
    latest.current().then(
      (page) => live && (setItems(page.items), setNext(page.next), setStatus("done")),
      () => live && setStatus("error"),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  const more = useCallback(() => {
    if (!next || busy.current) return;
    busy.current = true;
    latest.current(next).then(
      (page) => {
        busy.current = false;
        setItems((cur) => [...cur, ...page.items]);
        setNext(page.next);
      },
      () => (busy.current = false),
    );
  }, [next]);
  return { items, status, more: next ? more : undefined };
}

const runtimeText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

/** A title's details over the wall, with Play and More. */
function TitleCard({ item, onClose }: { item: CatalogItem; onClose: () => void }) {
  const facts = [
    item.year ? String(item.year) : "",
    item.runtime ? runtimeText(item.runtime) : "",
    item.content_rating ?? "",
    item.rating_imdb ? `IMDb ${item.rating_imdb.toFixed(1)}` : "",
  ].filter(Boolean);
  const play = useRef<HTMLButtonElement>(null);
  useEffect(() => play.current?.focus(), []);
  return (
    <div className="ch-card-backdrop" onClick={onClose}>
      <div
        className="ch-card"
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
        onClick={(e) => e.stopPropagation()}
      >
        {item.backdrop_url && <img className="ch-card-art" src={item.backdrop_url} alt="" />}
        <div className="ch-card-body">
          <h2>{item.title}</h2>
          {item.series_title && (
            <p className="ch-card-sub">
              {item.series_title}
              {item.episode_number !== undefined &&
                ` · S${item.season_number ?? 0} E${item.episode_number}`}
            </p>
          )}
          {facts.length > 0 && <p className="ch-card-sub">{facts.join(" · ")}</p>}
          {item.genres && item.genres.length > 0 && (
            <p className="ch-card-sub">{item.genres.join(", ")}</p>
          )}
          {item.overview && <p className="ch-card-overview">{item.overview}</p>}
          <div className="ch-card-actions">
            <button
              ref={play}
              type="button"
              className="ch-pill ch-pill-main"
              onClick={() => location.assign(playUrl(item))}
            >
              Play
            </button>
            <button
              type="button"
              className="ch-pill"
              onClick={() => location.assign(itemUrl(item))}
            >
              More
            </button>
            <button type="button" className="ch-pill" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function HomeButton({ onHome }: { onHome: () => void }) {
  return (
    <button type="button" className="ch-round" aria-label="Home" onClick={onHome}>
      ⌂
    </button>
  );
}

/** A wall of titles with its card, plus Esc handling: card first, then home. */
function TitleWall({
  items,
  status,
  more,
  empty,
  onHome,
  onBack,
}: {
  items: CatalogItem[];
  status: "loading" | "error" | "done";
  more?: () => void;
  empty: string;
  onHome: () => void;
  onBack?: () => void;
}) {
  const [card, setCard] = useState<CatalogItem | null>(null);
  useInput((action) => {
    if (action !== "back") return;
    if (card) setCard(null);
    else (onBack ?? onHome)();
  });
  return (
    <>
      <Wall
        covers={items.map(fromTitle)}
        status={status}
        empty={empty}
        active={!card}
        onOpen={(i) => setCard(items[i])}
        onEnd={more}
      />
      {card && <TitleCard item={card} onClose={() => setCard(null)} />}
    </>
  );
}

type LibraryRow =
  | { kind: "all" }
  | { kind: "collections" }
  | { kind: "collection"; card: CollectionCard }
  | { kind: "section"; section: LibrarySection };

function LibraryScreen({ library, onHome }: { library: UserLibrary; onHome: () => void }) {
  const id = library.id;
  const sections = useAsync(() => librarySections(id).catch(() => []), [id]);
  const collections = useAsync(() => libraryCollections(id).catch(() => []), [id]);
  const genres = useAsync(() => libraryGenres(id).catch(() => []), [id]);
  const [row, setRow] = useState<LibraryRow>({ kind: "all" });
  const [sort, setSort] = useState("title");
  const [genre, setGenre] = useState("");

  const rowKey =
    row.kind === "section"
      ? `s-${row.section.id}`
      : row.kind === "collection"
        ? "collections"
        : row.kind;
  const titles = usePaged(
    (cursor) => {
      if (row.kind === "section")
        return cursor || !row.section.has_more
          ? Promise.resolve({ items: row.section.items ?? [] })
          : librarySectionItems(id, row.section.id).then((items) => ({ items }));
      if (row.kind === "collection")
        return libraryItems(id, cursor, { sort: "", collection: row.card.id });
      return libraryItems(id, cursor, { sort, genre });
    },
    [id, rowKey, row.kind === "collection" ? row.card.id : "", sort, genre],
  );

  const rowOptions: [string, string][] = [
    ...(sections.data ?? [])
      .filter((s) => (s.items?.length ?? 0) > 0)
      .map((s): [string, string] => [`s-${s.id}`, s.title]),
    ...((collections.data?.length ?? 0) > 0
      ? [["collections", "Collections"] as [string, string]]
      : []),
    ["all", "All titles"],
  ];
  const pickRow = (key: string) => {
    if (key === "all" || key === "collections") return setRow({ kind: key });
    const section = sections.data?.find((s) => `s-${s.id}` === key);
    if (section) setRow({ kind: "section", section });
  };
  const toAll = () => row.kind !== "all" && setRow({ kind: "all" });

  const showingCards = row.kind === "collections";
  const cards = collections.data ?? [];
  return (
    <div className="ch-screen">
      <h1 className="ch-screen-title">
        {library.name}
        {row.kind === "collection" && <span> · {row.card.title}</span>}
      </h1>
      {showingCards ? (
        <CardWall
          cards={cards}
          onOpen={(card) => setRow({ kind: "collection", card })}
          onHome={onHome}
        />
      ) : (
        <TitleWall
          items={titles.items}
          status={titles.status}
          more={row.kind === "section" ? undefined : titles.more}
          empty="Nothing here"
          onHome={onHome}
          onBack={row.kind === "collection" ? () => setRow({ kind: "collections" }) : undefined}
        />
      )}
      <Dock left={<HomeButton onHome={onHome} />} right={<Clock compact />}>
        {row.kind === "collection" && (
          <button
            type="button"
            className="ch-tool"
            aria-label="Back to Collections"
            onClick={() => setRow({ kind: "collections" })}
          >
            <small>Back</small>
            <span>◂ Collections</span>
          </button>
        )}
        <DockMenu label="Rows" value={rowKey} options={rowOptions} onPick={pickRow} />
        <DockMenu label="Sort" value={sort} options={SORTS} onPick={(v) => (setSort(v), toAll())} />
        {(genres.data?.length ?? 0) > 0 && (
          <DockMenu
            label="Genre"
            value={genre}
            options={[
              ["", "All genres"],
              ...(genres.data ?? []).map((g): [string, string] => [g, g]),
            ]}
            onPick={(v) => (setGenre(v), toAll())}
          />
        )}
      </Dock>
    </div>
  );
}

function CardWall({
  cards,
  onOpen,
  onHome,
}: {
  cards: CollectionCard[];
  onOpen: (card: CollectionCard) => void;
  onHome: () => void;
}) {
  useInput((action) => action === "back" && onHome());
  return (
    <Wall
      covers={cards.map((c) => ({
        key: c.id,
        title: c.title,
        poster: c.poster_url,
        line: c.item_count ? `${c.item_count}` : undefined,
      }))}
      status="done"
      empty="No collections"
      active
      onOpen={(i) => onOpen(cards[i])}
    />
  );
}

function NewScreen({ onHome }: { onHome: () => void }) {
  const state = useAsync(homeSections, []);
  const sections = (state.data ?? []).filter((s) => (s.items?.length ?? 0) > 0);
  const [picked, setPicked] = useState<string | null>(null);
  const section = sections.find((s) => s.id === picked) ?? sections[0];
  return (
    <div className="ch-screen">
      <h1 className="ch-screen-title">What's New</h1>
      <TitleWall
        items={section?.items ?? []}
        status={state.error ? "error" : state.data ? "done" : "loading"}
        empty="Nothing here yet"
        onHome={onHome}
      />
      <Dock left={<HomeButton onHome={onHome} />} right={<Clock compact />}>
        {section && (
          <DockMenu
            label="Rows"
            value={section.id}
            options={sections.map((s): [string, string] => [s.id, s.title])}
            onPick={setPicked}
          />
        )}
      </Dock>
    </div>
  );
}

function DiscoverScreen({ onHome }: { onHome: () => void }) {
  const state = useAsync(discoverRows, []);
  const rows = (state.data ?? []).filter((r) => r.results.length > 0);
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState<RequestResult | null>(null);
  const [requested, setRequested] = useState<Set<string>>(() => new Set());
  const row = rows.find((r) => r.key === picked) ?? rows[0];
  const results = row?.results ?? [];
  useInput((action) => action === "back" && (sheet ? setSheet(null) : onHome()));
  const off = state.error && (state.error as { status?: number }).status === 403;
  return (
    <div className="ch-screen">
      <h1 className="ch-screen-title">Discover</h1>
      <Wall
        covers={results.map((r) => ({
          key: resultKey(r),
          title: r.title,
          poster: tmdbImage(r.poster_path),
        }))}
        status={off ? "done" : state.error ? "error" : state.data ? "done" : "loading"}
        empty={off ? "Requests aren't enabled for this profile" : "Nothing to discover right now"}
        active={!sheet}
        onOpen={(i) => setSheet(results[i])}
      />
      {sheet && (
        <TitleSheet
          result={sheet}
          requested={requested.has(resultKey(sheet))}
          onRequested={() => setRequested((cur) => new Set(cur).add(resultKey(sheet)))}
          onClose={() => setSheet(null)}
        />
      )}
      <Dock left={<HomeButton onHome={onHome} />} right={<Clock compact />}>
        {row && (
          <DockMenu
            label="Rows"
            value={row.key}
            options={rows.map((r): [string, string] => [r.key, r.title])}
            onPick={setPicked}
          />
        )}
      </Dock>
    </div>
  );
}

function SearchScreen({ onHome }: { onHome: () => void }) {
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{
    items: CatalogItem[];
    status: "loading" | "error" | "done";
  }>({
    items: [],
    status: "done",
  });
  useEffect(() => {
    if (q.trim().length < 2) return setFound({ items: [], status: "done" });
    setFound((cur) => ({ ...cur, status: "loading" }));
    let live = true;
    const timer = setTimeout(() => {
      searchLibraries(q.trim()).then(
        (items) => live && setFound({ items, status: "done" }),
        () => live && setFound({ items: [], status: "error" }),
      );
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q]);
  return (
    <div className="ch-screen">
      <h1 className="ch-screen-title">Search</h1>
      <TitleWall
        items={found.items}
        status={found.status}
        empty={q.trim().length < 2 ? "Type to search every library" : "Nothing matches"}
        onHome={onHome}
      />
      <Dock left={<HomeButton onHome={onHome} />} right={<Clock compact />}>
        <input
          className="ch-search"
          type="search"
          aria-label="Search your libraries"
          placeholder="Search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </Dock>
    </div>
  );
}

function PanelScreen({
  title,
  onHome,
  children,
}: {
  title: string;
  onHome: () => void;
  children: ReactNode;
}) {
  useInput((action) => action === "back" && onHome());
  return (
    <div className="ch-screen">
      <h1 className="ch-screen-title">{title}</h1>
      <div className="ch-panel">{children}</div>
      <Dock left={<HomeButton onHome={onHome} />} right={<Clock compact />}>
        <span className="ch-dock-label">{title}</span>
      </Dock>
    </div>
  );
}

function SettingsPanel() {
  const admin = useAsync(() => isAdmin().catch(() => false), []);
  return (
    <>
      <h2>Look</h2>
      <div className="ch-choices">
        {LOOKS.map((look) => (
          <button
            key={look}
            type="button"
            className={`ch-pill${look === "channels" ? " ch-pill-main" : ""}`}
            aria-pressed={look === "channels"}
            onClick={() => look !== "channels" && chooseLook(look)}
          >
            {LOOK_NAMES[look]}
          </button>
        ))}
      </div>
      {admin.data && (
        <>
          <h2>Admin</h2>
          <button type="button" className="ch-pill" onClick={() => location.assign("/admin")}>
            Open Silo admin
          </button>
        </>
      )}
    </>
  );
}

/** A tile's live art: a slow cycle through its titles' backdrops. */
function useTileArt(channel: Channel): string[] {
  const state = useAsync<string[]>(async () => {
    const pick = (items: { backdrop_url?: string; poster_url?: string }[]) =>
      items
        .map((i) => i.backdrop_url || i.poster_url || "")
        .filter(Boolean)
        .slice(0, 8);
    if (channel.kind === "library")
      return pick((await libraryItems(channel.library.id, undefined, { sort: "-added_at" })).items);
    if (channel.kind === "new") return pick((await homeSections()).flatMap((s) => s.items ?? []));
    if (channel.kind === "discover")
      return (await discoverRows())
        .flatMap((r) => r.results)
        .map((r) => tmdbImage(r.backdrop_path, "w780") ?? "")
        .filter(Boolean)
        .slice(0, 8);
    return [];
  }, [channel.key]);
  return state.data ?? [];
}

function Tile({
  channel,
  focused,
  onOpen,
}: {
  channel: Channel;
  focused: boolean;
  onOpen: () => void;
}) {
  const art = useTileArt(channel);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (art.length < 2) return;
    const timer = setInterval(() => setN((i) => (i + 1) % art.length), 6000);
    return () => clearInterval(timer);
  }, [art.length]);
  const icon: IconName =
    channel.kind === "library" ? libraryIcon(channel.library.type) : channel.kind;
  return (
    <button
      type="button"
      className={`ch-tile${focused ? " focused" : ""}${art.length ? " ch-tile-art" : ""}`}
      aria-label={`Open ${channel.label}`}
      onClick={onOpen}
    >
      {art.length > 0 && <img key={art[n]} src={art[n]} alt="" draggable={false} />}
      <span className="ch-tile-icon" aria-hidden>
        <Icon name={icon} />
      </span>
      <span className="ch-tile-label">{channel.label}</span>
    </button>
  );
}

/** A grid of channel tiles; one opens into a wall of covers with a toolbar in the dock. */
export function ChannelsApp() {
  const libraries = useAsync(userLibraries, []);
  const channels: Channel[] = [
    { kind: "new", key: "new", label: "What's New" },
    ...(libraries.data ?? []).map((library): Channel => ({
      kind: "library",
      key: `lib-${library.id}`,
      label: library.name,
      library,
    })),
    { kind: "discover", key: "discover", label: "Discover" },
    { kind: "search", key: "search", label: "Search" },
    { kind: "profiles", key: "profiles", label: "Profiles" },
    { kind: "settings", key: "settings", label: "Settings" },
  ];
  const [open, setOpen] = useState<string | null>(null);
  const [at, setAt] = useState(0);
  const focused = Math.min(at, channels.length - 1);
  const page = Math.floor(focused / PER_PAGE);
  const pages = Math.ceil(channels.length / PER_PAGE);
  const home = () => setOpen(null);

  useInput((action) => {
    const by = { left: -1, right: 1, up: -4, down: 4 }[action as string];
    if (by !== undefined) setAt(Math.max(0, Math.min(channels.length - 1, focused + by)));
    if (action === "select") setOpen(channels[focused].key);
  }, open === null);

  const channel = channels.find((c) => c.key === open);
  let screen: ReactNode = null;
  if (channel?.kind === "library")
    screen = <LibraryScreen library={channel.library} onHome={home} />;
  else if (channel?.kind === "new") screen = <NewScreen onHome={home} />;
  else if (channel?.kind === "discover") screen = <DiscoverScreen onHome={home} />;
  else if (channel?.kind === "search") screen = <SearchScreen onHome={home} />;
  else if (channel?.kind === "profiles")
    screen = (
      <PanelScreen title="Profiles" onHome={home}>
        <ProfilePicker />
      </PanelScreen>
    );
  else if (channel?.kind === "settings")
    screen = (
      <PanelScreen title="Settings" onHome={home}>
        <SettingsPanel />
      </PanelScreen>
    );

  return (
    <div className="ch">
      {screen ?? (
        <>
          <div className="ch-home">
            {page > 0 && (
              <button
                type="button"
                className="ch-page ch-page-prev"
                aria-label="Previous page"
                onClick={() => setAt((page - 1) * PER_PAGE)}
              >
                ◂
              </button>
            )}
            <nav className="ch-grid" aria-label="Channels">
              {channels.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((c, i) => (
                <Tile
                  key={c.key}
                  channel={c}
                  focused={page * PER_PAGE + i === focused}
                  onOpen={() => (setAt(page * PER_PAGE + i), setOpen(c.key))}
                />
              ))}
              {Array.from(
                { length: Math.max(0, PER_PAGE - (channels.length - page * PER_PAGE)) },
                (_, i) => (
                  <span key={`empty-${i}`} className="ch-tile ch-tile-empty" aria-hidden />
                ),
              )}
            </nav>
            {page < pages - 1 && (
              <button
                type="button"
                className="ch-page ch-page-next"
                aria-label="Next page"
                onClick={() => setAt((page + 1) * PER_PAGE)}
              >
                ▸
              </button>
            )}
          </div>
          <Dock
            left={
              <button
                type="button"
                className="ch-round"
                aria-label="Settings"
                onClick={() => setOpen("settings")}
              >
                ⚙
              </button>
            }
            right={
              <button
                type="button"
                className="ch-round"
                aria-label="Profiles"
                onClick={() => setOpen("profiles")}
              >
                ☺
              </button>
            }
          >
            <Clock />
          </Dock>
        </>
      )}
    </div>
  );
}
