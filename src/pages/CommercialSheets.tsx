import {useEffect,useState,type FormEvent} from 'react';
import type {Product,ProductCategory} from '../domain';
import {catalogProductLabel,compareCatalogProducts} from '../catalogPresentation';
import {galleryForCategory,imageUrl} from '../webMedia';
import {confirmedPrice} from '../commercialTools';
import {request} from '../../secure/api';
import {DIM_LABELS,sheetLink,type PublicSheet} from '../commercialSheetTypes';
import {SheetPreview} from './PublicCommercialSheet';
import './commercial-tools.css';
import './commercial-sheets.css';
type Entry={id:string;title:string;created_at:string;expires_at:string;revoked_at:string|null};
export default function CommercialSheets({products,categories,initialCategory,onClose}:{products:Product[];categories:ProductCategory[];initialCategory:string;onClose:()=>void}){
 const [category,setCategory]=useState(initialCategory),[product,setProduct]=useState('');
 const [title,setTitle]=useState(''),[capacity,setCapacity]=useState(''),[description,setDescription]=useState(''),[equipment,setEquipment]=useState('');
 const [dimensions,setDimensions]=useState<string[]>([]),[images,setImages]=useState<string[]>([]);
 const [includePrice,setIncludePrice]=useState(false),[days,setDays]=useState(7),[verified,setVerified]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[link,setLink]=useState(''),[createdId,setCreatedId]=useState(''),[items,setItems]=useState<Entry[]>([]),[preview,setPreview]=useState(false);
 const p=products.find(v=>v.id===product&&v.active&&v.categoryId===category);
 const cat=categories.find(c=>c.id===category),gallery=cat?galleryForCategory(cat.name):[];
 const dimValues:Record<string,number|undefined>={diameterMm:p?.diameterMm,lengthMm:p?.lengthMm,widthMm:p?.widthMm,heightMm:p?.heightMm};
 const equip=equipment.split('\n').map(s=>s.trim()).filter(Boolean),price=p?confirmedPrice(p):null;
 const snapshot:PublicSheet={title:title.trim(),capacity:capacity.trim(),description:description.trim(),equipment:equip,dimensions:dimensions.filter(k=>Number.isFinite(dimValues[k])&&dimValues[k]!>0).map(k=>({key:k,mm:dimValues[k]!})),images:images.flatMap(path=>{const m=gallery.find(v=>v.path===path);return m?[{url:imageUrl(m)!,alt:m.title,label:m.kind==='diagram'?'Esquema orientativo, no plano técnico':'Fotografía de referencia; no acredita modelo exacto'}]:[]}),price:includePrice?price:null};
 const refresh=async()=>{setItems((await request<{items:Entry[]}>('/api/commercial-sheets')).items)};
 useEffect(()=>{let active=true;request<{items:Entry[]}>('/api/commercial-sheets').then(r=>{if(active)setItems(r.items)}).catch(()=>{if(active)setError('No se pudo consultar la lista. Verifica que la API V41 esté instalada.')});return()=>{active=false}},[]);
 const changed=()=>{setVerified(false);setPreview(false);};
 const reset=(id:string)=>{setProduct(id);setTitle('');setCapacity('');setDescription('');setEquipment('');setDimensions([]);setImages([]);setIncludePrice(false);changed();};
 const toggle=(xs:string[],x:string,max:number)=>xs.includes(x)?xs.filter(v=>v!==x):xs.length<max?[...xs,x]:xs;
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!p||!verified||!preview||busy||!title.trim()||equip.length>12||equip.some(v=>v.length>160))return;
 setBusy(true);setError('');setNotice('');setLink('');setCreatedId('');
 try{const r=await request<{id:string;token:string;expiresAt:string}>('/api/commercial-sheets',{method:'POST',body:JSON.stringify({productId:p.id,title,capacity,description,equipment:equip,dimensions,images,includePrice,days,verified,expected:{dimensions:snapshot.dimensions,price:snapshot.price}})});setLink(sheetLink(r.token));setCreatedId(r.id);setVerified(false);setNotice('Enlace creado. Cópialo ahora: el token no se recupera posteriormente.');try{await refresh()}catch{setError('Enlace creado, pero no se pudo actualizar la lista. No repitas la creación.');}}
 catch{setError('No se pudo confirmar la creación. Actualiza la lista antes de repetir. Revisa los datos, permisos, límite de fichas y que no hayan cambiado precio o medidas desde la vista previa.');}finally{setBusy(false);}
 };
 const revoke=async(item:Entry)=>{if(!window.confirm('¿Revocar este enlace? No se podrá volver a abrir.'))return;setBusy(true);setError('');try{await request('/api/commercial-sheets/'+item.id+'/revoke',{method:'POST'});if(createdId===item.id){setLink('');setCreatedId('')}await refresh();setNotice('Enlace revocado.');}catch{setError('No se pudo confirmar la revocación. Actualiza la lista.')}finally{setBusy(false)}};
 return <section className="df-commercial-tools df-share-admin" aria-label="Fichas comerciales">
 <header><div><h2>Compartir ficha comercial</h2><p>Elige una referencia y prepara una ficha pública, sin crear cliente, presupuesto ni pedido.</p></div><button type="button" className="catalog3-outline" onClick={onClose}>Cerrar</button></header>
 {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 <form onSubmit={submit}>
 <div className="df-commercial-selects"><label>Categoría<select value={category} onChange={e=>{setCategory(e.target.value);reset('')}}><option value="">Selecciona categoría</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Referencia<select required value={product} onChange={e=>reset(e.target.value)}><option value="">Selecciona modelo</option>{products.filter(v=>v.active&&v.categoryId===category).slice().sort(compareCatalogProducts).map(v=><option value={v.id} key={v.id}>{v.name} · {catalogProductLabel(v)}</option>)}</select></label></div>
 {p&&<><p className="df-commercial-note">Referencia interna seleccionada: {catalogProductLabel(p)}. No se copia su descripción ni sus atributos automáticamente.</p>
 <div className="df-commercial-selects"><label>Título público<input required maxLength={140} value={title} onChange={e=>{setTitle(e.target.value);changed()}} placeholder="Depósito vertical de poliéster"/></label><label>Capacidad o variante pública<input maxLength={100} value={capacity} onChange={e=>{setCapacity(e.target.value);changed()}} placeholder="5.000 L"/></label></div>
 <label>Descripción pública (opcional)<textarea maxLength={1200} rows={3} value={description} onChange={e=>{setDescription(e.target.value);changed()}}/></label>
 <h3>Medidas a mostrar</h3><div className="df-commercial-actions">{Object.keys(DIM_LABELS).filter(k=>Number.isFinite(dimValues[k])&&dimValues[k]!>0).map(k=><label key={k} className="df-commercial-check"><input type="checkbox" checked={dimensions.includes(k)} onChange={()=>{setDimensions(v=>toggle(v,k,4));changed()}}/>{DIM_LABELS[k]}: {dimValues[k]} mm</label>)}</div>
 <label>Equipamiento confirmado (una línea por elemento)<textarea maxLength={1932} rows={4} value={equipment} onChange={e=>{setEquipment(e.target.value);changed()}} placeholder="Solo lo incluido en esta referencia, tras verificarlo."/></label>
 <h3>Imágenes web (hasta 6, selección manual)</h3><div className="df-share-choices">{gallery.map(m=><label key={m.path}><img src={imageUrl(m)||undefined} alt={m.title} loading="lazy" referrerPolicy="no-referrer"/><span>{m.title}</span><span className="df-commercial-check"><input type="checkbox" checked={images.includes(m.path)} disabled={!images.includes(m.path)&&images.length>=6} onChange={()=>{setImages(v=>toggle(v,m.path,6));changed()}}/> Incluir como referencia orientativa</span></label>)}</div>
 {!gallery.length&&<p>No hay imágenes web vinculadas a esta categoría.</p>}
 <label className="df-commercial-check"><input type="checkbox" disabled={price===null} checked={includePrice&&price!==null} onChange={e=>{setIncludePrice(e.target.checked);changed()}}/> Mostrar precio profesional configurado, sin IVA, transporte ni descarga (solo destinatarios empresa/profesional)</label>
 <label>Caducidad<select value={days} onChange={e=>{setDays(Number(e.target.value));changed()}}>{[1,7,15,30].map(d=><option key={d} value={d}>{d} días</option>)}</select></label>
 <p className="df-commercial-note">Cualquier persona con el enlace podrá ver la ficha y reenviarla hasta su caducidad o revocación. No incluyas datos personales, costes, proveedores, comisiones ni información interna. Para particulares, omite el precio hasta poder confirmar un precio final con impuestos. Las imágenes son públicas y no se pueden revocar por separado.</p>
 <button type="button" className="catalog3-outline" onClick={()=>{setPreview(v=>!v);setVerified(false)}}>{preview?'Ocultar vista previa':'Revisar vista previa'}</button>
 {preview&&<><SheetPreview sheet={snapshot}/><label className="df-commercial-check"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> He revisado la ficha pública, las medidas, el equipamiento, la autorización de las imágenes y su carácter orientativo.</label></>}
 <button type="submit" className="catalog3-primary" disabled={busy||!verified||!preview||!title.trim()||equip.length>12||equip.some(v=>v.length>160)||(includePrice&&price===null)}>{busy?'Procesando…':'Crear enlace temporal'}</button></>}
 </form>
 {link&&<div className="df-share-result"><label>Enlace generado (copia antes de cerrar)<input readOnly value={link} onFocus={e=>e.target.select()}/></label><div className="df-commercial-actions"><button type="button" className="catalog3-primary" onClick={()=>void navigator.clipboard.writeText(link).then(()=>setNotice('Enlace copiado.')).catch(()=>setNotice('Selecciona el enlace y cópialo manualmente.'))}>Copiar enlace</button><a href={link} target="_blank" rel="noopener noreferrer">Abrir como cliente</a></div></div>}
 <h3>Enlaces creados</h3><button type="button" className="catalog3-outline" disabled={busy} onClick={()=>void refresh().catch(()=>setError('No se pudo actualizar.'))}>Actualizar lista</button><p className="df-commercial-note">Máximo 500 fichas históricas en el piloto; no se guardan tokens recuperables. Si pierdes un enlace, revócalo y crea otro.</p>
 <div className="df-commercial-scroll"><table><thead><tr><th>Ficha</th><th>Caduca</th><th>Estado</th><th>Acción</th></tr></thead><tbody>{items.map(v=>{const expired=new Date(v.expires_at).getTime()<=Date.now();return <tr key={v.id}><td>{v.title}</td><td>{new Date(v.expires_at).toLocaleString('es-ES')}</td><td>{v.revoked_at?'Revocado':expired?'Caducado':'Activo'}</td><td>{!v.revoked_at&&!expired&&<button type="button" className="catalog3-outline" disabled={busy} onClick={()=>void revoke(v)}>Revocar</button>}</td></tr>})}</tbody></table></div>
 </section>;
}
