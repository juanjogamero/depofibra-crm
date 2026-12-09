#!/usr/bin/env bash
# V41: frontend, API y migración aditiva; no restaura producción automáticamente.
set -Eeuo pipefail
cd "$(dirname "$0")/../.."
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DB=depofibra_crm_v2
API=/opt/depofibra-crm-v2-api
SERVICE=depofibra-crm-v2-api.service
CONF=/etc/nginx/sites-available/depofibra-panel
DEST=/var/www/depofibra-crm-v2-real-v41-fichas-comerciales-$STAMP
BACKUP=/var/backups/depofibra/v41-previa-$STAMP
QADB=depofibra_v41_restore_$(date -u +%Y%m%d%H%M%S)
STAGE="$API/.stage-v41-$STAMP"
URL=https://panel.depofibra.com
CURL=(curl --noproxy '*' --resolve panel.depofibra.com:443:127.0.0.1 --max-time 15)
paused=0; api_changed=0; nginx_changed=0; qa_created=0
sudo -v
[[ $(node -p 'process.versions.node.split(".")[0]') == 22 ]]
[[ -z $(git status --porcelain --untracked-files=no) ]]
[[ $(readlink -f /etc/nginx/sites-enabled/depofibra-panel) == "$CONF" ]]
mapfile -t ROOTS < <(sudo sed -nE 's/^[[:space:]]*root[[:space:]]+([^;[:space:]]+);[[:space:]]*$/\1/p' "$CONF" | grep -E '^/var/www/depofibra-crm-v2-real-v(39-herramientas-comerciales|40-1-biblioteca-web)-[0-9]{8}T[0-9]{6}Z$' || true)
[[ ${#ROOTS[@]} == 1 ]] || { echo 'Raíz V39/V40.1 no reconocida. No se modifica nada.'; exit 1; }
OLD=${ROOTS[0]}
health() {
  sudo systemctl is-active --quiet "$SERVICE"
  sudo systemctl is-active --quiet depofibra-google-sync.timer
  "${CURL[@]}" -fsS "$URL/api/health" >/dev/null
  for path in /api/me /api/workspace /api/opportunities /api/admin/users /api/account/profile /api/google-analytics /api/office/orders; do
    [[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL$path") == 401 ]] || return 1
  done
}
guard() {
  [[ $(sudo git hash-object "$API/src/http.mjs") == 435c719ec326088f5de356b36e2aa45e0ca8bb8f ]]
  [[ $(sudo git hash-object "$API/src/google-analytics.mjs") == 77a789647abe4f22e91f2443198bdaadaa9f071b ]]
  [[ $(sudo systemctl show "$SERVICE" -p User --value) == depofibra_v2_api ]]
  sudo test ! -e "$API/src/commercial-shares.mjs"
  sudo test ! -e "$API/src/commercial-share-media.json"
  [[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
  sudo test -s "$OLD/index.html"
  sudo grep -Fq 'limit_req zone=depofibra_auth_v30 burst=4 nodelay;' "$CONF"
  sudo grep -Fq 'limit_req_status 429;' "$CONF"
  sudo grep -Fq 'client_max_body_size 1m;' "$CONF"
  sudo grep -Fq 'client_max_body_size 16k;' "$CONF"
  sudo nginx -t
  local nginx_full
  nginx_full=$(sudo nginx -T 2>/dev/null)
  if grep -Fq '$request_body' <<< "$nginx_full"; then echo 'Revisar logging de cuerpos HTTP antes de activar.' >&2; return 1; fi
  [[ $(sudo -u postgres psql -X -At -v ON_ERROR_STOP=1 -d "$DB" -c "SELECT to_regclass('crm.business_workspace') IS NOT NULL AND to_regclass('crm.activity_log') IS NOT NULL AND to_regclass('crm.commercial_sheets') IS NULL AND to_regclass('crm.media_assets') IS NULL") == t ]]
  health
}
guard
echo '1. Compilación y pruebas locales sin datos reales'
npm install --ignore-scripts --include=optional --no-audit --no-fund
if [[ $(uname -m) == x86_64 ]] && getconf GNU_LIBC_VERSION >/dev/null 2>&1; then
  if ! node -e "require('@rollup/rollup-linux-x64-gnu')" >/dev/null 2>&1; then
    ROLLUP_VERSION=$(node -p "require('./node_modules/rollup/package.json').version")
    npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund "@rollup/rollup-linux-x64-gnu@$ROLLUP_VERSION"
  fi
fi
npm run check
npm run test:unit
npm run build:real
npm install --prefix server --ignore-scripts --no-audit --no-fund
cmp src/webMediaManifest.json server/src/commercial-share-media.json
env -u TEST_ADMIN_DATABASE_URL -u CRM_DATABASE_URL -u CRM_INTEGRATION_TEST -u CRM_V41_INTEGRATION_TEST -u CRM_ACCOUNT_MAIL_ENABLED -u CRM_ALERTS_ENABLED NODE_ENV=test node --test server/tests/commercial-shares.test.mjs server/tests/security.test.mjs
[[ -s dist-real/index.html ]]
mapfile -t ASSETS < <(grep -oE '/assets/[^" ]+\.(js|css)' dist-real/index.html | sort -u)
(( ${#ASSETS[@]} > 0 ))
mapfile -t MEDIA_URLS < <(node --input-type=module -e "import fs from 'node:fs'; for(const m of JSON.parse(fs.readFileSync('src/webMediaManifest.json','utf8'))) console.log('https://depofibra.com'+m.path)")
[[ ${#MEDIA_URLS[@]} == 36 ]]
for url in "${MEDIA_URLS[@]}"; do
  result=$(curl --noproxy '*' -sS -I --max-time 15 -o /dev/null -w '%{http_code} %{content_type}' "$url" || true)
  [[ "$result" == '200 image/'* ]] || { printf 'URL no verificada: %s (%s)\n' "$url" "$result"; exit 1; }
done
echo 'URLS_WEB_VERIFICADAS_36_SIN_DESCARGA'
guard
read -r -p '¿Instalar V41 con copia y restauración previa de PostgreSQL, nueva tabla y breve reinicio API? Escribe SI: ' APPROVAL
[[ "$APPROVAL" == SI ]]
guard
sudo test ! -e "$DEST"
sudo test ! -e "$BACKUP"
sudo test ! -e "$STAGE"
sudo install -d -m 755 "$DEST" "$STAGE"
sudo cp -a dist-real/. "$DEST/"
sudo chown -R root:root "$DEST"
for asset in "${ASSETS[@]}"; do sudo -u www-data test -r "$DEST$asset"; done
sudo cp -a "$API/src/." "$STAGE/"
for f in http.mjs commercial-shares.mjs commercial-share-media.json; do
  sudo install -o root -g root -m 644 "server/src/$f" "$STAGE/$f"
done
sudo -u depofibra_v2_api /usr/bin/node --input-type=module -e "await import('file://$STAGE/http.mjs')"
sudo install -d -o postgres -g postgres -m 700 "$BACKUP"
sudo cp -p "$CONF" "$BACKUP/nginx.conf"
sudo cp -p "$API/src/http.mjs" "$BACKUP/http.mjs"
sudo cmp -s "$CONF" "$BACKUP/nginx.conf"
sudo cmp -s "$API/src/http.mjs" "$BACKUP/http.mjs"
rollback() {
  rc=$?
  trap - EXIT
  if (( qa_created )); then sudo -u postgres dropdb --if-exists "$QADB" || true; fi
  if (( rc != 0 && (paused || api_changed || nginx_changed) )); then
    echo "ERROR: restaurando componentes previos desde $BACKUP. No se restaura ni borra la BD automáticamente."
    ok=1
    if (( api_changed )); then
      sudo systemctl stop "$SERVICE" || ok=0
      sudo cp -p "$BACKUP/http.mjs" "$API/src/http.mjs" || ok=0
      sudo rm -f -- "$API/src/commercial-shares.mjs" "$API/src/commercial-share-media.json" || ok=0
    fi
    if (( nginx_changed )); then
      sudo cp -p "$BACKUP/nginx.conf" "$CONF" && sudo nginx -t && sudo systemctl reload nginx || ok=0
    fi
    sudo systemctl start "$SERVICE" || ok=0
    (( ok )) || echo "REVISIÓN MANUAL URGENTE: $BACKUP" >&2
    echo 'La tabla aditiva puede permanecer si se aplicó 007; no repetir sin revisar.'
  fi
  exit "$rc"
}
trap rollback EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
echo '2. Copia PostgreSQL y restauración aislada'
guard
paused=1
sudo systemctl stop "$SERVICE"
sudo -u postgres pg_dump -Fc -f "$BACKUP/database.dump" "$DB"
sudo chmod 600 "$BACKUP/database.dump"
sudo -u postgres pg_restore -l "$BACKUP/database.dump" >/dev/null
sudo -u postgres createdb -T template0 -O depofibra_v2_owner "$QADB"
qa_created=1
sudo -u postgres pg_restore --exit-on-error -d "$QADB" "$BACKUP/database.dump"
CHECK_SQL="SELECT version,md5(state::text),jsonb_array_length(state->'products'),jsonb_array_length(state->'quotes'),jsonb_array_length(state->'customers'),jsonb_array_length(state->'orders') FROM crm.business_workspace WHERE workspace_id=1;"
BEFORE=$(sudo -u postgres psql -X -At -v ON_ERROR_STOP=1 -d "$DB" -c "$CHECK_SQL")
[[ -n "$BEFORE" ]]
[[ $(sudo -u postgres psql -X -At -v ON_ERROR_STOP=1 -d "$QADB" -c "$CHECK_SQL") == "$BEFORE" ]]
sudo -u postgres dropdb "$QADB"
qa_created=0
echo 'BACKUP_POSTGRES_RESTAURADO_Y_WORKSPACE_VERIFICADO'
echo '3. Nueva tabla de fichas comerciales'
sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$DB" < server/sql/007_commercial_sheets.sql
[[ $(sudo -u postgres psql -X -At -v ON_ERROR_STOP=1 -d "$DB" -c "$CHECK_SQL") == "$BEFORE" ]]
[[ $(sudo -u postgres psql -X -At -v ON_ERROR_STOP=1 -d "$DB" -c "SELECT count(*) FROM crm.commercial_sheets") == 0 ]]
echo '4. Activar API'
api_changed=1
for f in commercial-share-media.json commercial-shares.mjs http.mjs; do
  sudo install -o root -g root -m 644 "$STAGE/$f" "$API/src/$f"
done
sudo systemctl start "$SERVICE"
for i in {1..15}; do
  if "${CURL[@]}" -fsS "$URL/api/health" >/dev/null; then break; fi
  sleep 2
done
health
[[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL/api/commercial-sheets") == 401 ]]
[[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' -H "Origin: $URL" -H 'Content-Type: application/json' --data '{"token":"invalid"}' "$URL/api/public-sheet") == 404 ]]
[[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' -H 'Origin: https://other.example' -H 'Content-Type: application/json' --data '{"token":"invalid"}' "$URL/api/public-sheet") == 403 ]]
echo '5. Activar frontend'
[[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
nginx_changed=1
sudo sed -i "s|root $OLD;|root $DEST;|" "$CONF"
sudo nginx -t
sudo systemctl reload nginx
OK=0
for i in {1..15}; do
  if HTML=$("${CURL[@]}" -fsS "$URL/") && grep -Fq "${ASSETS[0]}" <<< "$HTML"; then OK=1; break; fi
  sleep 2
done
[[ $OK == 1 ]]
for asset in "${ASSETS[@]}"; do "${CURL[@]}" -fsS "$URL$asset" >/dev/null; done
health
[[ $(sudo git hash-object "$API/src/http.mjs") == $(git hash-object server/src/http.mjs) ]]
paused=0; api_changed=0; nginx_changed=0
printf '\nV41_FICHAS_COMERCIALES_ACTIVADA\nCommit: %s\nFrontend: %s\nBackup: %s\n' "$(git rev-parse HEAD)" "$DEST" "$BACKUP"
echo 'Probar una ficha ficticia sin precio ni datos privados en ventana privada; revocar y comprobar denegación. No enviar enlaces reales hasta QA.'
