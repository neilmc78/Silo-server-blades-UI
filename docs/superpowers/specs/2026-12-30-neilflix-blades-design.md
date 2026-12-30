# NeilFlix Blades: design

## Intent

A second look for NeilFlix in the browser, styled on the fan-made "blades" launcher in the
reference video (itself a modern take on the 2005 Xbox 360 dashboard). It's for fun and for the
NeilFlix brand. Each device chooses its own look with a toggle, and Silo's code is never touched.

## Goals

- Match the video's look: curved blades down both sides that slide in as you move between them,
  frosted-glass panels, large poster tiles with a pink border on the selected one, a status pill
  at the top (search, clock), controller hints along the bottom, and a tab bar with LB/RB.
- The video's transparency options: the background is the selected title's art (blurred),
  moving colour blobs, or plain. Glass strength and the blob colour set can be changed.
- A per-device toggle in both directions: from NeilFlix into Blades, and from Blades back.
- Arrow keys, a gamepad (A opens, B goes back, LB/RB switch tabs) and the mouse all work.

## Non-goals

- No player of its own: Play opens Silo's own `/watch/<id>`, and leaving the player returns to
  Blades.
- No admin or server settings screens. Those stay in NeilFlix, one toggle away.
- Nothing for the Apple, Android or Roku apps. They keep talking to Silo directly.
- No changes to Silo or to the fork's branches.

## Anti-goals (failure even if it works)

- Normal NeilFlix, streaming or Live TV breaking or slowing down through the proxy.
- Signing anyone out, or mixing up profiles, because two apps share one login.
- Microsoft's logos, fonts or sounds. Use the layout and style, not their marks.

## Approaches considered

1. **nginx installed in the LXC (chosen).** It lives next to SiloScope, survives Silo
   rebuilds, uses the same IP, and has its own port. The user picked it.
2. A Docker sidecar sharing Silo's network: same result, plus one more container to run. The
   user saw no reason for the extra container.
3. A feature branch in the fork, served by Silo at `/blades`: no proxy, but it's Silo code
   and needs rebasing with the daily build. Rejected: the user wants Silo untouched.
4. Hosting it on the Scryer box's nginx: a different address can't share Silo's login.
   Dropped.

## How it fits together

```
browser ──► nginx in the LXC (new port, e.g. 8091)
              ├─ /blades/*            static Blades app (/opt/neilflix-blades)
              ├─ /  with cookie       302 to /blades/ when neilflix_ui=blades
              └─ everything else      proxied to Silo at 127.0.0.1:8090
                                       (websocket upgrades, no buffering of media)
```

- **Toggle:**
  - Opening `/blades/` sets the cookie `neilflix_ui=blades`. With it, nginx sends a request
    for `/` to `/blades/`.
  - The settings blade's "Back to NeilFlix" clears the cookie and goes to `/`.
  - nginx adds a small "Blades" button to Silo's page with `sub_filter`, one `<script>` tag
    in `index.html`. That needs `Accept-Encoding` cleared on the request to Silo for HTML only.
  - Deep links like `/watch/<id>` always go to Silo.
- **Login:** the same address means Blades can read the tokens Silo's web app keeps in
  `localStorage`, and call `/api/v2` as the signed-in profile.
  - With no login, Blades sends the browser to Silo's `/login`, and Silo comes back to
    `/` and then on to Blades.
  - Blades must not rotate the refresh token in its own way. It either uses Silo's storage
    keys and refresh flow exactly, or bounces through Silo to renew. Two apps rotating
    separately would sign people out.
- **Silo API:** `/api/v2` only (Home sections, libraries and items, search, requests, profiles,
  playback sessions), as documented in `docs/*-api.md` of the Silo repo.

## Blades and what they show

| Blade | Content |
|-------|---------|
| What's new | The profile's Silo Home sections, as poster rows |
| Libraries | "Recent" row and library tiles (the video's top screen). Opening one gives the full poster grid with a tab per library (LB/RB) |
| Store | Requests (Scryer and Lidarr): search, ask for a title, see request status |
| Friends | The household's profiles, and who is watching what now where the API allows it for this profile |
| Settings | Background (art / blobs / plain), glass strength, blob colour set, Back to NeilFlix |

The settings are kept per device in `localStorage`.

## Delivery

- Its own repo, `neilflix-blades`. Each push to main builds the app and publishes a release zip.
- An install script for the LXC installs nginx when it's missing, puts the latest release in
  `/opt/neilflix-blades`, writes the nginx site with the chosen port and Silo's address, and
  reloads nginx. Running it again updates Blades.
- Switching it off entirely: `systemctl stop nginx`. Silo is unaffected.

## Left to the builder

- Framework and build: Vite, TypeScript and React match the Silo web app; the builder decides.
- The exact animation curves, blade widths and blob shapes, matched to the video by eye.
- Default port (8091 proposed), and which Silo endpoints back each blade.
