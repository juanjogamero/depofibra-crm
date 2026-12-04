/* Google V29: only the authenticated real CRM reads the bounded server snapshot.
   The demo never calls the endpoint and does not display fabricated external metrics. */
import {useEffect,useState} from 'react';
import {Info} from 'lucide-react';
import {ApiError,request} from '../../secure/api';

type Source='gsc'|'ga4'|'gtm';
type MetricRow={key?:string;[key:string]:string|number|undefined};
type Report={status:'ok'|'unavailable';rows:MetricRow[];rowCount?:number;rowLimit?:number;thresholded?:boolean;dataLossFromOtherRow?:boolean};
type GoogleSource={property:string;period:{start:string;end:string;timezone:string};totals:Report;breakdowns:Record<string,Report>};
export type GooglePeriod='30'|'90'|'180'|'365';
type GoogleWindow={status:'ok'|'partial';ga4:GoogleSource;gsc:GoogleSource};
type Snapshot=GoogleWindow&{schemaVersion:1;syncedAt:string;stale:boolean;periods?:Record<GooglePeriod,GoogleWindow>};
type Column={label:string;key:string};
type Dimension={label:string;key:string;columns:Column[]};
const metric=(label:string,key:string):Column=>({label,key});
const clicks=metric('Clics','clicks'), impressions=metric('Impresiones','impressions'), ctr=metric('CTR','ctr'), position=metric('Posición','position');
const sessions=metric('Sesiones','sessions'), users=metric('Usuarios activos','activeUsers'), views=metric('Páginas vistas','screenPageViews'), events=metric('Eventos clave','keyEvents');
const dimension=(label:string,key:string,first:string,columns:Column[]):Dimension=>({label,key,columns:[metric(first,'key'),...columns]});
const gscColumns=[clicks,impressions,ctr,position];
const details:Record<Source,{label:string;subtitle:string;metrics:Column[];dimensions:Dimension[];note:string}>={
 gsc:{
  label:'Search Console',subtitle:'Rendimiento orgánico en Búsqueda de Google',
  metrics:[metric('Clics orgánicos','clicks'),impressions,metric('CTR medio','ctr'),metric('Posición media','position')],
  dimensions:[
   dimension('Consultas','query','Consulta',gscColumns),
   dimension('Páginas','page','Página',gscColumns),
   dimension('Países','country','País',gscColumns),
   dimension('Dispositivos','device','Dispositivo',gscColumns),
   dimension('Fechas','date','Día',gscColumns)
  ],
  note:'Search Console muestra rendimiento de búsqueda, no identifica directamente clientes ni ventas. Los desgloses por consultas, páginas, países y dispositivos muestran hasta 100 filas; Fechas admite todos los días del intervalo devueltos por Google. Pueden omitirse consultas anonimizadas u otras filas; los desgloses no tienen por qué sumar los totales.'
 },
 ga4:{
  label:'Google Analytics 4',subtitle:'Audiencia y eventos de la web comercial',
  metrics:[users,sessions,views,events],
  dimensions:[
   dimension('Adquisición','sessionDefaultChannelGroup','Canal',[sessions,users,events]),
   dimension('Landing pages','landingPage','Página de entrada',[sessions,users,events]),
   dimension('Dispositivos','deviceCategory','Dispositivo',[sessions,events]),
   dimension('Países','country','País',[sessions,events]),
   dimension('Eventos','eventName','Evento',[metric('Recuento','eventCount'),users,events]),
   dimension('Fechas','date','Día',[users,sessions,views,events])
  ],
  note:'Los eventos clave no equivalen a consultas, clientes ni ventas. Consultas web atribuibles: aún no verificadas. No sumar usuarios únicos de distintos desgloses; los datos pueden estar sujetos a umbrales de privacidad.'
 },
 gtm:{
  label:'Google Tag Manager',subtitle:'Control de etiquetado y eventos, no fuente de métricas',
  metrics:[metric('Contenedor','container'),metric('Etiquetas','tags'),metric('Eventos comprobados','verifiedEvents'),metric('Estado de consentimiento','consent')],
  dimensions:[
   dimension('Verificaciones','verification','Elemento',[metric('Estado','status'),metric('Origen de prueba','origin'),metric('Última verificación','date')]),
   dimension('Eventos','events','Evento previsto',[metric('Disparador','trigger'),metric('Destino','destination'),metric('Validación','validation')])
  ],
  note:'Tag Manager gestiona etiquetas, pero no genera por sí mismo estadísticas de negocio. Pendiente verificar contenedor, consentimiento y recepción real de eventos.'
 }
};
const isReal=import.meta.env.VITE_APP_MODE==='real';
const nf=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
const pf=new Intl.NumberFormat('es-ES',{style:'percent',minimumFractionDigits:2,maximumFractionDigits:2});
const date=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('/'):value;
function display(value:MetricRow[string],key:string):string{
 if(typeof value==='number'&&Number.isFinite(value))return key==='ctr'?pf.format(value):nf.format(value);
 return typeof value==='string'?value||'—':'—';
}
function checked(raw:Snapshot):Snapshot{
 if(raw?.schemaVersion!==1||!['ok','partial'].includes(raw.status)||typeof raw.stale!=='boolean'||!Number.isFinite(Date.parse(raw.syncedAt)))throw Error('snapshot');
 for(const key of ['gsc','ga4'] as const){
  const source=raw[key];
  if(source?.property!==(key==='ga4'?'517173374':'sc-domain:depofibra.com')||!source.period||!/^\d{4}-\d{2}-\d{2}$/.test(source.period.start)||!/^\d{4}-\d{2}-\d{2}$/.test(source.period.end)||typeof source.period.timezone!=='string'||!Array.isArray(source.totals?.rows)||!source.breakdowns)throw Error('snapshot');
 }
 if(raw.periods!==undefined){
  for(const days of ['30','90','180','365'] as const){
   const window=raw.periods[days];
   if(!window||!['ok','partial'].includes(window.status))throw Error('periodo');
   for(const key of ['gsc','ga4'] as const){
    const src=window[key];
    if(src?.property!==(key==='ga4'?'517173374':'sc-domain:depofibra.com')||!src.period||!Array.isArray(src.totals?.rows)||!src.breakdowns||
     Date.parse(src.period.end)-Date.parse(src.period.start)!==(Number(days)-1)*86400000)throw Error('periodo');
   }
  }
 }
 return raw;
}
function Trend({rows,source,period}:{rows:MetricRow[];source:'ga4'|'gsc';period:GoogleSource['period']}){
 const key=source==='gsc'?'clicks':'sessions',label=source==='gsc'?'Clics diarios':'Sesiones diarias';
 const start=Date.parse(period.start),end=Date.parse(period.end);
 const valid=rows.filter(r=>typeof r.key==='string'&&typeof r[key]==='number'&&Number.isFinite(r[key])&&Date.parse(r.key)>=start&&Date.parse(r.key)<=end);
 if(!valid.length)return null;
 const max=Math.max(1,...valid.map(r=>Number(r[key])));
 const days=Math.max(1,Math.round((end-start)/86400000)+1),step=628/days,barWidth=Math.max(.6,step*.68);
 return <div className="ri-digital-integration">
  <strong>{label}</strong>
  <svg viewBox="0 0 680 174" role="img" aria-label={label+'; valores exactos en la tabla'} style={{display:'block',width:'100%',height:'auto',maxHeight:240}}>
   <line x1="30" x2="660" y1="142" y2="142" stroke="currentColor" opacity=".25"/>
   {valid.map((row,i)=>{
    const day=Math.round((Date.parse(String(row.key))-start)/86400000);
    const height=Number(row[key])/max*110;
    return <rect key={String(row.key)+i} x={32+day*step} y={142-height} width={barWidth} height={height} rx={Math.min(2,barWidth/3)} fill="#01488e"><title>{date(String(row.key))}: {display(row[key],key)}</title></rect>;
   })}
   <text x="30" y="23" fontSize="12" fill="currentColor">{nf.format(max)}</text>
   <text x="30" y="163" fontSize="12" fill="currentColor">{date(period.start)}</text>
   <text x="660" y="163" textAnchor="end" fontSize="12" fill="currentColor">{date(period.end)}</text>
  </svg>
  <p>Solo días devueltos por Google; no se rellenan ausencias con ceros.</p>
 </div>;
}
export default function ResultsExternalSources({period}:{period:GooglePeriod}){
 const [source,setSource]=useState<Source>('gsc');
 const [dimensionLabel,setDimension]=useState('Consultas');
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [phase,setPhase]=useState<'loading'|'ready'|'error'|'denied'|'demo'>(isReal?'loading':'demo');
 const [reload,setReload]=useState(0);
 useEffect(()=>{
  if(!isReal)return;
  const controller=new AbortController();
  setPhase('loading');setSnapshot(null);
  request<Snapshot>('/api/google-analytics',{signal:controller.signal})
   .then(raw=>{if(!controller.signal.aborted){setSnapshot(checked(raw));setPhase('ready');}})
   .catch(error=>{if(!controller.signal.aborted){setSnapshot(null);setPhase(error instanceof ApiError&&[401,403].includes(error.status)?'denied':'error');}});
  return ()=>controller.abort();
 },[reload]);
 const item=details[source],active=item.dimensions.find(d=>d.label===dimensionLabel)||item.dimensions[0];
 const selected=snapshot?.periods?.[period];
 const data=source==='gtm'?null:selected?.[source];
 const breakdown=data?.breakdowns[active.key];
 const rows=breakdown?.status==='ok'&&Array.isArray(breakdown.rows)?breakdown.rows:[];
 const total=data?.totals.rows[0];
 const status=(key:Source)=>key==='gtm'?'Por verificar':phase==='demo'?'Sin conectar':phase==='loading'?'Cargando':phase==='denied'?'Acceso denegado':phase==='error'?'No disponible':!selected?'Periodo no disponible':snapshot?.stale?'Desactualizado':selected?.[key].totals.rows.length===0?'Sin filas':Object.values(selected?.[key].breakdowns||{}).some(r=>r.status==='unavailable')?'Parcial':'Conectado';
 const empty=source==='gtm'?'Pendiente de verificar Tag Manager.':phase==='loading'?'Cargando estadísticas del servidor…':phase==='denied'?'Sesión caducada o sin permiso. Vuelve a iniciar sesión con Dirección.':phase==='error'?'No se han podido consultar los datos. Reintenta la lectura.':phase==='demo'?'Sin conexión autorizada en la demostración.':!selected?'El servidor aún no dispone del periodo seleccionado. No se muestran datos de otro intervalo.':breakdown?.status==='unavailable'?'Desglose no disponible en la última sincronización.':'Google no ha devuelto filas para este desglose.';
 const switchSource=(next:Source)=>{setSource(next);setDimension(details[next].dimensions[0].label)};
 return <section className="ri-digital-report">
  <nav className="ri-digital-source-nav" aria-label="Fuentes analíticas">
   {(Object.keys(details) as Source[]).map(key=><button type="button" key={key} className={source===key?'is-active':''} aria-pressed={source===key}
    onClick={()=>switchSource(key)}>{details[key].label}<small>{status(key)}</small></button>)}
  </nav>
  <div className="ri-digital-head"><h2>{item.label}</h2><p>{item.subtitle}</p><span>{status(source)}</span></div>
  {source!=='gtm'&&isReal&&<div className="ri-digital-integration" role="status">
   {data&&snapshot?<><strong>Periodo: {date(data.period.start)} – {date(data.period.end)}</strong>
   <p>{Math.round((Date.parse(data.period.end)-Date.parse(data.period.start))/86400000)+1} días · Zona horaria: {data.period.timezone}. Última sincronización: {new Date(snapshot.syncedAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})} (Madrid).</p>
   {snapshot.stale&&<p><strong>Datos desactualizados.</strong> Se conserva la última lectura correcta, no se presenta como actual.</p>}
   {selected?.status==='partial'&&<p>Sincronización parcial: algunos desgloses pueden no estar disponibles.</p>}</>:<p>{empty}</p>}
   <button type="button" className="ri-map-showall" disabled={phase==='loading'} onClick={()=>setReload(n=>n+1)}>Actualizar vista</button>
   <p>Consulta la copia del servidor; no fuerza una nueva petición a Google. Sincronización diaria prevista a las 08:15 (Madrid).</p>
  </div>}
  <div className="ri-digital-metrics" aria-label="Indicadores de la fuente">
   {item.metrics.map(m=><div key={m.key}><span>{m.label}</span><strong>{display(total?.[m.key],m.key)}</strong><small>{total?.[m.key]===undefined?'Dato no disponible':'Fuente: '+item.label}</small></div>)}
  </div>
  <nav className="ri-digital-dimensions" aria-label="Desgloses de la fuente">
   {item.dimensions.map(d=><button type="button" key={d.key} className={d.key===active.key?'is-active':''} aria-pressed={d.key===active.key}
    onClick={()=>setDimension(d.label)}>{d.label}</button>)}
  </nav>
  {source!=='gtm'&&active.key==='date'&&data&&<Trend rows={rows} source={source} period={data.period}/>}
  <div className="ri-study-table-scroll"><table className="ri-study-table">
   <thead><tr>{active.columns.map(c=><th key={c.key} scope="col">{c.label}</th>)}</tr></thead>
   <tbody>{rows.length?rows.map((row,i)=><tr key={String(row.key)+i}>{active.columns.map(c=><td key={c.key} style={c.key==='key'?{overflowWrap:'anywhere'}:undefined}>{active.key==='date'&&c.key==='key'&&typeof row.key==='string'?date(row.key):display(row[c.key],c.key)}</td>)}</tr>):<tr><td colSpan={active.columns.length} className="ri-digital-empty">{empty}</td></tr>}</tbody>
  </table></div>
  {breakdown?.status==='ok'&&<p className="ri-study-footnote">{rows.length} filas mostradas{typeof breakdown.rowCount==='number'?' de '+nf.format(breakdown.rowCount)+' informadas por Google':'; límite de extracción: '+(breakdown.rowLimit??100)}.
  {breakdown.thresholded?' Se han aplicado umbrales de privacidad.':''}{breakdown.dataLossFromOtherRow?' Google informa de pérdida de detalle por agregación.':''}</p>}
  <p className="ri-study-footnote"><Info size={14}/>{item.note}</p>
  <div className="ri-digital-integration">
   <strong>Medición y atribución</strong>
   <p>En Web y SEO, el selector superior cambia el periodo real de Google (30, 90, 180 o 365 días). Las fechas finales de cada fuente pueden diferir; no se presupone que todo el intervalo contenga datos. La exportación comercial existente no incluye estas estadísticas. Las consultas y ventas solo se podrán atribuir cuando existan identificadores fiables, recepción real y consentimiento verificado.</p>
  </div>
 </section>;
}
