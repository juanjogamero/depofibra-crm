import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { Database } from '../src/database.mjs';
import { createApiServer } from '../src/http.mjs';
import { hashPassword,makeSession } from '../src/security.mjs';
import { processAccountMail } from '../src/accounts.mjs';
import { emptyWorkspace } from '../src/workspace-store.mjs';

test('V23 PG: enlace verificado, invitación, reset de un solo uso, caducidad, sesión revocada, permisos y auditoría', {
 skip:!process.env.TEST_ADMIN_DATABASE_URL||!process.env.CRM_DATABASE_URL
},async()=>{
 const admin=new pg.Pool({connectionString:process.env.TEST_ADMIN_DATABASE_URL});
 const db=new Database({testConnectionString:process.env.CRM_DATABASE_URL});
 const oldFlag=process.env.CRM_ACCOUNT_MAIL_ENABLED;
 const origin='https://crm.example.test';
 const oldPassword='solo-ci-direccion-2026-password';
 const officePassword='solo-ci-oficina-2026-password';
 const changedPassword='solo-ci-restablecida-2026-password';
 const mails=[];
 const mail={sender:'qa@example.invalid',transport:{sendMail:async m=>{mails.push(m);return {accepted:[m.to]};}}};
 let server,dirId,officeId;
 const token=()=>mails.at(-1).text.match(/\/([A-Za-z0-9_-]{43})\n/)[1];
 try{
  // Other historical workflows do not apply 006.
  if(!(await admin.query("SELECT to_regclass('crm.account_tokens') AS t")).rows[0].t)return;
  process.env.CRM_ACCOUNT_MAIL_ENABLED='1';
  dirId=(await admin.query("INSERT INTO crm.users(username,password_hash,role) VALUES('qa_v23_admin',$1,'direccion') RETURNING id",[await hashPassword(oldPassword)])).rows[0].id;
  server=createApiServer(db,origin);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port;
  const call=(path,data,cookie,method=data===undefined?'GET':'POST')=>fetch(url+path,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(data!==undefined?{'Content-Type':'application/json'}:{})},...(data!==undefined?{body:JSON.stringify(data)}:{})});
  const login=async(identifier,password)=>{const r=await call('/api/login',{identifier,password});assert.equal(r.status,200);return r.headers.get('set-cookie').split(';')[0];};
  const dirCookie=await login('qa_v23_admin',oldPassword);
  assert.equal((await call('/api/account/link',{email:'dir-v23@example.invalid',password:oldPassword},dirCookie)).status,200);
  assert.equal((await call('/api/login',{identifier:'dir-v23@example.invalid',password:oldPassword})).status,401);
  assert.equal(await processAccountMail(db.pool,mail,origin),1);
  assert.equal(mails[0].to,'dir-v23@example.invalid');
  const verify=token();
  assert.equal((await call('/api/account/redeem',{token:verify})).status,200);
  assert.equal((await call('/api/account/redeem',{token:verify})).status,400);
  const emailCookie=await login('dir-v23@example.invalid',oldPassword);
  const created=await call('/api/admin/users',{username:'qa_v23_office',email:'office-v23@example.invalid'},emailCookie);
  assert.equal(created.status,201);officeId=(await created.json()).id;
  assert.equal(await processAccountMail(db.pool,mail,origin),1);
  const invite=token();
  assert.equal((await call('/api/account/redeem',{token:invite,password:officePassword})).status,200);
  let officeCookie=await login('office-v23@example.invalid',officePassword);
  for(const path of ['/api/workspace','/api/admin/users','/api/admin/activity','/api/opportunities']){
   assert.equal((await call(path,undefined,officeCookie)).status,403);
  }
  const state={...emptyWorkspace(),orders:[{id:'PED-QA',product:'PRFV',capacity:'10000',factory:'Pendiente',deliveryDate:'',amount:1000,commission:80,buyerName:'no exponer'}]};
  assert.equal((await call('/api/workspace',{version:0,state},emailCookie,'PUT')).status,200);
  const orders=await (await call('/api/office/orders',undefined,officeCookie)).json();
  assert.deepEqual(orders.orders,[{id:'PED-QA',product:'PRFV',capacity:'10000',factory:'Pendiente',deliveryDate:''}]);
  const alertFlag=process.env.CRM_ALERTS_ENABLED;
  try{
   process.env.CRM_ALERTS_ENABLED='1';
   assert.equal((await call('/api/account/alerts',{enabled:true},emailCookie)).status,200);
   const second={...state,orders:[{...state.orders[0],factory:'Confirmando detalles'}]};
   assert.equal((await call('/api/workspace',{version:1,state:second},emailCookie,'PUT')).status,200);
   const third={...second,orders:[{...second.orders[0],factory:'En fabricación'}]};
   assert.equal((await call('/api/workspace',{version:2,state:third},emailCookie,'PUT')).status,200);
   assert.equal((await call('/api/workspace',{version:3,state:third},emailCookie,'PUT')).status,200);
   assert.equal(Number((await admin.query("SELECT count(*) AS n FROM crm.email_outbox WHERE user_id=$1 AND kind='order_started'",[dirId])).rows[0].n),1);
  }finally{if(alertFlag===undefined)delete process.env.CRM_ALERTS_ENABLED;else process.env.CRM_ALERTS_ENABLED=alertFlag;}
  const unknown=await call('/api/account/reset-request',{email:'unknown@example.invalid'});
  const known=await call('/api/account/reset-request',{email:'office-v23@example.invalid'});
  assert.deepEqual(await unknown.json(),await known.json());
  assert.equal(await processAccountMail(db.pool,mail,origin),1);
  const reset=token();
  assert.equal((await call('/api/account/redeem',{token:reset,password:changedPassword})).status,200);
  assert.equal((await call('/api/me',undefined,officeCookie)).status,401);
  assert.equal((await call('/api/account/redeem',{token:reset,password:oldPassword})).status,400);
  assert.equal((await call('/api/login',{identifier:'office-v23@example.invalid',password:officePassword})).status,401);
  officeCookie=await login('office-v23@example.invalid',changedPassword);
  // Expiry independent of consumption.
  const expired=makeSession();
  await admin.query("INSERT INTO crm.account_tokens(token_hash,user_id,purpose,email,created_at,expires_at) VALUES($1,$2,'reset','office-v23@example.invalid',now()-interval '2 hours',now()-interval '1 hour')",[expired.hash,officeId]);
  assert.equal((await call('/api/account/redeem',{token:expired.token,password:oldPassword})).status,400);
  assert.equal((await call('/api/admin/users/'+officeId,{action:'disable'},emailCookie)).status,200);
  assert.equal((await call('/api/me',undefined,officeCookie)).status,401);
  assert.equal((await call('/api/login',{identifier:'office-v23@example.invalid',password:changedPassword})).status,401);
  const activity=await (await call('/api/admin/activity',undefined,emailCookie)).json();
  for(const action of ['email_verified','user_created','account_activated','password_reset','user_disable','created'])assert.ok(activity.items.some(e=>e.action===action),action);
  assert.ok(activity.items.some(e=>e.resource==='orders'&&e.resource_id==='PED-QA'));
  assert.ok(!JSON.stringify(activity).includes(changedPassword));
  await assert.rejects(db.pool.query('DELETE FROM crm.activity_log'),e=>e.code==='42501');
 }finally{
  if(server)await new Promise(r=>server.close(r));
  if(oldFlag===undefined)delete process.env.CRM_ACCOUNT_MAIL_ENABLED;else process.env.CRM_ACCOUNT_MAIL_ENABLED=oldFlag;
  await db.close();
  if(dirId){
   const ids=[dirId,...(officeId?[officeId]:[])];
   await admin.query('DELETE FROM crm.business_workspace_events WHERE actor_id=ANY($1::uuid[])',[ids]);
   await admin.query('DELETE FROM crm.business_workspace WHERE updated_by=ANY($1::uuid[])',[ids]);
   for(const table of ['account_tokens','account_mail_jobs','sessions','email_outbox'])await admin.query('DELETE FROM crm.'+table+' WHERE user_id=ANY($1::uuid[])',[ids]);
   for(const table of ['activity_log','audit'])await admin.query('DELETE FROM crm.'+table+' WHERE actor_id=ANY($1::uuid[])',[ids]);
   await admin.query('DELETE FROM crm.users WHERE id=ANY($1::uuid[])',[ids]);
  }
  await admin.end();
 }
});
