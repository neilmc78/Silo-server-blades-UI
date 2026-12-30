# NeilFlix Blades

A blades-style look for Silo in the browser: curved glass blades, poster rows, colour blobs
and controller navigation. It sits in front of Silo through nginx and never changes Silo itself.
Each device chooses its own look.

## Install or update

On the machine that runs Silo (the LXC), as root:

```bash
curl -fsSL https://raw.githubusercontent.com/neilmc78/silo-server-blades-ui/main/deploy/install.sh | bash -s -- --port 8091 --silo 127.0.0.1:8090
```

It installs nginx if needed, puts the latest release in `/opt/neilflix-blades`, and serves Silo
with Blades on port 8091. Run it again to update.

To install a zip you already have (say, one from a build that isn't a release yet), download
`install.sh` and pass it the zip:

```bash
bash install.sh --zip ./neilflix-blades.zip --port 8091 --silo 127.0.0.1:8090
```

Open `http://<silo-address>:8091`. The Apple, Android and Roku apps keep using Silo's own port.

## Switching looks

- In NeilFlix: the small **Blades** pill, bottom left.
- In Blades: **Settings → Back to NeilFlix**.

The choice is a cookie, so it is per device and per browser.

## Turning it off

```bash
systemctl stop nginx
```

Silo keeps running on its own port; nothing in Silo changed.

## Controls

| Action | Keyboard | Gamepad |
|--------|----------|---------|
| Move | Arrow keys | D-pad or left stick |
| Open | Enter | A |
| Back | Escape | B |
| Play now | P | X |
| Previous / next tab | Q / E | LB / RB |

Moving past the edge of a blade opens the next one. Clicking a blade's strip opens it too.

## Development

```bash
npm install
VITE_SILO=http://<silo-address>:8090 npm run dev   # then copy refresh_token and profile_id from
                                                   # Silo's localStorage into the dev page's
npm test
bash deploy/test-nginx.sh                          # needs nginx and envsubst
npm run build && node scripts/screens.mjs screens  # screenshots against a stand-in for Silo
```
