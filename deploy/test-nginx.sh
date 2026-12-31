#!/usr/bin/env bash
# Checks are passed to eval as text, so they expand when run.
# shellcheck disable=SC2016,SC2034
# Renders the nginx site against a stand-in for Silo and checks what it serves.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
chmod 755 "$work"  # nginx workers run as another user
trap 'nginx -p "$work" -c nginx.conf -s stop 2>/dev/null || true; kill "${stub:-0}" 2>/dev/null || true; [[ -n ${KEEP:-} ]] || rm -rf "$work"' EXIT

silo_port=18090 blades_port=18091
python3 "$here/test/stub_silo.py" "$silo_port" & stub=$!
mkdir -p "$work/blades" "$work/logs"
echo '<!doctype html><title>Blades</title>' > "$work/blades/index.html"
cp "$here/toggle.js" "$work/blades/toggle.js"

BLADES_PORT=$blades_port SILO_UPSTREAM=127.0.0.1:$silo_port BLADES_ROOT=$work/blades \
  envsubst '${BLADES_PORT} ${SILO_UPSTREAM} ${BLADES_ROOT}' < "$here/nginx-blades.conf.template" > "$work/site.conf"
cat > "$work/nginx.conf" <<CONF
pid $work/nginx.pid;
error_log $work/logs/error.log;
events {}
http {
  access_log off;
  include /etc/nginx/mime.types;
  client_body_temp_path $work/tmp;
  proxy_temp_path $work/tmp;
  include $work/site.conf;
}
CONF
nginx -p "$work" -c nginx.conf -t -q
nginx -p "$work" -c nginx.conf
for _ in $(seq 50); do curl -fs "http://127.0.0.1:$silo_port/x" >/dev/null && break; sleep 0.1; done

base=http://127.0.0.1:$blades_port
fail=0
check() { if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; fail=1; fi; }

body=$(curl -s -H 'Accept: text/html' "$base/")
check "Silo's page gets the toggle" '[[ $body == *"/blades/toggle.js"* && $body == *"silo"* ]]'
check "Silo's page is not compressed for sub_filter" '[[ $(curl -s -o /dev/null -w "%{http_code}" -H "Accept: text/html" -H "Accept-Encoding: gzip" "$base/") == 200 ]]'
loc=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -b 'neilflix_ui=blades' "$base/")
check "the cookie sends / to Blades" '[[ $loc == "302 $base/blades/" ]]'
xmb=$(curl -s -o /dev/null -w "%{http_code} %{redirect_url}" -b "neilflix_ui=xmb" "$base/")
check "the XMB cookie sends / to the app too" '[[ $xmb == "302 $base/blades/" ]]'
channels=$(curl -s -o /dev/null -w "%{http_code} %{redirect_url}" -b "neilflix_ui=channels" "$base/")
check "the Channels cookie sends / to the app too" '[[ $channels == "302 $base/blades/" ]]'
check "an unknown cookie value gets Silo" '[[ $(curl -s -b "neilflix_ui=zzz" -H "Accept: text/html" "$base/") == *silo* ]]'
check "deep links stay Silo's with the cookie" '[[ $(curl -s -b "neilflix_ui=blades" -H "Accept: text/html" "$base/watch/1") == *silo* ]]'
check "Blades serves its app for its own paths" '[[ $(curl -s "$base/blades/libraries/7") == *Blades* ]]'
check "the toggle script is served" '[[ $(curl -s "$base/blades/toggle.js") == *neilflix_ui* ]]'
range=$(curl -s -o "$work/part" -w '%{http_code}' -H 'Range: bytes=0-9' "$base/media.bin")
check "ranges pass through untouched" '[[ $range == 206 && $(od -An -tu1 "$work/part" | tr -s " ") == " 0 1 2 3 4 5 6 7 8 9" ]]'
check "JSON is never rewritten" '[[ $(curl -s "$base/api/x") == "{\"head\":\"</head>\"}" ]]'
[[ -n ${KEEP:-} ]] && { curl -si "$base/blades/toggle.js" | head -3; tail -3 "$work/logs/error.log"; }
exit $fail
