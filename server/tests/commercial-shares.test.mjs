import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSnapshot,validateShareInput,readPublicShare,publicRateLimit} from '../src/commercial-shares.mjs';
import {createApiServer} from '../src/http.mjs';
import {makeSession,tokenHash} from '../src/security.mjs';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../src/commercial-share-media.json',import.meta.url)));
const image=manifest.find(m=>m.category==='vertical').path;
const product={id:'a',categoryId:'cat',active:true,price:850,salePriceConfigured:true,diameterMm:1700,lengthMm:2500,description:'PRIVATE_SENTINEL',name:'PRIVATE_SUPPLIER',cost:500};
const state={products:[product],productCategories:[{id:'cat',name:'Depósitos verticales base plana',attributes:[{label:'PRIVATE_ATTRIBUTE'}]}],customers:[{name:'PRIVATE_CUSTOMER'}],transport:{private:'SECRET'}};
const input={productId:'a',title:'Depósito vertical',capacity:'5.000 L',description:'Descripción pública',equipment:['Elemento confirmado'],dimensions:['diameterMm','lengthMm'],images:[image],includePrice:true,days:7,verified:true,expected:{dimensions:[{key:'diameterMm',mm:1700},{key:'lengthMm',mm:2500}],price:850}};
test('V41 snapshot public allowlist: exact selected numeric fields, no private workspace data',()=>{
 const s=buildSnapshot(state,input);
 assert.deepEqual(Object.keys(s).sort(),['capacity','description','dimensions','equipment','images','price','title']);
 assert.deepEqual(s.dimensions,input.expected.dimensions);assert.equal(s.price,850);
 assert.equal(new URL(s.images[0].url).origin,'https://depofibra.com');assert.match(s.images[0].label,/referencia/);
 assert.doesNotMatch(JSON.stringify(s),/PRIVATE|SECRET|productId|categoryId|token_hash/);
 assert.equal(buildSnapshot(state,{...input,includePrice:false,expected:{...input.expected,price:null}}).price,null);
});
test('V41 reject unverified, extra field, mismatched image/category, unconfigured price, stale preview and unsafe duration',()=>{
 for(const bad of [{...input,verified:false},{...input,days:365},{...input,cost:500},{...input,images:['https://evil.example/x']},{...input,images:[manifest.find(m=>m.category==='piscinas').path]},{...input,dimensions:['cost']},{...input,expected:{...input.expected,price:700}}])assert.throws(()=>buildSnapshot(state,bad));
 assert.throws(()=>buildSnapshot({...state,products:[{...product,salePriceConfigured:false}]},input));
 assert.throws(()=>buildSnapshot({...state,products:[{...product,diameterMm:2050}]},input),e=>e.status===409);
});
test('V41 public query only hash, expiration and revocation; rate limit',async()=>{
 const token=makeSession();let called=0;
 const pool={query:async(sql,params)=>{called++;assert.match(sql,/revoked_at IS NULL AND expires_at>now/);assert.deepEqual(params,[token.hash]);return {rows:[]}}};
 assert.equal(await readPublicShare(pool,{token:'bad'}),null);assert.equal(called,0);
 assert.equal(await readPublicShare(pool,{token:token.token}),null);assert.equal(called,1);
 let now=0;const limit=publicRateLimit(2,1000,()=>now);assert.equal(limit(),true);assert.equal(limit(),true);assert.equal(limit(),false);now=1001;assert.equal(limit(),true);
});
test('V41 HTTP public access read only, session permissions and CSRF',async()=>{
 const dir=makeSession(),office=makeSession(),token=makeSession(),origin='https://crm.example.test';
 const pool={query:async(sql,params)=>{if(sql.includes('token_hash=')){assert.equal(params[0],token.hash);return {rows:[{snapshot:buildSnapshot(state,input),expires_at:'2026-12-10'}]}}return {rows:[]}}};
 const server=createApiServer({pool,session:async h=>h===dir.hash?{role:'direccion'}:h===office.hash?{role:'oficina'}:null},origin);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const call=(path,session,method='GET',body,orig=origin)=>fetch(url+path,{method,headers:{Origin:orig,...(session?{Cookie:'crm_session='+session.token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 try{
 assert.equal((await call('/api/commercial-sheets')).status,401);
 assert.equal((await call('/api/commercial-sheets',office)).status,403);
 assert.equal((await call('/api/commercial-sheets',dir)).status,200);
 assert.equal((await call('/api/public-sheet')).status,405);
 assert.equal((await call('/api/public-sheet',null,'POST',{token:token.token},'https://evil.example')).status,403);
 const response=await call('/api/public-sheet',null,'POST',{token:token.token});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.match(response.headers.get('x-robots-tag'),/noindex/);assert.doesNotMatch(JSON.stringify(await response.json()),/PRIVATE|SECRET|token_hash/);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
