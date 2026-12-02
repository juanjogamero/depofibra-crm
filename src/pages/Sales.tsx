import { useState, useEffect, useRef, type FormEvent, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleAlert, Download, FileText, Filter, LayoutGrid, List, MoreHorizontal, MapPin, Package, Plus, Search, Shield, Truck, ExternalLink, X, Pencil, Trash2, RotateCcw, Archive, ClipboardCheck } from 'lucide-react';
import { useCrm } from '../store';
import OpportunityAttributeFields from './OpportunityAttributeFields';
import OpportunityWizard from './OpportunityWizard';
import QuoteLineItems from '../QuoteLineItems';
import { RecordBody, RecordTabs, RelatedRecords } from './RecordLayoutV22';
import { createPortal } from 'react-dom';
import { CHANNELS, sourceChannel, type OpportunityStatus, type Channel, type QuoteStatus, type QuoteItemKind, type QuoteLineItem, quoteItemsSubtotal, quoteItemTotal, roundEuros, uid, decimal, money, dateText, today } from '../domain';
import { ActionLink, Back, Button, Empty, Field, Info, Initials, Modal, NoteDemo, PageHeader, Panel, Pill, Status, Timeline } from '../ui';

const statuses: OpportunityStatus[]=['Nueva','Cualificación','Por presupuestar','Presupuesto enviado','Seguimiento','Aceptada','Perdida'];
const channels: Channel[]=CHANNELS;
const quoteStatuses:QuoteStatus[]=['Borrador','Enviado','Aceptado','Rechazado'];

type OpportunityQuickFilter = 'Todas'|'Nueva'|'En gestión'|'Por presupuestar'|'Presupuesto enviado'|'Aceptada'|'Perdida';
type OpportunitySort = 'Recientes'|'Antiguas'|'Próximo seguimiento';
const formatRangeDate=(iso:string)=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric'}).format(new Date(iso+'T12:00:00'));


// Menú en portal para que no se recorte en la última fila de una tabla con scroll.
function OpportunityRowActions({id,name,onArchive}:{id:string;name:string;onArchive:()=>void}){
 const [position,setPosition]=useState<{left:number;top:number}|null>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const menu=useRef<HTMLDivElement>(null);
 useEffect(()=>{
   if(!position)return;
   const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!trigger.current?.contains(e.target)&&!menu.current?.contains(e.target))setPosition(null)};
   const keyboard=(e:KeyboardEvent)=>{if(e.key==='Escape'){setPosition(null);trigger.current?.focus()}};
   const close=()=>setPosition(null);
   document.addEventListener('pointerdown',outside);document.addEventListener('keydown',keyboard);
   window.addEventListener('resize',close);window.addEventListener('scroll',close,true);
   menu.current?.querySelector('a')?.focus();
   return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',keyboard);window.removeEventListener('resize',close);window.removeEventListener('scroll',close,true)};
 },[position]);
 return <>
  <button type="button" ref={trigger} className="op-row-open op-actions-trigger" title="Acciones" aria-label={'Acciones de '+name} aria-expanded={Boolean(position)}
    onClick={e=>{e.stopPropagation();if(position){setPosition(null);return}const r=e.currentTarget.getBoundingClientRect();setPosition({left:Math.max(8,Math.min(r.right-176,window.innerWidth-184)),top:r.bottom+104<window.innerHeight?r.bottom+6:Math.max(8,r.top-100)})}}><MoreHorizontal size={20}/></button>
  {position&&createPortal(<div ref={menu} className="op-row-action-menu" style={position} aria-label={'Acciones de '+name} onClick={e=>e.stopPropagation()}>
    <Link to={'/oportunidades/'+id} onClick={()=>setPosition(null)}><ExternalLink size={16}/>Ver ficha</Link>
    <button type="button" className="op-action-danger" onClick={()=>{setPosition(null);onArchive()}}><Trash2 size={16}/>Eliminar</button>
  </div>,document.body)}
 </>;
}

export function Opportunities(){
 const {data,restoreOpportunity,deleteOpportunity}=useCrm();
 const nav=useNavigate();
 const [search,setSearch]=useState('');
 const [quick,setQuick]=useState<OpportunityQuickFilter>('Todas');
 const [status,setStatus]=useState('Todos los estados');
 const [channel,setChannel]=useState('Todos los canales');
 const [sort,setSort]=useState<OpportunitySort>('Recientes');
 const [overdueOnly,setOverdueOnly]=useState(false);
 const [dateFrom,setDateFrom]=useState('');
 const [dateTo,setDateTo]=useState('');
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [datesOpen,setDatesOpen]=useState(false);
 const [createParams,setCreateParams]=useSearchParams();
 const modal=createParams.get('nueva')==='1';
 const openCreate=()=>setCreateParams(old=>{const next=new URLSearchParams(old);next.set('nueva','1');return next;});
 const closeCreate=()=>setCreateParams(old=>{const next=new URLSearchParams(old);next.delete('nueva');return next;},{replace:true});
 const [showDeleted,setShowDeleted]=useState(false);
 const [viewMode,setViewMode]=useState<'table'|'cards'>('table');
 const listScrollRef=useRef<HTMLDivElement>(null);
 const [scrollMetrics,setScrollMetrics]=useState({height:0,total:0,top:0});
 const scrollDragOffset=useRef(0);
 const syncListScroll=()=>{
   const el=listScrollRef.current;
   if(!el)return;
   const next={height:el.clientHeight,total:el.scrollHeight,top:el.scrollTop};
   setScrollMetrics(old=>old.height===next.height&&old.total===next.total&&old.top===next.top?old:next);
 };
 const scrollMax=Math.max(0,scrollMetrics.total-scrollMetrics.height);
 const hasListOverflow=scrollMax>1;
 const thumbRatio=hasListOverflow?Math.min(1,Math.max(.09,scrollMetrics.height/scrollMetrics.total)):1;
 const scrollProgress=hasListOverflow?Math.max(0,Math.min(1,scrollMetrics.top/scrollMax)):0;
 const setScrollFromPointer=(event:ReactPointerEvent<HTMLDivElement>)=>{
   const el=listScrollRef.current;
   if(!el)return;
   const bounds=event.currentTarget.getBoundingClientRect();
   const travel=bounds.height*(1-thumbRatio);
   if(travel<=0)return;
   el.scrollTop=Math.max(0,Math.min(1,(event.clientY-bounds.top-scrollDragOffset.current)/travel))*scrollMax;
 };
 const onScrollRailDown=(event:ReactPointerEvent<HTMLDivElement>)=>{
   if(event.button!==0)return;
   event.preventDefault();
   const bounds=event.currentTarget.getBoundingClientRect();
   const thumbHeight=bounds.height*thumbRatio;
   const thumbTop=bounds.height*(1-thumbRatio)*scrollProgress;
   const y=event.clientY-bounds.top;
   scrollDragOffset.current=y>=thumbTop&&y<=thumbTop+thumbHeight?y-thumbTop:thumbHeight/2;
   event.currentTarget.focus({preventScroll:true});
   event.currentTarget.setPointerCapture(event.pointerId);
   setScrollFromPointer(event);
 };
 const onScrollRailKey=(event:ReactKeyboardEvent<HTMLDivElement>)=>{
   const el=listScrollRef.current;
   if(!el)return;
   const offsets:Record<string,number>={ArrowDown:40,ArrowUp:-40,PageDown:el.clientHeight,PageUp:-el.clientHeight,Home:-el.scrollHeight,End:el.scrollHeight};
   if(!(event.key in offsets))return;
   event.preventDefault();
   el.scrollTop+=offsets[event.key];
 };
 const isClosed=(s:OpportunityStatus)=>s==='Aceptada'||s==='Perdida';
 const isOverdue=(o:{status:OpportunityStatus;nextDate:string})=>Boolean(o.nextDate&&o.nextDate<today()&&!isClosed(o.status));
 const quickMatch=(s:OpportunityStatus,k:OpportunityQuickFilter)=>k==='Todas'||(k==='En gestión'?(s==='Cualificación'||s==='Seguimiento'):s===k);
 const groups:{id:OpportunityQuickFilter;label:string;tone:string}[]=[
   {id:'Todas',label:'Todas',tone:'all'},
   {id:'Nueva',label:'Nuevas',tone:'new'},
   {id:'En gestión',label:'En gestión',tone:'working'},
   {id:'Por presupuestar',label:'Por presupuestar',tone:'quote'},
   {id:'Presupuesto enviado',label:'Presupuestadas',tone:'sent'},
   {id:'Aceptada',label:'Aceptadas',tone:'won'},
   {id:'Perdida',label:'Perdidas',tone:'lost'}
 ];
 const query=search.trim().toLocaleLowerCase('es-ES');
 const list=data.opportunities.filter(o=>
   Boolean(o.deletedAt)===showDeleted && quickMatch(o.status,quick)
   &&(status==='Todos los estados'||o.status===status)
   &&(channel==='Todos los canales'||sourceChannel(o)===channel)
   &&(!overdueOnly||isOverdue(o))
   &&(!dateFrom||(o.receivedAt||o.createdAt).slice(0,10)>=dateFrom)
   &&(!dateTo||(o.receivedAt||o.createdAt).slice(0,10)<=dateTo)
   &&[o.id,o.name,o.product,o.capacity,o.destination,o.alias,o.channel,sourceChannel(o),o.contact,o.nextAction]
       .join(' ').toLocaleLowerCase('es-ES').includes(query)
 ).sort((a,b)=>{
   if(sort==='Próximo seguimiento')return (a.nextDate||'9999-12-31').localeCompare(b.nextDate||'9999-12-31')
     ||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt);
   const diff=(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt);
   return sort==='Antiguas'?-diff:diff;
 });
 const hasFilters=Boolean(search.trim()||quick!=='Todas'||status!=='Todos los estados'||channel!=='Todos los canales'||sort!=='Recientes'||overdueOnly||dateFrom||dateTo);
 const dateRangeLabel=dateFrom&&dateTo?formatRangeDate(dateFrom)+' – '+formatRangeDate(dateTo):dateFrom?'Desde '+formatRangeDate(dateFrom):dateTo?'Hasta '+formatRangeDate(dateTo):'Todas las fechas';
 const exportFilteredCsv=()=>{
   if(!list.length)return;
   const headers=['Referencia','Cliente','Producto','Capacidad','Localidad','Canal de contacto','Origen captación','Recibida','Estado','Próxima acción','Fecha de seguimiento'];
   const safeCell=(value:string)=>{
     const normalized=String(value??'');
     const safe=/^\s*[=+@-]/.test(normalized)?"'"+normalized:normalized;
     return '"'+safe.replace(/"/g,'""')+'"';
   };
   const rows=list.map(o=>[o.id,o.name,o.product,o.capacity,o.destination,o.channel,sourceChannel(o),(o.receivedAt||o.createdAt).slice(0,10),o.status,o.nextAction,o.nextDate]);
   const csv='\uFEFF'+[headers,...rows].map(row=>row.map(safeCell).join(';')).join('\r\n');
   const file=new Blob([csv],{type:'text/csv;charset=utf-8;'});
   const url=URL.createObjectURL(file);
   const anchor=document.createElement('a');
   anchor.href=url;
   anchor.download='depofibra-oportunidades-'+today()+'.csv';
   document.body.appendChild(anchor);
   anchor.click();
   anchor.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const clearFilters=()=>{setSearch('');setQuick('Todas');setStatus('Todos los estados');setChannel('Todos los canales');setSort('Recientes');setOverdueOnly(false);setDateFrom('');setDateTo('')};

 useEffect(()=>{if(listScrollRef.current)listScrollRef.current.scrollTop=0;},[search,quick,status,channel,sort,overdueOnly,dateFrom,dateTo,showDeleted,viewMode]);
 useEffect(()=>{
   const el=listScrollRef.current;
   if(!el)return;
   syncListScroll();
   const observer=new ResizeObserver(syncListScroll);
   observer.observe(el);
   if(el.firstElementChild)observer.observe(el.firstElementChild);
   return()=>observer.disconnect();
 },[viewMode,list.length,filtersOpen,showDeleted]);
 return <div className="page page-opportunities op-products-reference-v22">
  <div className="op-reference-canvas">
   <div className="op-screen-heading">
     <div className="op-heading-copy">
       <h1 id="op-title">Oportunidades</h1>
     </div>
     <div className="op-heading-actions">
       <button type="button" className="op-new-button" onClick={openCreate}><Plus size={17}/>Nueva oportunidad</button>
     </div>
   </div>
   {showDeleted&&<div className="crm-trash-notice"><Archive size={16}/> Oportunidades apartadas: puedes recuperarlas sin afectar sus presupuestos.</div>}
   <nav className="op-reference-nav" aria-label="Secciones comerciales relacionadas">
     <span className="op-reference-nav-current" aria-current="page">Oportunidades</span>
     <Link to="/presupuestos">Presupuestos</Link>
     <Link to="/clientes">Clientes</Link>
     <Link to="/pedidos">Pedidos</Link>
   </nav>
   <div className="op-reference-toolbar">
     <div className="op-reference-segments">
       <div className="op-phase-tabs" role="group" aria-label="Filtro rápido de oportunidades">
         {groups.slice(0,3).map(g=><button type="button" key={g.id}
           className={'op-phase-tab op-phase-'+g.tone+(quick===g.id?' is-active':'')}
           aria-pressed={quick===g.id} onClick={()=>{setQuick(g.id);setStatus('Todos los estados');}}>
           <span>{g.label}</span>
           <strong>{data.opportunities.filter(o=>Boolean(o.deletedAt)===showDeleted&&quickMatch(o.status,g.id)).length}</strong>
         </button>)}
       </div>
       <label className="op-reference-state-select">
         <span className="sr-only">Otros estados</span>
         <select aria-label="Más filtros de estado" value={groups.slice(3).some(g=>g.id===quick)?quick:''}
           onChange={e=>{setQuick((e.target.value||'Todas') as OpportunityQuickFilter);setStatus('Todos los estados');}}>
           <option value="">Más estados</option>
           {groups.slice(3).map(g=><option key={g.id} value={g.id}>{g.label}</option>)}
         </select>
         <ChevronDown size={14} aria-hidden="true"/>
       </label>
     </div>
     <div className="op-searchbar">
       <label className="op-search">
         <Search size={17} aria-hidden="true"/>
         <input type="search" value={search} aria-label="Buscar por cliente, producto, localidad o número"
           onChange={e=>{setSearch(e.target.value);}} placeholder="Buscar oportunidades"/>
         {search&&<button type="button" aria-label="Borrar búsqueda" onClick={()=>setSearch('')}><X size={15}/></button>}
       </label>
       <div className="op-searchbar-actions">
         <div className="op-date-range-control">
           <button type="button" className={'op-date-range-trigger'+(dateFrom||dateTo?' has-range':'')} aria-expanded={datesOpen}
             title={dateRangeLabel} aria-label={dateRangeLabel} aria-controls="op-date-range-panel" onClick={()=>{setDatesOpen(v=>!v);setFiltersOpen(false);}}>
             <CalendarDays size={16}/><span>{dateFrom||dateTo?'Fechas seleccionadas':'Fecha'}</span><ChevronDown size={14}/>
           </button>
           {datesOpen&&<div className="op-date-popover" id="op-date-range-panel" role="group" aria-label="Filtrar solicitudes por fecha de entrada">
             <strong>Fecha de entrada</strong>
             <div className="op-date-fields">
               <label><span>Desde</span><input type="date" aria-label="Entrada desde" value={dateFrom} max={dateTo||undefined} onChange={e=>{setDateFrom(e.target.value);}}/></label>
               <label><span>Hasta</span><input type="date" aria-label="Entrada hasta" value={dateTo} min={dateFrom||undefined} onChange={e=>{setDateTo(e.target.value);}}/></label>
             </div>
             <div className="op-date-buttons">
               <button type="button" onClick={()=>{setDateFrom('');setDateTo('');}}>Borrar fechas</button>
               <button type="button" onClick={()=>setDatesOpen(false)}>Listo</button>
             </div>
           </div>}
         </div>
         <button type="button" className={'op-filter-toggle'+(filtersOpen?' is-active':'')} aria-expanded={filtersOpen}
           title="Filtros avanzados" aria-label="Filtros avanzados" aria-controls="op-advanced-filters" onClick={()=>{setFiltersOpen(v=>!v);setDatesOpen(false);}}>
           <Filter size={16}/><span>Filtros</span>
         </button>
         <button type="button" className="op-export-button" onClick={exportFilteredCsv} disabled={!list.length}
           title="Exportar las solicitudes filtradas como CSV" aria-label="Exportar oportunidades filtradas"><Download size={16}/><span>Exportar</span></button>
         <div className="op-reference-views" role="group" aria-label="Modo de visualización">
           <button type="button" className={viewMode==='table'?'is-current':''}
             aria-pressed={viewMode==='table'} aria-label="Vista de tabla" title="Vista de tabla" onClick={()=>setViewMode('table')}><List size={18}/></button>
           <button type="button" className={viewMode==='cards'?'is-current':''}
             aria-pressed={viewMode==='cards'} aria-label="Vista de tarjetas" title="Vista de tarjetas" onClick={()=>setViewMode('cards')}><LayoutGrid size={18}/></button>
         </div>
         {hasFilters&&<button type="button" className="op-reset-filters" onClick={()=>{clearFilters();}}>Limpiar</button>}
       </div>
     </div>
   </div>
   {filtersOpen&&<div className="op-advanced-filters" id="op-advanced-filters">
     <label><span>Canal</span><select aria-label="Filtrar por canal" value={channel} onChange={e=>setChannel(e.target.value)}>
       <option>Todos los canales</option>{channels.map(ch=><option key={ch}>{ch}</option>)}
     </select></label>
     <label><span>Estado exacto</span><select aria-label="Filtrar por estado exacto" value={status} onChange={e=>setStatus(e.target.value)}>
       <option>Todos los estados</option>{statuses.map(s=><option key={s}>{s}</option>)}
     </select></label>
     <label><span>Orden</span><select aria-label="Ordenar solicitudes" value={sort} onChange={e=>setSort(e.target.value as OpportunitySort)}>
       <option>Recientes</option><option>Antiguas</option><option>Próximo seguimiento</option>
     </select></label>
     <button type="button" className={'op-overdue-toggle'+(overdueOnly?' is-active':'')}
       aria-pressed={overdueOnly} onClick={()=>setOverdueOnly(x=>!x)}>Solo seguimientos vencidos</button>
   </div>}
   <section className="op-table-panel" aria-labelledby="op-title">
     <div className={'op-scroll-frame'+(hasListOverflow?' has-list-overflow':'')}>
     <div ref={listScrollRef} className="op-table-scroll" id="op-opportunities-scroll" onScroll={syncListScroll} tabIndex={0} role="region" aria-label="Lista de oportunidades; desplazar verticalmente si hay más solicitudes">
       {viewMode==='table'?<table className="op-data-table">
         <thead><tr>
           <th className="op-col-client" scope="col">Cliente / oportunidad</th>
           <th className="op-col-product" scope="col">Producto solicitado</th>
           <th className="op-col-city" scope="col">Destino</th>
           <th className="op-col-status" scope="col">Estado</th>
           <th className="op-col-date" scope="col"><button type="button" className="op-reference-sort" title="Cambiar orden por fecha de entrada" aria-label={sort==='Antiguas'?'Ordenar por más recientes':'Ordenar por más antiguas'} onClick={()=>setSort(sort==='Antiguas'?'Recientes':'Antiguas')}>Entrada <ChevronDown size={13} className={sort==='Antiguas'?'is-ascending':''}/></button></th>
           <th className="op-col-open" scope="col"><span className="sr-only">Acciones</span></th>
         </tr></thead>
         <tbody>{list.map(o=>{
           const tone=o.status==='Nueva'?'new':o.status==='Aceptada'?'won':o.status==='Perdida'?'lost':o.status==='Por presupuestar'?'quote':o.status==='Presupuesto enviado'?'sent':'working';
           const badge=o.status==='Presupuesto enviado'?'Presupuestada':o.status;
           const received=(o.receivedAt||o.createdAt).slice(0,10);
           return <tr key={o.id} className="op-clickable-row" onClick={()=>nav('/oportunidades/'+o.id)}>
             <td className="op-col-client"><div className="op-client-cell">
               <Initials name={o.name}/>
               <div className="op-client-copy"><Link to={'/oportunidades/'+o.id} onClick={e=>e.stopPropagation()} className="op-client-name" title={o.name}>{o.name}</Link>
                 <span className="op-client-sub">{o.id} · {o.channel}</span><span className="op-client-mobile-meta">{o.destination||'Destino por concretar'} · {dateText(received)}</span></div>
             </div></td>
             <td className="op-col-product"><div className="op-product" title={o.product}>{o.product}</div><span className="op-product-sub" title={o.capacity}>{o.capacity||'Capacidad por concretar'}</span></td>
             <td className="op-col-city"><span className="op-location" title={o.destination}>{o.destination||'Por concretar'}</span></td>
             <td className="op-col-status"><span className={'op-status-pill is-'+tone} title={o.status}>{badge}</span></td>
             <td className="op-col-date"><time dateTime={received}>{dateText(received)}</time></td>
             <td className="op-col-open">{showDeleted?<button type="button" className="crm-trash-restore" title="Recuperar oportunidad" aria-label={'Recuperar '+o.name} onClick={e=>{e.stopPropagation();restoreOpportunity(o.id)}}><RotateCcw size={17}/></button>:<OpportunityRowActions id={o.id} name={o.name} onArchive={()=>{if(window.confirm('¿Apartar esta oportunidad? Podrás recuperarla y se conservarán sus presupuestos y pedidos.'))deleteOpportunity(o.id)}}/>}</td>
           </tr>;
         })}</tbody>
       </table>:<div className="op-reference-card-list">
         {list.map(o=>{
           const tone=o.status==='Nueva'?'new':o.status==='Aceptada'?'won':o.status==='Perdida'?'lost':o.status==='Por presupuestar'?'quote':o.status==='Presupuesto enviado'?'sent':'working';
           const received=(o.receivedAt||o.createdAt).slice(0,10);
           return <article className="op-reference-card" key={o.id}>
             <div className="op-reference-card-head"><Initials name={o.name}/><span className={'op-status-pill is-'+tone}>{o.status}</span></div>
             <Link to={'/oportunidades/'+o.id} className="op-reference-card-name">{o.name}</Link>
             <small>{o.id} · {o.channel}</small>
             <p>{o.product}{o.capacity?' · '+o.capacity:''}</p>
             <div className="op-reference-card-end"><span>{o.destination||'Destino por concretar'}</span><time dateTime={received}>{dateText(received)}</time></div>
             <div className="op-reference-card-actions">{showDeleted?<button type="button" onClick={()=>restoreOpportunity(o.id)}><RotateCcw size={15}/>Recuperar</button>:<Link to={'/oportunidades/'+o.id}>Abrir ficha <ArrowRight size={15}/></Link>}</div>
           </article>;
         })}
       </div>}
       {!list.length&&<Empty title="No hay solicitudes" body="Prueba otra búsqueda o cambia los filtros."/>}
     </div>
     {hasListOverflow&&<div className="op-scroll-rail" role="scrollbar" tabIndex={0} aria-label="Desplazar oportunidades" aria-controls="op-opportunities-scroll" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollProgress*100)}
       onPointerDown={onScrollRailDown} onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))setScrollFromPointer(event)}} onKeyDown={onScrollRailKey}>
       <span className="op-scroll-thumb" aria-hidden="true" style={{height:(thumbRatio*100)+'%',top:((1-thumbRatio)*scrollProgress*100)+'%'}}/>
     </div>}
     </div>
     <footer className="op-table-footer">
       <span><strong>{list.length}</strong> {list.length===1?'oportunidad filtrada':'oportunidades filtradas'}</span>
       <button className={'crm-trash-link'+(!showDeleted?' is-trash':'')} type="button" onClick={()=>{setShowDeleted(!showDeleted);clearFilters();setQuick('Todas');}}>{showDeleted?'Volver a oportunidades':'Apartadas ('+data.opportunities.filter(o=>o.deletedAt).length+')'} {showDeleted?<RotateCcw size={15}/>:<Trash2 size={15}/>} </button>
     </footer>
   </section>
  </div>
 {modal&&<OpportunityWizard onClose={closeCreate} onSaved={()=>{clearFilters();setShowDeleted(false);closeCreate();}}/>}
 </div>;
}

/** Compatibilidad con enlaces antiguos: el alta siempre sucede sobre Oportunidades. */
export function OpportunityNew(){
 return <Navigate replace to="/oportunidades?nueva=1"/>;
}

export function OpportunityDetail(){
 const {id}=useParams();const {data,updateOpportunity,deleteOpportunity,restoreOpportunity,addActivity}=useCrm();const nav=useNavigate();const o=data.opportunities.find(x=>x.id===id);
 const [tab,setTab]=useState('Actividad'),[note,setNote]=useState('');
 const [profileTab,setProfileTab]=useState<'Contacto'|'Consulta'>('Contacto');
 const [editing,setEditing]=useState(false);
 const [draft,setDraft]=useState({
   name:'',contact:'',alias:'',channel:'Web' as Channel,originChannel:'' as Channel|'',
   destination:'',product:'',capacity:'',conversation:'',message:'',status:'Nueva' as OpportunityStatus,
   nextAction:'',nextDate:'',lostReason:''
 });
 const beginEdit=()=>{if(!o)return;setDraft({
   name:o.name,contact:o.contact||'',alias:o.alias||'',channel:o.channel,originChannel:o.originChannel||'',
   destination:o.destination||'',product:o.product,capacity:o.capacity||'',conversation:o.conversation||'',
   message:o.message||'',status:o.status,nextAction:o.nextAction||'',nextDate:o.nextDate||'',lostReason:o.lostReason||''
 });setEditing(true)};
 const saveEdit=(event:FormEvent)=>{event.preventDefault();if(!o||!draft.name.trim()||!draft.product.trim())return;
   updateOpportunity(o.id,{...draft,name:draft.name.trim(),product:draft.product.trim(),originChannel:draft.originChannel||undefined});
   addActivity(o.id,draft.status==='Perdida'?'Oportunidad perdida · motivo: '+(draft.lostReason||'No indicado'):'Datos de oportunidad actualizados');
   setEditing(false);if(draft.status==='Perdida')nav('/oportunidades');
 };
 if(!o)return <Missing to="/oportunidades"/>;
 const quotes=data.quotes.filter(q=>q.opportunityId===o.id);
 const hasConversation=Boolean(o.conversation&&/^https?:\/\//.test(o.conversation));
 return <div className="page page-crm-record crm-opportunity-detail crm-record-v22 crm-opportunity-profile-v22">
  <aside className="crm-op-profile" aria-label="Datos de la oportunidad">
   <Back to="/oportunidades" label="Volver a oportunidades"/>
   <div className="crm-op-profile-identity">
    <Initials name={o.name}/>
    <div className="crm-op-profile-identity-copy"><h1>{o.name}</h1>
    <p>{o.product}{o.capacity?' · '+o.capacity:''}</p>
    <div className="crm-op-profile-meta"><Status value={o.status}/><span>{o.id}</span></div></div>
   </div>
   <div className="crm-op-profile-actions" aria-label="Acciones de la oportunidad">
    {o.deletedAt?<button type="button" onClick={()=>restoreOpportunity(o.id)}><span><RotateCcw size={19}/></span>Recuperar</button>:<>
     <button type="button" onClick={beginEdit}><span><Pencil size={19}/></span>Editar</button>
     <button type="button" onClick={()=>setTab('Actividad')}><span><Plus size={19}/></span>Nota</button>
     {hasConversation&&<a href={o.conversation} target="_blank" rel="noopener noreferrer"><span><ExternalLink size={19}/></span>Conversación</a>}
     <button type="button" className="crm-op-profile-archive" onClick={()=>{if(window.confirm('¿Apartar esta oportunidad? No se borrarán los presupuestos ni pedidos relacionados y podrás recuperarla.')){deleteOpportunity(o.id);nav('/oportunidades');}}}><span><Archive size={19}/></span>Apartar</button>
    </>}
   </div>
   {!o.deletedAt&&<Link className="btn btn-primary crm-op-profile-primary" to={'/presupuestos/nuevo?op='+o.id}><Plus size={16}/>Preparar presupuesto</Link>}
   <div className="crm-op-profile-registration"><CalendarDays size={15}/><span>Registrada el {dateText(o.createdAt)}</span></div>
   <div className="crm-op-profile-tabs" role="group" aria-label="Información del perfil">{(['Contacto','Consulta'] as const).map(t=><button type="button" key={t} aria-pressed={profileTab===t} className={profileTab===t?'selected':''} onClick={()=>setProfileTab(t)}>{t==='Contacto'?'Datos de contacto':'Datos de consulta'}</button>)}</div>
   <div className="crm-op-profile-fields">
    {profileTab==='Contacto'?<div className="info-grid">
     <Info label="Contacto" value={o.contact||'Sin datos'}/><Info label="Localidad" value={o.destination||'Pendiente'}/><Info label="Alias" value={o.alias||'No disponible'}/><Info label="Origen de captación" value={o.originChannel||'No identificado'}/><Info label="Canal de contacto" value={o.channel}/>
    </div>:<div className="info-grid">
     <Info label="Producto" value={o.product}/><Info label="Capacidad" value={o.capacity||'Sin concretar'}/><Info label="Localidad" value={o.destination||'Pendiente'}/><Info label="Referencia" value={o.id}/><Info label="Registrado" value={dateText(o.createdAt)}/>
    </div>}
   </div>
  </aside>
  <section className="crm-op-workspace" aria-label="Seguimiento de la oportunidad">
   <header className="crm-op-workspace-header"><div><span className="crm-op-workspace-kicker">Gestión comercial</span><h2>Oportunidad</h2></div><span className="crm-op-workspace-ref">{o.id}</span></header>
   <RecordTabs tabs={['Actividad','Resumen','Presupuestos']} selected={tab} onSelect={setTab} counts={{Presupuestos:quotes.length}}/>
   <RecordBody resetKey={o.id+tab}>
    {tab==='Actividad'&&<>
     <div className="crm-op-section-heading"><h2>Próximo seguimiento</h2></div>
     <Panel title="Seguimiento comercial" className="crm-op-followup-panel"><div className="form-stack"><Field label="Estado comercial"><select disabled={Boolean(o.deletedAt)} value={o.status} onChange={e=>{
     const next=e.target.value as OpportunityStatus;
     if(next==='Perdida'){
       if(!window.confirm('¿Marcar esta oportunidad como perdida y enviarla directamente a la papelera recuperable?'))return;
       const reason=window.prompt('Motivo de pérdida (opcional):',o.lostReason||'');
       if(reason===null)return;
       updateOpportunity(o.id,{status:'Perdida',lostReason:reason.trim()||'No indicado'});
       nav('/oportunidades');
     }else updateOpportunity(o.id,{status:next});
    }}>{statuses.map(s=><option key={s}>{s}</option>)}</select></Field>{o.status==='Perdida'&&<Field label="Motivo de pérdida"><select value={o.lostReason||''} onChange={e=>updateOpportunity(o.id,{lostReason:e.target.value})}><option value="">Seleccionar motivo</option>{['Precio','Transporte','Plazo','Competencia','Producto no adecuado','Sin respuesta','Otro'].map(s=><option key={s}>{s}</option>)}</select></Field>}<Field label="Próxima acción"><input value={o.nextAction} onChange={e=>updateOpportunity(o.id,{nextAction:e.target.value})}/></Field><Field label="Fecha"><input type="date" value={o.nextDate} onChange={e=>updateOpportunity(o.id,{nextDate:e.target.value})}/></Field></div></Panel>
     <div className="crm-op-section-heading"><h2>Actividad registrada</h2><span>{o.activity.length} {o.activity.length===1?'interacción':'interacciones'}</span></div>
     <Panel title="Registrar seguimiento" className="crm-op-note-panel"><form onSubmit={e=>{e.preventDefault();if(note.trim()){addActivity(o.id,note.trim());setNote('')}}} className="form-stack"><Field label="Nota de la conversación"><textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} placeholder="Llamada, respuesta, comentario..."/></Field><div className="crm-op-note-actions"><Button type="submit" disabled={!note.trim()}><Plus size={16}/>Añadir nota</Button></div></form></Panel>
     <Panel title="Historial de interacciones" className="crm-op-history-panel"><Timeline items={o.activity}/></Panel>
    </>}
    {tab==='Resumen'&&<>
     <div className="crm-op-section-heading"><h2>Información de la consulta</h2></div>
     <Panel title="Datos de la consulta"><div className="info-grid crm-op-summary-fields"><Info label="Producto" value={o.product}/><Info label="Capacidad" value={o.capacity||'Sin concretar'}/><Info label="Localidad" value={o.destination||'Pendiente'}/><Info label="Origen de captación" value={o.originChannel||'No identificado'}/></div></Panel>
     {Boolean(o.attributeAnswers?.length)&&<Panel title="Requisitos técnicos">
  <div className="info-grid">{o.attributeAnswers?.map(a=><Info key={a.attributeId} label={a.label} value={a.value}/>)}</div>
 </Panel>}
 <Panel title="Necesidad del comprador"><div className="note-area">{o.message||'No hay notas todavía.'}</div>{o.conversation&&/^https?:\/\//.test(o.conversation)&&<a className="link-action" target="_blank" rel="noopener noreferrer" href={o.conversation}>Abrir conversación <ExternalLink size={14}/></a>}</Panel>
     <RelatedRecords title="Historial relacionado" rows={[...quotes.map(q=>({kind:"Presupuesto",id:q.id,description:q.product,status:q.status,date:q.createdAt,to:"/presupuestos/"+q.id})),...data.orders.filter(order=>quotes.some(q=>q.id===order.quoteId)).map(order=>({kind:"Pedido",id:order.id,description:order.product,status:order.factory,date:order.createdAt,to:"/pedidos/"+order.id}))]}/>
    </>}
    {tab==='Presupuestos'&&<Panel title="Presupuestos asociados" extra={<ActionLink to={'/presupuestos/nuevo?op='+o.id}>Nuevo presupuesto</ActionLink>}><div className="simple-list">{quotes.map(q=><Link className="simple-item" to={'/presupuestos/'+q.id} key={q.id}><FileText size={20}/><div><strong>{q.product}</strong><small>{q.id} · {dateText(q.createdAt)}</small></div><b>{money(q.amount)}</b><Status value={q.status}/><ChevronRight size={16}/></Link>)}{!quotes.length&&<Empty title="Sin presupuestos" body="Prepara el primer presupuesto para esta consulta."/>}</div></Panel>}

   </RecordBody>
  </section>
 {editing&&<Modal title="Editar oportunidad" subtitle={'Ficha '+o.id} onClose={()=>setEditing(false)}>
 <form className="modal-form crm-edit-opportunity" onSubmit={saveEdit}>
  <div className="form-grid">
   <Field label="Cliente o referencia"><input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></Field>
   <Field label="Canal de contacto"><select value={draft.channel} onChange={e=>setDraft({...draft,channel:e.target.value as Channel})}>{channels.map(ch=><option key={ch}>{ch}</option>)}</select></Field>
   <Field label="Origen de captación"><select value={draft.originChannel} onChange={e=>setDraft({...draft,originChannel:e.target.value as Channel|''})}><option value="">Sin identificar</option>{channels.map(ch=><option key={ch}>{ch}</option>)}</select></Field>
   <Field label="Contacto"><input value={draft.contact} onChange={e=>setDraft({...draft,contact:e.target.value})}/></Field>
   <Field label="Alias"><input value={draft.alias} onChange={e=>setDraft({...draft,alias:e.target.value})}/></Field>
   <Field label="Producto"><input required value={draft.product} onChange={e=>setDraft({...draft,product:e.target.value})}/></Field>
   <Field label="Capacidad"><input value={draft.capacity} onChange={e=>setDraft({...draft,capacity:e.target.value})}/></Field>
   <Field label="Localidad"><input value={draft.destination} onChange={e=>setDraft({...draft,destination:e.target.value})}/></Field>
   <Field label="Estado"><select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as OpportunityStatus})}>{statuses.map(st=><option key={st}>{st}</option>)}</select></Field>
   {draft.status==='Perdida'&&<Field label="Motivo de pérdida"><select value={draft.lostReason} onChange={e=>setDraft({...draft,lostReason:e.target.value})}>
    <option value="">Sin indicar</option>{['Precio','Transporte','Plazo','Competencia','Producto no adecuado','Sin respuesta','Otro'].map(x=><option key={x} value={x}>{x}</option>)}</select></Field>}
   <Field label="Seguimiento"><input type="date" value={draft.nextDate} onChange={e=>setDraft({...draft,nextDate:e.target.value})}/></Field>
  </div>
  <Field label="Próxima acción"><input value={draft.nextAction} onChange={e=>setDraft({...draft,nextAction:e.target.value})}/></Field>
  <Field label="Enlace de conversación"><input value={draft.conversation} onChange={e=>setDraft({...draft,conversation:e.target.value})}/></Field>
  <Field label="Información de la solicitud"><textarea rows={4} value={draft.message} onChange={e=>setDraft({...draft,message:e.target.value})}/></Field>
  <div className="modal-actions"><Button variant="outline" onClick={()=>setEditing(false)}>Cancelar</Button><Button type="submit"><Check size={16}/>Guardar cambios</Button></div>
 </form></Modal>}
 </div>;
}

type QuoteListFilter = 'Todos' | QuoteStatus;
type QuoteListSort = 'Recientes'|'Antiguos'|'Mayor importe'|'Menor importe';
export function Quotes(){
 const {data,restoreQuote}=useCrm();
 const nav=useNavigate();
 const [search,setSearch]=useState('');
 const [phase,setPhase]=useState<QuoteListFilter>('Todos');
 const [sort,setSort]=useState<QuoteListSort>('Recientes');
 const [opportunityFilter,setOpportunityFilter]=useState('Todas las solicitudes');
 const [dateFrom,setDateFrom]=useState('');
 const [dateTo,setDateTo]=useState('');
 const [datesOpen,setDatesOpen]=useState(false);
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [showTrash,setShowTrash]=useState(false);
 const query=search.trim().toLocaleLowerCase('es-ES');
 const groups:{id:QuoteListFilter;label:string}[]=[
   {id:'Todos',label:'Todos'},
   {id:'Borrador',label:'Borradores'},
   {id:'Enviado',label:'Enviados'},
   {id:'Aceptado',label:'Aceptados'},
   {id:'Rechazado',label:'Rechazados'}
 ];
 const quotes=data.quotes.filter(q=>{
   const opportunity=data.opportunities.find(o=>o.id===q.opportunityId);
   return Boolean(q.archivedAt)===showTrash &&(phase==='Todos'||q.status===phase)
     &&(opportunityFilter==='Todas las solicitudes'||q.opportunityId===opportunityFilter)
     &&(!dateFrom||q.createdAt.slice(0,10)>=dateFrom)
     &&(!dateTo||q.createdAt.slice(0,10)<=dateTo)
     &&[q.id,q.name,q.product,q.opportunityId,opportunity?.destination||'',opportunity?.channel||'']
         .join(' ').toLocaleLowerCase('es-ES').includes(query);
 }).sort((a,b)=>{
   if(sort==='Mayor importe')return b.amount-a.amount||(b.createdAt.localeCompare(a.createdAt));
   if(sort==='Menor importe')return a.amount-b.amount||(b.createdAt.localeCompare(a.createdAt));
   const comparison=b.createdAt.localeCompare(a.createdAt);
   return sort==='Antiguos'?-comparison:comparison;
 });
 const activeFilters=Boolean(query||phase!=='Todos'||sort!=='Recientes'||opportunityFilter!=='Todas las solicitudes'||dateFrom||dateTo);
 const clearFilters=()=>{setSearch('');setPhase('Todos');setSort('Recientes');setOpportunityFilter('Todas las solicitudes');setDateFrom('');setDateTo('');};
 const dateLabel=dateFrom&&dateTo?formatRangeDate(dateFrom)+' – '+formatRangeDate(dateTo):dateFrom?'Desde '+formatRangeDate(dateFrom):dateTo?'Hasta '+formatRangeDate(dateTo):'Todas las fechas';
 const exportQuotes=()=>{
   if(!quotes.length)return;
   const headers=['Referencia','Solicitud vinculada','Cliente','Producto','Importe ofertado (EUR)','Estado','Fecha de registro'];
   const safeCell=(text:string)=>{
     const value=String(text??'');
     const safe=/^\s*[=+@-]/.test(value)?"'"+value:value;
     return '"'+safe.replace(/"/g,'""')+'"';
   };
   const rows=quotes.map(q=>[q.id,q.opportunityId,q.name,q.product,q.amount.toFixed(2).replace('.',','),q.status,q.createdAt.slice(0,10)]);
   const csv='\uFEFF'+[headers,...rows].map(row=>row.map(safeCell).join(';')).join('\r\n');
   const file=new Blob([csv],{type:'text/csv;charset=utf-8;'});
   const url=URL.createObjectURL(file);
   const link=document.createElement('a');
   link.href=url;link.download='depofibra-presupuestos-'+today()+'.csv';
   document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <div className="page page-opportunities page-quotes op-products-reference-v22 op-reference-related">
  <div className="op-reference-canvas">
   <div className="op-screen-heading">
     <div className="op-heading-copy">
       <h1 id="quotes-title">Presupuestos</h1>
     </div>
     <div className="op-heading-actions">
       <button type="button" className="op-export-button" disabled={!quotes.length} onClick={exportQuotes}
         title="Exportar únicamente los presupuestos filtrados, sin costes, comisiones ni transporte interno"><Download size={16}/>Exportar</button>
       <Link className="op-new-button" to="/presupuestos/nuevo"><Plus size={17}/>Nuevo presupuesto</Link>
     </div>
   </div>
   {showTrash&&<div className="crm-trash-notice"><Archive size={16}/> Papelera recuperable. Los presupuestos enviados o rechazados sin pedido pasan aquí tras 20 días. Los aceptados y vinculados permanecen visibles.</div>}
   <nav className="op-reference-nav" aria-label="Secciones comerciales relacionadas">
     <Link to="/oportunidades">Oportunidades</Link>
     <span className="op-reference-nav-current" aria-current="page">Presupuestos</span>
     <Link to="/clientes">Clientes</Link>
     <Link to="/pedidos">Pedidos</Link>
   </nav>
   <div className="op-reference-toolbar op-related-toolbar">
   <nav className="op-phase-tabs" aria-label="Filtrar presupuestos por estado">
     {groups.map(g=><button type="button" key={g.id}
       className={'op-phase-tab'+(phase===g.id?' is-active':'')}
       aria-pressed={phase===g.id} onClick={()=>setPhase(g.id)}>
       <span>{g.label}</span><strong>{g.id==='Todos'?data.quotes.filter(q=>Boolean(q.archivedAt)===showTrash).length:data.quotes.filter(q=>Boolean(q.archivedAt)===showTrash&&q.status===g.id).length}</strong>
     </button>)}
   </nav>
   <div className="op-searchbar">
     <label className="op-search">
       <Search size={18} aria-hidden="true"/>
       <input type="search" aria-label="Buscar presupuesto, cliente o producto" value={search}
         onChange={e=>setSearch(e.target.value)} placeholder="Buscar presupuesto, cliente o producto"/>
       {search&&<button type="button" aria-label="Borrar búsqueda" onClick={()=>setSearch('')}><X size={15}/></button>}
     </label>
     <div className="op-searchbar-actions">
       <div className="op-date-range-control">
         <button type="button" className={'op-date-range-trigger'+(dateFrom||dateTo?' has-range':'')}
           aria-expanded={datesOpen} aria-controls="quotes-date-range"
           onClick={()=>{setDatesOpen(v=>!v);setFiltersOpen(false)}}>
           <CalendarDays size={17}/><span>{dateLabel}</span><ChevronDown size={15}/>
         </button>
         {datesOpen&&<div className="op-date-popover" id="quotes-date-range" role="group" aria-label="Filtrar por fecha de presupuesto">
           <strong>Fecha del presupuesto</strong>
           <div className="op-date-fields">
             <label><span>Desde</span><input type="date" value={dateFrom} max={dateTo||undefined}
               aria-label="Presupuestos desde" onChange={e=>setDateFrom(e.target.value)}/></label>
             <label><span>Hasta</span><input type="date" value={dateTo} min={dateFrom||undefined}
               aria-label="Presupuestos hasta" onChange={e=>setDateTo(e.target.value)}/></label>
           </div>
           <div className="op-date-buttons">
             <button type="button" onClick={()=>{setDateFrom('');setDateTo('')}}>Borrar fechas</button>
             <button type="button" onClick={()=>setDatesOpen(false)}>Listo</button>
           </div>
         </div>}
       </div>
       <button type="button" className={'op-filter-toggle'+(filtersOpen?' is-active':'')}
         aria-expanded={filtersOpen} aria-controls="quotes-advanced-filters"
         onClick={()=>{setFiltersOpen(v=>!v);setDatesOpen(false)}}>
         <Filter size={16}/>Filtros
       </button>
       {activeFilters&&<button type="button" className="op-reset-filters" onClick={clearFilters}>Limpiar</button>}
     </div>
   </div>
   </div>
   {filtersOpen&&<div className="op-advanced-filters" id="quotes-advanced-filters">
     <label><span>Solicitud vinculada</span>
       <select value={opportunityFilter} aria-label="Filtrar presupuestos por solicitud"
         onChange={e=>setOpportunityFilter(e.target.value)}>
         <option>Todas las solicitudes</option>
         {data.opportunities.filter(o=>data.quotes.some(q=>q.opportunityId===o.id)).map(o=>
           <option key={o.id} value={o.id}>{o.id} · {o.name}</option>)}
       </select>
     </label>
     <label><span>Ordenar por</span>
       <select value={sort} aria-label="Ordenar presupuestos" onChange={e=>setSort(e.target.value as QuoteListSort)}>
         <option>Recientes</option><option>Antiguos</option><option>Mayor importe</option><option>Menor importe</option>
       </select>
     </label>
   </div>}
   <section className="op-table-panel" aria-labelledby="quotes-title">
     <div className="op-table-scroll" tabIndex={0} role="region" aria-label="Lista de presupuestos con desplazamiento vertical">
       <table className="op-data-table quote-data-table">
         <thead><tr>
           <th scope="col" className="op-col-id">Referencia</th>
           <th scope="col" className="op-col-client">Cliente</th>
           <th scope="col" className="op-col-product">Producto presupuestado</th>
           <th scope="col" className="quote-col-amount">Importe ofertado</th>
           <th scope="col" className="op-col-date">Fecha</th>
           <th scope="col" className="op-col-status">Estado</th>
           <th scope="col" className="op-col-open" aria-label="Acceso a la ficha"></th>
         </tr></thead>
         <tbody>{quotes.map(q=>{
           const tone=q.status==='Borrador'?'draft':q.status==='Enviado'?'sent':q.status==='Aceptado'?'won':'lost';
           const related=data.opportunities.find(o=>o.id===q.opportunityId);
           return <tr className="op-clickable-row" key={q.id} onClick={()=>nav('/presupuestos/'+q.id)}>
             <td className="op-col-id"><span className="op-reference">{q.id}</span></td>
             <td className="op-col-client"><div className="op-client-cell">
               <Initials name={q.name}/>
               <div className="op-client-copy">
                 <Link className="op-client-name" to={'/presupuestos/'+q.id} onClick={e=>e.stopPropagation()}>{q.name}</Link>
                 <span className="op-client-sub">{q.opportunityId}{related?.destination?' · '+related.destination:''}</span>
               </div>
             </div></td>
             <td className="op-col-product"><span className="op-product" title={q.product}>{q.product}</span></td>
             <td className="quote-col-amount"><strong className="quote-amount">{decimal(q.amount)}</strong></td>
             <td className="op-col-date"><time dateTime={q.createdAt}>{dateText(q.createdAt)}</time></td>
             <td className="op-col-status"><span className={'op-status-pill is-'+tone}>{q.status}</span></td>
             <td className="op-col-open">{showTrash?<button type="button" className="crm-trash-restore" aria-label={'Recuperar presupuesto '+q.id} title="Recuperar presupuesto" onClick={e=>{e.stopPropagation();restoreQuote(q.id)}}><RotateCcw size={17}/></button>:<Link className="op-row-open" to={'/presupuestos/'+q.id} onClick={e=>e.stopPropagation()} aria-label={'Abrir presupuesto '+q.id}><ChevronRight size={17}/></Link>}</td>
           </tr>;
         })}</tbody>
       </table>
       {!quotes.length&&<Empty title="No hay presupuestos" body="Prueba otra búsqueda o modifica los filtros."/>}
     </div>
     <footer className="op-table-footer">
       <span>Mostrando <strong>{quotes.length}</strong> de <strong>{data.quotes.filter(q=>Boolean(q.archivedAt)===showTrash).length}</strong> presupuestos</span>
       <span className="quote-footer-note">Los registros archivados se conservan íntegros</span>
       <button type="button" className={'crm-trash-link'+(!showTrash?' is-trash':'')} onClick={()=>{setShowTrash(v=>!v);clearFilters()}}>{showTrash?'Volver a activos':'Papelera ('+data.quotes.filter(q=>q.archivedAt).length+')'} <Archive size={15}/></button>
     </footer>
   </section>
  </div>
 </div>;
}

type QuoteDraftItem={id:string;kind:QuoteItemKind;description:string;quantity:string;unitPrice:string;productId:string};
const quoteKindLabel:Record<QuoteItemKind,string>={product:'Producto',shipping:'Transporte',service:'Servicio',other:'Otro'};
const newQuoteDraft=(kind:QuoteItemKind='product',description=''):QuoteDraftItem=>({
 id:uid('LIN'),kind,description:description||(kind==='shipping'?'Transporte':''),
 quantity:'1',unitPrice:'',productId:''
});

export function QuoteNew(){
 const {data,addQuote}=useCrm();
 const nav=useNavigate();
 const [params]=useSearchParams();
 const [opId,setOpId]=useState(params.get('op')||data.opportunities.find(o=>!o.deletedAt&&!['Aceptada','Perdida'].includes(o.status))?.id||'');
 const lead=data.opportunities.find(o=>o.id===opId);
 const leadProduct=(o:typeof lead)=>o?o.product+(o.capacity?' · '+o.capacity:''):'';
 const [lines,setLines]=useState<QuoteDraftItem[]>(()=>[newQuoteDraft('product',leadProduct(lead))]);
 const [transport,setTransport]=useState('0');
 const [commission,setCommission]=useState('0');
 const [details,setDetails]=useState('');
 const [sent,setSent]=useState(false);
 const [validUntil,setValidUntil]=useState('');
 const available=data.products.filter(p=>p.active).slice().sort((a,b)=>a.family.localeCompare(b.family,'es')
  ||a.name.localeCompare(b.name,'es')
  ||(Number(a.capacity.replace(/[^\d]/g,''))||0)-(Number(b.capacity.replace(/[^\d]/g,''))||0));
 const categories=(data.productCategories||[]).filter(cat=>available.some(p=>p.categoryId===cat.id));
 const setLine=(id:string,patch:Partial<QuoteDraftItem>)=>
   setLines(previous=>previous.map(line=>line.id===id?{...line,...patch}:line));
 const addLine=(kind:QuoteItemKind)=>setLines(previous=>[...previous,newQuoteDraft(kind)]);
 const chooseCatalog=(id:string,productId:string)=>{
   if(!productId){setLine(id,{productId:''});return;}
   const product=available.find(p=>p.id===productId);
   if(!product)return;
   setLine(id,{productId:product.id,description:product.name+' · '+product.capacity,
     unitPrice:product.salePriceConfigured&&product.price>=0?String(product.price):''});
 };
 const parsed:QuoteLineItem[]=lines.map(line=>({
   id:line.id,kind:line.kind,description:line.description.trim(),
   quantity:Number(line.quantity),unitPrice:roundEuros(Number(line.unitPrice)),
   productId:line.productId||undefined
 }));
 const validLines=lines.length>0&&lines.every(line=>line.description.trim().length>0
  &&line.quantity.trim()!==''&&Number.isFinite(Number(line.quantity))&&Number(line.quantity)>0
  &&line.unitPrice.trim()!==''&&Number.isFinite(Number(line.unitPrice))&&Number(line.unitPrice)>=0);
 const subtotal=validLines?quoteItemsSubtotal(parsed):0;
 const validPrivate=commission.trim()!==''&&Number.isFinite(Number(commission))&&Number(commission)>=0
  &&Number.isFinite(Number(transport))&&Number(transport)>=0;
 const canSave=Boolean(lead&&!lead.deletedAt&&validLines&&subtotal>0&&validPrivate
  &&lines.some(x=>x.kind==='product')&&(!validUntil||validUntil>=today()));
 const save=(event:FormEvent)=>{
   event.preventDefault();
   if(!canSave||!lead)return;
   const products=parsed.filter(line=>line.kind==='product');
   const productSummary=products.map(line=>(line.quantity!==1?line.quantity+' × ':'')+line.description).join(' + ');
   addQuote({opportunityId:opId,name:lead.name,product:productSummary,
     productId:products.length===1?products[0].productId:undefined,
     items:parsed,amount:subtotal,transport:roundEuros(Number(transport)),
     commission:roundEuros(Number(commission)),details:details.trim(),
     status:sent?'Enviado':'Borrador',message:'',validUntil:validUntil||undefined});
   nav('/presupuestos');
 };
 return <div className="page page-crm-form page-quote-catalog crm-quote-multi">
  <Back to="/presupuestos" label="Volver a presupuestos"/>
  <PageHeader eyebrow="NUEVO PRESUPUESTO" title="Preparar presupuesto"
    subtitle="Añade todos los productos y servicios. Los precios se guardan por partida y el total se calcula sin IVA."/>
  <form onSubmit={save} className="quote-builder">
   <div className="builder-main">
    <Panel title="Datos de la oferta">
     <Field label="Solicitud asociada"><select required value={opId} onChange={e=>{
       setOpId(e.target.value);
       const selected=data.opportunities.find(o=>o.id===e.target.value);
       setLines([newQuoteDraft('product',leadProduct(selected))]);
     }}><option value="">Elegir solicitud</option>
       {data.opportunities.filter(o=>!o.deletedAt&&o.status!=='Perdida').map(o=><option key={o.id} value={o.id}>{o.name} · {o.id}</option>)}
     </select></Field>
    </Panel>
    <Panel title="Desglose del presupuesto" className="crm-quote-items-panel">
      <p className="crm-quote-help">Cada producto, transporte o servicio tiene su propio precio de venta. Los importes están expresados <strong>sin IVA</strong>.</p>
      <div className="crm-quote-lines">
       {lines.map((line,index)=>{
         const selectedProduct=available.find(p=>p.id===line.productId);
         const category=(data.productCategories||[]).find(cat=>cat.id===selectedProduct?.categoryId);
         const commonAttrs=category?.attributes.filter(attr=>attr.value.trim()&&!attr.hidden)||[];
         const lineValid=line.quantity.trim()!==''&&line.unitPrice.trim()!==''&&Number(line.quantity)>0&&Number(line.unitPrice)>=0;
         return <article key={line.id} className="crm-quote-line">
          <div className="crm-quote-line-header">
           <strong>{index+1}. {quoteKindLabel[line.kind]}</strong>
           <button type="button" onClick={()=>setLines(prev=>prev.filter(x=>x.id!==line.id))}
              disabled={lines.length===1} aria-label={'Eliminar partida '+(index+1)}><Trash2 size={15}/>Quitar</button>
          </div>
          <div className="crm-quote-line-fields">
           <Field label="Concepto"><select aria-label={'Tipo partida '+(index+1)} value={line.kind} onChange={e=>{
             const kind=e.target.value as QuoteItemKind;
             setLine(line.id,{kind,productId:kind==='product'?line.productId:'',description:kind==='shipping'&&!line.description?'Transporte':line.description});
           }}>
             <option value="product">Producto</option><option value="shipping">Transporte</option>
             <option value="service">Servicio</option><option value="other">Otro concepto</option>
           </select></Field>
           {line.kind==='product'&&<Field label="Elegir referencia del catálogo">
             <select value={line.productId} onChange={e=>chooseCatalog(line.id,e.target.value)}>
              <option value="">Producto introducido manualmente</option>
              {categories.map(cat=><optgroup key={cat.id} label={cat.name}>
                {available.filter(p=>p.categoryId===cat.id).map(p=><option key={p.id} value={p.id}>{p.name} · {p.capacity}{p.salePriceConfigured?' · '+decimal(p.price):' · Precio sin verificar'}</option>)}
              </optgroup>)}
              {available.filter(p=>!categories.some(cat=>cat.id===p.categoryId)).map(p=><option key={p.id} value={p.id}>{p.name} · {p.capacity}</option>)}
             </select></Field>}
           <div className="crm-quote-line-description"><Field label="Descripción">
             <input required value={line.description} onChange={e=>setLine(line.id,{description:e.target.value,productId:''})} placeholder={line.kind==='product'?'Depósito vertical 10.000 L':line.kind==='service'?'Revestimiento alimentario':'Concepto cobrado al cliente'}/>
           </Field></div>
           <Field label="Cantidad"><input type="number" required min=".01" step=".01" value={line.quantity} onChange={e=>setLine(line.id,{quantity:e.target.value})}/></Field>
           <Field label="Precio unitario (€)"><input type="number" required min="0" step=".01" value={line.unitPrice} onChange={e=>setLine(line.id,{unitPrice:e.target.value})} placeholder="Sin IVA"/></Field>
           <div className="crm-quote-line-total"><span>Importe</span><strong>{lineValid?decimal(quoteItemTotal(parsed[index])):'—'}</strong></div>
          </div>
          {line.productId&&selectedProduct&&!selectedProduct.salePriceConfigured&&<p className="crm-quote-line-caution">Esta referencia no tiene precio de venta verificado. Introduce manualmente el importe antes de guardar.</p>}
          {commonAttrs.length>0&&<p className="crm-quote-line-attrs"><strong>Atributos de categoría:</strong> {commonAttrs.map(a=>a.label+': '+a.value).join(' · ')}. Comprueba que aplican a esta referencia.</p>}
         </article>;
       })}
      </div>
      <div className="crm-quote-add-row">
       <button type="button" onClick={()=>addLine('product')}><Plus size={16}/>Añadir producto</button>
       <button type="button" onClick={()=>addLine('shipping')}><Plus size={16}/>Añadir transporte</button>
       <button type="button" onClick={()=>addLine('service')}><Plus size={16}/>Añadir servicio</button>
       <button type="button" onClick={()=>addLine('other')}><Plus size={16}/>Otro concepto</button>
      </div>
      <div className="crm-quote-subtotal"><span>TOTAL SIN IVA</span><strong>{decimal(subtotal)}</strong></div>
    </Panel>
    <Panel title="Condiciones técnicas y de entrega">
      <Field label="Fecha de validez comercial (opcional)"><input type="date" min={today()} value={validUntil} onChange={e=>setValidUntil(e.target.value)}/></Field>
      <p className="crm-quote-help">Solo añadir una fecha si la vigencia ha sido confirmada. La fecha interna de archivado no equivale a caducidad.</p>
      <Field label="Observaciones verificadas"><textarea rows={4} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Condiciones confirmadas y especificaciones de los productos. No incluir acuerdos no contrastados."/></Field>
      <p className="crm-quote-help">Los portes deben figurar como una partida de «Transporte» para sumarse al cliente. La descarga se verifica aparte con el transportista.</p>
      <div className="inline-tip"><Truck size={17}/>Puedes calcular una estimación interna en la <Link to="/transporte">Calculadora de transporte</Link> antes de ofertar.</div>
    </Panel>
   </div>
   <div className="builder-side">
    <Panel title="Resumen económico">
      <div className="crm-quote-private-summary">
       <div><span>Productos</span><strong>{decimal(validLines?quoteItemsSubtotal(parsed.filter(x=>x.kind==='product')):0)}</strong></div>
       <div><span>Envío facturado</span><strong>{decimal(validLines?quoteItemsSubtotal(parsed.filter(x=>x.kind==='shipping')):0)}</strong></div>
       <div><span>Servicios y otros</span><strong>{decimal(validLines?quoteItemsSubtotal(parsed.filter(x=>x.kind==='service'||x.kind==='other')):0)}</strong></div>
       <div className="is-total"><span>Total sin IVA</span><strong>{decimal(subtotal)}</strong></div>
      </div>
      <div className="crm-quote-private-fields">
       <Field label="Comisión acordada (€) · solo uso interno"><input type="number" required min="0" step=".01" value={commission} onChange={e=>setCommission(e.target.value)}/></Field>
       <Field label="Porte orientativo de coste interno (€) · no suma al total"><input type="number" min="0" step=".01" value={transport} onChange={e=>setTransport(e.target.value)}/></Field>
      </div>
      <p className="crm-quote-private-notice"><Shield size={15}/> La comisión y la estimación interna de transporte no se suman al precio del cliente.</p>
    </Panel>
    <Panel title="Guardar presupuesto">
      <label className="radio-like"><input type="checkbox" checked={sent} onChange={e=>setSent(e.target.checked)}/>
       <span><strong>Marcar como enviado</strong><small>Solo si ya has enviado el presupuesto al cliente.</small></span></label>
      <Button type="submit" className="full-width" disabled={!canSave}><Check size={16}/>Guardar presupuesto</Button>
      {!canSave&&<p className="crm-quote-help">Añade al menos un producto, comprueba las cantidades y precios y confirma un total superior a cero.</p>}
      <NoteDemo/>
    </Panel>
   </div>
  </form>
 </div>;
}

export function QuoteDetail(){
 const {id}=useParams();
 const {data,updateQuote,acceptQuote,archiveQuote,restoreQuote}=useCrm();
 const nav=useNavigate();
 const q=data.quotes.find(x=>x.id===id);
 const [quoteTab,setQuoteTab]=useState('Resumen');
 const [pendingStatus,setPendingStatus]=useState<QuoteStatus|''>('');
 const [editValidUntil,setEditValidUntil]=useState(q?.validUntil||'');
 if(!q)return <Missing to="/presupuestos"/>;
 const linked=data.orders.find(o=>o.quoteId===q.id);
 const currentStatus=pendingStatus||q.status;
 const changed=currentStatus!==q.status;
 const needsAcceptance=currentStatus==='Aceptado'&&!linked;
 const saveStatus=()=>{
   if(!changed&&!needsAcceptance)return;
   if(currentStatus==='Aceptado'){
     if(linked)return;
     if(!window.confirm('¿Confirmar que el cliente ha aceptado este presupuesto? Se creará su ficha y un pedido pendiente de formalización, sin registrar ningún cobro.'))return;
     acceptQuote(q.id);
     nav('/clientes');
     return;
   }
   if(linked){window.alert('El presupuesto tiene un pedido vinculado. No se puede revertir su aceptación desde esta pantalla.');return;}
   updateQuote(q.id,{status:currentStatus});setPendingStatus('');
 };
 const opportunity=data.opportunities.find(o=>o.id===q.opportunityId);
 const customer=data.customers.find(c=>linked?.customerId===c.id);
 const summaryKinds:{kind:QuoteItemKind;label:string}[]=[{kind:'product',label:'Productos'},{kind:'shipping',label:'Transporte'},{kind:'service',label:'Servicios'},{kind:'other',label:'Otros conceptos'}];
 const summaryGroups=summaryKinds.map(group=>({...group,lines:(q.items||[]).filter(item=>item.kind===group.kind)})).filter(group=>group.lines.length);
 const summarySubtotal=quoteItemsSubtotal(q.items||[]);
 const summaryMismatch=Boolean(q.items?.length)&&Math.abs(summarySubtotal-q.amount)>0.009;
 const formalization=<Panel title="Estado y formalización">
         <div className="summary-line"><span>{q.items?.length?'Total sin IVA':'Importe global'}</span><strong>{decimal(q.amount)}</strong></div>
         <div className="summary-line"><span>Comisión interna (aparte)</span><strong>{decimal(q.commission)}</strong></div>
         <div className="summary-line"><span>Porte interno orientativo (no suma)</span><strong>{decimal(q.transport)}</strong></div>
         <div className="crm-quote-status-control">
           {!q.archivedAt&&!linked&&<div className="crm-quote-validity-control">
             <Field label="Validez de la oferta (opcional)"><input type="date" min={today()} value={editValidUntil} onChange={e=>setEditValidUntil(e.target.value)}/></Field>
             <button type="button" className="crm-record-secondary" disabled={editValidUntil===(q.validUntil||'')||(Boolean(editValidUntil)&&editValidUntil<today())}
               onClick={()=>updateQuote(q.id,{validUntil:editValidUntil||undefined})}>Guardar validez</button>
           </div>}
           <Field label="Estado del presupuesto">
             <select value={currentStatus} disabled={Boolean(q.archivedAt||linked)} onChange={e=>setPendingStatus(e.target.value as QuoteStatus)}>
               {quoteStatuses.map(s=><option key={s} value={s}>{s}</option>)}
             </select>
           </Field>
           {(changed||needsAcceptance)&&!q.archivedAt&&!linked&&<div className="crm-quote-save-row">
             <Button onClick={saveStatus}><Check size={16}/>{currentStatus==='Aceptado'?'Guardar aceptación':'Guardar estado'}</Button>
             <button type="button" className="crm-record-secondary" onClick={()=>setPendingStatus('')}>Cancelar</button>
           </div>}
           {currentStatus==='Aceptado'&&!linked&&!q.archivedAt&&<p className="crm-inline-help">Al guardar se creará el cliente y su pedido. El pago quedará pendiente de verificación.</p>}
           {!changed&&!linked&&!needsAcceptance&&<p className="crm-inline-help">Elige otro estado y pulsa «Guardar» para confirmar el cambio.</p>}
           {linked&&<Link className="crm-record-secondary crm-quote-order-link" to={'/pedidos/'+linked.id}>Abrir pedido {linked.id} <ArrowRight size={16}/></Link>}
         </div>
       </Panel>;
 const documentation=<Panel title="Documentación oficial"><p className="crm-inline-help"><CircleAlert size={16}/> Proformas y facturas se gestionan con la oficina del fabricante. No se generan automáticamente desde el CRM.</p></Panel>;
 return <div className="page page-crm-record crm-quote-detail crm-record-v22 crm-quote-invoice-v22">
  <div className="crm-record-top crm-quote-nav-v22">
   <Back to="/presupuestos" label="Volver a presupuestos"/>
   <RecordTabs tabs={['Resumen','Conceptos','Estado y formalización','Cliente y entrega','Documentación','Historial']} selected={quoteTab} onSelect={setQuoteTab}/>
  </div>
  <RecordBody resetKey={q.id+quoteTab}>
   {q.archivedAt&&<div className="crm-trash-notice"><Archive size={17}/> Presupuesto en papelera desde {dateText(q.archivedAt)}. Recupéralo para continuar gestionándolo.</div>}
   <div className={'crm-quote-invoice-layout'+(quoteTab==='Resumen'?' is-summary':'')}>
    <div className="crm-quote-invoice-main">
     <section className="crm-quote-invoice-header panel" aria-label="Detalles del presupuesto">
      <div className="crm-quote-invoice-title"><div><div className="crm-quote-title-line"><h1>Detalles del presupuesto</h1><Status value={q.status}/></div><p>{q.id} · {q.name}</p></div><div className="crm-record-actions">{!q.archivedAt&&!linked&&q.status!=='Aceptado'&&<button type="button" className="crm-record-secondary" onClick={()=>{
         if(window.confirm('¿Mover este presupuesto a la papelera recuperable?')){archiveQuote(q.id);nav('/presupuestos');}
       }}><Archive size={16}/>Archivar</button>}
       {q.archivedAt&&<button type="button" className="crm-record-secondary" onClick={()=>restoreQuote(q.id)}><RotateCcw size={16}/>Recuperar</button>}
</div></div>
      <div className="crm-quote-invoice-facts">
       <div className="crm-quote-product-fact"><span>Producto</span><strong>{q.product}</strong></div>
       <div><span>{linked?'Capacidad del pedido':'Capacidad solicitada'}</span><strong>{linked?.capacity||opportunity?.capacity||'Sin concretar'}</strong></div>
       <div><span>Fecha de registro</span><strong>{dateText(q.createdAt)}</strong></div>
       <div><span>Validez comercial</span><strong>{q.validUntil?dateText(q.validUntil):'No confirmada'}</strong></div>
      </div>
     </section>
     {quoteTab==='Resumen'&&<Panel title="Conceptos incluidos" className="crm-quote-invoice-items" extra={<button type="button" className="crm-text-link crm-quote-compact-link" onClick={()=>setQuoteTab('Conceptos')}>Ver desglose <ArrowRight size={14}/></button>}>
      {q.items?.length?<div className="crm-quote-summary-lines"><table><thead><tr><th>Concepto</th><th>Partidas</th><th>Importe sin IVA</th></tr></thead><tbody>{summaryGroups.map(group=><tr key={group.kind}><td><button type="button" className="crm-quote-summary-group" onClick={()=>setQuoteTab('Conceptos')}>{group.label}</button></td><td>{group.lines.length}</td><td>{decimal(quoteItemsSubtotal(group.lines))}</td></tr>)}</tbody><tfoot><tr><td colSpan={2}>Total sin IVA</td><td>{decimal(summarySubtotal)}</td></tr></tfoot></table>{summaryMismatch&&<p className="crm-inline-help" role="alert">La suma de partidas no coincide con el importe registrado. Revisar desglose.</p>}</div>:<p className="crm-quote-legacy-brief">Presupuesto histórico sin partidas detalladas. El importe registrado figura a la derecha; IVA no acreditado.</p>}
     </Panel>}
     {quoteTab==='Conceptos'&&<Panel title="Conceptos incluidos" className="crm-quote-invoice-items">
      {q.items?.length?<p className="crm-inline-help">Precios de venta sin IVA.</p>:null}
      <QuoteLineItems items={q.items} total={q.amount} legacyProduct={q.product} grouped={quoteTab==='Conceptos'}/>
      <p className="crm-inline-help">Los mensajes comerciales se redactan fuera del CRM. Aquí se conserva exclusivamente el control del presupuesto.</p>
     </Panel>}
     {quoteTab==='Resumen'&&q.details&&<button type="button" className="crm-quote-compact-shortcut" onClick={()=>setQuoteTab('Conceptos')}><FileText size={17}/> Consultar características y condiciones <ArrowRight size={15}/></button>}
     {quoteTab==='Conceptos'&&q.details&&<Panel title="Características y condiciones anotadas"><div className="note-area">{q.details}</div></Panel>}
     {quoteTab==='Historial'&&<RelatedRecords title="Historial relacionado" rows={[...data.opportunities.filter(o=>o.id===q.opportunityId).map(o=>({kind:"Oportunidad",id:o.id,description:o.product,status:o.status,date:o.createdAt,to:"/oportunidades/"+o.id})),...(linked?[{kind:"Pedido",id:linked.id,description:linked.product,status:linked.factory,date:linked.createdAt,to:"/pedidos/"+linked.id}]:[]),...data.customers.filter(c=>linked?.customerId===c.id).map(c=>({kind:"Cliente",id:c.id,description:c.name,status:"Comprador",date:c.createdAt,to:"/clientes/"+c.id}))]}/>
     }
     {quoteTab==='Estado y formalización'&&formalization}
     {quoteTab==='Documentación'&&documentation}
     {quoteTab==='Cliente y entrega'&&<Panel title="Datos de entrega"><div className="info-grid"><Info label="Destino" value={customer?.destination||opportunity?.destination||'Por confirmar'}/><Info label="Entrega prevista" value={linked?.deliveryDate?dateText(linked.deliveryDate):'Sin fecha confirmada'}/><Info label="Pedido" value={linked?.id||'Sin pedido vinculado'}/></div>{linked&&<Link className="crm-text-link" to={'/pedidos/'+linked.id}>Abrir pedido <ArrowRight size={14}/></Link>}</Panel>}
    </div>
    <aside className="crm-quote-invoice-side" aria-label="Resumen económico y comprador">
     <section className="panel crm-quote-invoice-total"><span>{q.items?.length?'Total sin IVA':'Importe ofertado registrado'}</span><strong>{decimal(q.amount)}</strong>{!q.items?.length&&<small>Registro histórico sin desglose confirmado</small>}
      {quoteTab!=='Estado y formalización'&&<Button onClick={()=>setQuoteTab('Estado y formalización')}>{linked?'Consultar formalización':'Gestionar estado y validez'} <ArrowRight size={16}/></Button>}
     </section>
     <Panel title="Datos del cliente" className="crm-quote-context-panel" extra={quoteTab==='Cliente y entrega'?undefined:<button type="button" className="crm-text-link crm-quote-compact-link" onClick={()=>setQuoteTab('Cliente y entrega')}>Ver datos <ArrowRight size={14}/></button>}>
      <div className="crm-quote-buyer"><Initials name={q.name}/><div><strong>{q.name}</strong></div></div>
      <div className="info-grid"><Info label="Contacto" value={customer?.contact||opportunity?.contact||'Sin datos'}/><Info label="Destino" value={customer?.destination||opportunity?.destination||'Por confirmar'}/>
      {quoteTab==='Cliente y entrega'&&<><Info label="Canal" value={opportunity?.channel||'No identificado'}/><Info label="Origen de captación" value={opportunity?.originChannel||'No identificado'}/></>}
      </div>
      
      {quoteTab==='Cliente y entrega'&&(q.opportunityId||customer||linked)&&<div className="crm-quote-context-links">
       {q.opportunityId&&<Link className="crm-text-link" to={'/oportunidades/'+q.opportunityId}>Ver oportunidad <ArrowRight size={14}/></Link>}
       {customer&&<Link className="crm-text-link" to={'/clientes/'+customer.id}>Ver cliente <ArrowRight size={14}/></Link>}
       {linked&&<Link className="crm-text-link" to={'/pedidos/'+linked.id}>Ver pedido <ArrowRight size={14}/></Link>}
      </div>}
     </Panel>
    </aside>
   </div>
  </RecordBody>
 </div>;
}

function Missing({to}:{to:string}){return <div className="page"><Back to={to} label="Volver al listado"/><Empty title="Registro no encontrado" body="Puede que los datos de este navegador se hayan reiniciado."/></div>}
