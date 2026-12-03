#!/usr/bin/env bash
# Solo después de validar V23, cuenta Brevo y remitente.
# La clave SMTP se lee en TTY sin eco. No pegarla en chat ni Git.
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
echo "Brevo SMTP: usar remitente verificado y cuenta transaccional habilitada."
echo "No se solicita contraseña de Google ni acceso al buzón."
read -r -p "¿Autorizas el servicio de envío Brevo y has verificado el remitente? Escribe SI: " approval </dev/tty
test "$approval" = SI
read -r -p "Usuario SMTP que aparece en Brevo (no necesariamente tu Gmail): " smtp_user </dev/tty
[[ "$smtp_user" =~ ^[a-zA-Z0-9._%+!-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]
read -r -p "Correo remitente verificado en Brevo: " address </dev/tty
address=$(printf '%s' "$address" | tr '[:upper:]' '[:lower:]')
[[ "$address" =~ ^[a-z0-9._%+!-]+@[a-z0-9.-]+\.[a-z]{2,}$ ]]
read -r -p "Tu correo de prueba, de tu propiedad: " test_to </dev/tty
[[ "$test_to" =~ ^[a-zA-Z0-9._%+!-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$ ]]
read -r -s -p "Clave SMTP de Brevo (no se verá; NO clave API ni contraseña Gmail): " secret </dev/tty
echo
[[ "$secret" =~ ^[a-zA-Z0-9._-]{16,512}$ ]]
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
sudo install -o root -g root -m 600 /dev/null "$MAIL"
printf 'CRM_SMTP_HOST=smtp-relay.brevo.com\nCRM_SMTP_PORT=587\nCRM_SMTP_USER=%s\nCRM_SMTP_FROM=%s\nCRM_SMTP_PASSWORD=%s\n' "$smtp_user" "$address" "$secret" | sudo tee "$MAIL" >/dev/null
unset secret
echo "1. Probando autenticación SMTP y un mensaje sin datos de clientes"
sudo systemd-run --wait --collect --pipe --quiet -p User=depofibra_v2_api -p "EnvironmentFile=$MAIL" /usr/bin/node --input-type=module -e '
import nodemailer from "/opt/depofibra-crm-v2-api/node_modules/nodemailer/lib/nodemailer.js";
const transport=nodemailer.createTransport({host:process.env.CRM_SMTP_HOST,port:587,secure:false,requireTLS:true,auth:{user:process.env.CRM_SMTP_USER,pass:process.env.CRM_SMTP_PASSWORD},tls:{minVersion:"TLSv1.2"},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:15000});
try{await transport.verify();const receipt=await transport.sendMail({from:process.env.CRM_SMTP_FROM,to:process.argv[1],subject:"Depofibra CRM - prueba de correo",text:"Prueba tecnica del correo de la plataforma. No contiene datos de clientes ni enlaces de acceso.",disableFileAccess:true,disableUrlAccess:true});if(!receipt.accepted?.length)throw new Error("SMTP_REJECTED");console.log("SMTP autenticado y mensaje aceptado por proveedor");}catch(e){console.error("SMTP no verificado:",e.code||"error");process.exitCode=1;}finally{transport.close();}
' "$test_to"
read -r -p "¿Has recibido el correo de prueba en tu buzón (revisa también spam)? Escribe SI: " received </dev/tty
test "$received" = SI
echo "2. Activando SOLO verificación, invitaciones y recuperación"
sudo install -o root -g root -m 600 /dev/null "$FLAGS"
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
echo "SMTP BREVO AUTENTICADO, PRUEBA DE RECEPCIÓN CONFIRMADA POR OPERADOR Y WORKER ACTIVO."
echo "Entra como Dirección > Configuración > Acceso y seguridad; vincula y verifica tu correo."
echo "Avisos comerciales siguen desactivados hasta prueba de recepción y recuperación."
