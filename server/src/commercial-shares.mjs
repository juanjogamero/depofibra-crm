import {readFileSync} from 'node:fs';
import {makeSession,tokenHash} from './security.mjs';
const gallery=JSON.parse(readFileSync(new URL('./commercial-share-media.json',import.meta.url),'utf8'));
const aliases={vertical:['Depósito vertical base plana','Depósitos verticales base plana','Depósitos verticales de base plana','Verticales base plana','Depósitos de poliéster verticales de base plana'],cunas:['Depósito horizontal con cunas','Depósitos horizontales con cunas','Horizontales cunas','Depósitos horizontales con patas cuna'],enterrable:['Depósitos horizontales enterrables','Depósito horizontal enterrable','Horizontales enterrables','Depósitos horizontales para enterrar'],vaso:['Depósitos tipo vaso','Depósito tipo vaso','Vasos','Depósitos de poliéster tipo vaso'],cubas:['Cubas y cisternas','Cubas cisternas','Cuba / cisterna','Cubas'],filtro:['Fosas sépticas con filtro','Fosa séptica con filtro','Fosas filtro','Fosa séptica con filtro biológico'],oxidacion:['Fosas de oxidación total','Fosa de oxidación total','Fosas oxidación','Fosas sépticas de oxidación total'],piscinas:['Piscinas']};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const area=s=>Object.keys(aliases).find(k=>aliases[k].some(v=>norm(v)===norm(s)));
const fail=status=>Object.assign(new Error('commercial_sheet'),{status});
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=(x,max,empty=false)=>typeof x==='string'&&x.length<=max&&(empty||x.trim().length>0)&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(x);
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const keys=['diameterMm','lengthMm','widthMm','heightMm'];
export function validateShareInput(x){
 if(!obj(x)||Object.keys(x).sort().join(',')!=='capacity,days,description,dimensions,equipment,expected,images,includePrice,productId,title,verified'||!obj(x.expected)||Object.keys(x.expected).sort().join(',')!=='dimensions,price'||!Array.isArray(x.expected.dimensions)||!text(x.productId,120)||!text(x.title,140)||!text(x.capacity,100,true)||!text(x.description,1200,true)||!Array.isArray(x.equipment)||x.equipment.length>12||!x.equipment.every(v=>text(v,160))||!Array.isArray(x.images)||x.images.length>6||!x.images.every(v=>text(v,240))||new Set(x.images).size!==x.images.length||!Array.isArray(x.dimensions)||!x.dimensions.every(v=>keys.includes(v))||new Set(x.dimensions).size!==x.dimensions.length||typeof x.includePrice!=='boolean'||x.verified!==true||![1,7,15,30].includes(x.days))throw fail(400);
 return x;
}
export function buildSnapshot(state,input){
 const x=validateShareInput(input);
 const p=state?.products?.find(p=>p.id===x.productId&&p.active===true);
 const category=state?.productCategories?.find(c=>c.id===p?.categoryId);
 if(!p||!category||typeof category.name!=='string')throw fail(400);
 const categoryKey=area(category.name);
 const images=x.images.map(path=>{
  const m=gallery.find(m=>m.path===path&&m.category===categoryKey);
  if(!m)throw fail(400);
  return {url:'https://depofibra.com'+m.path,alt:m.title,label:m.kind==='diagram'?'Esquema orientativo, no plano técnico':'Fotografía de referencia; no acredita modelo exacto'};
 });
 const dimensions=x.dimensions.map(key=>{if(!positive(p[key])||p[key]>1000000)throw fail(400);return {key,mm:p[key]};});
 let price=null;
 if(x.includePrice){if(p.salePriceConfigured!==true||!positive(p.price)||p.price>10000000)throw fail(400);price=Math.round(p.price*100)/100;}
 if(JSON.stringify(x.expected.dimensions)!==JSON.stringify(dimensions)||x.expected.price!==price)throw fail(409);
 return {title:x.title.trim(),capacity:x.capacity.trim(),description:x.description.trim(),equipment:x.equipment.map(v=>v.trim()),dimensions,images,price};
}
export function publicRateLimit(max=120,windowMs=60000,clock=Date.now){
 let start=clock(),count=0;
 return ()=>{const now=clock();if(now-start>=windowMs){start=now;count=0;}return ++count<=max;};
}
export async function readPublicShare(pool,input){
 if(!obj(input)||Object.keys(input).join(',')!=='token'||typeof input.token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(input.token))return null;
 const row=(await pool.query('SELECT snapshot,expires_at FROM crm.commercial_sheets WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>now()',[tokenHash(input.token)])).rows[0];
 return row?{...row.snapshot,expiresAt:row.expires_at}:null;
}
export async function handleShare({req,res,path,pool,principal,reply,jsonBody}){
 if(path==='/api/commercial-sheets'&&req.method==='GET'){
  const items=(await pool.query("SELECT id,snapshot->>'title' AS title,created_at,expires_at,revoked_at FROM crm.commercial_sheets ORDER BY created_at DESC LIMIT 500")).rows;
  return reply(res,200,{items});
 }
 if(path==='/api/commercial-sheets'&&req.method==='POST'){
  const input=validateShareInput(await jsonBody(req,8192));
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   await client.query('SELECT pg_advisory_xact_lock(414007)');
   const count=(await client.query('SELECT count(*)::int AS n FROM crm.commercial_sheets')).rows[0].n;
   if(count>=500)throw fail(409);
   const state=(await client.query('SELECT state FROM crm.business_workspace WHERE workspace_id=1 FOR SHARE')).rows[0]?.state;
   const snapshot=buildSnapshot(state,input);
   const token=makeSession();
   const row=(await client.query("INSERT INTO crm.commercial_sheets(token_hash,snapshot,created_by,expires_at) VALUES($1,$2::jsonb,$3,now()+($4::int * interval '1 day')) RETURNING id,expires_at",[token.hash,JSON.stringify(snapshot),principal.id,input.days])).rows[0];
   await client.query('COMMIT');
   return reply(res,201,{id:row.id,expiresAt:row.expires_at,token:token.token});
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }
 const match=/^\/api\/commercial-sheets\/([^/]+)\/revoke$/.exec(path);
 if(match&&uuid.test(match[1])&&req.method==='POST'){
  const row=(await pool.query('UPDATE crm.commercial_sheets SET revoked_at=coalesce(revoked_at,now()) WHERE id=$1 RETURNING id',[match[1]])).rows[0];
  return row?reply(res,200,{ok:true}):reply(res,404,{error:'no_encontrado'});
 }
 return reply(res,404,{error:'no_encontrado'});
}
