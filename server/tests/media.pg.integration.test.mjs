import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {Database} from '../src/database.mjs';
import {createApiServer} from '../src/http.mjs';
import {makeSession} from '../src/security.mjs';
import {emptyWorkspace} from '../src/workspace-store.mjs';
const origin='https://crm.example.test';
test('V40 PG: store separate bytes, private preview/download, archive/restore and exact model binding',{skip:process.env.NODE_ENV!=='test'||process.env.CRM_INTEGRATION_TEST!=='1'||!process.env.TEST_ADMIN_DATABASE_URL||!process.env.CRM_DATABASE_URL},async()=>{
 const adminUrl=new URL(process.env.TEST_ADMIN_DATABASE_URL);
 assert.ok(['127.0.0.1','localhost'].includes(adminUrl.hostname)&&adminUrl.pathname==='/depofibra_crm_v2'&&adminUrl.username==='postgres');
 const admin=new pg.Pool({connectionString:process.env.TEST_ADMIN_DATABASE_URL});
 const db=new Database({testConnectionString:process.env.CRM_DATABASE_URL});
 let server,dirId,officeId;
 try{
 if(!(await admin.query("SELECT to_regclass('crm.media_assets') AS t")).rows[0].t)return;
 const user=async(name,role)=>(await admin.query('INSERT INTO crm.users(username,password_hash,role) VALUES($1,$2,$3) RETURNING id',[name,'x'.repeat(64),role])).rows[0].id;
 dirId=await user('qa_v40_dir','direccion');officeId=await user('qa_v40_office','oficina');
 const state={...emptyWorkspace(),productCategories:[{id:'cat'}],products:[{id:'a',categoryId:'cat'},{id:'b',categoryId:'cat'}]};
 await admin.query('INSERT INTO crm.business_workspace(workspace_id,version,state,updated_by) VALUES(1,1,$1,$2)',[state,dirId]);
 const login=async id=>{const t=makeSession();await admin.query("INSERT INTO crm.sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[t.hash,id]);return t;};
 const dir=await login(dirId),office=await login(officeId);
 server=createApiServer(db,origin);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const call=(p,t=dir,method='GET',headers={},body)=>fetch(url+p,{method,headers:{Origin:origin,...(t?{Cookie:'crm_session='+t.token}:{}),...headers},body});
 const data=Buffer.from([255,216,255,224,0,0,0,0,0,0,255,217]);
 const meta={categoryId:'cat',productId:'a',title:'QA',provenance:'synthetic test',shareAllowed:false};
 const upload=x=>call('/api/media/upload',dir,'POST',{'Content-Type':'application/octet-stream','X-Media-Meta':encodeURIComponent(JSON.stringify(x))},data);
 assert.equal((await upload({...meta,productId:'unknown'})).status,400);
 const created=await upload(meta);assert.equal(created.status,201);const {item}=await created.json();const p='/api/media/'+item.id;
 const list=await (await call('/api/media')).json();assert.equal(list.items.length,1);assert.equal(list.items[0].product_id,'a');assert.ok(!('payload' in list.items[0]));
 assert.equal((await call(p+'/preview',null)).status,401);assert.equal((await call(p+'/download',office)).status,403);
 const preview=await call(p+'/preview');assert.equal(preview.status,200);assert.equal(preview.headers.get('cache-control'),'no-store');assert.deepEqual(Buffer.from(await preview.arrayBuffer()),data);
 assert.match((await call(p+'/download')).headers.get('content-disposition'),/^attachment/);
 assert.equal((await call(p+'/archive',dir,'POST')).status,200);assert.equal((await call(p+'/preview')).status,404);assert.equal((await call(p+'/restore',dir,'POST')).status,200);
 assert.equal((await call(p+'/download')).status,200);
 assert.equal(Number((await admin.query('SELECT version FROM crm.business_workspace WHERE workspace_id=1')).rows[0].version),1);
 }finally{if(server)await new Promise(r=>server.close(r));if(dirId)await admin.query('DELETE FROM crm.media_assets WHERE created_by=$1',[dirId]);if(dirId)await admin.query('DELETE FROM crm.business_workspace WHERE workspace_id=1 AND updated_by=$1',[dirId]);if(dirId||officeId){const ids=[dirId,officeId].filter(Boolean);await admin.query('DELETE FROM crm.activity_log WHERE actor_id=ANY($1::uuid[])',[ids]);await admin.query('DELETE FROM crm.users WHERE id=ANY($1::uuid[])',[ids]);}await db.close();await admin.end();}
});
