import {useEffect,useState} from 'react';
import {DIM_LABELS,money,type PublicSheet} from '../commercialSheetTypes';
import './commercial-sheets.css';
export function SheetPreview({sheet}:{sheet:PublicSheet}){
 return <article className="df-sheet-document">
 <header><img src="https://depofibra.com/images/depofibra_brand_assets/depofibra-logo-horizontal.png" alt="Depofibra" referrerPolicy="no-referrer"/><span>Información comercial</span></header>
 <h1>{sheet.title}</h1>{sheet.capacity&&<p className="df-sheet-capacity">{sheet.capacity}</p>}
 {sheet.images.length>0&&<div className="df-sheet-images">{sheet.images.map(m=><figure key={m.url}><img src={m.url} alt={m.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true}}/><figcaption>{m.label}</figcaption></figure>)}</div>}
 {sheet.description&&<p className="df-sheet-description">{sheet.description}</p>}
 {sheet.dimensions.length>0&&<><h2>Medidas nominales</h2><dl>{sheet.dimensions.map(d=><div key={d.key}><dt>{DIM_LABELS[d.key]||'Medida nominal'}</dt><dd>{d.mm.toLocaleString('es-ES')} mm</dd></div>)}</dl></>}
 {sheet.equipment.length>0&&<><h2>Equipamiento indicado</h2><ul>{sheet.equipment.map((v,i)=><li key={i}>{v}</li>)}</ul></>}
 {sheet.price!==null&&<div className="df-sheet-price"><strong>{money(sheet.price)}</strong><span>Precio para empresas y profesionales, sin IVA, transporte ni descarga. Confirmar precio final antes del pedido.</span></div>}
 <p className="df-sheet-note">Información comercial orientativa. Confirmar dimensiones exteriores, compatibilidad de uso, equipamiento, disponibilidad y condiciones de entrega para la referencia concreta. No sustituye una ficha técnica certificada ni un presupuesto definitivo.</p>
 {sheet.expiresAt&&<p className="df-sheet-note">Enlace disponible hasta {new Date(sheet.expiresAt).toLocaleString('es-ES')}.</p>}
 <a className="df-sheet-link" href="https://depofibra.com/contacto/" target="_blank" rel="noopener noreferrer">Solicitar información a Depofibra</a>
 </article>;
}
export default function PublicCommercialSheet(){
 const [token]=useState(()=>/^#\/ficha\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1]||'');
 const [sheet,setSheet]=useState<PublicSheet|null>(null);
 const [status,setStatus]=useState<'loading'|'ready'|'unavailable'>('loading');
 useEffect(()=>{document.title='Ficha comercial · Depofibra';let active=true;
 if(!token){setStatus('unavailable');return;}
 const controller=new AbortController();
 const check=async()=>{try{const r=await fetch('/api/public-sheet',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:controller.signal});
 if(!r.ok)throw Error();const v=await r.json();if(active){setSheet(v.sheet);setStatus('ready');}}catch{if(active){setSheet(null);setStatus('unavailable');}}};
 void check();
 const interval=window.setInterval(check,60000);
 const visible=()=>{if(document.visibilityState==='visible')void check();};
 const changed=()=>window.location.reload();
 window.addEventListener('hashchange',changed);
 document.addEventListener('visibilitychange',visible);
 return()=>{active=false;controller.abort();window.clearInterval(interval);window.removeEventListener('hashchange',changed);document.removeEventListener('visibilitychange',visible)};
 },[token]);
 return <main className="df-public-sheet">{status==='ready'&&sheet?<SheetPreview sheet={sheet}/>:<div className="df-sheet-document"><h1>Depofibra</h1><p role="status">{status==='loading'?'Cargando ficha comercial…':'Este enlace no está disponible. Solicita una nueva ficha a Depofibra.'}</p><a href="https://depofibra.com/contacto/" rel="noreferrer">Contactar</a></div>}</main>;
}
