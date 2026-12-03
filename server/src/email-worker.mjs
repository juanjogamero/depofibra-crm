// Ejecutar por temporizador systemd separado, nunca en el navegador.
// PRECONDICIÓN: migración 005, buzón verificado y configuración SMTP por env
// fuera de Git. No arranca desde main.mjs ni envía en el despliegue actual.
import { processAccountMail } from './accounts.mjs';
import nodemailer from 'nodemailer';
import { Database } from './database.mjs';
import { dueItems, queueEvent } from './notifications.mjs';

function requireEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error('Falta configuración SMTP: ' + name);
  return value.trim();
}
function smtpTransport() {
  const host = requireEnv('CRM_SMTP_HOST');
  const user = requireEnv('CRM_SMTP_USER');
  const pass = requireEnv('CRM_SMTP_PASSWORD');
  const port = Number(process.env.CRM_SMTP_PORT || '587');
  if (![465,587].includes(port)) throw new Error('Puerto SMTP no permitido');
  const from = requireEnv('CRM_SMTP_FROM');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(from)) throw new Error('Remitente SMTP inválido');
  return {
    sender: from,
    transport: nodemailer.createTransport({
      host, port, secure: port === 465,
      requireTLS: port === 587,
      auth: { user, pass },
      tls: { minVersion: 'TLSv1.2' },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      disableFileAccess: true,
      disableUrlAccess: true
    })
  };
}
export function emailText(kind, dueDate) {
  if (kind === 'new_opportunity') {
    return {
      subject: 'Depofibra CRM · Nueva oportunidad',
      text: 'Se ha registrado una nueva oportunidad. Entra al panel privado para revisarla.'
    };
  }
  const orderLabels={order_started:'Fabricación iniciada',order_ready:'Pedido preparado',order_shipped:'Pedido en tránsito',order_delivered:'Pedido entregado'};
  if(Object.hasOwn(orderLabels,kind))return {subject:'Depofibra CRM · '+orderLabels[kind],text:'Se ha registrado un cambio de fase de pedido. Consulta el panel privado para comprobarlo.'};
  const label = kind === 'opportunity_due' ? 'seguimiento comercial'
    : kind === 'quote_expiry' ? 'presupuesto con vigencia a punto de terminar' : 'tarea pendiente';
  return {
    subject: 'Depofibra CRM · Recordatorio pendiente',
    text: `Tienes un ${label} con fecha ${dueDate || 'próxima'}. Revísalo en el panel privado.`
  };
}
async function enqueueDue(pool) {
  const loaded = await pool.query('SELECT state FROM crm.business_workspace WHERE workspace_id=1');
  const state = loaded.rows[0]?.state;
  if (!state) return;
  const items = dueItems(state);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const item of items) {
      await queueEvent(client, item.kind, item.entityId, item.dueDate);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
async function dispatch(pool, mail) {
  let total = 0;
  while (total < 50) {
    const client = await pool.connect();
    let claimed = false;
    try {
      await client.query('BEGIN');
      const selected = await client.query(`
        SELECT q.id,q.kind,q.due_date,u.email
          FROM crm.email_outbox q
          JOIN crm.users u ON u.id=q.user_id
         WHERE q.sent_at IS NULL AND q.attempts<8
           AND q.next_attempt_at<=now()
           AND u.active=true AND u.role='direccion'
           AND u.email IS NOT NULL AND u.email_verified_at IS NOT NULL
           AND u.email_alerts_enabled=true
         ORDER BY q.next_attempt_at,q.id
         LIMIT 1 FOR UPDATE OF q SKIP LOCKED
      `);
      const notice = selected.rows[0];
      if (!notice) { await client.query('COMMIT'); break; }
      claimed = true;
      const message = emailText(notice.kind, notice.due_date
        ? (notice.due_date instanceof Date ? notice.due_date.toISOString().slice(0,10) : String(notice.due_date).slice(0,10)) : null);
      try {
        const accepted = await mail.transport.sendMail({
          from: mail.sender, to: notice.email,
          subject: message.subject,
          text: message.text + '\n\nhttps://panel.depofibra.com/\n',
          disableFileAccess: true, disableUrlAccess: true
        });
        if (!accepted.accepted?.length) throw Object.assign(new Error('SMTP no aceptó destinatario'),{code:'SMTP_REJECTED'});
        await client.query(`
          UPDATE crm.email_outbox SET attempts=attempts+1,sent_at=now(),
            last_error_code=NULL WHERE id=$1`, [notice.id]);
      } catch (error) {
        const code = typeof error?.code === 'string' ? error.code.slice(0,40) : 'SMTP_ERROR';
        await client.query(`
          UPDATE crm.email_outbox SET attempts=attempts+1,
            next_attempt_at=now()+(LEAST(1440,5*power(2,LEAST(attempts,6))) * interval '1 minute'),
            last_error_code=$2
           WHERE id=$1`, [notice.id, code]);
        console.error('Aviso SMTP no entregado al proveedor:', code);
      }
      await client.query('COMMIT');
      total++;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
    if (!claimed) break;
  }
  return total;
}
async function main() {
  if (process.env.CRM_ALERTS_ENABLED !== '1' && process.env.CRM_ACCOUNT_MAIL_ENABLED !== '1') {
    throw new Error('El envío está DESACTIVADO. Requiere aprobación y CRM_ALERTS_ENABLED=1');
  }
  const mail = smtpTransport(); // validación antes de cualquier cambio de cola
  const database = new Database();
  try {
    await database.health();
    if(process.env.CRM_ACCOUNT_MAIL_ENABLED==='1') {
      const origin=process.env.CRM_ORIGIN;
      if(!origin||!/^https:\/\/[^/]+$/.test(origin))throw new Error('CRM_ORIGIN requerido');
      await processAccountMail(database.pool,mail,origin);
    }
    let total=0;
    if(process.env.CRM_ALERTS_ENABLED==='1'){await enqueueDue(database.pool);total=await dispatch(database.pool,mail);}
    console.log('Proceso de avisos finalizado. Intentos de entrega:', total);
  } finally {
    mail.transport.close();
    await database.close();
  }
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  main().catch(error => {
    console.error('Avisos CRM no ejecutados:', error?.code || error?.message || 'Error');
    process.exitCode = 1;
  });
}
