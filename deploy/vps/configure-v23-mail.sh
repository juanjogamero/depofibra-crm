#!/usr/bin/env bash
# Solo después de validar V23 y revisar seguridad de Gmail.
# La contraseña de aplicación se lee en TTY sin eco. No pegarla en chat ni Git.
set +x
set -Eeuo pipefail
API=/opt/depofibra-crm-v2-api
SERVICE=depofibra-crm-v2-api
DIR=/etc/depofibra
MAIL="$DIR/crm-v23-mail.env"
FLAGS="$DIR/crm-v23-mail-flags.env"
DROP="/etc/systemd/system/$SERVICE.service.d/90-v23-mail.conf"
WORKER=/etc/systemd/system/depofibra-crm-v23-mail.service
TIMER=/etc/systemd/system/depofibra-crm-v23-mail.timer
sudo -v
sudo systemctl is-active --quiet "$SERVICE"
test "$(sudo -u postgres psql -X -At -d depofibra_crm_v2 -c "SELECT to_regclass('crm.account_tokens') IS NOT NULL")" = t
for file in "$MAIL" "$FLAGS" "$DROP" "$WORKER" "$TIMER"; do
 if sudo test -e "$file"; then echo "Configuración existente: no sobrescribir $file"; exit 1; fi
done
echo "Revisa antes las alertas de seguridad de Google y la verificación en dos pasos."
read -r -p "¿Cuenta Google revisada, alertas resueltas y autorización de SMTP? Escribe SI: " approval </dev/tty
test "$approval" = SI
read -r -p "Correo Gmail remitente: " address </dev/tty
address=$(printf '%s' "$address" | tr '[:upper:]' '[:lower:]')
[[ "$address" =~ ^[a-z0-9._%+-]+@gmail\.com$ ]]
read -r -s -p "Contraseña de aplicación de Google (16 caracteres, no se verá): " secret </dev/tty
echo
secret=$(printf '%s' "$secret" | tr -d ' ')
[[ "$secret" =~ ^[a-zA-Z0-9]{16}$ ]]
sudo -v
rollback() {
 rc=$?
 trap - EXIT
 if [ "$rc" -ne 0 ]; then
  echo "Configuración de correo no completada; desactivando integración."
  sudo systemctl disable --now depofibra-crm-v23-mail.timer >/dev/null 2>&1 || true
  sudo systemctl stop depofibra-crm-v23-mail.service >/dev/null 2>&1 || true
  sudo rm -f "$MAIL" "$FLAGS" "$DROP" "$WORKER" "$TIMER"
  sudo systemctl daemon-reload || true
  sudo systemctl restart "$SERVICE" || true
 fi
 exit "$rc"
}
trap rollback EXIT
sudo install -d -m 755 "$DIR"
sudo install -m 600 /dev/null "$MAIL"
printf 'CRM_SMTP_HOST=smtp.gmail.com\nCRM_SMTP_PORT=587\nCRM_SMTP_USER=%s\nCRM_SMTP_FROM=%s\nCRM_SMTP_PASSWORD=%s\n' "$address" "$address" "$secret" | sudo tee "$MAIL" >/dev/null
unset secret
echo "1. Probando autenticación SMTP sin enviar mensajes"
sudo systemd-run --wait --collect --pipe --quiet -p User=depofibra_v2_api -p "EnvironmentFile=$MAIL" /usr/bin/node --input-type=module -e '
import nodemailer from "/opt/depofibra-crm-v2-api/node_modules/nodemailer/lib/nodemailer.js";
const transport=nodemailer.createTransport({host:process.env.CRM_SMTP_HOST,port:587,secure:false,requireTLS:true,auth:{user:process.env.CRM_SMTP_USER,pass:process.env.CRM_SMTP_PASSWORD},tls:{minVersion:"TLSv1.2"},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
try{await transport.verify();console.log("SMTP autenticado correctamente");}catch(e){console.error("SMTP no verificado:",e.code||"error");process.exitCode=1;}finally{transport.close();}
'
echo "2. Activando SOLO verificación, invitaciones y recuperación"
sudo install -m 600 /dev/null "$FLAGS"
printf 'CRM_ACCOUNT_MAIL_ENABLED=1\nCRM_ALERTS_ENABLED=0\n' | sudo tee "$FLAGS" >/dev/null
sudo install -d -m 755 "$(dirname "$DROP")"
printf '[Service]\nEnvironmentFile=%s\n' "$FLAGS" | sudo tee "$DROP" >/dev/null
sudo tee "$WORKER" >/dev/null <<UNIT
[Unit]
Description=Depofibra CRM V23 correo de cuentas y avisos
After=network-online.target postgresql.service
Wants=network-online.target
[Service]
Type=oneshot
User=depofibra_v2_api
WorkingDirectory=$API
Environment=CRM_ORIGIN=https://panel.depofibra.com
EnvironmentFile=$MAIL
EnvironmentFile=$FLAGS
ExecStart=/usr/bin/node $API/src/email-worker.mjs
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
UMask=0077
TimeoutStartSec=300
UNIT
sudo tee "$TIMER" >/dev/null <<'UNIT'
[Unit]
Description=Depofibra CRM V23 correo cada minuto
[Timer]
OnCalendar=*-*-* *:*:00
AccuracySec=10s
Persistent=true
Unit=depofibra-crm-v23-mail.service
[Install]
WantedBy=timers.target
UNIT
sudo systemd-analyze verify "$WORKER" "$TIMER"
sudo systemctl daemon-reload
sudo systemctl restart "$SERVICE"
sudo systemctl is-active --quiet "$SERVICE"
sudo systemctl start depofibra-crm-v23-mail.service
sudo systemctl enable --now depofibra-crm-v23-mail.timer
sudo systemctl is-active --quiet depofibra-crm-v23-mail.timer
CURL=(curl --noproxy '*' --resolve panel.depofibra.com:443:127.0.0.1 --max-time 15)
"${CURL[@]}" --retry 5 --retry-delay 2 --retry-connrefused -fsS https://panel.depofibra.com/api/health
test "$("${CURL[@]}" -sS -o /dev/null -w '%{http_code}' https://panel.depofibra.com/api/workspace)" = 401
trap - EXIT
echo
echo "SMTP AUTENTICADO Y WORKER ACTIVO. NO SE HA CONFIRMADO TODAVÍA ENTREGA EN BUZÓN."
echo "Entra como Dirección > Configuración > Acceso y seguridad; vincula y verifica tu correo."
echo "Avisos comerciales siguen desactivados hasta prueba de recepción y recuperación."
