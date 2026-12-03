#!/usr/bin/env bash
# Actualiza exclusivamente frontend CRM: Inicio V24. Ejecutar en el VPS por Dirección.
# No modifica PostgreSQL, API, correo, usuarios, credenciales ni allowlist.
set -Eeuo pipefail
SHA=d357806f593dde96332f562a624998309a08f2a0
BRANCH=feat/crm-v23-configuracion-ux-20261203
CONF=/etc/nginx/sites-available/depofibra-panel
OLD="" # Se identifica la versión activa antes de compilar.
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
DEST=/var/www/depofibra-crm-v2-real-v24-dashboard-editorial-$STAMP
BACKUP=/var/backups/depofibra/v24-dashboard-editorial-previa-$STAMP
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
mapfile -t ROOTS < <(sudo sed -nE 's/^[[:space:]]*root[[:space:]]+([^;[:space:]]+);[[:space:]]*$/\1/p' "$CONF" | sort -u)
# Admitir la base gris V23 confirmada o el Inicio V24 anterior.
for root in "${ROOTS[@]}"; do
  if [[ "$root" == /var/www/depofibra-crm-v2-real-v23-soft-gray-20261203T114134Z || "$root" =~ ^/var/www/depofibra-crm-v2-real-v24-dashboard-(olivar-|editorial-)?[0-9]{8}T[0-9]{6}Z$ ]]; then
    [[ -z "$OLD" ]] || { echo "Más de una raíz candidata; cancelar." >&2; exit 1; }
    OLD="$root"
  fi
done
[[ -n "$OLD" ]] || { echo "La raíz instalada no es una base V23/V24 prevista; cancelar." >&2; exit 1; }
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
# Foto de Quentin Martinez (Pexels 29749221, licencia Pexels). Solo descarga en el servidor.
PHOTO="$WORK/olivar-andaluz.jpg"
PHOTO_URL="https://images.pexels.com/photos/29749221/pexels-photo-29749221.jpeg?auto=compress&cs=tinysrgb&w=1260"
PHOTO_FALLBACK="https://images.pexels.com/photos/29749221/pexels-photo-29749221/free-photo-of-breathtaking-andalusian-countryside-landscape.jpeg?auto=compress&dpr=1&h=750&w=1260"
if [[ -s "$OLD/dashboard/olivar-andaluz.jpg" ]]; then
  cp "$OLD/dashboard/olivar-andaluz.jpg" "$PHOTO"
elif ! curl -fsSL --retry 2 --max-time 45 --max-filesize 5000000 "$PHOTO_URL" -o "$PHOTO"; then
  curl -fsSL --retry 2 --max-time 45 --max-filesize 5000000 "$PHOTO_FALLBACK" -o "$PHOTO"
fi
node -e 'const b=require("node:fs").readFileSync(process.argv[1]);if(b.length<1024||b.length>5000000||b[0]!==255||b[1]!==216||b[2]!==255)throw new Error("La foto descargada no es un JPEG válido o excede el límite");' "$PHOTO"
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
install -d dist-real/dashboard
install -m 644 "$PHOTO" dist-real/dashboard/olivar-andaluz.jpg
[[ -s dist-real/dashboard/olivar-andaluz.jpg ]]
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
sudo -u www-data test -r "$DEST/dashboard/olivar-andaluz.jpg"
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
"${CURL[@]}" -fsS "$URL/dashboard/olivar-andaluz.jpg" -o "$WORK/served-photo.jpg"
cmp "$PHOTO" "$WORK/served-photo.jpg"
health
CHANGED=0
printf '\nFRONTEND_INICIO_EDITORIAL_ACTIVADO\nCommit: %s\nFrontend: %s\nCopia Nginx: %s/nginx.conf\n' "$SHA" "$DEST" "$BACKUP"
printf 'Comprobar cabecera editorial de Inicio y sus tres accesos. Resto de funciones y pantallas intacto.\n'
