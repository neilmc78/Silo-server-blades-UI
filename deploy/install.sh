#!/usr/bin/env bash
# Installs or updates NeilFlix Blades in this machine's nginx.
#   sudo bash install.sh [--port 8091] [--silo 127.0.0.1:8090] [--zip neilflix-blades.zip]
# --zip installs a release zip you already have instead of downloading the latest.
# Run it again to update. Turn Blades off with: systemctl stop nginx
set -euo pipefail

port=8091
silo=127.0.0.1:8090
root=/opt/neilflix-blades
repo=neilmc78/silo-server-blades-ui
zip=
while [[ $# -gt 0 ]]; do
  case $1 in
    --port) port=$2; shift 2 ;;
    --silo) silo=$2; shift 2 ;;
    --zip) zip=$(realpath "$2"); shift 2 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
done
[[ $EUID -eq 0 ]] || { echo "run as root (sudo)" >&2; exit 1; }

if ! command -v nginx >/dev/null || ! command -v envsubst >/dev/null || ! command -v unzip >/dev/null; then
  apt-get update -q
  apt-get install -y -q nginx gettext-base unzip curl
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if [[ -n $zip ]]; then
  [[ -f $zip ]] || { echo "no such zip: $zip" >&2; exit 1; }
  cp "$zip" "$tmp/blades.zip"
else
  url=$(curl -fsSL "https://api.github.com/repos/$repo/releases/latest" \
    | grep -o '"browser_download_url": *"[^"]*neilflix-blades.zip"' | cut -d'"' -f4)
  [[ -n $url ]] || { echo "no release found for $repo; pass --zip to install one you have" >&2; exit 1; }
  curl -fsSL "$url" -o "$tmp/blades.zip"
fi
unzip -q "$tmp/blades.zip" -d "$tmp/unpacked"

mkdir -p "$root"
rm -rf "$root.new"
cp -r "$tmp/unpacked/dist" "$root.new"
cp "$tmp/unpacked/deploy/toggle.js" "$root.new/toggle.js"
rm -rf "$root.old"
[[ -d $root ]] && mv "$root" "$root.old"
mv "$root.new" "$root"
rm -rf "$root.old"

# The variable names are literal: envsubst replaces only these.
# shellcheck disable=SC2016
BLADES_PORT=$port SILO_UPSTREAM=$silo BLADES_ROOT=$root \
  envsubst '${BLADES_PORT} ${SILO_UPSTREAM} ${BLADES_ROOT}' \
  < "$tmp/unpacked/deploy/nginx-blades.conf.template" > /etc/nginx/sites-available/neilflix-blades
ln -sf /etc/nginx/sites-available/neilflix-blades /etc/nginx/sites-enabled/neilflix-blades
nginx -t
systemctl enable --now nginx >/dev/null 2>&1 || true
systemctl reload nginx 2>/dev/null || nginx -s reload 2>/dev/null || nginx

echo "NeilFlix Blades is on port $port, passing through to Silo at $silo."
