#!/usr/bin/env bash
# Fase V29 API: solo dos archivos backend; sin frontend, SQL, Nginx ni credenciales.
set -Eeuo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
SOURCE=$(cd -- "$HERE/../.." && pwd)
APP=/opt/depofibra-crm-v2-api
UNIT=depofibra-crm-v2-api.service
API_USER=depofibra_v2_api
OLD_MAIN=7099e8a7564020a184b759f3cd1d663927ba7d03
OLD_HTTP=22b3c7138248b4124b0e68eb4516aaf9c5ec0fe7
NEW_HTTP=435c719ec326088f5de356b36e2aa45e0ca8bb8f
STAGE=''
BACKUP=''
CHANGED=0
cleanup() {
  rc=$?
  trap - EXIT
  if (( rc != 0 && CHANGED == 1 )); then
    echo 'ERROR: restaurando backend anterior.' >&2
    if sudo cp -p "$BACKUP/http.mjs" "$APP/src/http.mjs" &&
       sudo rm -f "$APP/src/google-analytics.mjs" &&
       sudo systemctl restart "$UNIT" && wait_health; then
      echo 'Backend anterior restaurado y API activa.' >&2
    else
      echo "REVISIÓN MANUAL URGENTE: copia en $BACKUP/http.mjs" >&2
    fi
  fi
  if [[ -n "$STAGE" ]]; then sudo rm -rf -- "$STAGE"; fi
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
sudo -v
for cmd in git curl node; do command -v "$cmd" >/dev/null; done
[[ $(node -p 'process.versions.node.split(".")[0]') == 22 ]]
[[ $(sudo systemctl show "$UNIT" -p User --value) == "$API_USER" ]]
sudo systemctl is-active --quiet "$UNIT"
sudo systemctl is-active --quiet depofibra-google-sync.timer
URL=http://127.0.0.1:3101
CURL=(curl --noproxy '*' --max-time 5 -sS)
code() { "${CURL[@]}" -o /dev/null -w '%{http_code}' "$URL$1"; }
wait_health() {
  for i in {1..15}; do
    if sudo systemctl is-active --quiet "$UNIT" && [[ $(code /api/health 2>/dev/null || true) == 200 ]]; then return 0; fi
    sleep 2
  done
  return 1
}
guard() {
  [[ $(sudo git hash-object "$APP/src/main.mjs") == "$OLD_MAIN" ]]
  [[ $(sudo git hash-object "$APP/src/http.mjs") == "$OLD_HTTP" ]]
  sudo test ! -e "$APP/src/google-analytics.mjs"
  sudo test ! -L "$APP/src/google-analytics.mjs"
  [[ $(code /api/health) == 200 ]]
  for path in /api/workspace /api/admin/users /api/account/profile; do
    [[ $(code "$path") == 401 ]] || return 1
  done
  [[ $(code /api/google-analytics) == 404 ]]
}
guard
[[ $(git hash-object "$SOURCE/server/src/http.mjs") == "$NEW_HTTP" ]]
bash -n "$HERE/install-google-api-v29.sh"
STAGE=$(sudo mktemp -d "$APP/.google-v29-stage.XXXXXXXX")
sudo chmod 755 "$STAGE"
sudo cp -a "$APP/src/." "$STAGE/"
sudo install -o root -g root -m 644 "$SOURCE/server/src/http.mjs" "$STAGE/http.mjs"
sudo install -o root -g root -m 644 "$SOURCE/server/src/google-analytics.mjs" "$STAGE/google-analytics.mjs"
sudo install -o root -g root -m 644 "$HERE/google-api-v29.test.mjs" "$STAGE/google-api-v29.test.mjs"
sudo -u "$API_USER" /usr/bin/node --check "$STAGE/http.mjs"
sudo -u "$API_USER" /usr/bin/node --check "$STAGE/google-analytics.mjs"
# Ejecutar node:test en el mismo proceso, desde un cwd accesible al usuario técnico.
# El runner directo conserva los asserts, TAP y código de salida no cero al fallar.
# Evita el spawn EACCES observado al lanzar node --test desde /home/ubuntu.
(
  cd /tmp
  sudo -u "$API_USER" /usr/bin/node "$STAGE/google-api-v29.test.mjs"
)
sudo -u "$API_USER" test ! -r /etc/depofibra-google/private.pem
sudo -u "$API_USER" /usr/bin/node --input-type=module - "$STAGE/google-analytics.mjs" <<'JS'
import {pathToFileURL} from 'node:url';
const {readGoogleSnapshot}=await import(pathToFileURL(process.argv[2]).href);
const s=await readGoogleSnapshot();
if(s.stale)throw Error('snapshot_desactualizado');
console.log('GOOGLE_SNAPSHOT_API_READ_OK',s.status,s.syncedAt);
JS
guard
read -r -p 'Pruebas correctas. ¿Activar SOLO API Google V29? Escribe SI: ' APPROVAL
[[ "$APPROVAL" == SI ]]
guard
BACKUP=$(sudo mktemp -d /var/backups/depofibra-v29-google-api-prev.XXXXXXXX)
sudo cp -p "$APP/src/http.mjs" "$BACKUP/http.mjs"
CHANGED=1
sudo install -o root -g root -m 644 "$STAGE/google-analytics.mjs" "$APP/src/google-analytics.mjs"
sudo install -o root -g root -m 644 "$STAGE/http.mjs" "$APP/src/http.mjs"
sudo systemctl restart "$UNIT"
wait_health
for path in /api/workspace /api/admin/users /api/account/profile /api/google-analytics; do
  [[ $(code "$path") == 401 ]]
done
sudo systemctl is-active --quiet depofibra-google-sync.timer
CHANGED=0
printf '\nGOOGLE_API_V29_ACTIVA\nCopia backend: %s/http.mjs\n' "$BACKUP"
echo 'Pendiente: QA autenticada Dirección/Oficina real y conexión de la interfaz. Frontend intacto.'
