import { useCallback, useEffect, useRef, useState } from "react";

import { household } from "../blades/Profiles";
import { TitleSheet } from "../blades/TitleSheet";
import { useGridFocus } from "../shell/useGridFocus";
import { ApiError } from "../silo/api";
import {
  type CatalogItem,
  type CollectionCard,
  homeSections,
  itemUrl,
  libraryItems,
  librarySectionItems,
  librarySections,
  searchLibraries,
} from "../silo/catalog";
import {
  discoverRows,
  type RequestResult,
  requestStatus,
  resultKey,
  searchRequests,
  tmdbImage,
} from "../silo/requests";
import { type Async, useAsync } from "../silo/useAsync";
import { ItemList, type XmbItem } from "./ItemList";
import { RowStack, type XmbRow } from "./RowStack";
import { COLOUR_NAMES, COLOURS, useXmbSettings } from "./settings";

const statusOf = (state: Async<unknown>) =>
  state.error ? "error" : state.loading && state.data === undefined ? "loading" : "done";

const fromCatalog = (item: CatalogItem, heading?: string): XmbItem => ({
  key: item.content_id,
  title: item.title,
  line: item.year ? String(item.year) : undefined,
  poster: item.poster_url,
  heading,
  open: () => location.assign(itemUrl(item)),
});

export function NewList({ active }: { active: boolean }) {
  const state = useAsync(homeSections, []);
  const rows: XmbRow[] = (state.data ?? [])
    .filter((section) => section.items?.length)
    .map((section) => ({
      key: section.id,
      title: section.title,
      items: (section.items ?? []).map((item) => fromCatalog(item)),
    }));
  return <RowStack rows={rows} active={active} status={statusOf(state)} empty="Nothing here yet" />;
}

const fromCollection = (card: CollectionCard): XmbItem => ({
  key: `collection-${card.id}`,
  title: card.title,
  line: card.item_count ? `${card.item_count} titles` : undefined,
  poster: card.poster_url,
  open: () => location.assign(`/collections/${encodeURIComponent(card.id)}`),
});

/** Silo's rows for the library, then every title A–Z. */
export function LibraryList({ id, active }: { id: string; active: boolean }) {
  const sections = useAsync(() => librarySections(id).catch(() => []), [id]);
  const [filled, setFilled] = useState<Record<string, CatalogItem[]>>({});
  const filling = useRef(new Set<string>());
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [next, setNext] = useState<string | undefined>();
  const [status, setStatus] = useState<"loading" | "error" | "done">("loading");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let live = true;
    libraryItems(id).then(
      (page) =>
        live && (setItems(page.items), setNext(page.next), setStatus("done"), setBusy(false)),
      () => live && (setStatus("error"), setBusy(false)),
    );
    return () => {
      live = false;
    };
  }, [id]);

  const more = useCallback(() => {
    if (!next || busy) return;
    setBusy(true);
    libraryItems(id, next).then(
      (page) => (setItems((cur) => [...cur, ...page.items]), setNext(page.next), setBusy(false)),
      () => setBusy(false),
    );
  }, [id, next, busy]);

  const fill = useCallback(
    (sectionId: string) => {
      if (filling.current.has(sectionId)) return;
      filling.current.add(sectionId);
      librarySectionItems(id, sectionId).then(
        (all) => setFilled((cur) => ({ ...cur, [sectionId]: all })),
        () => {},
      );
    },
    [id],
  );

  const rows: XmbRow[] = (sections.data ?? []).flatMap((section) => {
    const cards = section.collections ?? [];
    const titles = filled[section.id] ?? section.items ?? [];
    const rowItems = cards.length
      ? cards.map(fromCollection)
      : titles.map((item) => fromCatalog(item));
    if (rowItems.length === 0) return [];
    const more = section.has_more && !filled[section.id] && !cards.length;
    return [
      {
        key: section.id,
        title: section.title,
        items: rowItems,
        onEnd: more ? () => fill(section.id) : undefined,
      },
    ];
  });
  if (items.length)
    rows.push({
      key: "all",
      title: "All titles A–Z",
      items: items.map((item) => fromCatalog(item)),
      onEnd: next ? more : undefined,
    });

  const loading = status === "loading" || (sections.loading && sections.data === undefined);
  return (
    <RowStack
      rows={rows}
      active={active}
      status={loading ? "loading" : status}
      empty="This library is empty"
    />
  );
}

export function ProfilesList({ active }: { active: boolean }) {
  const state = useAsync(household, []);
  const { profiles, playing } = state.data ?? { profiles: [], playing: [] };
  const items: XmbItem[] = profiles.map((profile) => {
    const now = playing.find((p) => p.profile_id === profile.id);
    const title = now && [now.series_title, now.media_title].filter(Boolean).join(" · ");
    return {
      key: profile.id,
      title: profile.name,
      line: now ? `${now.is_paused ? "Paused" : "Watching"}: ${title}` : "Not watching",
      poster: profile.avatar_url,
      initial: profile.avatar_url ? undefined : profile.name.charAt(0),
      open: () => location.assign("/profiles"),
    };
  });
  return (
    <ItemList items={items} active={active} status={statusOf(state)} empty="No profiles yet" />
  );
}

export function DiscoverList({ active }: { active: boolean }) {
  const discover = useAsync(discoverRows, []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RequestResult[] | null>(null);
  const [searching, setSearching] = useState<"idle" | "loading" | "error">("idle");
  const [requested, setRequested] = useState<Set<string>>(new Set());
  const [sheet, setSheet] = useState<RequestResult | null>(null);

  const search = async () => {
    const q = query.trim();
    if (!q) return setResults(null);
    setSearching("loading");
    try {
      setResults(await searchRequests(q));
      setSearching("idle");
    } catch {
      setSearching("error");
    }
  };

  const toItem = (r: RequestResult): XmbItem => ({
    key: resultKey(r),
    title: r.title,
    line: [r.year, requestStatus(r, requested.has(resultKey(r))).label].filter(Boolean).join(" · "),
    poster: tmdbImage(r.poster_path, "w342"),
    open: () => setSheet(r),
  });
  const rows: XmbRow[] = results
    ? results.length
      ? [{ key: "results", title: `Results for “${query.trim()}”`, items: results.map(toItem) }]
      : []
    : (discover.data ?? []).map((row) => ({
        key: row.key,
        title: row.title,
        items: row.results.map(toItem),
      }));

  if (discover.error instanceof ApiError && discover.error.status === 403)
    return <p className="xmb-note">Requests aren't enabled for this profile</p>;
  const status = results
    ? searching === "error"
      ? "error"
      : searching === "loading"
        ? "loading"
        : "done"
    : statusOf(discover);
  return (
    <>
      <RowStack
        rows={rows}
        active={active && sheet === null}
        status={status}
        empty={results ? `Nothing matches “${query.trim()}”` : "Nothing to discover right now"}
        header={
          <form
            className="xmb-search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
              void search();
            }}
          >
            <input
              type="search"
              placeholder="Search for a film or series"
              aria-label="Search for a film or series"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!e.target.value) setResults(null);
              }}
            />
          </form>
        }
      />
      {sheet && (
        <TitleSheet
          result={sheet}
          requested={requested.has(resultKey(sheet))}
          onRequested={() => setRequested((cur) => new Set(cur).add(resultKey(sheet)))}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}

export function SearchList({ active }: { active: boolean }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "done">("idle");

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setItems([]);
      setStatus("idle");
      return;
    }
    let live = true;
    setStatus("loading");
    const timer = setTimeout(() => {
      searchLibraries(q).then(
        (found) => live && (setItems(found), setStatus("done")),
        () => live && setStatus("error"),
      );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <ItemList
      items={items.map((item) => fromCatalog(item))}
      active={active}
      status={status === "idle" ? "done" : status}
      empty={
        status === "idle" ? "Type to search your libraries" : `Nothing matches “${query.trim()}”`
      }
      header={
        <div className="xmb-search">
          <input
            type="search"
            placeholder="Search your libraries"
            aria-label="Search your libraries"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      }
    />
  );
}

const step = <T,>(list: T[], value: T, by: number) =>
  list[(list.indexOf(value) + by + list.length) % list.length];

export function SettingsList({ active }: { active: boolean }) {
  const [settings, change] = useXmbSettings();
  const rows = [
    {
      key: "colour",
      title: "Wave colour",
      value: COLOUR_NAMES[settings.colour],
      move: (by: number) => change({ colour: step(COLOURS, settings.colour, by) }),
    },
    {
      key: "motion",
      title: "Wave motion",
      value: settings.motion ? "On" : "Off",
      move: () => change({ motion: !settings.motion }),
    },
  ];
  const { at, setAt } = useGridFocus(
    rows.map(() => 1),
    { enabled: active, onSelect: ({ row }) => rows[row].move(1) },
  );
  return (
    <div className="xmb-list">
      {rows.map((row, i) => (
        <div
          key={row.key}
          className={`xmb-setting${active && at.row === i ? " xmb-setting-on" : ""}`}
        >
          <button type="button" className="xmb-item" onClick={() => setAt({ row: i, col: 0 })}>
            <span className="xmb-item-text">
              <span className="xmb-title">{row.title}</span>
              <span className="xmb-line">{row.value}</span>
            </span>
          </button>
          <button
            type="button"
            className="step-button"
            aria-label={`Previous ${row.title.toLowerCase()}`}
            onClick={() => (setAt({ row: i, col: 0 }), row.move(-1))}
          >
            ‹
          </button>
          <button
            type="button"
            className="step-button"
            aria-label={`Next ${row.title.toLowerCase()}`}
            onClick={() => (setAt({ row: i, col: 0 }), row.move(1))}
          >
            ›
          </button>
        </div>
      ))}
      <p className="xmb-note">Background and motion apply to this device only.</p>
    </div>
  );
}
