import test from 'node:test';
import assert from 'node:assert/strict';
import {identifyMedia,parseMediaMeta,insertMedia,MAX_FILE,MAX_LIBRARY} from '../src/media.mjs';
import {createApiServer} from '../src/http.mjs';
import {makeSession} from '../src/security.mjs';
const meta={categoryId:'cat',productId:'model',title:'Foto',provenance:'QA autorizado',shareAllowed:false};
const header=x=>encodeURIComponent(JSON.stringify(x));
const jpeg=Buffer.from([255,216,255,224,0,0,0,0,0,0,255,217]);
test('V40 metadata allowlist, no HTML SVG or spoofed MIME',()=>{
 assert.deepEqual(parseMediaMeta(header(meta)),meta);
 assert.throws(()=>parseMediaMeta(header({...meta,customer:'x'})));
 assert.throws(()=>parseMediaMeta(header({...meta,shareAllowed:'yes'})));
 assert.equal(identifyMedia(jpeg),'image/jpeg');
 assert.equal(identifyMedia(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')),null);
 assert.equal(identifyMedia(Buffer.from('%PDF-1.7\n%%EOF\n')),'application/pdf');
 assert.equal(identifyMedia(Buffer.from('not a real media')),null);
 assert.equal(MAX_FILE,12582912);assert.equal(MAX_LIBRARY,104857600);
});
test('V40 reject relation mismatch and quota, roll back without insert',async()=>{
 for(const mode of ['relation','quota']){
  const queries=[];const client={query:async(sql)=>{queries.push(sql);if(sql.startsWith('SELECT state'))return {rows:[{state:{productCategories:[{id:'cat'}],products:[{id:'model',categoryId:mode==='relation'?'wrong':'cat'}]}}]};if(sql.startsWith('SELECT count'))return {rows:[{n:300,bytes:MAX_LIBRARY}]};return {rows:[]}},release:()=>{}};
  await assert.rejects(insertMedia({connect:async()=>client},{id:'test'},meta,{payload:jpeg,mime:'image/jpeg',digest:'x'}),e=>e.status===(mode==='relation'?400:409));
  assert.ok(queries.includes('ROLLBACK'));assert.ok(!queries.some(s=>s.startsWith('INSERT')));
 }
});
test('V40 authenticated direction only, csrf, no public preview',async()=>{
 const token=makeSession(),office=makeSession(),origin='https://crm.example.test';
 const fake={session:async hash=>hash===token.hash?{id:'dir',role:'direccion'}:hash===office.hash?{id:'office',role:'oficina'}:null,pool:{query:async sql=>{assert.match(sql,/SELECT id,category_id/);return {rows:[]}}}};
 const server=createApiServer(fake,origin);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 const url='http://127.0.0.1:'+server.address().port;
 const call=(path,session,method='GET',orig=origin,headers={},body)=>fetch(url+path,{method,headers:{Origin:orig,...(session?{Cookie:'crm_session='+session.token}:{}),...headers},body});
 for(const p of ['/api/media','/api/media/12345678-1234-1234-1234-123456789abc/preview','/api/media/upload']){
 assert.equal((await call(p)).status,401);assert.equal((await call(p,office)).status,403);}
 assert.equal((await call('/api/media',token)).status,200);
 assert.equal((await call('/api/media/upload',token,'POST','https://other.example')).status,403);
 assert.equal((await call('/api/media/upload',token,'POST',origin,{'Content-Type':'application/octet-stream','X-Media-Meta':header(meta)},Buffer.from('<svg>malicious</svg>'))).status,415);
 }finally{await new Promise(r=>server.close(r));}
});
