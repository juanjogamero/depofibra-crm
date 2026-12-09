import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {Database} from '../src/database.mjs';
import {createApiServer} from '../src/http.mjs';
import {makeSession,tokenHash} from '../src/security.mjs';
import {emptyWorkspace} from '../src/workspace-store.mjs';
const origin='https://crm.example.test';
test('V41 PostgreSQL: create, hash-only, expire, revoke, roles, no workspace changes',{skip:process.env.CRM_V41_INTEGRATION_TEST!=='1'||process.env.NODE_ENV!=='test'||process.env.CRM_INTEGRATION_TEST!=='1'||!process.env.TEST_ADMIN_DATABASE_URL||!process.env.CRM_DATABASE_URL},async()=>{
 const u=new URL(process.env.TEST_ADMIN_DATABASE_URL);assert.ok(['127.0.0.1','localhost'].includes(u.hostname)&&u.pathname==='/depofibra_crm_v2'&&u.username==='postgres');
 const admin=new pg.Pool({connectionString:process.env.TEST_ADMIN_DATABASE_URL});const db=new Database({testConnectionString:process.env.CRM_DATABASE_URL});
 let server,dirId,officeId;
 try{
 assert.ok((await admin.query("SELECT to_regclass('crm.commercial_sheets') AS t")).rows[0].t);
 const user=async(name,role)=>(await admin.query('INSERT INTO crm.users(username,password_hash,role) VALUES($1,$2,$3) RETURNING id',[name,'x'.repeat(64),role])).rows[0].id;
 dirId=await user('qa_v41_dir','direccion');officeId=await user('qa_v41_office','oficina');
 const state={...emptyWorkspace(),productCategories:[{id:'cat',name:'Depósitos verticales base plana'}],products:[{id:'a',categoryId:'cat',active:true,diameterMm:1700,price:850,salePriceConfigured:true,description:'PRIVATE_SENTINEL'}]};
 await admin.query('INSERT INTO crm.business_workspace(workspace_id,version,state,updated_by) VALUES(1,1,$1,$2)',[state,dirId]);
 const login=async id=>{const t=makeSession();await admin.query("INSERT INTO crm.sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[t.hash,id]);return t;};
 const dir=await login(dirId),office=await login(officeId);
 server=createApiServer(db,origin);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const call=(p,t=null,method='GET',body)=>fetch(url+p,{method,headers:{Origin:origin,...(t?{Cookie:'crm_session='+t.token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data={productId:'a',title:'Ficha QA',capacity:'5.000 L',description:'Pública',equipment:[],dimensions:['diameterMm'],images:[],includePrice:false,days:7,verified:true,expected:{dimensions:[{key:'diameterMm',mm:1700}],price:null}};
 const create=()=>call('/api/commercial-sheets',dir,'POST',data);
 assert.equal((await call('/api/commercial-sheets',office,'POST',data)).status,403);
 const created=await create();assert.equal(created.status,201);const a=await created.json();
 const stored=(await admin.query('SELECT token_hash,snapshot FROM crm.commercial_sheets WHERE id=$1',[a.id])).rows[0];assert.equal(stored.token_hash,tokenHash(a.token));assert.notEqual(stored.token_hash,a.token);
 const list=await (await call('/api/commercial-sheets',dir)).json();assert.doesNotMatch(JSON.stringify(list),/token_hash|PRIVATE_SENTINEL/);assert.ok(!JSON.stringify(list).includes(a.token));
 const read=t=>call('/api/public-sheet',null,'POST',{token:t});
 const page=await read(a.token);assert.equal(page.status,200);const payload=await page.json();assert.equal(payload.sheet.price,null);assert.doesNotMatch(JSON.stringify(payload),/PRIVATE_SENTINEL|productId|token_hash/);
 assert.equal((await call('/api/commercial-sheets/'+a.id+'/revoke',office,'POST')).status,403);
 assert.equal((await call('/api/commercial-sheets/'+a.id+'/revoke',dir,'POST')).status,200);
 assert.equal((await read(a.token)).status,404);
 const b=await (await create()).json();
 await admin.query("UPDATE crm.commercial_sheets SET created_at=now()-interval '2 days',expires_at=now()-interval '1 day' WHERE id=$1",[b.id]);
 assert.equal((await read(b.token)).status,404);
 assert.equal(Number((await admin.query('SELECT version FROM crm.business_workspace WHERE workspace_id=1')).rows[0].version),1);
 }finally{
 if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}
 if(dirId){await admin.query('DELETE FROM crm.commercial_sheets WHERE created_by=$1',[dirId]);await admin.query('DELETE FROM crm.business_workspace WHERE workspace_id=1 AND updated_by=$1',[dirId]);}
 if(dirId||officeId){const ids=[dirId,officeId].filter(Boolean);await admin.query('DELETE FROM crm.activity_log WHERE actor_id=ANY($1::uuid[])',[ids]);await admin.query('DELETE FROM crm.users WHERE id=ANY($1::uuid[])',[ids]);}
 await db.close();await admin.end();
 }
});
