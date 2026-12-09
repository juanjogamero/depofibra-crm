import {createHash} from 'node:crypto';
export const MAX_FILE=12*1024*1024;
export const MAX_LIBRARY=100*1024*1024;
export const MAX_ASSETS=300;
const mimeExt={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','application/pdf':'pdf'};
const fields='id,category_id,product_id,title,provenance,share_allowed,mime,size_bytes,created_at,archived_at';
const fail=status=>Object.assign(new Error('media_request'),{status});
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
function cleanText(s,max){return typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s);}
export function parseMediaMeta(header){
 let x;try{if(typeof header!=='string'||header.length>6000)throw Error();x=JSON.parse(decodeURIComponent(header));}catch{throw fail(400);}
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='categoryId,productId,provenance,shareAllowed,title'
 ||!cleanText(x.categoryId,120)||!(x.productId===null||cleanText(x.productId,120))||!cleanText(x.title,120)||!cleanText(x.provenance,240)||typeof x.shareAllowed!=='boolean')throw fail(400);
 return {categoryId:x.categoryId,productId:x.productId,title:x.title.trim(),provenance:x.provenance.trim(),shareAllowed:x.shareAllowed};
}
export function identifyMedia(b){
 if(!Buffer.isBuffer(b)||b.length<12)return null;
 if(b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217)return 'image/jpeg';
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR')return 'image/png';
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.readUInt32LE(4)+8===b.length)return 'image/webp';
 if(b.toString('ascii',0,5)==='%PDF-'&&b.subarray(-1024).includes(Buffer.from('%%EOF')))return 'application/pdf';
 if(b.toString('ascii',4,8)==='ftyp'&&b.readUInt32BE(0)>=16&&b.readUInt32BE(0)<=b.length)return 'video/mp4';
 return null;
}
async function rawFile(req){
 if(req.headers['content-type']!=='application/octet-stream')throw fail(415);
 const declared=Number(req.headers['content-length']||0);
 if(!Number.isSafeInteger(declared)||declared<0||declared>MAX_FILE)throw fail(413);
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>MAX_FILE)throw fail(413);chunks.push(chunk);}
 if(size<12)throw fail(400);
 const payload=Buffer.concat(chunks,size),mime=identifyMedia(payload);
 if(!mime)throw fail(415);
 return {payload,mime,digest:createHash('sha256').update(payload).digest('hex')};
}
export async function insertMedia(pool,principal,meta,file){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  // Quota serialized across all API processes; archived files count too.
  await client.query('SELECT pg_advisory_xact_lock(404007)');
  const state=(await client.query('SELECT state FROM crm.business_workspace WHERE workspace_id=1 FOR SHARE')).rows[0]?.state;
  if(!state?.productCategories?.some(c=>c.id===meta.categoryId)|| (meta.productId!==null&&!state.products?.some(p=>p.id===meta.productId&&p.categoryId===meta.categoryId)))throw fail(400);
  const usage=(await client.query('SELECT count(*)::int AS n,coalesce(sum(size_bytes),0)::bigint AS bytes FROM crm.media_assets')).rows[0];
  if(usage.n>=MAX_ASSETS||Number(usage.bytes)+file.payload.length>MAX_LIBRARY)throw fail(409);
  const row=(await client.query('INSERT INTO crm.media_assets(category_id,product_id,title,provenance,share_allowed,mime,payload,sha256,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING '+fields,[meta.categoryId,meta.productId,meta.title,meta.provenance,meta.shareAllowed,file.mime,file.payload,file.digest,principal.id])).rows[0];
  await client.query('COMMIT');return row;
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
let uploads=0;
export async function handleMedia({req,res,path,pool,principal,reply,headers}){
 if(path==='/api/media'&&req.method==='GET'){
  const items=(await pool.query('SELECT '+fields+' FROM crm.media_assets ORDER BY created_at DESC LIMIT '+MAX_ASSETS)).rows;
  return reply(res,200,{items,usedBytes:items.reduce((sum,row)=>sum+row.size_bytes,0),maxBytes:MAX_LIBRARY,maxFile:MAX_FILE,maxAssets:MAX_ASSETS});
 }
 if(path==='/api/media/upload'&&req.method==='POST'){
  if(uploads>=2)return reply(res,429,{error:'subidas_ocupadas'},{'Retry-After':'5'});
  uploads++;
  try{const meta=parseMediaMeta(req.headers['x-media-meta']);const file=await rawFile(req);return reply(res,201,{item:await insertMedia(pool,principal,meta,file)});}
  finally{uploads--;}
 }
 const m=/^\/api\/media\/([^/]+)\/(download|preview|archive|restore)$/.exec(path);
 if(!m||!uuid.test(m[1]))return reply(res,404,{error:'no_encontrado'});
 const [,id,action]=m;
 if(req.method==='GET'&&(action==='download'||action==='preview')){
  const row=(await pool.query('SELECT mime,payload,size_bytes FROM crm.media_assets WHERE id=$1 AND archived_at IS NULL',[id])).rows[0];
  if(!row)return reply(res,404,{error:'no_encontrado'});
  if(action==='preview'&&!row.mime.startsWith('image/'))return reply(res,415,{error:'solo_imagen'});
  const name='depofibra-'+id+'.'+mimeExt[row.mime];
  res.writeHead(200,{...headers,'Content-Type':row.mime,'Content-Length':row.size_bytes,'Content-Disposition':(action==='preview'?'inline':'attachment')+'; filename="'+name+'"','Cross-Origin-Resource-Policy':'same-origin'});
  res.end(row.payload);return;
 }
 if(req.method==='POST'&&(action==='archive'||action==='restore')){
  const archive=action==='archive';
  const sql=archive?'UPDATE crm.media_assets SET archived_at=now(),archived_by=$2 WHERE id=$1 AND archived_at IS NULL RETURNING '+fields:'UPDATE crm.media_assets SET archived_at=NULL,archived_by=NULL WHERE id=$1 AND archived_at IS NOT NULL RETURNING '+fields;
  const item=(await pool.query(sql,archive?[id,principal.id]:[id])).rows[0];
  return item?reply(res,200,{item}):reply(res,404,{error:'no_encontrado'});
 }
 return reply(res,405,{error:'metodo_no_permitido'});
}
