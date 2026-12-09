import {useMemo,useState} from 'react';
import {catalogCapacity,catalogProductLabel,compareCatalogProducts} from '../catalogPresentation';
import {decimal,type Product,type ProductCategory,type TransportSettings,type TrailerRate} from '../domain';
import {validTrailer} from '../catalogTransport';
import {areaKey,confirmedPrice,estimateArea,knownPositive,localDiameter} from '../commercialTools';
import {IBERIA_BOUNDARIES,MAP_VIEW} from './ResultsMapBoundaries';
import './commercial-tools.css';

const fmt=(n:number|undefined)=>knownPositive(n)?new Intl.NumberFormat('es-ES',{maximumFractionDigits:3}).format(n/1000)+' m':'Pendiente';
const productLabel=(p:Product)=>p.name+' · '+catalogProductLabel(p);
export function ProductComparison({products,categories,initialCategory,onClose}:{products:Product[];categories:ProductCategory[];initialCategory:string;onClose:()=>void}){
 const [category,setCategory]=useState(initialCategory);
 const [ids,setIds]=useState<string[]>(['','']);
 const active=useMemo(()=>products.filter(p=>p.active).slice().sort((a,b)=>a.name.localeCompare(b.name,'es')||compareCatalogProducts(a,b)),[products]);
 const chosen=ids.map(id=>active.find(p=>p.id===id));
 const options=active.filter(p=>!category||p.categoryId===category);
 const values=(p:Product)=>[p.name,catalogCapacity(p),fmt(p.diameterMm),fmt(p.lengthMm),fmt(p.widthMm),fmt(p.heightMm),confirmedPrice(p)===null?'Sin precio confirmado':decimal(confirmedPrice(p)!),'Activo'];
 const labels=['Modelo','Capacidad / variante','Diámetro nominal','Longitud nominal','Ancho','Alto','Precio sin IVA','Estado'];
 return <section className="df-commercial-tools" aria-label="Comparador de productos">
  <header><div><h2>Comparar productos</h2><p>Consulta hasta tres referencias activas. No crea oportunidades ni cambia el catálogo.</p></div><button type="button" className="catalog3-outline" onClick={onClose}>Cerrar</button></header>
  <label>Filtrar opciones por categoría<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">Todas las categorías</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
  <div className="df-commercial-selects">{ids.map((id,i)=><label key={i}>Producto {i+1}<select value={id} onChange={e=>setIds(prev=>prev.map((v,j)=>j===i?e.target.value:v))}><option value="">Seleccionar referencia</option>{active.filter(p=>(options.includes(p)||p.id===id)&&!ids.some((v,j)=>j!==i&&v===p.id)).map(p=><option key={p.id} value={p.id}>{productLabel(p)}</option>)}</select></label>)}</div>
  <div className="df-commercial-actions">{ids.length<3?<button type="button" className="catalog3-outline" onClick={()=>setIds(prev=>[...prev,''])}>Añadir tercera referencia</button>:<button type="button" className="catalog3-outline" onClick={()=>setIds(prev=>prev.slice(0,2))}>Quitar tercera referencia</button>}<button type="button" className="catalog3-outline" onClick={()=>setIds(['',''])}>Limpiar selección</button></div>
  {chosen.filter(Boolean).length>=2?<div className="df-commercial-scroll" tabIndex={0} role="region" aria-label="Tabla comparativa"><table><thead><tr><th>Característica</th>{chosen.map((p,i)=><th key={i}>{p?'Producto '+(i+1):'Sin seleccionar'}</th>)}</tr></thead><tbody>{labels.map((label,j)=><tr key={label}><th scope="row">{label}</th>{chosen.map((p,i)=><td key={i}>{p?values(p)[j]:'—'}</td>)}</tr>)}</tbody></table></div>:<p>Selecciona dos productos para comparar.</p>}
  <p className="df-commercial-note">Medidas nominales y precios del catálogo interno. No acreditan dimensiones exteriores, stock, equipamiento, aptitud ni transporte. Comprueba la documentación de cada modelo antes de ofertar.</p>
 </section>;
}
type Area={name:string;key:string;row:TrailerRate|undefined;d:string};
export function TransportTariffMap({tariffs,products}:{tariffs:TransportSettings;products:Product[]}){
 const [open,setOpen]=useState(false);
 const [id,setId]=useState('');
 const [length,setLength]=useState('');
 const [special,setSpecial]=useState(false);
 const [scenario,setScenario]=useState(true);
 const [distances,setDistances]=useState<Record<string,string>>({});
 const [selected,setSelected]=useState('');
 const p=products.find(v=>v.id===id&&v.active);
 const mm=length.trim()?Math.ceil(Number(length.replace(',','.'))*1000-1e-8):NaN;
 const rows=validTrailer(tariffs.trailer)?tariffs.trailer:[];
 const areas:Area[]=useMemo(()=>IBERIA_BOUNDARIES.filter(b=>b.country==='ES').map(b=>{
  const key=areaKey(b.name),matching=rows.filter(r=>areaKey(r.destination)===key);
  return {name:b.name,key,d:b.d,row:matching.length===1?matching[0]:undefined};
 }),[rows]);
 const unmatched=rows.filter(r=>!areas.some(a=>a.row===r));
 const all=[...areas,...unmatched.map((row,i)=>({name:row.destination,key:'unmapped-'+i,row,d:''}))];
 const result=all.map(a=>{const val=distances[a.key]||'';const km=val.trim()?Number(val.replace(',','.')):null;return {...a,km,quote:estimateArea(tariffs,p,a.row,mm,km,special,scenario)};});
 const ranked=result.filter(a=>a.quote!==null).sort((a,b)=>a.quote!.total-b.quote!.total||a.name.localeCompare(b.name,'es'));
 const prices=ranked.map(a=>a.quote!.total),min=prices[0]??0,max=prices.at(-1)??0;
 const chosen=result.find(a=>a.key===selected);
 const color=(n:number|null)=>n===null?'#e7ebef':max===min?'#438fbc':n<=min+(max-min)/3?'#a8d7e9':n<=min+2*(max-min)/3?'#438fbc':'#01488e';
 return <section className="df-commercial-tools" aria-label="Mapa de tarifas de transporte">
 <header><div><h2>Mapa de tarifas de transporte</h2><p>Compara escenarios de porte para estudiar zonas comerciales.</p></div><button className="catalog3-outline" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Cerrar mapa':'Abrir mapa'}</button></header>
 {open&&<>
 <div className="df-commercial-selects"><label>Producto<select value={id} onChange={e=>{const v=products.find(x=>x.id===e.target.value&&x.active);setId(e.target.value);setLength(v?.lengthMm?String(v.lengthMm/1000):'')}}><option value="">Carga manual (solo tráiler)</option>{products.filter(p=>p.active).slice().sort((a,b)=>a.name.localeCompare(b.name,'es')||compareCatalogProducts(a,b)).map(p=><option key={p.id} value={p.id}>{productLabel(p)}</option>)}</select></label><label>Longitud ocupada (m)<input type="text" inputMode="decimal" value={length} onChange={e=>setLength(e.target.value)} placeholder="Ej. 2,50"/></label><label>Modo<select value={scenario?'trailer':'km'} onChange={e=>setScenario(e.target.value==='trailer')}><option value="trailer">Comparar tarifas de tráiler</option><option value="km">Distancias reales introducidas</option></select></label></div>
 <label className="df-commercial-check"><input type="checkbox" checked={special} onChange={e=>setSpecial(e.target.checked)}/> Aplicar recargo especial guardado</label>
 <p className="df-commercial-note">{scenario?'Escenario teórico de tráiler: no implica que la modalidad sea aplicable a todas las provincias. Para distancias de hasta '+tariffs.distanceLimit+' km usa el modo de distancias reales.':'Introduce kilómetros de ida verificados para cada destino. Se aplica tarifa por km hasta el límite configurado y tráiler por encima, si existe fila correspondiente. No se estiman kilómetros automáticamente.'} No incluye IVA ni descarga. {p&&!localDiameter(p)&&!scenario?'Diámetro fuera de los intervalos confirmados o no disponible: los portes por km quedan pendientes.':''}</p>
 <div className="df-commercial-map-grid"><div><svg viewBox={'0 0 '+MAP_VIEW.width+' '+MAP_VIEW.height} role="img" aria-label="Mapa orientativo de tarifas por provincia española"><rect width={MAP_VIEW.width} height={MAP_VIEW.height} fill="#f8fbfd"/>{result.filter(a=>a.d).map(a=><path key={a.key} d={a.d} fill={color(a.quote?.total??null)} stroke={selected===a.key?'#002d59':'#fff'} strokeWidth={selected===a.key?2.5:0.8} onClick={()=>setSelected(a.key)} style={{cursor:'pointer'}}><title>{a.name}: {a.quote?decimal(a.quote.total):'Pendiente'}</title></path>)}</svg><p className="df-commercial-note">Claro: menor importe relativo · azul oscuro: mayor · gris: sin cálculo. Cartografía aproximada peninsular y Baleares; otros destinos se muestran en la tabla. No mide demanda ni rentabilidad publicitaria.</p></div>
 <div><label>Seleccionar zona<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Elige una zona</option>{result.slice().sort((a,b)=>a.name.localeCompare(b.name,'es')).map(a=><option key={a.key} value={a.key}>{a.name}</option>)}</select></label>{chosen&&<><h3>{chosen.name}</h3>{!scenario&&<label>Distancia de ida (km)<input inputMode="decimal" value={distances[chosen.key]||''} onChange={e=>setDistances(prev=>({...prev,[chosen.key]:e.target.value}))}/></label>}<p><strong>{chosen.quote?decimal(chosen.quote.total):'Pendiente de cálculo'}</strong></p><p>{chosen.quote?.kind==='trailer'?'Tráiler · tramo '+fmt(chosen.quote.band):chosen.quote?.kind==='km'?'Tarifa por km':'Sin datos suficientes'}</p></>}</div></div>
 <h3>Destinos comparables ({ranked.length})</h3>{!ranked.length?<p>Selecciona un producto con longitud conocida o introduce una longitud válida. En modo distancias reales, introduce los kilómetros de cada zona.</p>:<div className="df-commercial-scroll" tabIndex={0} role="region" aria-label="Tarifas ordenadas"><table><thead><tr><th>Destino</th><th>Modalidad</th><th>Importe orientativo sin IVA</th></tr></thead><tbody>{ranked.map(a=><tr key={a.key}><td><button className="catalog3-text-action" type="button" onClick={()=>setSelected(a.key)}>{a.name}</button></td><td>{a.quote!.kind==='trailer'?'Tráiler · '+fmt(a.quote!.band):'Por km'}</td><td>{decimal(a.quote!.total)}</td></tr>)}</tbody></table></div>}
 <p className="df-commercial-note">Uso privado. No activa campañas ni recomienda inversión automáticamente. Valida origen, kilómetros, medidas de carga, porte, precio final, competencia y margen antes de anunciar.</p>
 </>}
 </section>;
}
