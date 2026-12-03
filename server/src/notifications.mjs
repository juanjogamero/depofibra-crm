// V21: avisos internos sin datos de clientes en el correo.
// Los eventos son idempotentes a nivel de cola y solo se generan para Dirección,
// con correo previamente verificado y avisos habilitados.
const datePattern = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const uuidLike = /^[0-9a-z-]{1,120}$/i;

export function localDateMadrid(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}
export function nextDate(date) {
  if (!datePattern.test(date)) throw new Error('Fecha inválida');
  const value = new Date(date + 'T12:00:00Z');
  if (Number.isNaN(value.getTime())) throw new Error('Fecha inválida');
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}
export function newOpportunityIds(previousState, nextState) {
  const previous = new Set((previousState?.opportunities || [])
    .filter(x => x && typeof x.id === 'string').map(x => x.id));
  return [...new Set((nextState?.opportunities || [])
    .filter(x => x && typeof x.id === 'string' && uuidLike.test(x.id)
      && !x.deletedAt && !previous.has(x.id))
    .map(x => x.id))];
}
// No crear alertas por importar registros antiguos o guardar sin cambios.
const orderKinds=Object.freeze({
 'En fabricación':'order_started','Preparado':'order_ready','En tránsito':'order_shipped','Entregado':'order_delivered'
});
const phases=['Pendiente','Confirmando detalles','En fabricación','Preparado','En tránsito','Entregado'];
export function orderTransitions(previousState,nextState) {
 const prior=new Map((previousState?.orders||[]).filter(o=>o&&typeof o.id==='string').map(o=>[o.id,o.factory]));
 const events=[];
 for(const o of nextState?.orders||[]){
  if(!o||typeof o.id!=='string'||!uuidLike.test(o.id)||!prior.has(o.id))continue;
  const before=phases.indexOf(prior.get(o.id)),after=phases.indexOf(o.factory);
  if(before>=0&&after===before+1&&Object.hasOwn(orderKinds,o.factory))events.push({kind:orderKinds[o.factory],entityId:o.id});
 }
 return events;
}
export function dueItems(state, today = localDateMadrid()) {
  const dates = new Set([today, nextDate(today)]);
  const result = [];
  for (const x of state?.opportunities || []) {
    if (x && typeof x.id === 'string' && uuidLike.test(x.id)
      && !x.deletedAt && !['Aceptada', 'Perdida'].includes(x.status)
      && typeof x.nextDate === 'string' && dates.has(x.nextDate)) {
      result.push({ kind: 'opportunity_due', entityId: x.id, dueDate: x.nextDate });
    }
  }
  for (const x of state?.quotes || []) {
    if (x && typeof x.id === 'string' && uuidLike.test(x.id)
      && !x.archivedAt && x.status === 'Enviado'
      && typeof x.validUntil === 'string' && dates.has(x.validUntil)) {
      result.push({ kind: 'quote_expiry', entityId: x.id, dueDate: x.validUntil });
    }
  }
  for (const x of state?.tasks || []) {
    if (x && typeof x.id === 'string' && uuidLike.test(x.id) && !x.done
      && typeof x.due === 'string' && dates.has(x.due)) {
      result.push({ kind: 'task_due', entityId: x.id, dueDate: x.due });
    }
  }
  return result;
}
// INSERT no proporciona acceso a terceros: solo destino existente en crm.users.
// Las consultas deben ejecutarse dentro de la misma transacción del cambio
// que originó el aviso.
export async function queueEvent(client, kind, entityId, dueDate = null) {
  if (!['new_opportunity', 'opportunity_due', 'task_due', 'quote_expiry','order_started','order_ready','order_shipped','order_delivered'].includes(kind)
    || !uuidLike.test(entityId)) throw new Error('Tipo de evento inválido');
  const keyPrefix = kind === 'new_opportunity' ? 'new' : kind;
  const eventPart = dueDate ? `:${dueDate}` : '';
  await client.query(`
    INSERT INTO crm.email_outbox(event_key,user_id,kind,entity_id,due_date)
    SELECT ($1 || ':' || u.id::text),u.id,$2,$3,$4::date
      FROM crm.users u
     WHERE u.role='direccion' AND u.active=true
       AND u.email IS NOT NULL AND u.email_verified_at IS NOT NULL
       AND u.email_alerts_enabled=true
    ON CONFLICT(event_key) DO NOTHING
  `, [`${keyPrefix}:${entityId}${eventPart}`,kind,entityId,dueDate]);
}
