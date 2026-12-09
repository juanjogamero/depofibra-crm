#!/usr/bin/env bash
# V40.1: biblioteca de enlaces web, exclusivamente frontend. Conserva API y PostgreSQL.
set -Eeuo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
SOURCE=$(cd -- "$HERE/../.." && pwd)
CONF=/etc/nginx/sites-available/depofibra-panel
# Admitir únicamente las raíces de las versiones conocidas V30.2 a V38.1.
sudo -v
mapfile -t ROOTS < <(sudo sed -nE 's/^[[:space:]]*root[[:space:]]+([^;[:space:]]+);[[:space:]]*$/\1/p' "$CONF")
mapfile -t CANDIDATES < <(printf '%s\n' "${ROOTS[@]}" | grep -E '^/var/www/depofibra-crm-v2-real-v(30-2-gradient-20261204T073652Z|30-3-fullscreen-[0-9]{8}T[0-9]{6}Z|30-4-welcome-[0-9]{8}T[0-9]{6}Z|31-dashboard-[0-9]{8}T[0-9]{6}Z|31-1-water-[0-9]{8}T[0-9]{6}Z|32-atmosfera-[0-9]{8}T[0-9]{6}Z|32-1-bruma-[0-9]{8}T[0-9]{6}Z|32-2-corporativo-[0-9]{8}T[0-9]{6}Z|33-glass-[0-9]{8}T[0-9]{6}Z|33-1-glass-visible-[0-9]{8}T[0-9]{6}Z|34-corporativo-neutro-[0-9]{8}T[0-9]{6}Z|34-1-bruma-neutra-[0-9]{8}T[0-9]{6}Z|34-2-bruma-equilibrada-[0-9]{8}T[0-9]{6}Z|35-cabecera-integrada-[0-9]{8}T[0-9]{6}Z|35-1-fondo-blanco-[0-9]{8}T[0-9]{6}Z|35-2-blanco-visible-[0-9]{8}T[0-9]{6}Z|36-google-periodos-[0-9]{8}T[0-9]{6}Z|37-refinamiento-corporativo-[0-9]{8}T[0-9]{6}Z|37-1-listados-alineados-[0-9]{8}T[0-9]{6}Z|37-2-maps-key-[0-9]{8}T[0-9]{6}Z|38-catalogo-trailer-[0-9]{8}T[0-9]{6}Z|38-1-catalogo-uniforme-[0-9]{8}T[0-9]{6}Z|39-herramientas-comerciales-[0-9]{8}T[0-9]{6}Z|40-1-biblioteca-web-[0-9]{8}T[0-9]{6}Z)$' || true)
if (( ${#CANDIDATES[@]} != 1 )); then
  echo 'Raíz V30.2/V30.3/V30.4/V31/V31.1/V32/V32.1/V32.2/V33/V33.1/V34/V34.1/V34.2/V35/V35.1/V35.2/V36/V37/V37.1/V37.2/V38/V38.1 no reconocida; no se modificará Nginx.' >&2
  exit 1
fi
OLD=${CANDIDATES[0]}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST=/var/www/depofibra-crm-v2-real-v40-1-biblioteca-web-$STAMP
BACKUP=/var/backups/depofibra/v40-1-biblioteca-web-previa-$STAMP
CHANGED=0
cleanup() {
  rc=$?
  trap - EXIT
  if (( rc != 0 && CHANGED == 1 )); then
    echo 'ERROR: restaurando Nginx anterior.' >&2
    if sudo cp -p "$BACKUP/nginx.conf" "$CONF" && sudo nginx -t && sudo systemctl reload nginx; then
      echo 'Frontend anterior restaurado.' >&2
    else
      echo "REVISIÓN MANUAL URGENTE: copia en $BACKUP/nginx.conf" >&2
    fi
  fi
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
sudo -v
[[ $(node -p 'process.versions.node.split(".")[0]') == 22 ]]
[[ $(readlink -f /etc/nginx/sites-enabled/depofibra-panel) == "$CONF" ]]
URL=https://panel.depofibra.com
CURL=(curl --noproxy '*' --resolve panel.depofibra.com:443:127.0.0.1 --max-time 15)
health() {
  sudo systemctl is-active --quiet depofibra-crm-v2-api.service
  sudo systemctl is-active --quiet depofibra-google-sync.timer
  "${CURL[@]}" -fsS "$URL/api/health" >/dev/null
  for path in /api/me /api/workspace /api/opportunities /api/admin/users /api/account/profile /api/google-analytics /api/office/orders; do
    [[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL$path") == 401 ]] || return 1
  done
}
guard() {
  [[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
  sudo test -s "$OLD/index.html"
  sudo grep -Fq "limit_req zone=depofibra_auth_v30 burst=4 nodelay;" "$CONF"
  sudo grep -Fq "limit_req_status 429;" "$CONF"
  [[ $(sudo git hash-object /opt/depofibra-crm-v2-api/src/http.mjs) == 435c719ec326088f5de356b36e2aa45e0ca8bb8f ]]
  [[ $(sudo git hash-object /opt/depofibra-crm-v2-api/src/google-analytics.mjs) == 77a789647abe4f22e91f2443198bdaadaa9f071b ]]
  sudo nginx -t
  health
}
guard
cd "$SOURCE"
[[ -z $(git status --porcelain --untracked-files=no) ]]
bash -n "$HERE/install-atmosfera-v32.sh"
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
# Validar URLs de origen sin copiar archivos: HEAD HTTPS, mismo dominio, sin redirecciones.
mapfile -t MEDIA_URLS < <(node --input-type=module -e "import fs from 'node:fs'; for(const m of JSON.parse(fs.readFileSync('src/webMediaManifest.json','utf8'))) console.log('https://depofibra.com'+m.path)")
[[ ${#MEDIA_URLS[@]} -eq 36 ]]
FAILED=0
for url in "${MEDIA_URLS[@]}"; do
  result=$(curl --noproxy '*' -sS -I --max-time 15 -o /dev/null -w '%{http_code} %{content_type}' "$url" || true)
  if [[ "$result" != '200 image/'* ]]; then printf 'IMAGEN NO VERIFICADA: %s (%s)\n' "$url" "$result" >&2; FAILED=$((FAILED+1)); fi
done
[[ $FAILED == 0 ]] || { echo 'No se activa: revisar las URLs de la web.' >&2; exit 1; }
echo 'URLS_WEB_VERIFICADAS_36_SIN_DESCARGA'
mapfile -t ASSETS < <(grep -oE '/assets/[^" ]+\.(js|css)' dist-real/index.html | sort -u)
(( ${#ASSETS[@]} > 0 ))
guard
read -r -p 'Compilación y pruebas correctas. ¿Activar V40.1 (biblioteca de imágenes web, sin cambios API/BD)? Escribe SI: ' APPROVAL
[[ "$APPROVAL" == SI ]]
guard
sudo test ! -e "$DEST"
sudo test ! -e "$BACKUP"
sudo install -d -m 755 "$DEST"
sudo cp -a dist-real/. "$DEST/"
sudo chown -R root:root "$DEST"
for asset in "${ASSETS[@]}"; do sudo -u www-data test -r "$DEST$asset"; done
sudo install -d -m 700 "$BACKUP"
sudo cp -p "$CONF" "$BACKUP/nginx.conf"
sudo cmp -s "$CONF" "$BACKUP/nginx.conf"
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
sudo grep -Fq 'limit_req zone=depofibra_auth_v30 burst=4 nodelay;' "$CONF"
CHANGED=0
printf '\nFRONTEND_BIBLIOTECA_WEB_V40_1_ACTIVADO\nCommit: %s\nFrontend: %s\nCopia Nginx: %s/nginx.conf\n' "$(git rev-parse HEAD)" "$DEST" "$BACKUP"
echo 'Recarga y abre Catálogo > Biblioteca multimedia. No se han almacenado imágenes, migrado la BD ni cambiado la API. V41 enlaces privados pendiente.'
