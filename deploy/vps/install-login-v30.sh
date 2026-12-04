#!/usr/bin/env bash
# V30.1: solo presentación de acceso real sobre V29 o V30 inicial. API/BD intactas.
set -Eeuo pipefail
HERE=$(cd -- "$(dirname -- "$0")" && pwd)
SOURCE=$(cd -- "$HERE/../.." && pwd)
CONF=/etc/nginx/sites-available/depofibra-panel
# Admitir únicamente las raíces de las dos versiones conocidas.
mapfile -t ROOTS < <(sudo sed -nE 's/^[[:space:]]*root[[:space:]]+([^;[:space:]]+);[[:space:]]*$/\1/p' "$CONF")
mapfile -t CANDIDATES < <(printf '%s\n' "${ROOTS[@]}" | grep -E '^/var/www/depofibra-crm-v2-real-v(29-google-web-seo-20261204T064153Z|30-login-[0-9]{8}T[0-9]{6}Z)
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST=/var/www/depofibra-crm-v2-real-v30-1-fluidez-$STAMP
BACKUP=/var/backups/depofibra/v30-1-fluidez-previa-$STAMP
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
  [[ $(sudo git hash-object /opt/depofibra-crm-v2-api/src/google-analytics.mjs) == 86a2993a06186daf5ee6979844e5932c0c81732f ]]
  sudo nginx -t
  health
}
guard
cd "$SOURCE"
[[ -z $(git status --porcelain --untracked-files=no) ]]
bash -n "$HERE/install-login-v30.sh"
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
guard
read -r -p 'Compilación y pruebas correctas. ¿Activar SOLO diseño de acceso V30.1 Fluidez? Escribe SI: ' APPROVAL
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
printf '\nFRONTEND_LOGIN_V30_1_FLUIDEZ_ACTIVADO\nCommit: %s\nFrontend: %s\nCopia Nginx: %s/nginx.conf\n' "$(git rev-parse HEAD)" "$DEST" "$BACKUP"
echo 'Pendiente comprobar login, recuperación, errores y acceso desde móvil/escritorio; sin registrar clientes reales.'
 || true)
if (( ${#CANDIDATES[@]} != 1 )); then
  echo 'Raíz V29/V30 anterior no reconocida; no se modificará Nginx.' >&2
  exit 1
fi
OLD=${CANDIDATES[0]}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST=/var/www/depofibra-crm-v2-real-v30-login-$STAMP
BACKUP=/var/backups/depofibra/v30-login-previa-$STAMP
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
  for path in /api/workspace /api/admin/users /api/account/profile /api/google-analytics; do
    [[ $("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' "$URL$path") == 401 ]] || return 1
  done
}
guard() {
  [[ $(sudo grep -Fc "root $OLD;" "$CONF") == 1 ]]
  sudo test -s "$OLD/index.html"
  sudo grep -Fq "limit_req zone=depofibra_auth_v30 burst=4 nodelay;" "$CONF"
  sudo grep -Fq "limit_req_status 429;" "$CONF"
  [[ $(sudo git hash-object /opt/depofibra-crm-v2-api/src/http.mjs) == 435c719ec326088f5de356b36e2aa45e0ca8bb8f ]]
  [[ $(sudo git hash-object /opt/depofibra-crm-v2-api/src/google-analytics.mjs) == 86a2993a06186daf5ee6979844e5932c0c81732f ]]
  sudo nginx -t
  health
}
guard
cd "$SOURCE"
[[ -z $(git status --porcelain --untracked-files=no) ]]
bash -n "$HERE/install-login-v30.sh"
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
guard
read -r -p 'Compilación y pruebas correctas. ¿Activar SOLO diseño de acceso V30? Escribe SI: ' APPROVAL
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
printf '\nFRONTEND_LOGIN_V30_ACTIVADO\nCommit: %s\nFrontend: %s\nCopia Nginx: %s/nginx.conf\n' "$(git rev-parse HEAD)" "$DEST" "$BACKUP"
echo 'Pendiente comprobar login, recuperación, errores y acceso desde móvil/escritorio; sin registrar clientes reales.'
