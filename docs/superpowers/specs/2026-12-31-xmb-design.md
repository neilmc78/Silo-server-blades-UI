# XMB look — design

## Intent

A second browser look for Silo, next to Blades, in the style of the PS3's cross-shaped media
bar. It follows the same rules as Blades: Silo itself never changes, nginx serves the look,
and each device picks its own. Phone and desktop first: touch and mouse, with a keyboard as a
bonus.

## Goals

- XMB look: a horizontal row of categories, with the selected category's items listed
  vertically down from it.
- One look switcher on every look: a small button, bottom left, that opens a menu of
  **NeilFlix · Blades · XMB**.
- Reuse Blades' Silo layer (session, catalog, requests, search), title sheet and settings
  storage pattern.

## Non-goals / anti-goals

- No Sony logos, icons, sounds or fonts. The wave and icons are drawn here.
- No change to Silo, nginx's pass-through rules, or the installer's interface.
- Not a console UI: no controller hints.

## Approaches

1. **Same app, look chosen by cookie (picked).** `/blades/` loads one bundle, which reads the
   `neilflix_ui` cookie (`blades` or `xmb`) and renders that look. It shares everything and
   ships as one zip.
2. A separate app under `/xmb/`: duplicates the Silo layer and needs a second nginx location
   and build. Rejected.
3. A separate repo: more of the same duplication. Rejected.

## Decided

- **Cookie:** `neilflix_ui=blades|xmb`, max-age one year. nginx redirects `/` to `/blades/`
  for either value; anything else gets NeilFlix with the switcher injected.
- **Switcher:** a button labelled with the current look's name. It opens a three-choice menu,
  and choosing sets or clears the cookie and loads `/` or `/blades/`. The same behaviour lives
  in `deploy/toggle.js` (NeilFlix pages) and in the app (Blades and XMB). The switcher replaces
  Blades' Settings → Back to NeilFlix.
- **Categories, left to right:** Profiles, Settings, What's New, one per library, Discover,
  Search. It opens on What's New.
- **Items:**
  - Each item has a small poster, a title, and one line under it (year, section name, request
    state or what's playing).
  - What's New lists its Home sections under small headings.
  - A library lists all its titles and loads more as you scroll.
  - Discover has a search at the top, then Silo's Discover rows under headings. A title opens
    Blades' request sheet.
  - Search searches every library as you type.
  - Tapping a title opens it in Silo; a profile opens Silo's profile picker.
- **Settings (XMB):**
  - Wave colour: Blue, Purple, Green, Red, Gold, or By time of day (hue follows the hour).
  - Wave motion: on or off.
  - Stored per device.
  - Reduced-motion devices get a still wave.
- **Input:** tap or click a category; swipe the category row; scroll the item list. Keys:
  left/right move between categories, up/down between items, Enter opens, Escape closes a sheet.

## Left to the builder

The exact wave drawing, icon artwork, spacing and animation timing, as long as phones at
412 px wide and desktops at 1280 px both read cleanly.
