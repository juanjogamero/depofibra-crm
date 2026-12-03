#!/usr/bin/env bash
# Ejecutar solo por el propietario desde un worktree limpio de V23.
# No configura SMTP ni activa correos. No toca el CRM V1.
set -Eeuo pipefail
cd "$(dirname "$0")/../.."
SHA=$(git rev-parse HEAD)
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DB=depofibra_crm_v2
SERVICE=depofibra-crm-v2-api
API=/opt/depofibra-crm-v2-api
CONF=/etc/nginx/sites-available/depofibra-panel
OLD=/var/www/depofibra-crm-v2-real-v22-20261202T211447Z
DEST=/var/www/depofibra-crm-v2-real-v23-$STAMP
STAGE="$API/.stage-v23-$STAMP"
BACKUP=/var/backups/depofibra/v23-previa-$STAMP
QADB=depofibra_v23_restore_$(date -u +%Y%m%d%H%M%S)
PREV_SRC="$API/src-v22-prev-$STAMP"
PREV_MODULES="$API/node_modules-v22-prev-$STAMP"
paused=0
qa_created=0
sudo -v
git diff --quiet && git diff --cached --quiet
test -f server/sql/006_account_management.sql
test "$(node -p 'process.versions.node.split(".")[0]')" = 22
test "$(readlink -f /etc/nginx/sites-enabled/depofibra-panel)" = "$CONF"
test "$(sudo grep -Fc "root $OLD;" "$CONF")" = 1
test "$(sudo systemctl show "$SERVICE" -p User --value)" = depofibra_v2_api
sudo systemctl is-active --quiet "$SERVICE"
sudo test -d "$API/src"
sudo test -d "$API/node_modules"
test "$(sudo -u postgres psql -X -At -d "$DB" -c "SELECT to_regclass('crm.account_tokens') IS NULL AND to_regclass('crm.email_outbox') IS NOT NULL")" = t
echo "1. Compilación y pruebas de $SHA"
npm install --ignore-scripts --include=optional --no-audit --no-fund
if [ "$(uname -m)" = x86_64 ] && getconf GNU_LIBC_VERSION >/dev/null 2>&1; then
 if ! node -e "require('@rollup/rollup-linux-x64-gnu')" >/dev/null 2>&1; then
  ROLLUP_VERSION=$(node -p "require('./node_modules/rollup/package.json').version")
  npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund "@rollup/rollup-linux-x64-gnu@$ROLLUP_VERSION"
 fi
fi
npm run check
npm run test:unit
npm run build:real
npm install --prefix server --ignore-scripts --no-audit --no-fund
env -u TEST_ADMIN_DATABASE_URL -u CRM_DATABASE_URL -u CRM_INTEGRATION_TEST -u CRM_ACCOUNT_MAIL_ENABLED -u CRM_ALERTS_ENABLED NODE_ENV=test node --test --test-concurrency=1 server/tests/*.test.mjs
test -s dist-real/index.html
echo "2. Preparación sin modificar servicio"
sudo install -d -m 755 "$DEST" "$STAGE"
sudo cp -a dist-real/. "$DEST/"
sudo cp -a server/src server/node_modules "$STAGE/"
sudo chown -R root:root "$STAGE" "$DEST"
sudo -u depofibra_v2_api /usr/bin/node --input-type=module -e "await import('file://$STAGE/src/http.mjs');await import('file://$STAGE/src/email-worker.mjs')"
mapfile -t ASSETS < <(grep -oE '/assets/[^"]+\.js' dist-real/index.html | sort -u)
test "${#ASSETS[@]}" -gt 0
for asset in "${ASSETS[@]}"; do sudo -u www-data test -r "$DEST$asset"; done
sudo -v
sudo install -d -m 700 -o postgres -g postgres "$BACKUP"
sudo cp -p "$CONF" "$BACKUP/nginx.conf"
rollback() {
 rc=$?
 trap - EXIT
 if [ "$qa_created" = 1 ]; then sudo -u postgres dropdb --if-exists "$QADB" || true; fi
 if [ "$rc" -ne 0 ] && [ "$paused" = 1 ]; then
  echo "ERROR: intentando recuperar frontend/API anterior. No restaurar la BD automáticamente."
  sudo systemctl stop "$SERVICE" || true
  if sudo test -d "$PREV_SRC"; then
   if sudo test -d "$API/src"; then sudo mv "$API/src" "$STAGE/src-failed" || true; fi
   sudo mv "$PREV_SRC" "$API/src" || true
  fi
  if sudo test -d "$PREV_MODULES"; then
   if sudo test -d "$API/node_modules"; then sudo mv "$API/node_modules" "$STAGE/modules-failed" || true; fi
   sudo mv "$PREV_MODULES" "$API/node_modules" || true
  fi
  sudo cp -p "$BACKUP/nginx.conf" "$CONF" && sudo nginx -t && sudo systemctl reload nginx || true
  sudo systemctl start "$SERVICE" || true
  echo "Revisar el resultado y backup $BACKUP. La migración 006 aditiva puede permanecer si llegó a COMMIT."
 fi
 exit "$rc"
}
trap rollback EXIT
echo "3. Copia previa y restauración en BD temporal"
paused=1
sudo systemctl stop "$SERVICE"
sudo -u postgres pg_dump -Fc -f "$BACKUP/database.dump" "$DB"
sudo chmod 600 "$BACKUP/database.dump"
sudo -u postgres pg_restore -l "$BACKUP/database.dump" >/dev/null
sudo -u postgres createdb -T template0 -O depofibra_v2_owner "$QADB"
qa_created=1
sudo -u postgres pg_restore --exit-on-error -d "$QADB" "$BACKUP/database.dump"
COUNT_SQL="SELECT (SELECT count(*) FROM crm.users),(SELECT count(*) FROM crm.business_workspace),(SELECT count(*) FROM crm.email_outbox);"
test "$(sudo -u postgres psql -X -At -d "$QADB" -c "$COUNT_SQL")" = "$(sudo -u postgres psql -X -At -d "$DB" -c "$COUNT_SQL")"
sudo -u postgres dropdb "$QADB"
qa_created=0
echo "4. Migración aditiva 006"
sudo -u postgres psql -X -v ON_ERROR_STOP=1 -d "$DB" < server/sql/006_account_management.sql
echo "5. Activación API y frontend"
sudo mv "$API/src" "$PREV_SRC"
sudo mv "$API/node_modules" "$PREV_MODULES"
sudo mv "$STAGE/src" "$API/src"
sudo mv "$STAGE/node_modules" "$API/node_modules"
sudo systemctl start "$SERVICE"
sudo systemctl is-active --quiet "$SERVICE"
CURL=(curl --noproxy '*' --resolve panel.depofibra.com:443:127.0.0.1 --max-time 15)
URL=https://panel.depofibra.com
for i in {1..15}; do
 if "${CURL[@]}" -fsS "$URL/api/health" >/dev/null; then break; fi
 sleep 2
done
"${CURL[@]}" -fsS "$URL/api/health"
test "$("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL/api/workspace")" = 401
test "$("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL/api/admin/users")" = 401
test "$("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL/api/account/profile")" = 401
test "$(sudo grep -Fc "root $OLD;" "$CONF")" = 1
sudo sed -i "s|root $OLD;|root $DEST;|" "$CONF"
sudo nginx -t
sudo systemctl reload nginx
OK=0
for i in {1..15}; do
 if HTML=$("${CURL[@]}" -fsS "$URL/") && grep -Fq "${ASSETS[0]}" <<< "$HTML"; then OK=1; break; fi
 sleep 2
done
test "$OK" = 1
for asset in "${ASSETS[@]}"; do "${CURL[@]}" -fsS "$URL$asset" >/dev/null; done
trap - EXIT
echo
echo "V23 PUBLICADA TÉCNICAMENTE · CORREO TODAVÍA DESACTIVADO"
echo "Commit: $SHA"
echo "Backup: $BACKUP"
echo "Frontend: $DEST"
echo "Validar login Dirección antes de configurar correo. No activar otras cuentas aún."
