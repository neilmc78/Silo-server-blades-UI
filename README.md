# NeilFlix Blades

A blades-style look for Silo in the browser: curved glass blades, poster rows, colour blobs
and controller navigation. It sits in front of Silo through nginx and never changes Silo itself.
Each device chooses its own look.

## Install or update

On the machine that runs Silo (the LXC), as root:

```bash
curl -fsSL https://raw.githubusercontent.com/neilmc78/silo-server-blades-ui/main/deploy/install.sh | bash -s -- --port 8093 --silo 127.0.0.1:8090
```

It installs nginx if needed, puts the latest release in `/opt/neilflix-blades`, and serves Silo
with Blades on port 8093. Run it again to update.

To install a zip you already have (say, one from a build that isn't a release yet), download
`install.sh` and pass it the zip:

```bash
bash install.sh --zip ./neilflix-blades.zip --port 8093 --silo 127.0.0.1:8090
```

Open `http://<silo-address>:8093`. The Apple, Android and Roku apps keep using Silo's own port.

## Switching looks

In Silo, the choices sit inside the **Build** card at the foot of the admin sidebar, so only
admins find them. Inside Blades and XMB there's a button at the bottom left. Tap it and choose **NeilFlix**, **Blades** or
**XMB**.

The choice is a cookie, so it is per device and per browser.

## Turning it off

```bash
systemctl stop nginx
```

Silo keeps running on its own port; nothing in Silo changed.

## Using it

Tap or click a blade's strip to open it. Scroll and swipe as usual.

- **What's new**: your Home rows.
- **Libraries**: every title in a library, with a tab per library.
- **Discover**: Silo's Requests Discover rows, plus a search for anything not in your libraries. Tap a title to see it and request it.
- **Profiles**: this account's profiles and what each is watching; tap one to switch.
- **Settings**: background, glass and colours for this device.

The search icon at the top searches your libraries. A keyboard works too: arrows move, Enter opens,
Escape goes back.

## Development

```bash
npm install
VITE_SILO=http://<silo-address>:8090 npm run dev   # then copy refresh_token and profile_id from
                                                   # Silo's localStorage into the dev page's
npm test
bash deploy/test-nginx.sh                          # needs nginx and envsubst
npm run build && node scripts/screens.mjs screens  # screenshots against a stand-in for Silo
```
