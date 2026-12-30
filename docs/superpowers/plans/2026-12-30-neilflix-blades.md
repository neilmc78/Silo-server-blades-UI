# NeilFlix Blades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A blades-style browser UI for Silo, served by nginx in the LXC next to Silo, with a per-device toggle.

**Architecture:** A static Vite + React app under `/blades/`. nginx proxies everything else to Silo and redirects `/` to `/blades/` when the `neilflix_ui=blades` cookie is set. The app reuses Silo's login in `localStorage`, calls `/api/v2`, and hands playback to Silo's `/watch/<id>`.

**Tech Stack:** Vite, React 18, TypeScript, Vitest + Testing Library (jsdom), Playwright (screenshots), nginx, bash.

**Spec:** `docs/superpowers/specs/2026-12-30-neilflix-blades-design.md`

## Global Constraints

- Silo's code and the fork's branches are never changed.
- Cookie: `neilflix_ui=blades`, path `/`, one year, `SameSite=Lax`.
- App base path `/blades/`. Install folder `/opt/neilflix-blades`. Default nginx port `8091`, Silo upstream `127.0.0.1:8090`.
- API: `/api/v2` only. Every request sends `Authorization: Bearer <access>`, plus `X-Profile-Id` and `X-Profile-Token` when a profile is chosen.
- Silo's storage, read exactly:
  - `localStorage.refresh_token`;
  - the profile from `sessionStorage["silo-tab-profile:profile_id"|"silo-tab-profile:profile_token"]` when `sessionStorage["silo-tab-profile:epoch"] === localStorage["silo-profile-epoch"]`, otherwise from `localStorage.profile_id` and `localStorage.profile_token`.
- Refresh: `POST /api/v2/auth/refresh {refresh_token}` gives `{access_token, refresh_token}`. Keep the access token in memory only. Write the new refresh token back only if `localStorage.refresh_token` still equals the one that was sent (Silo's rule). A 401 means sign-in again.
- Not signed in, or the refresh is refused: `location.assign("/login")`. No profile chosen: `location.assign("/profiles")`.
- No Microsoft logos, fonts or sounds. Use the system UI font stack.
- Settings in `localStorage["neilflix-blades:settings"]`. Defaults: background `art`, glass `0.55`, blobs `ember`.

## Review Focus

1. **A refresh token rotated by Silo in another tab mid-refresh:** Blades must not overwrite it. Test in Task 1.
2. **A Silo page load or media request through nginx must not be altered:** only Silo's `index.html` gets the button script, and range and websocket requests pass through. Test in Task 2 with curl against a stub upstream.
3. **An empty library, empty Home, or no requests permission:** blades show an empty state, not a blank screen or crash. Tests in Tasks 4 and 5.
4. **A gamepad or arrow key at the edge of a row or grid:** focus stops or moves to the next blade, never into nothing. Test in Task 3.
5. **A poster with no `poster_url`:** shows a title tile, not a broken image. Test in Task 4.

---

### Task 1: Scaffold and Silo session

**Files:**
- Create: `package.json`, `vite.config.ts` (`base: "/blades/"`), `tsconfig.json`, `index.html`, `src/main.tsx`, `.gitignore`, `.prettierrc`
- Create: `src/silo/session.ts`, `src/silo/api.ts`
- Test: `src/silo/session.test.ts`, `src/silo/api.test.ts`

**Interfaces:**
- Produces:
  - `readProfile(): {id: string, token: string | null} | null`
  - `getAccessToken(): Promise<string>`: single-flight refresh. Throws `SignInRequired` after redirecting to `/login`.
  - `apiGet<T>(path: string, query?: Record<string, string | number | boolean | undefined>): Promise<T>`: retries once after a refresh on 401.
  - `apiPost<T>(path: string, body: unknown): Promise<T>`.

- [ ] Step 1: write the tests:
  - `readProfile` prefers the tab's own choice only when the epochs match;
  - `getAccessToken` refreshes once for concurrent callers;
  - a refresh writes the new refresh token back, unless `localStorage.refresh_token` changed meanwhile (stays as the other tab's value);
  - a 401 from refresh calls `location.assign("/login")`;
  - `apiGet` sends the bearer and profile headers, and retries once on 401.
- [ ] Step 2: `npx vitest run src/silo`: FAIL (modules missing).
- [ ] Step 3: implement both modules.
- [ ] Step 4: `npx vitest run src/silo`: PASS. `npx tsc --noEmit` passes.
- [ ] Step 5: commit.

### Task 2: nginx site, install script and toggle

**Files:**
- Create: `deploy/nginx-blades.conf.template` (placeholders `${BLADES_PORT}`, `${SILO_UPSTREAM}`, `${BLADES_ROOT}`), `deploy/install.sh`, `deploy/toggle.js`
- Test: `deploy/test-nginx.sh`

**Interfaces:**
- Produces:
  - `/blades/` serves `${BLADES_ROOT}/index.html` (SPA fallback) and assets with long cache;
  - `/blades/toggle.js` serves `deploy/toggle.js`;
  - `GET /` with the cookie gives a 302 to `/blades/`;
  - all else proxies to Silo with `proxy_http_version 1.1`, `Upgrade`/`Connection` from a `map`, `proxy_buffering off`, `proxy_request_buffering off`, `proxy_read_timeout 1h`, and `Host`/`X-Forwarded-*` set.
  - For responses of type `text/html` only, `sub_filter '</head>' '<script src="/blades/toggle.js" defer></script></head>'` with `sub_filter_once on`. `Accept-Encoding` is cleared only for requests that accept `text/html`.
  - `toggle.js` adds a small fixed "Blades" pill to Silo's page. Clicking it sets the cookie and goes to `/blades/`.
  - `install.sh [--port N] [--silo HOST:PORT]` installs nginx with apt if missing, downloads the latest release zip from `neilmc78/silo-server-blades-ui` to `/opt/neilflix-blades`, writes `/etc/nginx/sites-available/neilflix-blades` with `envsubst` limited to the three variables, enables the site, runs `nginx -t` and reloads. Running it again updates in place.

- [ ] Step 1: write `test-nginx.sh`. It starts a stub upstream (`python3 -m http.server` serving a fixture `index.html` and a binary file), renders the template into a temp prefix, runs `nginx -p`, and asserts with curl:
  - `/` without the cookie: 200, the body contains the toggle script tag;
  - `/` with the cookie: 302 with `Location: /blades/`;
  - `/blades/anything`: the Blades `index.html`;
  - `/media.bin` with `Range: bytes=0-9`: 206 with 10 bytes and the body unchanged;
  - `/api/x` (JSON): no script injected.
- [ ] Step 2: run it: FAIL (no template).
- [ ] Step 3: write the template, `toggle.js` and `install.sh`.
- [ ] Step 4: `bash deploy/test-nginx.sh`: all assertions pass. `bash -n deploy/install.sh` and `shellcheck` are clean.
- [ ] Step 5: commit.

### Task 3: Shell, focus and settings

**Files:**
- Create: `src/shell/Shell.tsx`, `src/shell/blades.ts`, `src/shell/focus.ts`, `src/shell/input.ts`, `src/shell/Background.tsx`, `src/shell/settings.ts`, `src/styles/blades.css`
- Test: `src/shell/focus.test.ts`, `src/shell/settings.test.ts`, `src/shell/Shell.test.tsx`

**Interfaces:**
- Produces:
  - `BLADES = ["new", "libraries", "store", "friends", "settings"] as const`; `type BladeId`.
  - `moveFocus(grid: {rows: number[]}, at: {row: number, col: number}, dir: "up" | "down" | "left" | "right"): {row: number, col: number} | "prev-blade" | "next-blade"`. `rows[i]` is the length of row i. Left at col 0 gives `"prev-blade"`, right at the end gives `"next-blade"`. Up and down clamp the column to the target row's length and stop at the ends.
  - `useInput(handler: (action: "up" | "down" | "left" | "right" | "select" | "back" | "tabPrev" | "tabNext") => void)`: keyboard (arrows, Enter, Escape/Backspace, Q/E) and Gamepad API polling (d-pad and left stick with a 0.5 dead zone, A=0, B=1, LB=4, RB=5), with a 180 ms repeat.
  - `type Settings = {background: "art" | "blobs" | "plain", glass: number, blobs: "ember" | "jade" | "dusk"}`; `loadSettings(): Settings`; `saveSettings(s: Settings): void`. Glass is clamped to 0.2–0.9. Bad JSON gives the defaults.
  - `<Shell>` renders the side blades: what's new and libraries on the left, store, friends and settings on the right, as curved glass strips with vertical labels. The active blade's panel fills the middle. A top status pill shows search and the clock, and the bottom bar shows the hints. `<Background art={url?} />` follows the settings.
- [ ] Step 1: write the tests:
  - every `moveFocus` edge case: an empty row, a ragged grid, the first and last blade;
  - settings defaults, clamping and bad JSON;
  - Shell: pressing ArrowRight at the end of a row opens the next blade.
- [ ] Step 2: `npx vitest run src/shell`: FAIL.
- [ ] Step 3: implement. Visuals match `docs/reference/*.png` (frames from the reference video) by eye:
  - `backdrop-filter: blur(24px)` with the glass as background alpha;
  - the selected tile gets a 3 px `#e8336d` border;
  - blobs are three radial gradients animated with CSS, at 40 s a loop.
- [ ] Step 4: `npx vitest run src/shell`: PASS.
- [ ] Step 5: commit.

### Task 4: What's new and Libraries blades

**Files:**
- Create: `src/blades/WhatsNew.tsx`, `src/blades/Libraries.tsx`, `src/blades/LibraryGrid.tsx`, `src/ui/PosterTile.tsx`, `src/ui/LibraryTile.tsx`, `src/silo/catalog.ts`
- Test: `src/blades/Libraries.test.tsx`, `src/blades/WhatsNew.test.tsx`, `src/ui/PosterTile.test.tsx`

**Interfaces:**
- Consumes: `apiGet` (Task 1), `moveFocus`, `useInput`, `<Shell>` (Task 3).
- Produces, from `catalog.ts`:
  - `homeSections()`: `GET /api/v2/home/sections?item_limit=20&poster_width=300`.
  - `userLibraries()`: `GET /api/v2/user/libraries`.
  - `recentlyAdded()`: `GET /api/v2/recommendations/recently-added?limit=12&poster_width=300`.
  - `libraryItems(libraryId, cursor?)`: `GET /api/v2/catalog?library_id=…&limit=60&poster_width=300&sort=…`, paged by `page.next_cursor`.
  - `playUrl(item) = "/watch/" + (item.play_content_id || item.content_id)`.
- Behaviour:
  - Selecting a poster opens Silo's item page `/item/<content_id>`. Check the real route in Silo's `web/src/App.tsx` and use it. The X button (gamepad 2, keyboard P) plays at once via `playUrl`.
  - The background art follows the focused poster's `backdrop_url`.
  - The Libraries blade shows a "Recent" row plus library tiles. A library tile opens `LibraryGrid`: a 6-wide poster grid with LB/RB tabs across all libraries and infinite paging.
- [ ] Step 1: write the tests:
  - Libraries renders Recent and library tiles from mocked responses, and Enter on a tile shows the grid with tabs;
  - an empty library list shows "No libraries yet";
  - WhatsNew renders one row per section and skips empty sections;
  - PosterTile without `poster_url` renders the title text.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 5: Store, Friends and Settings blades

**Files:**
- Create: `src/blades/Store.tsx`, `src/blades/Friends.tsx`, `src/blades/SettingsBlade.tsx`, `src/silo/requests.ts`
- Test: `src/blades/Store.test.tsx`, `src/blades/Friends.test.tsx`, `src/blades/SettingsBlade.test.tsx`

**Interfaces:**
- Produces:
  - Store: `searchRequests(q)` (`GET /api/v2/requests/search`), `createRequest(result)` (`POST /api/v2/requests` with `media_type`, `tmdb_id`, `title`, `year`, `poster_path`, `backdrop_path`, `overview`), and `myRequests()` (`GET /api/v2/requests/mine`). It shows "My requests" and a search box. A 403 shows "Requests aren't enabled for this profile".
  - Friends: `GET /api/v2/profiles` and `GET /api/v2/profiles/household/sessions`. Profile cards show their avatar and name. A profile watching something shows the title, its poster and paused or playing. A failed sessions call still shows the profiles.
  - Settings: background mode, glass slider, blob set, and "Back to NeilFlix", which expires the cookie and goes to `/`.
- [ ] Step 1: write the tests:
  - search, then request: the POST body has the result's fields;
  - a 403 shows the message;
  - Friends shows "watching" from sessions, and profiles alone when sessions fails;
  - Settings changes persist, and Back to NeilFlix clears the cookie.
- [ ] Step 2: FAIL. Step 3: implement. Step 4: PASS. Step 5: commit.

### Task 6: Release and visual check

**Files:**
- Create: `.github/workflows/release.yml`, `README.md`, `docs/reference/` (3 stills from the video, 1280 px wide), `scripts/screens.mjs`

**Interfaces:**
- `release.yml`: on push to main, runs `npm ci`, `npm test`, `npm run build`, then zips `dist/` and `deploy/` as `neilflix-blades.zip` and publishes a release `v0.1.<run_number>` with the GitHub token.
- `scripts/screens.mjs`: runs the built app against a mocked `/api/v2` (Playwright route) and saves screenshots of each blade at 1920×1080 into the scratchpad, for a by-eye comparison with `docs/reference`.
- README: what it is, the install one-liner, the toggle, and how to turn it off.

- [ ] Step 1: write the workflow and the screens script.
- [ ] Step 2: `npm run build` succeeds, `node scripts/screens.mjs` writes 5 screenshots, and I compare them to the reference stills and fix visible gaps.
- [ ] Step 3: commit, push and open a PR.
