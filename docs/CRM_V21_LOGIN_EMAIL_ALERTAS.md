# DEPOFIBRA CRM V21 · Acceso con email y avisos automáticos
Fecha: 01/12/2026 · Estado: DESARROLLADO EN RAMA, PENDIENTE QA/REVISIÓN/ACTIVACIÓN.
Proyecto base: V20 commit 55a74ba. No afecta al CRM publicado ni a la BD VPS mientras no se despliegue.

## Qué añade
- Login por **email previamente verificado** y contraseña scrypt existente. Mantiene el usuario legado para evitar bloquear a Dirección durante migración. No habilita registro libre ni roles Oficina.
- Campo opcional «Validez comercial» en los presupuestos. No confundir con archivado automático o vencimiento legal. Solo avisa por ofertas **Enviado** con fecha explícita.
- Avisos en servidor por nuevas oportunidades registradas en el CRM, seguimiento con fecha próxima, tareas y presupuestos enviados con vigencia explícita. Fecha Madrid, día del vencimiento y el anterior.
- Cola PostgreSQL transaccional con clave única por evento/destinatario; reintentos SMTP, consulta de estado y activación solo para correos confirmados del rol Dirección. No incluye datos personales/comerciales en el cuerpo; remite al acceso HTTPS autenticado.
- Worker SMTP independiente de la web. No envía nada salvo instalación explícita y CRM_ALERTS_ENABLED=1.

## Lo que NO está hecho
- NO hay correo ni proveedor SMTP configurado; no se ha enviado ninguna notificación. NO hay cuentas por correo activadas ni se ha asignado email real.
- No hay instalación en VPS, migración ejecutada, cambio de Nginx, API, PostgreSQL, DNS, backend, frontend publicado ni importación de clientes.
- El formulario de la web pública no crea automáticamente oportunidades en esta API; avisos de alta solo cubren registros efectivamente creados en CRM.
- No se ha construido recuperación de contraseña autoservicio, doble factor, verificación de correo por enlace ni administración de cuentas. Antes de abrir a Oficina o a usuarios externos, diseñar estas funciones y auditar rate limits, revocación, protección de datos y trazabilidad.
- Los emails son avisos de **sistema**; no sustituyen la comprobación humana ni significan envío al cliente. La aceptación SMTP significa recepción por proveedor, no entrega final en buzón.

## Secuencia de activación condicionada
1. Ejecutar CI aislada PostgreSQL 18, build real de React y pruebas de no regresión; revisar diff/SQL y aprobar PR. No fusionar a main de demo.
2. Congelar snapshot y restauración probada de **depofibra_crm_v2**. La base heredada **depofibra_crm** y admin.depofibra.com quedan fuera.
3. Aplicar 005_accounts_notifications.sql a depofibra_crm_v2, primero en staging y luego en el VPS únicamente con autorización y respaldo verificado. Migración falla si se repite o si falta el esquema V20.
4. Escoger proveedor de correo sin contratar ni pagar antes de aprobación. Configurar remitente del dominio y autentificación de dominio (SPF/DKIM/DMARC); poner secretos SMTP únicamente en EnvironmentFile del VPS, root-owned y permisos 0600. No enviar secretos ni contraseñas por chat o Git.
5. Dirección elige correo receptor y confirma control de ese buzón por un canal de confianza. Solo entonces administrador asigna email normalizado en crm.users, marca email_verified_at y habilita email_alerts_enabled expresamente. Verificar primero login real con correo+contraseña y posterior logout/reingreso; usuario anterior permanece como vía de retorno hasta cierre de QA.
6. Preparar worker separado con Node 22+, npm install del directorio server y servicio/timer systemd **no activo por defecto** con EnvironmentFile, User=depofibra_v2_api, WorkingDirectory correcto, ExecStart=node src/email-worker.mjs y OnCalendar cada 15 min. CRM_ALERTS_ENABLED=1 solo tras pruebas.
7. Crear oportunidades ficticias identificadas QA y comprobar: un correo por alta; sin duplicados al editar o recargar; alerta de tarea/seguimiento próximo; presupuesto Enviado con validUntil, excluye Borrador/aceptado; cambios de fecha no generan spam; opt-out; credenciales erróneas; ausencia de sesión; servidor de correo caído y reintentos. Validar cabeceras, SPF/DKIM/DMARC, cola sin mensajes pendientes anómalos y no exposición de datos.
8. Supervisar cola, horas locales y rechazos del proveedor; límite inicial 50 intentos por ejecución, 8 intentos por mensaje. Revisar política de retención y depuración del outbox.
9. Solo tras QA integral y seguridad (incluida la reversión de sesiones y restauración aislada) evaluar desbloqueo de clientes reales. Mantener el gate T-097 abierto hasta entonces.

## Variables privadas de entorno (ejemplo sin valores)
- CRM_ALERTS_ENABLED=0  (valor por defecto, no enviar)
- CRM_SMTP_HOST=<servidor SMTP del proveedor>
- CRM_SMTP_PORT=587    (STARTTLS obligatorio; también 465 TLS directo)
- CRM_SMTP_USER=<credencial dedicada>
- CRM_SMTP_PASSWORD=<secreto generado para la app, fuera de repositorio>
- CRM_SMTP_FROM=<correo del remitente autorizado>

## Limitaciones técnicas conocidas a verificar
- SMTP con patrón at-least-once: si el proceso cae tras aceptación de SMTP y antes de marcar enviado, cabe duplicado excepcional. La clave única evita duplicaciones de cola, no entrega exactamente una vez.
- La capa comercial de V20 sigue sobre un workspace JSONB versionado, sin eventos por entidad normalizados. Los avisos de nuevas oportunidades se generan desde el diff de IDs por guardado y desde el endpoint relacional separado.
- Las fechas de seguimientos/validez que no estén confirmadas no deben inventarse. Las fechas presentes en el CRM son datos de trabajo del operador.
- El acceso por email queda bloqueado hasta que la columna se rellene y se confirme la dirección. No registrar en Git una lista de buzones o credenciales.
- QA actual del propietario: comisión 0 «Sin comisión» y excluida de «Pagadas» CONFIRMADO POR PROPIETARIO; navegación Productos/Categorías/Atributos CONFIRMADA POR PROPIETARIO; creación/edición/persistencia APARENTA CORRECTO, queda revisión profunda pendiente. No cerrar T-097 ni habilitar clientes reales.

Referencias: bitácora CRM V2 REG-167 (01/12); OWASP Forgot Password Cheat Sheet (para fase de recuperación); Nodemailer SMTP transport documentación.
