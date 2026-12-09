import {useEffect,useMemo,useState,type FormEvent} from 'react';
import {catalogProductLabel,compareCatalogProducts} from '../catalogPresentation';
import type {Product,ProductCategory} from '../domain';
import './commercial-tools.css';
import './media-library.css';

type Item={id:string;category_id:string;product_id:string|null;title:string;provenance:string;share_allowed:boolean;mime:string;size_bytes:number;created_at:string;archived_at:string|null};
type Library={items:Item[];usedBytes:number;maxBytes:number;maxFile:number;maxAssets:number};
const mb=(n:number)=>(n/1048576).toLocaleString('es-ES',{maximumFractionDigits:2})+' MB';
const kind=(m:string)=>m.startsWith('image/')?'Imagen':m==='video/mp4'?'Vídeo MP4':'PDF';
async function call<T>(path:string,init?:RequestInit):Promise<T>{
 const res=await fetch(path,{...init,credentials:'same-origin',cache:'no-store'});
 if(!res.ok)throw new Error(res.status===401?'Sesión caducada. Vuelve a iniciar sesión.':res.status===403?'Acceso no autorizado.':res.status===413?'Archivo demasiado grande.':res.status===415?'Formato no permitido o archivo no reconocido.':res.status===409?'Límite de biblioteca alcanzado o conflicto.':res.status===400?'Revisa los datos y la referencia guardada.':res.status===429?'Hay otra subida en curso. Reintenta.':'No se ha podido completar la operación. Comprueba que la API V40 está instalada.');
 return await res.json() as T;
}
export default function MediaLibrary({products,categories,initialCategory,onClose}:{products:Product[];categories:ProductCategory[];initialCategory:string;onClose:()=>void}){
 const [library,setLibrary]=useState<Library|null>(null);
 const [category,setCategory]=useState(initialCategory);
 const [product,setProduct]=useState('');
 const [search,setSearch]=useState('');
 const [type,setType]=useState('');
 const [archived,setArchived]=useState(false);
 const [uploadOpen,setUploadOpen]=useState(false);
 const [title,setTitle]=useState('');
 const [provenance,setProvenance]=useState('');
 const [share,setShare]=useState(false);
 const [file,setFile]=useState<File|null>(null);
 const [fileVersion,setFileVersion]=useState(0);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [preview,setPreview]=useState<string|null>(null);
 const options=useMemo(()=>products.filter(p=>!category||p.categoryId===category).slice().sort(compareCatalogProducts),[products,category]);
 const refresh=async()=>{setBusy(true);setError('');try{setLibrary(await call<Library>('/api/media'))}catch(e){setError((e as Error).message)}finally{setBusy(false)}};
 useEffect(()=>{let active=true;setBusy(true);call<Library>('/api/media').then(v=>{if(active)setLibrary(v)}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setBusy(false)});return()=>{active=false}},[]);
 const filtered=(library?.items||[]).filter(x=>Boolean(x.archived_at)===archived&&(!category||x.category_id===category)&&(!product||x.product_id===product)&&(!type||kind(x.mime)===type)&&[x.title,x.provenance,products.find(p=>p.id===x.product_id)?.name||'',categories.find(c=>c.id===x.category_id)?.name||''].join(' ').toLocaleLowerCase('es-ES').includes(search.trim().toLocaleLowerCase('es-ES')));
 const upload=async(e:FormEvent)=>{e.preventDefault();if(!file||!library||busy||!category)return;
 if(file.size>library.maxFile){setError('El archivo supera '+mb(library.maxFile));return;}
 setBusy(true);setError('');setNotice('');
 try{
  await call('/api/media/upload',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Media-Meta':encodeURIComponent(JSON.stringify({categoryId:category,productId:product||null,title,provenance,shareAllowed:share}))},body:file});
  setLibrary(await call<Library>('/api/media'));setFile(null);setFileVersion(v=>v+1);setTitle('');setProvenance('');setShare(false);setUploadOpen(false);setArchived(false);setNotice('Archivo guardado y listado verificado.');
 }catch(e){setError((e as Error).message+' Si la subida llegó al servidor, recarga la lista antes de repetirla.');}finally{setBusy(false);}
 };
 const changeArchive=async(item:Item)=>{if(busy)return;if(!item.archived_at&&!window.confirm('¿Archivar este archivo? Se conserva en la biblioteca y puedes restaurarlo.'))return;setBusy(true);setError('');setNotice('');setPreview(null);
 try{await call('/api/media/'+item.id+'/'+(item.archived_at?'restore':'archive'),{method:'POST'});setLibrary(await call<Library>('/api/media'));setNotice(item.archived_at?'Archivo restaurado.':'Archivo archivado.');}catch(e){setError((e as Error).message)}finally{setBusy(false)}
 };
 return <section className="df-commercial-tools df-media-library" aria-label="Biblioteca multimedia">
 <header><div><h2>Biblioteca multimedia</h2><p>Archivos privados vinculados al catálogo. No se publican ni se envían automáticamente.</p></div><div className="df-commercial-actions"><button type="button" className="catalog3-primary" disabled={!library||busy} onClick={()=>setUploadOpen(v=>!v)}>{uploadOpen?'Cancelar subida':'Subir archivo'}</button><button type="button" className="catalog3-outline" onClick={onClose}>Cerrar</button></div></header>
 {error&&<p role="alert" className="df-media-error">{error}</p>}{notice&&<p role="status">{notice}</p>}
 <div className="df-commercial-selects"><label>Categoría<select value={category} onChange={e=>{setCategory(e.target.value);setProduct('');setPreview(null)}}><option value="">Todas las categorías</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Modelo<select value={product} onChange={e=>{setProduct(e.target.value);setPreview(null)}}><option value="">Todos / material general de categoría</option>{options.map(p=><option key={p.id} value={p.id}>{p.name} · {catalogProductLabel(p)}</option>)}</select></label></div>
 {library&&<p className="df-commercial-note">Espacio piloto: {mb(library.usedBytes)} de {mb(library.maxBytes)} · {library.items.length}/{library.maxAssets} archivos (incluidos archivados). Máximo {mb(library.maxFile)} por archivo.</p>}
 {uploadOpen&&library&&<form className="df-media-form" onSubmit={upload}><h3>Nuevo archivo</h3><p className="df-commercial-note">Selecciona categoría y, si corresponde, modelo exacto. No subas documentación de clientes ni archivos con datos personales. No se comprueba automáticamente la licencia.</p><label>Archivo (JPEG, PNG, WebP, MP4 o PDF)<input key={fileVersion} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,application/pdf" required onChange={e=>setFile(e.target.files?.[0]||null)}/></label><label>Título<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ej. Vista frontal del modelo"/></label><label>Procedencia / autorización<input required maxLength={240} value={provenance} onChange={e=>setProvenance(e.target.value)} placeholder="Origen y permiso documentado, sin datos personales"/></label><label className="df-commercial-check"><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/> Confirmo que este material está autorizado para uso comercial externo y corresponde al alcance seleccionado.</label><button className="catalog3-primary" disabled={busy||!file||!category||(Boolean(product)&&!options.some(p=>p.id===product))}>{busy?'Guardando…':'Guardar archivo privado'}</button>{!category&&<p>Selecciona una categoría antes de guardar.</p>}</form>}
 <div className="df-commercial-selects"><label>Buscar<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Título, modelo o procedencia"/></label><label>Tipo<select value={type} onChange={e=>setType(e.target.value)}><option value="">Todos</option><option>Imagen</option><option>Vídeo MP4</option><option>PDF</option></select></label><label>Estado<select value={archived?'archived':'active'} onChange={e=>{setArchived(e.target.value==='archived');setPreview(null)}}><option value="active">Activos</option><option value="archived">Archivados</option></select></label></div>
 <div className="df-commercial-actions"><button type="button" className="catalog3-outline" disabled={busy} onClick={()=>void refresh()}>Actualizar</button></div>
 {busy&&!library&&<p role="status">Cargando biblioteca…</p>}
 {library&&filtered.length===0&&<p>No hay archivos que coincidan con los filtros.</p>}
 <div className="df-media-grid">{filtered.map(item=><article key={item.id}><strong>{item.title}</strong><p>{kind(item.mime)} · {mb(item.size_bytes)}</p><p>{categories.find(c=>c.id===item.category_id)?.name||'Categoría no disponible'} · {item.product_id?(products.find(p=>p.id===item.product_id)?catalogProductLabel(products.find(p=>p.id===item.product_id)!):'Referencia no disponible'):'Material general'}</p><p>{item.share_allowed?'Autorización externa indicada':'Solo uso interno'}</p><details><summary>Procedencia</summary><p>{item.provenance}</p></details><div className="df-commercial-actions">{!item.archived_at&&<>{item.mime.startsWith('image/')&&<button type="button" className="catalog3-outline" onClick={()=>setPreview(preview===item.id?null:item.id)}>{preview===item.id?'Ocultar':'Ver imagen'}</button>}<a className="catalog3-outline" href={'/api/media/'+item.id+'/download'} download>Descargar</a></>}<button type="button" className="catalog3-outline" disabled={busy} onClick={()=>void changeArchive(item)}>{item.archived_at?'Restaurar':'Archivar'}</button></div>{preview===item.id&&!item.archived_at&&<img src={'/api/media/'+item.id+'/preview'} alt={item.title} loading="lazy"/>}</article>)}</div>
 <p className="df-commercial-note">Los archivos archivados siguen ocupando espacio. Los enlaces compartibles todavía no están habilitados. No se admite SVG, HTML, archivos ejecutables ni documentos Office.</p>
 </section>;
}
