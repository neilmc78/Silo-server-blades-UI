import { useCallback, useEffect, useRef, useState } from "react";

import { useShell } from "../shell/context";
import { useInput } from "../shell/input";
import {
  type CatalogItem,
  type CollectionCard,
  itemUrl,
  libraryCollections,
  libraryGenres,
  libraryItems,
  type LibrarySection,
  librarySectionItems,
  librarySections,
} from "../silo/catalog";
import { useAsync } from "../silo/useAsync";
import { useNearEnd } from "../ui/useNearEnd";

const SORTS: [string, string][] = [
  ["title", "Title A–Z"],
  ["-added_at", "Recently added"],
  ["-release_date", "Newest"],
  ["-rating_imdb", "IMDb rating"],
];
const sortName = (value: string) => SORTS.find(([v]) => v === value)?.[1] ?? value;

type Source = { section: LibrarySection } | { all: true } | { collection: string };
type Level =
  | { kind: "titles"; key: string; label: string; source: Source }
  | { kind: "collections"; key: string; label: string }
  | { kind: "cards"; key: string; label: string; cards: CollectionCard[] }
  | { kind: "sort" | "genre"; key: string; label: string };

type MenuItem = {
  key: string;
  title: string;
  line?: string;
  poster?: string;
  folder?: boolean;
  checked?: boolean;
};
type Paged = { items: CatalogItem[]; status: "loading" | "error" | "done"; more?: () => void };

const fromTitle = (item: CatalogItem): MenuItem => ({
  key: item.content_id,
  title: item.title,
  line: item.year ? String(item.year) : undefined,
  poster: item.poster_url,
});
const fromCard = (card: CollectionCard): MenuItem => ({
  key: card.id,
  title: card.title,
  line: card.item_count ? `${card.item_count} titles` : undefined,
  poster: card.poster_url,
  folder: true,
});

/** A library's titles for one source, sort and genre, paged on demand. */
function usePaged(
  libraryId: string,
  source: Source,
  chosenSort: string,
  chosenGenre: string,
  live: boolean,
) {
  const section = "section" in source ? source.section : null;
  const collection = "collection" in source ? source.collection : undefined;
  // Sort and Genre shape All titles; a collection is shown whole, in its curated order.
  const sort = collection ? "" : chosenSort;
  const genre = collection ? "" : chosenGenre;
  const [items, setItems] = useState<CatalogItem[]>(section?.items ?? []);
  const [next, setNext] = useState<string | undefined>();
  const [status, setStatus] = useState<Paged["status"]>(section ? "done" : "loading");
  const busy = useRef(false);

  useEffect(() => {
    // Silo's own rows keep their curated order; only a row with more is filled in, once opened.
    if (section) {
      if (!live || !section.has_more) return;
      let on = true;
      librarySectionItems(libraryId, section.id).then(
        (all) => on && setItems(all),
        () => {},
      );
      return () => {
        on = false;
      };
    }
    let on = true;
    setItems([]);
    setStatus("loading");
    libraryItems(libraryId, undefined, { sort, genre, collection }).then(
      (page) => on && (setItems(page.items), setNext(page.next), setStatus("done")),
      () => on && setStatus("error"),
    );
    return () => {
      on = false;
    };
  }, [libraryId, section, collection, sort, genre, live]);

  const more = useCallback(() => {
    if (!next || busy.current) return;
    busy.current = true;
    libraryItems(libraryId, next, { sort, genre, collection }).then(
      (page) => {
        busy.current = false;
        setItems((cur) => [...cur, ...page.items]);
        setNext(page.next);
      },
      () => (busy.current = false),
    );
  }, [libraryId, next, sort, genre, collection]);
  return { items, status, more: next ? more : undefined };
}

/** One column of the menu: arrows move and Enter opens while it's the active one. */
function Column({
  label,
  items,
  selected,
  role,
  status = "done",
  empty = "Nothing here",
  onSelect,
  onOpen,
  onNearEnd,
}: {
  label: string;
  items: MenuItem[];
  selected: number;
  role: "active" | "preview";
  status?: Paged["status"];
  empty?: string;
  onSelect: (i: number) => void;
  onOpen: (i: number) => void;
  onNearEnd?: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  useNearEnd(list, onNearEnd ?? noop);
  const active = role === "active";
  useInput((action) => {
    if (action === "up" || action === "down") {
      const next = Math.min(items.length - 1, Math.max(0, selected + (action === "down" ? 1 : -1)));
      onSelect(next);
      if (next >= items.length - 3) onNearEnd?.();
    }
    if (action === "select" && items[selected]) onOpen(selected);
    if (action === "right" && items[selected]?.folder) onOpen(selected);
  }, active);
  useEffect(() => {
    if (!active) return;
    list.current
      ?.querySelector<HTMLElement>('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [active, selected]);

  return (
    <div className={`xmb-col xmb-col-${role}`} role="listbox" aria-label={label} ref={list}>
      {items.map((item, i) => (
        <button
          key={item.key}
          type="button"
          role="option"
          aria-label={item.title}
          aria-selected={i === selected}
          className={`xmb-item${i === selected ? " xmb-item-on" : ""}${active && i === selected ? " focused" : ""}`}
          onClick={() => (onSelect(i), onOpen(i))}
          // As on the PS3, the highlight follows the pointer in the column you're in.
          onMouseEnter={active ? () => onSelect(i) : undefined}
        >
          {item.poster ? (
            <img className="xmb-thumb" src={item.poster} alt="" loading="lazy" />
          ) : (
            <span className={`xmb-glyph${item.folder ? " xmb-glyph-folder" : ""}`} aria-hidden>
              {item.checked ? "✓" : item.folder ? "▸" : ""}
            </span>
          )}
          <span className="xmb-item-text">
            <span className="xmb-title">{item.title}</span>
            {item.line && <span className="xmb-line">{item.line}</span>}
          </span>
        </button>
      ))}
      {items.length === 0 && (
        <p className="xmb-note">
          {status === "loading"
            ? "Loading…"
            : status === "error"
              ? "Couldn't reach Silo. Try again in a moment."
              : empty}
        </p>
      )}
    </div>
  );
}
const noop = () => {};

type ColumnProps = {
  level: Level;
  libraryId: string;
  sort: string;
  genre: string;
  genres: string[];
  all: Paged;
  selected: number;
  role: "active" | "preview";
  onSelect: (i: number) => void;
  onOpen: (
    level: Level,
    i: number,
    pick: { title?: CatalogItem; card?: CollectionCard; value?: string },
  ) => void;
};

function TitlesColumn(props: ColumnProps & { level: Extract<Level, { kind: "titles" }> }) {
  const { level, libraryId, sort, genre, role } = props;
  const own = usePaged(libraryId, level.source, sort, genre, role === "active");
  const data = "all" in level.source ? props.all : own;
  const shown = role === "active" ? data.items[props.selected] : undefined;
  return (
    <>
      <Column
        label={level.label}
        items={data.items.map(fromTitle)}
        selected={props.selected}
        role={role}
        status={data.status}
        onSelect={props.onSelect}
        onOpen={(i) => props.onOpen(level, i, { title: data.items[i] })}
        onNearEnd={data.more}
      />
      {shown && <TitleDetails item={shown} />}
    </>
  );
}

const runtimeText = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

/** The highlighted title's details, in the space right of the list. */
function TitleDetails({ item }: { item: CatalogItem }) {
  const episode =
    item.series_title && item.episode_number !== undefined
      ? `${item.series_title} · S${item.season_number ?? 0} E${item.episode_number}`
      : item.series_title;
  const facts = [
    item.year ? String(item.year) : "",
    item.runtime ? runtimeText(item.runtime) : "",
    item.content_rating ?? "",
    item.rating_imdb ? `IMDb ${item.rating_imdb.toFixed(1)}` : "",
  ].filter(Boolean);
  return (
    <section className="xmb-details" aria-label="Details" key={item.content_id}>
      {item.backdrop_url && <img className="xmb-details-art" src={item.backdrop_url} alt="" />}
      <h2 className="xmb-details-title">{item.title}</h2>
      {episode && <p className="xmb-details-series">{episode}</p>}
      {facts.length > 0 && <p className="xmb-details-facts">{facts.join(" · ")}</p>}
      {item.genres && item.genres.length > 0 && (
        <p className="xmb-details-genres">{item.genres.join(", ")}</p>
      )}
      {item.overview && <p className="xmb-details-overview">{item.overview}</p>}
    </section>
  );
}

function CollectionsColumn(
  props: ColumnProps & { level: Extract<Level, { kind: "collections" }> },
) {
  const state = useAsync(() => libraryCollections(props.libraryId), [props.libraryId]);
  const cards = state.data ?? [];
  return (
    <Column
      label={props.level.label}
      items={cards.map(fromCard)}
      selected={props.selected}
      role={props.role}
      status={state.error ? "error" : state.data ? "done" : "loading"}
      empty="No collections"
      onSelect={props.onSelect}
      onOpen={(i) => props.onOpen(props.level, i, { card: cards[i] })}
    />
  );
}

function LevelColumn(props: ColumnProps) {
  const { level } = props;
  if (level.kind === "titles") return <TitlesColumn {...props} level={level} />;
  if (level.kind === "collections") return <CollectionsColumn {...props} level={level} />;
  const options: [string, string][] =
    level.kind === "cards"
      ? level.cards.map((c) => [c.id, c.title])
      : level.kind === "sort"
        ? SORTS
        : [["", "All genres"], ...props.genres.map((g): [string, string] => [g, g])];
  const current = level.kind === "sort" ? props.sort : props.genre;
  const items: MenuItem[] =
    level.kind === "cards"
      ? level.cards.map(fromCard)
      : options.map(([value, name]) => ({
          key: value || "all",
          title: name,
          checked: value === current,
        }));
  return (
    <Column
      label={level.label}
      items={items}
      selected={props.selected}
      role={props.role}
      onSelect={props.onSelect}
      onOpen={(i) =>
        props.onOpen(
          level,
          i,
          level.kind === "cards" ? { card: level.cards[i] } : { value: options[i][0] },
        )
      }
    />
  );
}

/**
 * A library as the PS3's XMB lays out a folder: a column of its rows (Silo's own rows, then
 * Collections, All titles, Sort and Genre). Moving down previews the row's titles beside it;
 * opening one slides the menu left and moves into that list. Back steps out a level.
 */
export function LibraryMenu({ id, name, active }: { id: string; name: string; active: boolean }) {
  const sections = useAsync(() => librarySections(id).catch(() => []), [id]);
  const collections = useAsync(() => libraryCollections(id).catch(() => []), [id]);
  const genres = useAsync(() => libraryGenres(id).catch(() => []), [id]);
  const [sort, setSort] = useState("title");
  const [genre, setGenre] = useState("");
  const all = usePaged(id, ALL, sort, genre, true);
  const [sel0, setSel0] = useState(0);
  const [stack, setStack] = useState<(Level & { sel: number })[]>([]);
  const { edge } = useShell();

  const hasCollections = !(collections.data && collections.data.length === 0);
  const entries: Level[] = [
    ...(hasCollections
      ? [{ kind: "collections" as const, key: "collections", label: "Collections" }]
      : []),
    ...(sections.data ?? []).flatMap((s): Level[] =>
      // Silo's own Collections row is a subset of the full Collections entry above.
      hasCollections && s.collections?.length && s.title.toLowerCase() === "collections"
        ? []
        : s.collections?.length
          ? [{ kind: "cards", key: `s-${s.id}`, label: s.title, cards: s.collections }]
          : s.items?.length
            ? [{ kind: "titles", key: `s-${s.id}`, label: s.title, source: { section: s } }]
            : [],
    ),
    { kind: "titles", key: "all", label: "All titles", source: ALL },
    { kind: "sort", key: "sort", label: "Sort" },
    ...((genres.data?.length ?? 0) > 0
      ? [{ kind: "genre" as const, key: "genre", label: "Genre" }]
      : []),
  ];
  const entryItems: MenuItem[] = entries.map((e) => ({
    key: e.key,
    title: e.label,
    folder: true,
    line:
      e.kind === "sort" ? sortName(sort) : e.kind === "genre" ? genre || "All genres" : undefined,
  }));
  const at = Math.min(sel0, entries.length - 1);

  const push = (level: Level) => setStack((cur) => [...cur, { ...level, sel: 0 }]);
  const pop = () => setStack((cur) => cur.slice(0, -1));
  const open = (
    level: Level,
    _i: number,
    pick: { title?: CatalogItem; card?: CollectionCard; value?: string },
  ) => {
    if (pick.title) return location.assign(itemUrl(pick.title));
    if (pick.card)
      return push({
        kind: "titles",
        key: `k-${pick.card.id}`,
        label: pick.card.title,
        source: { collection: pick.card.id },
      });
    if (level.kind === "sort" && pick.value !== undefined) return (setSort(pick.value), pop());
    if (level.kind === "genre" && pick.value !== undefined) return (setGenre(pick.value), pop());
  };
  useInput((action) => {
    if (action === "back" || (action === "left" && stack.length > 0)) return pop();
    if (stack.length === 0 && (action === "left" || action === "right"))
      edge(action === "left" ? "prev" : "next");
  }, active);

  const empty =
    sections.data?.length === 0 &&
    collections.data?.length === 0 &&
    all.status === "done" &&
    all.items.length === 0;
  if (empty) return <p className="xmb-note xmb-menu-note">This library is empty</p>;

  const depth = stack.length;
  const shared = { libraryId: id, sort, genre, genres: genres.data ?? [], all };
  return (
    <div className="xmb-menu">
      <div className="xmb-cols">
        {depth === 0 ? (
          <Column
            label={name}
            items={entryItems}
            selected={at}
            role={active ? "active" : "preview"}
            onSelect={setSel0}
            onOpen={(i) => (setSel0(i), setStack([{ ...entries[i], sel: 0 }]))}
          />
        ) : (
          // Each opened level folds to what was opened from it, as the PS3 leaves an icon
          // with a ◂ beside the list; it is also the way back to that level.
          [name, ...stack.slice(0, -1).map((l) => l.label)].map((from, d) => (
            <button
              key={`crumb-${d}`}
              type="button"
              className="xmb-crumb"
              aria-label={`Back to ${from}`}
              onClick={() => setStack((cur) => cur.slice(0, d))}
            >
              <span aria-hidden>◂</span>
              <span className="xmb-crumb-text">{stack[d].label}</span>
            </button>
          ))
        )}
        {stack.slice(-1).map((level) => (
          <LevelColumn
            key={level.key}
            {...shared}
            level={level}
            selected={level.sel}
            role={active ? "active" : "preview"}
            onSelect={(i) =>
              setStack((cur) => cur.map((l, j) => (j === cur.length - 1 ? { ...l, sel: i } : l)))
            }
            onOpen={open}
          />
        ))}
        {depth === 0 && entries[at] && (
          <LevelColumn
            key={`preview-${entries[at].key}`}
            {...shared}
            level={entries[at]}
            selected={-1}
            role="preview"
            onSelect={() => {}}
            onOpen={(level, i, pick) => {
              setStack([{ ...entries[at], sel: i }]);
              open(level, i, pick);
            }}
          />
        )}
      </div>
    </div>
  );
}
const ALL: Source = { all: true };
