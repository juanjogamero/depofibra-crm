#!/usr/bin/env bash
# Actualiza exclusivamente frontend CRM V23. Ejecutar en el VPS por Dirección.
# No modifica PostgreSQL, API, correo, usuarios, credenciales ni allowlist.
set -Eeuo pipefail
SHA=22102a7e34b7648f18e5cac007687d4d4c7df69d
BRANCH=feat/crm-v23-configuracion-ux-20261203
CONF=/etc/nginx/sites-available/depofibra-panel
OLD=/var/www/depofibra-crm-v2-real-v23-settings-nav-20261203T084439Z
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST=/var/www/depofibra-crm-v2-real-v23-settings-tabs-$STAMP
BACKUP=/var/backups/depofibra/v23-settings-tabs-previa-$STAMP
WORK=$(mktemp -d)
CHANGED=0
cleanup() {
  rc=$?
  trap - EXIT
  if (( rc != 0 && CHANGED == 1 )); then
    echo 'ERROR: restaurando configuración anterior de Nginx.' >&2
    if sudo cp -p "$BACKUP/nginx.conf" "$CONF" && sudo nginx -t && sudo systemctl reload nginx; then
      echo 'Configuración anterior restaurada.' >&2
    else
      echo "REVISIÓN MANUAL URGENTE: copia en $BACKUP/nginx.conf" >&2
    fi
  fi
  rm -rf -- "$WORK"
  exit "$rc"
}
trap cleanup EXIT
sudo -v
command -v node >/dev/null
[[ $(node -p 'process.versions.node.split(".")[0]') == 22 ]]
[[ $(readlink -f /etc/nginx/sites-enabled/depofibra-panel) == "$CONF" ]]
[[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
sudo test -s "$OLD/index.html"
sudo systemctl is-active --quiet depofibra-crm-v2-api
sudo nginx -t
URL=https://panel.depofibra.com
CURL=(curl --noproxy '*' --resolve panel.depofibra.com:443:127.0.0.1 --max-time 15)
health() {
  "${CURL[@]}" -fsS "$URL/api/health" >/dev/null
  for path in /api/workspace /api/admin/users /api/account/profile; do
    [[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL$path") == 401 ]] || return 1
  done
}
health
printf '\nCompilando revisión exacta %s en directorio aislado…\n' "$SHA"
git clone --single-branch --branch "$BRANCH" https://github.com/juanjogamero/depofibra-crm.git "$WORK/source"
cd "$WORK/source"
git checkout --detach "$SHA"
[[ $(git rev-parse HEAD) == "$SHA" ]]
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
[[ -s dist-real/index.html ]]
mapfile -t ASSETS < <(grep -oE '/assets/[^" ]+\.(js|css)' dist-real/index.html | sort -u)
(( ${#ASSETS[@]} > 0 ))
# Guardas nuevamente tras la compilación.
[[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
health
read -r -p 'Compilación y pruebas correctas. ¿Activar SOLO el nuevo frontend? Escribe SI: ' APPROVAL
[[ $APPROVAL == SI ]]
sudo install -d -m 755 "$DEST"
sudo cp -a dist-real/. "$DEST/"
sudo chown -R root:root "$DEST"
for asset in "${ASSETS[@]}"; do sudo -u www-data test -r "$DEST$asset"; done
sudo install -d -m 700 "$BACKUP"
sudo cp -p "$CONF" "$BACKUP/nginx.conf"
CHANGED=1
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
CHANGED=0
printf '\nFRONTEND_CONFIGURACION_ACTIVADO\nCommit: %s\nFrontend: %s\nCopia Nginx: %s/nginx.conf\n' "$SHA" "$DEST" "$BACKUP"
printf 'Comprobar sesión de Dirección, navegación, filtro, modal (cancelar sin enviar) y pantalla móvil.\n'
