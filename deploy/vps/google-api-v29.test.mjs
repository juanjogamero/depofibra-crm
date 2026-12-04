import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { createApiServer } from './http.mjs';
import { normalizeGoogleSnapshot } from './google-analytics.mjs';
import { makeSession } from './security.mjs';

const now = Date.parse('2026-12-04T07:00:00Z');
const period = {start:'2026-11-06',end:'2026-12-03',timezone:'Europe/Madrid'};
function fixture() {
  const gaTotals = {rows:[{activeUsers:58,sessions:95,screenPageViews:237,keyEvents:3}],rowCount:1};
  const gsTotals = {rows:[{clicks:82,impressions:8649,ctr:.00948,position:36.89}],rowLimit:100};
  const unavailable = keys => Object.fromEntries(keys.map(k => [k,{status:'unavailable',rows:[]}]));
  return {schemaVersion:1,syncedAt:'2026-12-04T06:28:06.339340+00:00',status:'partial',unknown:'secret-not-returned',
    ga4:{property:'517173374',period:{...period},totals:gaTotals,breakdowns:unavailable(['date','sessionDefaultChannelGroup','landingPage','deviceCategory','country','eventName'])},
    gsc:{property:'sc-domain:depofibra.com',period:{start:'2026-11-03',end:'2026-11-30',timezone:'America/Los_Angeles'},totals:gsTotals,breakdowns:unavailable(['query','page','country','device','date'])}};
}
test('snapshot validado, propiedad fija, parcial, sin campos ajenos',()=>{
  const data = normalizeGoogleSnapshot(fixture(),now);
  assert.equal(data.ga4.totals.rows[0].sessions,95);
  assert.equal(data.gsc.totals.rows[0].clicks,82);
  assert.equal(data.status,'partial');
  assert.equal(data.stale,false);
  assert.equal(data.unknown,undefined);
  assert.equal(normalizeGoogleSnapshot(fixture(),now+48*3600000).stale,true);
});
test('sin datos no inventa ceros y rechaza valores inválidos',()=>{
  const a=fixture(); a.ga4.totals={rows:[],rowCount:0};
  assert.deepEqual(normalizeGoogleSnapshot(a,now).ga4.totals.rows,[]);
  const b=fixture(); b.gsc.totals.rows[0].ctr=2;
  assert.throws(()=>normalizeGoogleSnapshot(b,now));
  const c=fixture(); c.ga4.property='wrong';
  assert.throws(()=>normalizeGoogleSnapshot(c,now));
});
test('endpoint: sin sesión 401, oficina 403, dirección GET 200, escritura 405 y fallo 503',async()=>{
  const direction=makeSession(),office=makeSession();let reads=0,fail=false;
  const store={session:async hash=>hash===direction.hash?{role:'direccion'}:hash===office.hash?{role:'oficina'}:null};
  const origin='https://panel.depofibra.com';
  const server=createApiServer(store,origin,{readGoogle:async()=>{reads++;if(fail)throw Error('private-path');return normalizeGoogleSnapshot(fixture(),now);}});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const url='http://127.0.0.1:'+server.address().port+'/api/google-analytics';
  const headers=session=>({Cookie:'crm_session='+session.token});
  try {
    assert.equal((await fetch(url)).status,401);
    assert.equal((await fetch(url,{headers:headers(office)})).status,403);
    assert.equal((await fetch(url,{headers:headers(makeSession())})).status,401);
    assert.equal(reads,0);
    const good=await fetch(url,{headers:headers(direction)});
    assert.equal(good.status,200);assert.equal(good.headers.get('cache-control'),'no-store');
    assert.equal((await good.json()).ga4.totals.rows[0].sessions,95);
    assert.equal((await fetch(url,{method:'POST',headers:{...headers(direction),Origin:origin}})).status,405);
    assert.equal(reads,1);
    fail=true;
    const bad=await fetch(url,{headers:headers(direction)});
    assert.equal(bad.status,503);assert.deepEqual(await bad.json(),{error:'google_datos_no_disponibles'});
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test('V36 valida cuatro ventanas independientes, dias completos y compatibilidad V29',()=>{
  const base=fixture();
  const extended=fixture();
  extended.periods=Object.fromEntries([30,90,180,365].map(days=>{
    const v=fixture();
    for(const key of ['ga4','gsc']){
      const end=Date.parse(v[key].period.end);
      v[key].period.start=new Date(end-(days-1)*86400000).toISOString().slice(0,10);
    }
    v.ga4.totals.rows[0].activeUsers=days+11;
    v.gsc.totals.rows[0].clicks=days+7;
    const dates=Array.from({length:days},(_,i)=>({key:new Date(Date.parse(v.gsc.period.start)+i*86400000).toISOString().slice(0,10),clicks:1,impressions:4,ctr:.25,position:5}));
    v.gsc.breakdowns.date={status:'ok',rows:dates.reverse(),rowLimit:Math.max(100,days)};
    return [String(days),{status:'partial',ga4:v.ga4,gsc:v.gsc}];
  }));
  // Each fixture owns its date range; expanding one cannot mutate another.
  assert.equal(base.ga4.period.start,'2026-11-06');
  assert.equal(extended.ga4.period.start,'2026-11-06');
  assert.equal(fixture().ga4.period.start,'2026-11-06');
  for(const days of [30,90,180,365]){
    const p=extended.periods[String(days)];
    assert.equal(Date.parse(p.ga4.period.end)-Date.parse(p.ga4.period.start),(days-1)*86400000);
  }
  const result=normalizeGoogleSnapshot(extended,now);
  assert.equal(normalizeGoogleSnapshot(base,now).periods,undefined);
  assert.deepEqual(Object.keys(result.periods),['30','90','180','365']);
  for(const days of [30,90,180,365]){
    const p=result.periods[String(days)];
    assert.equal(p.gsc.totals.rows[0].clicks,days+7);
    assert.equal(p.ga4.totals.rows[0].activeUsers,days+11);
    assert.equal(p.gsc.breakdowns.date.rows.length,days);
    assert.equal(p.gsc.breakdowns.date.rows[0].key,p.gsc.period.start);
    assert.equal(p.gsc.breakdowns.date.rows.at(-1).key,p.gsc.period.end);
  }
  assert.equal(result.gsc.totals.rows[0].clicks,82);
  const mismatch=structuredClone(extended);
  mismatch.periods['90'].ga4.period.start=mismatch.periods['30'].ga4.period.start;
  assert.throws(()=>normalizeGoogleSnapshot(mismatch,now));
  const missing=structuredClone(extended);delete missing.periods['180'];
  assert.throws(()=>normalizeGoogleSnapshot(missing,now));
  const duplicate=structuredClone(extended);
  duplicate.periods['365'].gsc.breakdowns.date.rows[0].key=duplicate.periods['365'].gsc.breakdowns.date.rows[1].key;
  assert.throws(()=>normalizeGoogleSnapshot(duplicate,now));
});
