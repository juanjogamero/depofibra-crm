import {useMemo,useState} from 'react';
import type {ProductCategory} from '../domain';
import {WEB_MEDIA,galleryForCategory,imageUrl,sourceUrl,type WebMedia} from '../webMedia';
import './commercial-tools.css';
import './web-media.css';

export function RemoteProductImage({item}:{item:WebMedia}){
 const [failed,setFailed]=useState(false);
 const url=imageUrl(item);
 return <div className="df-web-media-image">{url&&!failed?<img src={url} alt={item.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span role="status">Imagen no disponible en la web. Comprueba el enlace original.</span>}</div>;
}
export default function WebMediaLibrary({categories,initialCategory,onClose}:{categories:ProductCategory[];initialCategory:string;onClose:()=>void}){
 const [category,setCategory]=useState(initialCategory);
 const [search,setSearch]=useState('');
 const [kind,setKind]=useState('');
 const [notice,setNotice]=useState('');
 const selected=categories.find(c=>c.id===category);
 const gallery=useMemo(()=>category?(selected?galleryForCategory(selected.name):[]):WEB_MEDIA,[category,selected]);
 const items=gallery.filter(m=>(!kind||m.kind===kind)&&[m.title,m.webModel||''].join(' ').toLocaleLowerCase('es-ES').includes(search.trim().toLocaleLowerCase('es-ES')));
 const copy=async(m:WebMedia)=>{const url=imageUrl(m);if(!url)return;try{await navigator.clipboard.writeText(url);setNotice('Enlace original copiado. Revisa si corresponde al producto antes de compartir.')}catch{setNotice('No se pudo copiar. Abre la imagen y copia su dirección.')}};
 return <section className="df-commercial-tools df-web-media" aria-label="Biblioteca multimedia web">
 <header><div><h2>Biblioteca multimedia</h2><p>Imágenes de la web de Depofibra. Se cargan directamente desde su alojamiento, sin duplicarlas en el CRM.</p></div><button type="button" className="catalog3-outline" onClick={onClose}>Cerrar</button></header>
 <div className="df-commercial-selects"><label>Categoría<select value={category} onChange={e=>{setCategory(e.target.value);setNotice('')}}><option value="">Todas las galerías</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Buscar<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Descripción o modelo web"/></label><label>Tipo<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Todo</option><option value="photo">Fotografías</option><option value="diagram">Esquemas</option></select></label></div>
 <p className="df-commercial-note">{items.length} referencias multimedia · Sin archivos guardados en el servidor CRM. Las fotos de depósitos son de familia, no prueban una capacidad o variante concreta. Los esquemas no son planos técnicos. Los modelos web de piscinas no certifican equivalencia exacta con las cotas del CRM.</p>
 {notice&&<p role="status">{notice}</p>}
 {!items.length&&<p>No hay material web asociado a esta categoría o filtro. No se asignan imágenes de otras familias automáticamente.</p>}
 <div className="df-web-media-grid">{items.map(m=><article key={m.path}><RemoteProductImage item={m}/><div className="df-web-media-info"><strong>{m.webModel|| (m.kind==='diagram'?'Esquema orientativo':'Fotografía de familia')}</strong><p>{m.title}</p><small>{m.scope==='web-model'?'Modelo de la web · verificar referencia':'Referencia orientativa, no modelo exacto'}</small><div className="df-commercial-actions"><button type="button" className="catalog3-outline" onClick={()=>void copy(m)}>Copiar enlace</button><a className="catalog3-outline" href={imageUrl(m)||undefined} target="_blank" rel="noopener noreferrer">Abrir original</a><a className="catalog3-text-action" href={sourceUrl(m)||undefined} target="_blank" rel="noopener noreferrer">Ficha web</a></div></div></article>)}</div>
 <p className="df-commercial-note">La lista refleja las galerías del código web revisado el 09/12/2026. Si una URL cambia o se elimina, no habrá copia local; se debe actualizar la lista. Verifica autorización y correspondencia antes de enviar imágenes al cliente. No se suben archivos ni se crean enlaces privados en esta versión.</p>
 </section>;
}
