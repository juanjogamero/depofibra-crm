#!/usr/bin/env bash
# V36: upgrade existing read-only Google worker and API reader. No SQL, credentials or Nginx changes.
set -Eeuo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
SOURCE=$(cd -- "$HERE/../.." && pwd)
APP=/opt/depofibra-crm-v2-api
READER=$APP/src/google-analytics.mjs
WORKER=/opt/depofibra-google-sync/sync.py
STATE=/var/lib/depofibra-google
SNAPSHOT=$STATE/snapshot.json
API=depofibra-crm-v2-api.service
SYNC=depofibra-google-sync.service
TIMER=depofibra-google-sync.timer
API_USER=depofibra_v2_api
SYNC_USER=depofibra_google_sync
OLD_READER=86a2993a06186daf5ee6979844e5932c0c81732f
OLD_WORKER=8803fce7a378c49c58959124f9f38e16e23cedc9
HTTP_HASH=435c719ec326088f5de356b36e2aa45e0ca8bb8f
NEW_READER=$(git hash-object "$SOURCE/server/src/google-analytics.mjs")
NEW_WORKER=$(git hash-object "$HERE/google-sync-v36/sync.py")
STAGE=''
BACKUP=''
TIMER_STOPPED=0
CHANGED=0
API_CHANGED=0
code() { curl --noproxy '*' --max-time 5 -sS -o /dev/null -w '%{http_code}' "http://127.0.0.1:3101$1"; }
wait_health() {
  for i in {1..15}; do
    if sudo systemctl is-active --quiet "$API" && [[ $(code /api/health 2>/dev/null || true) == 200 ]]; then return 0; fi
    sleep 2
  done
  return 1
}
health() {
  [[ $(code /api/health) == 200 ]]
  for p in /api/me /api/workspace /api/admin/users /api/account/profile /api/google-analytics; do
    [[ $(code "$p") == 401 ]] || return 1
  done
}
cleanup() {
  rc=$?
  trap - EXIT
  if (( rc != 0 && CHANGED == 1 )); then
    echo "ERROR: restaurando Google V29 desde $BACKUP." >&2
    if sudo systemctl stop "$SYNC" &&
       sudo cp -p "$BACKUP/sync.py" "$WORKER" &&
       sudo cp -p "$BACKUP/google-analytics.mjs" "$READER" &&
       sudo cp -p "$BACKUP/snapshot.json" "$STATE/.rollback-v36-$$" &&
       sudo mv -fT "$STATE/.rollback-v36-$$" "$SNAPSHOT"; then
      if (( API_CHANGED == 1 )); then
        if ! sudo systemctl restart "$API" || ! wait_health; then
          echo "REVISIÓN MANUAL URGENTE: restauración de API en $BACKUP" >&2
        fi
      fi
      echo 'Archivos y snapshot anteriores restaurados.' >&2
    else
      echo "REVISIÓN MANUAL URGENTE: copia en $BACKUP" >&2
    fi
  fi
  if (( TIMER_STOPPED == 1 )); then
    if ! sudo systemctl start "$TIMER"; then
      echo "ERROR: revisar $TIMER manualmente." >&2
      rc=1
    fi
  fi
  if [[ -n "$STAGE" ]]; then sudo rm -rf -- "$STAGE"; fi
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
sudo -v
[[ $(node -p 'process.versions.node.split(".")[0]') == 22 ]]
[[ -z $(git -C "$SOURCE" status --porcelain --untracked-files=no) ]]
[[ $(sudo systemctl show "$API" -p User --value) == "$API_USER" ]]
[[ $(sudo systemctl show "$SYNC" -p User --value) == "$SYNC_USER" ]]
sudo systemctl is-active --quiet "$API"
sudo systemctl is-active --quiet "$TIMER"
[[ $(sudo git hash-object "$APP/src/http.mjs") == "$HTTP_HASH" ]]
sudo test -f "$SNAPSHOT"
sudo test ! -L "$SNAPSHOT"
[[ $(sudo stat -c '%U:%G:%a' "$SNAPSHOT") == "$SYNC_USER:$API_USER:640" ]]
sudo -u "$API_USER" test ! -r /etc/depofibra-google/private.pem
health
bash -n "$HERE/install-google-periods-v36.sh"
python3 -B "$HERE/google-sync-v36/sync.py" --self-test
OLD_R=$(sudo git hash-object "$READER")
OLD_W=$(sudo git hash-object "$WORKER")
if [[ "$OLD_R" == "$NEW_READER" && "$OLD_W" == "$NEW_WORKER" ]]; then
  (
    cd /tmp
    sudo -u "$API_USER" /usr/bin/node --input-type=module - "$READER" <<'JS'
import {pathToFileURL} from 'node:url';
const {readGoogleSnapshot}=await import(pathToFileURL(process.argv[2]).href);
const s=await readGoogleSnapshot();
if(s.stale||!s.periods||Object.keys(s.periods).length!==4)throw Error('periodos_no_disponibles');
console.log('GOOGLE_PERIODOS_V36_YA_ACTIVOS',s.syncedAt);
JS
  )
  exit 0
fi
if [[ "$OLD_R" != "$OLD_READER" || "$OLD_W" != "$OLD_WORKER" ]]; then
  echo 'Versiones Google instaladas no reconocidas. No se modificarán archivos.' >&2
  exit 1
fi
STAGE=$(sudo mktemp -d "$APP/.google-v36-stage.XXXXXXXX")
sudo chmod 755 "$STAGE"
sudo cp -a "$APP/src/." "$STAGE/"
sudo install -o root -g root -m 644 "$SOURCE/server/src/google-analytics.mjs" "$STAGE/google-analytics.mjs"
sudo install -o root -g root -m 644 "$HERE/google-api-v29.test.mjs" "$STAGE/google-api-v29.test.mjs"
(
  cd /tmp
  sudo -u "$API_USER" /usr/bin/node --check "$STAGE/google-analytics.mjs"
  sudo -u "$API_USER" /usr/bin/node "$STAGE/google-api-v29.test.mjs"
)
read -r -p '¿Actualizar sincronización y lector Google a V36 (solo lectura)? Escribe SI: ' APPROVAL
[[ "$APPROVAL" == SI ]]
[[ $(sudo git hash-object "$READER") == "$OLD_READER" ]]
[[ $(sudo git hash-object "$WORKER") == "$OLD_WORKER" ]]
[[ $(sudo git hash-object "$APP/src/http.mjs") == "$HTTP_HASH" ]]
health
# Pause timer; if a scheduled run is in progress, abort without interrupting it.
TIMER_STOPPED=1
sudo systemctl stop "$TIMER"
[[ $(sudo systemctl show "$SYNC" -p ActiveState --value) == inactive || $(sudo systemctl show "$SYNC" -p ActiveState --value) == failed ]]
BACKUP=$(sudo mktemp -d /var/backups/depofibra-google-v36-prev.XXXXXXXX)
sudo cp -p "$WORKER" "$BACKUP/sync.py"
sudo cp -p "$READER" "$BACKUP/google-analytics.mjs"
sudo cp -p "$SNAPSHOT" "$BACKUP/snapshot.json"
sudo cmp -s "$BACKUP/snapshot.json" "$SNAPSHOT"
START_MS=$(date +%s%3N)
CHANGED=1
sudo install -o root -g root -m 644 "$HERE/google-sync-v36/sync.py" "$WORKER"
sudo systemctl start "$SYNC"
[[ $(sudo stat -c '%U:%G:%a' "$SNAPSHOT") == "$SYNC_USER:$API_USER:640" ]]
(
  cd /tmp
  sudo -u "$API_USER" /usr/bin/node --input-type=module - "$STAGE/google-analytics.mjs" "$START_MS" <<'JS'
import {pathToFileURL} from 'node:url';
const {readGoogleSnapshot}=await import(pathToFileURL(process.argv[2]).href);
const s=await readGoogleSnapshot();
if(s.stale||Date.parse(s.syncedAt)<Number(process.argv[3])||!s.periods||Object.keys(s.periods).length!==4)throw Error('snapshot_no_actualizado');
for(const [days,window] of Object.entries(s.periods)){
  console.log('PERIODO',days,'GSC',window.gsc.period.start,window.gsc.period.end,'GA4',window.ga4.period.start,window.ga4.period.end,window.status);
}
JS
)
API_CHANGED=1
sudo install -o root -g root -m 644 "$STAGE/google-analytics.mjs" "$READER"
sudo systemctl restart "$API"
wait_health
health
[[ $(sudo git hash-object "$READER") == "$NEW_READER" ]]
[[ $(sudo git hash-object "$WORKER") == "$NEW_WORKER" ]]
sudo -u "$API_USER" test ! -r /etc/depofibra-google/private.pem
sudo systemctl start "$TIMER"
sudo systemctl is-active --quiet "$TIMER"
TIMER_STOPPED=0
CHANGED=0
echo GOOGLE_PERIODOS_V36_ACTIVOS
printf 'Copia Google anterior: %s\n' "$BACKUP"
echo 'Siguiente: instalar frontend V36. Las vistas V29 anteriores siguen siendo compatibles.'
