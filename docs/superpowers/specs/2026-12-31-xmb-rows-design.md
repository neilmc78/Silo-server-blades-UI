# XMB rows — design

## Intent

A library in XMB listed every title in one vertical list, thousands long. Show it the way
Silo's own library page does instead: a vertical stack of rows (Trending, New Releases,
Recently Added, collections and so on), each scrolling sideways.

## Decided

- **Library categories** show the rows from `GET /api/v2/library/{id}/sections`
  (`item_limit=20`), in Silo's order.
  - A row of collection cards opens `/collections/{id}`; title rows open `/item/{id}`.
  - A row with `has_more` loads `GET /api/v2/library/{id}/sections/{section_id}/items` once,
    when scrolled to its end.
  - Rows with nothing in them are left out.
- **Last row:** "All titles A–Z", the whole library from `/api/v2/catalog`, paged as it scrolls
  sideways.
- **What's New and Discover** use the same rows. Profiles, Settings and Search stay vertical
  lists.
- **Keys:** up/down between rows, left/right along a row; past either end of a row moves to the
  neighbouring category.
- **Captions:** the row holding focus shows the focused poster's title and year under it.

## Approaches

1. **Silo's library sections endpoint (picked):** the user's own admin layout, and
   collections included.
2. Build rows client-side from catalog sorts (recent, popular): duplicates Silo's work and
   ignores the layout. Rejected.
