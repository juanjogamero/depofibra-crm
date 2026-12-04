#!/usr/bin/env bash
# Stage V29: isolated read-only sync; does NOT modify CRM API, frontend, Nginx or SQL.
set -Eeuo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
NAME=depofibra-google-sync
USER_SYNC=depofibra_google_sync
API_USER=depofibra_v2_api
APP=/opt/$NAME
STATE=/var/lib/depofibra-google
SERVICE=/etc/systemd/system/$NAME.service
TIMER=/etc/systemd/system/$NAME.timer
MUTATED=0
cleanup() {
  rc=$?
  trap - EXIT
  if (( rc != 0 && MUTATED == 1 )); then
    echo "Instalacion no completada: retirando unidades y archivos de esta fase."
    sudo systemctl disable --now "$NAME.timer" >/dev/null 2>&1 || true
    sudo systemctl stop "$NAME.service" >/dev/null 2>&1 || true
    sudo rm -f -- "$TIMER" "$SERVICE"
    sudo rm -rf -- "$APP" "$STATE"
    sudo systemctl daemon-reload || true
    echo "La cuenta tecnica sin login, si se creo, se conserva. Certificado y CRM intactos."
  fi
  exit "$rc"
}
trap cleanup EXIT
sudo -v
for cmd in python3 openssl systemctl systemd-analyze getent; do command -v "$cmd" >/dev/null; done
test "$(sudo systemctl show depofibra-crm-v2-api.service -p User --value)" = "$API_USER"
getent group "$API_USER" >/dev/null
sudo systemctl is-active --quiet depofibra-crm-v2-api.service
for target in "$APP" "$STATE" "$SERVICE" "$TIMER"; do
  if sudo test -e "$target" || sudo test -L "$target"; then
    echo "Ya existe $target. No se sobrescribe." >&2; exit 1
  fi
done
sudo test "$(sudo stat -c '%u:%a' /etc/depofibra-google)" = 0:700
sudo test "$(sudo stat -c '%u:%a' /etc/depofibra-google/private.pem)" = 0:600
sudo openssl x509 -in /etc/depofibra-google/public.pem -checkend 604800 -noout
CERT_HASH=$(sudo openssl x509 -in /etc/depofibra-google/public.pem -pubkey -noout | sha256sum)
KEY_HASH=$(sudo openssl pkey -in /etc/depofibra-google/private.pem -pubout | sha256sum)
test "$CERT_HASH" = "$KEY_HASH"
bash -n "$HERE/install-google-sync-v29.sh"
python3 -B "$HERE/google-sync-v29/sync.py" --self-test
systemd-analyze calendar '*-*-* 08:15:00 Europe/Madrid' >/dev/null
read -r -p '¿Instalar sincronizacion de solo lectura diaria? Escribe SI: ' APPROVAL
[[ "$APPROVAL" == SI ]]
MUTATED=1
if ! id "$USER_SYNC" >/dev/null 2>&1; then
  sudo useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin "$USER_SYNC"
fi
test "$(id -gn "$USER_SYNC")" = "$USER_SYNC"
test "$(getent passwd "$USER_SYNC" | cut -d: -f7)" = /usr/sbin/nologin
sudo install -d -o root -g root -m 755 "$APP"
sudo install -d -o "$USER_SYNC" -g "$API_USER" -m 2750 "$STATE"
sudo install -o root -g root -m 644 "$HERE/google-sync-v29/sync.py" "$APP/sync.py"
sudo install -o root -g root -m 644 "$HERE/google-sync-v29/$NAME.service" "$SERVICE"
sudo install -o root -g root -m 644 "$HERE/google-sync-v29/$NAME.timer" "$TIMER"
sudo systemd-analyze verify "$SERVICE" "$TIMER"
sudo systemctl daemon-reload
if ! sudo systemctl start "$NAME.service"; then
  sudo journalctl -u "$NAME.service" -n 15 --no-pager
  exit 1
fi
sudo test "$(sudo stat -c '%U:%G:%a' "$STATE/snapshot.json")" = "$USER_SYNC:$API_USER:640"
sudo -u "$API_USER" test ! -r /etc/depofibra-google/private.pem
sudo -u "$API_USER" /usr/bin/python3 - "$STATE/snapshot.json" <<'PY'
import json, sys
with open(sys.argv[1]) as f:
    s = json.load(f)
assert s["schemaVersion"] == 1
assert s["ga4"]["property"] == "517173374"
assert s["gsc"]["property"] == "sc-domain:depofibra.com"
print("SNAPSHOT:", s["status"], s["syncedAt"])
for name in ("ga4", "gsc"):
    src = s[name]
    print(name.upper(), src["period"], src["totals"]["rows"])
    print("Desgloses:", {k: v["status"] for k, v in src["breakdowns"].items()})
PY
sudo systemctl enable --now "$NAME.timer"
sudo systemctl is-active --quiet "$NAME.timer"
sudo systemctl list-timers --all "$NAME.timer" --no-pager
sudo systemctl is-active --quiet depofibra-crm-v2-api.service
MUTATED=0
echo GOOGLE_SINCRONIZACION_V29_ACTIVA
