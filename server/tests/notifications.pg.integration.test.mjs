import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import { Database } from '../src/database.mjs';
import { saveWorkspace, emptyWorkspace } from '../src/workspace-store.mjs';
import { queueEvent } from '../src/notifications.mjs';

test('PG efímero: correo verificado, login heredado y outbox durable sin duplicados', {
  skip: !process.env.TEST_ADMIN_DATABASE_URL || !process.env.CRM_DATABASE_URL
}, async () => {
  assert.equal(process.env.NODE_ENV,'test');
  assert.equal(process.env.CRM_INTEGRATION_TEST,'1');
  const admin=new pg.Pool({connectionString:process.env.TEST_ADMIN_DATABASE_URL});
  const api=new Database({testConnectionString:process.env.CRM_DATABASE_URL});
  const username='qa_alerts_'+process.pid;
  const email='qa_'+process.pid+'@example.invalid';
  let userId=null;
  const originalFlag=process.env.CRM_ALERTS_ENABLED;
  try {
    assert.equal((await admin.query('SELECT current_database() AS db')).rows[0].db,'depofibra_crm_v2');
    const result=await admin.query(`
      INSERT INTO crm.users(username,email,email_verified_at,email_alerts_enabled,password_hash,role)
      VALUES($1,$2,now(),true,$3,'direccion') RETURNING id
    `,[username,email,'x'.repeat(65)]);
    userId=result.rows[0].id;
    assert.equal((await api.getUser(email)).id,userId);
    assert.equal((await api.getUser(username)).id,userId);
    assert.equal(await api.getUser('desconocido@example.invalid'),null);

    process.env.CRM_ALERTS_ENABLED='1';
    const first={...emptyWorkspace(),opportunities:[{id:'OP-1',name:'Ficticio',status:'Nueva'}]};
    assert.equal((await saveWorkspace(api.pool,userId,0,first)).version,1);
    assert.equal(Number((await admin.query('SELECT count(*) AS n FROM crm.email_outbox')).rows[0].n),1);
    assert.equal((await saveWorkspace(api.pool,userId,1,first)).version,2);
    assert.equal(Number((await admin.query('SELECT count(*) AS n FROM crm.email_outbox')).rows[0].n),1);
    const second={...first,opportunities:[...first.opportunities,{id:'OP-2',name:'Ficticio',status:'Nueva'}]};
    assert.equal((await saveWorkspace(api.pool,userId,2,second)).version,3);
    const client=await api.pool.connect();
    try {
      await client.query('BEGIN');
      await queueEvent(client,'opportunity_due','OP-2','2026-12-02');
      await queueEvent(client,'opportunity_due','OP-2','2026-12-02');
      await client.query('COMMIT');
    } finally { client.release(); }
    const rows=(await admin.query('SELECT kind,event_key FROM crm.email_outbox ORDER BY id')).rows;
    assert.deepEqual(rows.map(x=>x.kind),['new_opportunity','new_opportunity','opportunity_due']);
    assert.equal(new Set(rows.map(x=>x.event_key)).size,3);
    await admin.query('UPDATE crm.users SET email_alerts_enabled=false WHERE id=$1',[userId]);
    assert.equal((await saveWorkspace(api.pool,userId,3,{
      ...second,opportunities:[...second.opportunities,{id:'OP-3',name:'Ficticio',status:'Nueva'}]
    })).version,4);
    assert.equal(Number((await admin.query('SELECT count(*) AS n FROM crm.email_outbox')).rows[0].n),3);
  } finally {
    if(originalFlag===undefined)delete process.env.CRM_ALERTS_ENABLED;
    else process.env.CRM_ALERTS_ENABLED=originalFlag;
    await api.close();
    if(userId){
      await admin.query('DELETE FROM crm.email_outbox WHERE user_id=$1',[userId]);
      if((await admin.query("SELECT to_regclass('crm.activity_log') AS t")).rows[0].t)await admin.query('DELETE FROM crm.activity_log');
      await admin.query('DELETE FROM crm.business_workspace_events');
      await admin.query('DELETE FROM crm.business_workspace');
      await admin.query('DELETE FROM crm.sessions WHERE user_id=$1',[userId]);
      await admin.query('DELETE FROM crm.audit WHERE actor_id=$1',[userId]);
      await admin.query('DELETE FROM crm.users WHERE id=$1',[userId]);
    }
    await admin.end();
  }
});
