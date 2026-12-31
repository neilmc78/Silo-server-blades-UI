import { apiGet } from "./api";

export type CatalogItem = {
  content_id: string;
  play_content_id?: string;
  title: string;
  type?: string;
  year?: number;
  poster_url?: string;
  backdrop_url?: string;
  logo_url?: string;
  overview?: string;
  genres?: string[] | null;
  /** Minutes. */
  runtime?: number;
  content_rating?: string;
  rating_imdb?: number | null;
  series_title?: string;
  season_number?: number;
  episode_number?: number;
};
export type HomeSection = { id: string; title: string; items?: CatalogItem[] | null };
export type UserLibrary = { id: string; name: string; type: string; poster_url?: string };
type Page = { has_more?: boolean; next_cursor?: string };

const IMAGES = { poster_width: 300, backdrop_width: 1280 };

export async function homeSections(): Promise<HomeSection[]> {
  const res = await apiGet<{ sections?: HomeSection[] | null }>("/api/v2/home/sections", {
    item_limit: 20,
    ...IMAGES,
  });
  return res.sections ?? [];
}

export async function userLibraries(): Promise<UserLibrary[]> {
  const res = await apiGet<{ items?: UserLibrary[] | null }>("/api/v2/user/libraries");
  return res.items ?? [];
}

export async function recentlyAdded(): Promise<CatalogItem[]> {
  const res = await apiGet<{ items?: CatalogItem[] | null }>(
    "/api/v2/recommendations/recently-added",
    { limit: 12, ...IMAGES },
  );
  return res.items ?? [];
}

/** sort "" keeps the source's own order (a collection's curated order). */
export type LibraryView = { sort?: string; genre?: string; collection?: string };

export async function libraryItems(
  libraryId: string,
  cursor?: string,
  view: LibraryView = {},
): Promise<{ items: CatalogItem[]; next?: string }> {
  const res = await apiGet<{ items?: CatalogItem[] | null; page?: Page }>("/api/v2/catalog", {
    library_id: libraryId,
    limit: 60,
    sort: view.sort === "" ? undefined : (view.sort ?? "title"),
    genre: view.genre || undefined,
    // Silo reads collection_id only when the source is named.
    source: view.collection ? "library_collection" : undefined,
    collection_id: view.collection,
    cursor,
    ...IMAGES,
  });
  return { items: res.items ?? [], next: res.page?.has_more ? res.page.next_cursor : undefined };
}

export type CollectionCard = {
  id: string;
  title: string;
  item_count?: number;
  poster_url?: string;
};
export type LibrarySection = {
  id: string;
  title: string;
  has_more?: boolean;
  items?: CatalogItem[] | null;
  collections?: CollectionCard[] | null;
};

/** A library's rows as Silo's own library page lays them out. */
export async function librarySections(libraryId: string): Promise<LibrarySection[]> {
  const res = await apiGet<{ sections?: LibrarySection[] | null }>(
    `/api/v2/library/${encodeURIComponent(libraryId)}/sections`,
    { item_limit: 20, ...IMAGES },
  );
  return res.sections ?? [];
}

/** Every title in one of a library's rows. */
export async function librarySectionItems(
  libraryId: string,
  sectionId: string,
): Promise<CatalogItem[]> {
  const res = await apiGet<LibrarySection>(
    `/api/v2/library/${encodeURIComponent(libraryId)}/sections/${encodeURIComponent(sectionId)}/items`,
    IMAGES,
  );
  return res.items ?? [];
}

/** The genres a library's titles have, for its filter. */
export async function libraryGenres(libraryId: string): Promise<string[]> {
  return (
    (
      await apiGet<{ genres?: string[] | null }>("/api/v2/catalog/filters", {
        library_id: libraryId,
      })
    ).genres ?? []
  );
}

/** A library's collections, grouped ones included. */
export async function libraryCollections(libraryId: string): Promise<CollectionCard[]> {
  const res = await apiGet<{
    collections?: CollectionCard[] | null;
    groups?: { collections?: CollectionCard[] | null }[] | null;
  }>(`/api/v2/library/${encodeURIComponent(libraryId)}/collections`);
  const all = [
    ...(res.collections ?? []),
    ...(res.groups ?? []).flatMap((g) => g.collections ?? []),
  ];
  return all.filter((c, i) => all.findIndex((d) => d.id === c.id) === i);
}

/** Titles in every library this profile can see, matching the words. */
export async function searchLibraries(q: string): Promise<CatalogItem[]> {
  const res = await apiGet<{ items?: CatalogItem[] | null }>("/api/v2/catalog", {
    q,
    limit: 60,
    ...IMAGES,
  });
  return res.items ?? [];
}

/** Silo's own pages: the title's page, and its player. */
export const itemUrl = (item: CatalogItem) => `/item/${item.content_id}`;
export const playUrl = (item: CatalogItem) => `/watch/${item.play_content_id || item.content_id}`;
