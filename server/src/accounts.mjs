import { makeSession, hashPassword, verifyPassword, tokenHash } from './security.mjs';
import { isUuid } from './opportunities-store.mjs';
const emailPattern=/^[a-z0-9._%+!-]+@[a-z0-9.-]+[.][a-z]{2,}$/;
export function normalizeEmail(value) {
 const email=typeof value==='string'?value.trim().toLowerCase():'';
 if(email.length>254||!emailPattern.test(email)) throw invalid();
 return email;
}
const invalid=(status=400)=>Object.assign(new Error('account_request'),{status});
const enabled=()=>process.env.CRM_ACCOUNT_MAIL_ENABLED==='1';
async function tx(pool,fn) {
 const c=await pool.connect();try{await c.query('BEGIN');const result=await fn(c);await c.query('COMMIT');return result;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
}
async function audit(c,actor,action,resource,id='') {
 await c.query('INSERT INTO crm.activity_log(actor_id,actor_role,action,resource,resource_id) VALUES($1,$2,$3,$4,$5)',[actor.id,actor.role,action,resource,id]);
}
async function queue(c,id,purpose) {
 // Caller holds user row lock. Pending and recent requests are deduplicated.
 await c.query("INSERT INTO crm.account_mail_jobs(user_id,purpose) SELECT $1,$2 WHERE NOT EXISTS (SELECT 1 FROM crm.account_mail_jobs WHERE user_id=$1 AND purpose=$2 AND (created_at>now()-interval '10 minutes' OR (processed_at IS NULL AND attempts<5)))",[id,purpose]);
}
async function own(c,id) {
 const u=(await c.query('SELECT * FROM crm.users WHERE id=$1 FOR UPDATE',[id])).rows[0];
 if(!u?.active)throw invalid(403);
 return u;
}
export async function accountOverview(pool,principal) {
 const p=(await pool.query('SELECT username,email,email_verified_at,email_alerts_enabled FROM crm.users WHERE id=$1',[principal.id])).rows[0];
 return {...p,mailEnabled:enabled(),alertsEnabled:process.env.CRM_ALERTS_ENABLED==='1'};
}
export async function linkEmail(pool,principal,input) {
 if(!enabled())throw invalid(503);
 const email=normalizeEmail(input?.email);
 if(typeof input?.password!=='string'||input.password.length>1024)throw invalid();
 return tx(pool,async c=>{
  const u=await own(c,principal.id);
  if(u.role!=='direccion'||u.email_verified_at||!await verifyPassword(input.password,u.password_hash))throw invalid(403);
  if(u.email&&u.email!==email)throw invalid(409); // Initial association only; no self-service change of verified identity.
  await c.query('UPDATE crm.users SET email=$2 WHERE id=$1',[u.id,email]);
  await queue(c,u.id,'verify');
  await audit(c,u,'email_verification_requested','account',u.id);
 });
}
export async function requestReset(pool,input) {
 const email=normalizeEmail(input?.email);
 if(!enabled())throw invalid(503);
 await tx(pool,async c=>{
  const u=(await c.query('SELECT id FROM crm.users WHERE email=$1 AND active AND email_verified_at IS NOT NULL FOR UPDATE',[email])).rows[0];
  if(u)await queue(c,u.id,'reset');
 });
}
export async function redeemToken(pool,input) {
 const token=input?.token;
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))throw invalid();
 const hash=tokenHash(token);
 // Lock order: user first, then token. Both worker and admin follow same order.
 const hint=(await pool.query('SELECT user_id FROM crm.account_tokens WHERE token_hash=$1',[hash])).rows[0];
 if(!hint)throw invalid();
 return tx(pool,async c=>{
  const u=await own(c,hint.user_id);
  const t=(await c.query('SELECT * FROM crm.account_tokens WHERE token_hash=$1 AND used_at IS NULL AND expires_at>now() FOR UPDATE',[hash])).rows[0];
  if(!t||t.email!==u.email||(t.purpose==='reset'&&!u.email_verified_at)||(t.purpose!=='reset'&&u.email_verified_at))throw invalid();
  if(t.purpose==='verify'){
   await c.query('UPDATE crm.users SET email_verified_at=now() WHERE id=$1',[u.id]);
  }else{
   if(typeof input?.password!=='string'||input.password.length<14||input.password.length>1024)throw invalid();
   const password=await hashPassword(input.password);
   await c.query('UPDATE crm.users SET password_hash=$2,email_verified_at=coalesce(email_verified_at,now()),failed_attempts=0,locked_until=NULL WHERE id=$1',[u.id,password]);
   await c.query('UPDATE crm.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[u.id]);
  }
  await c.query('UPDATE crm.account_tokens SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[u.id]);
  await c.query('UPDATE crm.account_mail_jobs SET processed_at=now() WHERE user_id=$1 AND processed_at IS NULL',[u.id]);
  await audit(c,u,t.purpose==='verify'?'email_verified':t.purpose==='invite'?'account_activated':'password_reset','account',u.id);
  return {purpose:t.purpose};
 });
}
export async function setAlerts(pool,principal,input) {
 if(typeof input?.enabled!=='boolean')throw invalid();
 return tx(pool,async c=>{
  const u=await own(c,principal.id);
  if(u.role!=='direccion'||!u.email_verified_at)throw invalid(403);
  await c.query('UPDATE crm.users SET email_alerts_enabled=$2 WHERE id=$1',[u.id,input.enabled]);
  await audit(c,u,input.enabled?'alerts_enabled':'alerts_disabled','account',u.id);
 });
}
export async function listUsers(pool) {
 return (await pool.query('SELECT id,username,email,role,active,email_verified_at,email_alerts_enabled,last_login_at FROM crm.users ORDER BY created_at,id LIMIT 200')).rows;
}
export async function createOffice(pool,principal,input) {
 if(!enabled())throw invalid(503);
 const email=normalizeEmail(input?.email);
 const username=typeof input?.username==='string'?input.username.trim().toLowerCase():'';
 if(!/^[a-z0-9_.-]{3,64}$/.test(username))throw invalid();
 const unusable=await hashPassword(makeSession().token);
 return tx(pool,async c=>{
  const admin=await own(c,principal.id);if(admin.role!=='direccion')throw invalid(403);
  // Avoid ambiguous username/email logins; username never contains @.
  const u=(await c.query("INSERT INTO crm.users(username,email,password_hash,role,active) VALUES($1,$2,$3,'oficina',true) RETURNING id",[username,email,unusable])).rows[0];
  await queue(c,u.id,'invite');
  await audit(c,admin,'user_created','account',u.id);
  return {id:u.id};
 });
}
export async function manageOffice(pool,principal,id,input) {
 if(!isUuid(id)||!['disable','enable','invite'].includes(input?.action))throw invalid();
 return tx(pool,async c=>{
  const admin=await own(c,principal.id);if(admin.role!=='direccion')throw invalid(403);
  const u=(await c.query("SELECT * FROM crm.users WHERE id=$1 AND role='oficina' FOR UPDATE",[id])).rows[0];
  if(!u)throw invalid(404);
  if(input.action==='invite'){
   if(!enabled()||!u.active||u.email_verified_at)throw invalid();
   await queue(c,id,'invite');
  }else{
   await c.query('UPDATE crm.users SET active=$2 WHERE id=$1',[id,input.action==='enable']);
   if(input.action==='disable'){
    await c.query('UPDATE crm.sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[id]);
    await c.query('UPDATE crm.account_tokens SET used_at=now() WHERE user_id=$1 AND used_at IS NULL',[id]);
    await c.query('UPDATE crm.account_mail_jobs SET processed_at=now() WHERE user_id=$1 AND processed_at IS NULL',[id]);
   }
  }
  await audit(c,admin,'user_'+input.action,'account',id);
 });
}
export async function activity(pool) {
 return (await pool.query("SELECT a.at,u.username,a.actor_role AS role,a.action,a.resource,a.resource_id FROM crm.activity_log a JOIN crm.users u ON u.id=a.actor_id UNION ALL SELECT a.at,coalesce(u.username,'Usuario eliminado'),u.role,a.action,'session','' FROM crm.audit a LEFT JOIN crm.users u ON u.id=a.actor_id UNION ALL SELECT e.occurred_at,coalesce(u.username,'Usuario eliminado'),u.role,e.action,'legacy_opportunity',e.opportunity_id::text FROM crm.opportunity_events e LEFT JOIN crm.users u ON u.id=e.actor_id ORDER BY at DESC LIMIT 200")).rows;
}
// Deliberate allowlist: never send full workspace, amounts, commissions, contacts or internal notes.
export function officeOrders(state) {
 return (Array.isArray(state?.orders)?state.orders:[]).map(o=>({
  id:o.id,product:o.product,capacity:o.capacity,factory:o.factory,deliveryDate:o.deliveryDate
 }));
}
export async function officeView(pool,principal) {
 return tx(pool,async c=>{
  const u=await own(c,principal.id);if(u.role!=='oficina')throw invalid(403);
  const r=await c.query('SELECT state FROM crm.business_workspace WHERE workspace_id=1');
  await audit(c,u,'orders_viewed','orders');
  return {orders:officeOrders(r.rows[0]?.state)};
 });
}
export async function recordExport(pool,principal) {
 return tx(pool,async c=>{
  const u=await own(c,principal.id);if(u.role!=='direccion')throw invalid(403);
  const r=await c.query('SELECT version,state FROM crm.business_workspace WHERE workspace_id=1');
  await audit(c,u,'workspace_exported','workspace');
  return {version:Number(r.rows[0]?.version||0),state:r.rows[0]?.state||null};
 });
}
export async function processAccountMail(pool,mail,origin) {
 let processed=0;
 for(let i=0;i<20;i++){
  // Select candidate without a lock, then lock user before job to avoid deadlock.
  const hint=(await pool.query('SELECT id,user_id FROM crm.account_mail_jobs WHERE processed_at IS NULL AND attempts<5 AND next_attempt_at<=now() ORDER BY id LIMIT 1')).rows[0];
  if(!hint)break;
  const handled=await tx(pool,async c=>{
   const u=(await c.query('SELECT * FROM crm.users WHERE id=$1 FOR UPDATE',[hint.user_id])).rows[0];
   const j=(await c.query('SELECT * FROM crm.account_mail_jobs WHERE id=$1 AND processed_at IS NULL AND attempts<5 AND next_attempt_at<=now() FOR UPDATE',[hint.id])).rows[0];
   if(!j)return false;
   if(!u?.active||!u.email||(j.purpose==='reset'?!u.email_verified_at:!!u.email_verified_at)||Date.now()-new Date(j.created_at).getTime()>(j.purpose==='reset'?30*60*1000:24*60*60*1000)){
    await c.query('UPDATE crm.account_mail_jobs SET processed_at=now() WHERE id=$1',[j.id]);return true;
   }
   const t=makeSession();
   const path=j.purpose==='verify'?'verificar':'recuperar';
   const subject=j.purpose==='verify'?'Confirma tu correo':j.purpose==='invite'?'Activa tu cuenta':'Cambia tu contraseña';
   try{
    const result=await mail.transport.sendMail({from:mail.sender,to:u.email,subject:'Depofibra CRM · '+subject,text:subject+' en el enlace de un solo uso:\n\n'+origin+'/#/'+path+'/'+t.token+'\n\nSi no lo solicitaste, ignora el mensaje.',disableFileAccess:true,disableUrlAccess:true});
    if(!result.accepted?.length)throw new Error('not_accepted');
   }catch{
    await c.query("UPDATE crm.account_mail_jobs SET attempts=attempts+1,next_attempt_at=now()+interval '10 minutes' WHERE id=$1",[j.id]);return true;
   }
   await c.query('UPDATE crm.account_tokens SET used_at=now() WHERE user_id=$1 AND purpose=$2 AND used_at IS NULL',[u.id,j.purpose]);
   await c.query("INSERT INTO crm.account_tokens(token_hash,user_id,purpose,email,expires_at) VALUES($1,$2,$3,$4,now()+CASE WHEN $3='reset' THEN interval '30 minutes' ELSE interval '24 hours' END)",[t.hash,u.id,j.purpose,u.email]);
   await c.query('UPDATE crm.account_mail_jobs SET processed_at=now(),attempts=attempts+1 WHERE id=$1',[j.id]);
   return true;
  });
  if(handled)processed++;
 }
 return processed;
}
