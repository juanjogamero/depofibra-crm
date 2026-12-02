import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bell, CalendarDays, CalendarPlus, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, CreditCard, Download, Factory, FileText, Filter, MapPin, Package, Plus, Search, Shield, Truck, UploadCloud, Wallet, X } from 'lucide-react';
import { useCrm } from '../store';
import QuoteLineItems from '../QuoteLineItems';
import { RecordBody, RecordTabs, RelatedRecords } from './RecordLayoutV22';
import { type FactoryStatus, type ProductConfiguration, type Order, dateText, money, today, isCompletedOrder, isCompletedCustomer } from '../domain';
import { ActionLink, Back, Button, Empty, Field, Info, Initials, PageHeader, Panel, Pill, Status, Timeline, NoteDemo, Modal } from '../ui';

const stages:FactoryStatus[]=['Pendiente','Confirmando detalles','En fabricación','Preparado','En tránsito','Entregado'];

type ClientListGroup = 'Todos'|'Altas recientes'|'Altas anteriores'|'Datos pendientes';
type ClientListSort = 'Recientes'|'Antiguos'|'Nombre A-Z'|'Más pedidos';
const clientRangeDate=(iso:string)=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric'}).format(new Date(iso+'T12:00:00'));

export function Clients(){
 const {data}=useCrm();
 const nav=useNavigate();
 const [search,setSearch]=useState('');
 const [group,setGroup]=useState<ClientListGroup>('Todos');
 const [sort,setSort]=useState<ClientListSort>('Recientes');
 const [destination,setDestination]=useState('Todas las localidades');
 const [dateFrom,setDateFrom]=useState('');
 const [dateTo,setDateTo]=useState('');
 const [datesOpen,setDatesOpen]=useState(false);
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [showArchive,setShowArchive]=useState(false);
 const archivedCustomers=data.customers.filter(c=>isCompletedCustomer(c.id,data.orders));
 const archivedIds=new Set(archivedCustomers.map(c=>c.id));
 const visibleCustomers=data.customers.filter(c=>archivedIds.has(c.id)===showArchive);
 const orderCount=(id:string)=>data.orders.filter(o=>o.customerId===id).length;
 const cutoff=new Date(today()+'T12:00:00');
 cutoff.setDate(cutoff.getDate()-30);
 const recentSince=cutoff.toISOString().slice(0,10);
 const needsData=(client:{contact:string;destination:string})=>{
   const needsContact=!client.contact.trim()||['por completar','cliente ficticio','pendiente'].includes(client.contact.trim().toLocaleLowerCase('es'));
   const needsDestination=!client.destination.trim()||['por completar','pendiente'].includes(client.destination.trim().toLocaleLowerCase('es'));
   return needsContact||needsDestination;
 };
 const matches=(client:{createdAt:string;contact:string;destination:string},key:ClientListGroup)=>
   key==='Todos'
   ||key==='Altas recientes'&&client.createdAt.slice(0,10)>=recentSince
   ||key==='Altas anteriores'&&client.createdAt.slice(0,10)<recentSince
   ||key==='Datos pendientes'&&needsData(client);
 const groups:{id:ClientListGroup;label:string}[]=[
   {id:'Todos',label:'Todos'},
   {id:'Altas recientes',label:'Últimos 30 días'},
   {id:'Altas anteriores',label:'Anteriores'},
   {id:'Datos pendientes',label:'Datos pendientes'}
 ];
 const destinations=[...new Set(visibleCustomers.map(c=>c.destination).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
 const query=search.trim().toLocaleLowerCase('es-ES');
 const list=visibleCustomers.filter(c=>
   matches(c,group)
   &&(destination==='Todas las localidades'||c.destination===destination)
   &&(!dateFrom||c.createdAt.slice(0,10)>=dateFrom)
   &&(!dateTo||c.createdAt.slice(0,10)<=dateTo)
   &&[c.id,c.name,c.destination,c.contact,c.notes].join(' ').toLocaleLowerCase('es-ES').includes(query)
 ).sort((a,b)=>{
   if(sort==='Nombre A-Z')return a.name.localeCompare(b.name,'es');
   if(sort==='Más pedidos')return orderCount(b.id)-orderCount(a.id)||b.createdAt.localeCompare(a.createdAt);
   const difference=b.createdAt.localeCompare(a.createdAt);
   return sort==='Antiguos'?-difference:difference;
 });
 const activeFilters=Boolean(query||group!=='Todos'||destination!=='Todas las localidades'||sort!=='Recientes'||dateFrom||dateTo);
 const clearFilters=()=>{setSearch('');setGroup('Todos');setSort('Recientes');setDestination('Todas las localidades');setDateFrom('');setDateTo('');};
 const dateLabel=dateFrom&&dateTo?clientRangeDate(dateFrom)+' – '+clientRangeDate(dateTo):dateFrom?'Desde '+clientRangeDate(dateFrom):dateTo?'Hasta '+clientRangeDate(dateTo):'Todas las fechas';
 const exportClients=()=>{
   if(!list.length)return;
   const headers=['Referencia','Cliente','Localidad','Pedidos registrados','Documentos anotados','Fecha de alta'];
   const cell=(raw:string)=>{
     const value=String(raw??'');
     const safe=/^\s*[=+@-]/.test(value)?"'"+value:value;
     return '"'+safe.replace(/"/g,'""')+'"';
   };
   const rows=list.map(c=>[c.id,c.name,c.destination,String(orderCount(c.id)),String(c.documentNames.length),c.createdAt.slice(0,10)]);
   const csv='\uFEFF'+[headers,...rows].map(row=>row.map(cell).join(';')).join('\r\n');
   const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');
   a.href=url;a.download='depofibra-clientes-'+today()+'.csv';
   document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <div className="page page-opportunities page-clients op-products-reference-v22 op-reference-related">
  <div className="op-reference-canvas">
   <div className="op-screen-heading">
     <div className="op-heading-copy">
       <h1 id="clients-title">Clientes</h1>
     </div>
     <div className="op-heading-actions">
       <button type="button" className="op-export-button" onClick={exportClients} disabled={!list.length}
         title="Exportar clientes filtrados, sin datos de contacto ni información económica interna">
         <Download size={16}/>Exportar
       </button>
       <Link to="/pedidos" className="op-new-button"><Package size={16}/>Ver pedidos</Link>
     </div>
   </div>
   <nav className="op-reference-nav" aria-label="Secciones comerciales relacionadas">
     <Link to="/oportunidades">Oportunidades</Link>
     <Link to="/presupuestos">Presupuestos</Link>
     <span className="op-reference-nav-current" aria-current="page">Clientes</span>
     <Link to="/pedidos">Pedidos</Link>
   </nav>
   {showArchive&&<div className="crm-trash-notice" role="status">Historial de clientes: todos sus pedidos vinculados están entregados y sus comisiones cobradas. Las fichas y documentos se conservan.</div>}
   <div className="op-reference-toolbar op-related-toolbar">
   <nav className="op-phase-tabs" aria-label="Filtrar clientes">
     {groups.map(g=><button key={g.id} type="button" className={'op-phase-tab'+(group===g.id?' is-active':'')}
       aria-pressed={group===g.id} onClick={()=>setGroup(g.id)}>
       <span>{g.label}</span><strong>{visibleCustomers.filter(c=>matches(c,g.id)).length}</strong>
     </button>)}
   </nav>
   <div className="op-searchbar">
     <label className="op-search">
       <Search size={18} aria-hidden="true"/>
       <input type="search" aria-label="Buscar clientes por nombre, localidad o referencia" value={search}
         onChange={e=>setSearch(e.target.value)} placeholder="Buscar cliente, localidad o referencia"/>
       {search&&<button type="button" aria-label="Borrar búsqueda" onClick={()=>setSearch('')}><X size={15}/></button>}
     </label>
     <div className="op-searchbar-actions">
       <div className="op-date-range-control">
         <button type="button" className={'op-date-range-trigger'+(dateFrom||dateTo?' has-range':'')}
           aria-expanded={datesOpen} aria-controls="clients-date-range"
           onClick={()=>{setDatesOpen(v=>!v);setFiltersOpen(false)}}>
           <CalendarDays size={17}/><span>{dateLabel}</span><ChevronDown size={15}/>
         </button>
         {datesOpen&&<div className="op-date-popover" id="clients-date-range" role="group" aria-label="Filtrar por fecha de alta">
           <strong>Fecha de alta del cliente</strong>
           <div className="op-date-fields">
             <label><span>Desde</span><input type="date" aria-label="Clientes desde" value={dateFrom}
               max={dateTo||undefined} onChange={e=>setDateFrom(e.target.value)}/></label>
             <label><span>Hasta</span><input type="date" aria-label="Clientes hasta" value={dateTo}
               min={dateFrom||undefined} onChange={e=>setDateTo(e.target.value)}/></label>
           </div>
           <div className="op-date-buttons">
             <button type="button" onClick={()=>{setDateFrom('');setDateTo('')}}>Borrar fechas</button>
             <button type="button" onClick={()=>setDatesOpen(false)}>Listo</button>
           </div>
         </div>}
       </div>
       <button type="button" className={'op-filter-toggle'+(filtersOpen?' is-active':'')}
         aria-expanded={filtersOpen} aria-controls="clients-advanced-filters"
         onClick={()=>{setFiltersOpen(v=>!v);setDatesOpen(false)}}>
         <Filter size={16}/>Filtros
       </button>
       {activeFilters&&<button type="button" className="op-reset-filters" onClick={clearFilters}>Limpiar</button>}
     </div>
   </div>
   </div>
   {filtersOpen&&<div className="op-advanced-filters" id="clients-advanced-filters">
     <label><span>Localidad</span><select aria-label="Filtrar clientes por localidad" value={destination}
       onChange={e=>setDestination(e.target.value)}>
       <option>Todas las localidades</option>
       {destinations.map(d=><option key={d} value={d}>{d}</option>)}
     </select></label>
     <label><span>Ordenar por</span><select aria-label="Ordenar clientes" value={sort}
       onChange={e=>setSort(e.target.value as ClientListSort)}>
       <option>Recientes</option><option>Antiguos</option><option>Nombre A-Z</option><option>Más pedidos</option>
     </select></label>
   </div>}
   <section className="op-table-panel" aria-labelledby="clients-title">
     <div className="op-table-scroll" role="region" tabIndex={0} aria-label="Lista de clientes con desplazamiento vertical">
       <table className="op-data-table clients-data-table">
         <thead><tr>
           <th scope="col" className="op-col-id">Referencia</th>
           <th scope="col" className="op-col-client">Cliente</th>
           <th scope="col" className="clients-col-location">Localidad</th>
           <th scope="col" className="clients-col-orders">Pedidos</th>
           <th scope="col" className="clients-col-docs">Documentos anotados</th>
           <th scope="col" className="clients-col-date">Alta</th>
           <th scope="col" className="op-col-open" aria-label="Acceso a la ficha"></th>
         </tr></thead>
         <tbody>{list.map(c=>{
           const orders=orderCount(c.id);
           return <tr key={c.id} className="op-clickable-row" onClick={()=>nav('/clientes/'+c.id)}>
             <td className="op-col-id"><span className="op-reference">{c.id}</span></td>
             <td className="op-col-client"><div className="op-client-cell">
               <Initials name={c.name}/>
               <div className="op-client-copy">
                 <Link to={'/clientes/'+c.id} className="op-client-name"
                   onClick={e=>e.stopPropagation()}>{c.name}</Link>
                 <span className="op-client-sub">{c.contact||'Contacto por completar'}</span>
               </div>
             </div></td>
             <td className="clients-col-location"><span className="op-location" title={c.destination}>{c.destination||'Por completar'}</span></td>
             <td className="clients-col-orders"><span className={'clients-count is-orders'+(orders?' has-items':'')}>{orders} {orders===1?'pedido':'pedidos'}</span></td>
             <td className="clients-col-docs"><span className={'clients-count is-docs'+(c.documentNames.length?' has-items':'')}>{c.documentNames.length} {c.documentNames.length===1?'referencia':'referencias'}</span></td>
             <td className="clients-col-date"><time dateTime={c.createdAt}>{dateText(c.createdAt)}</time></td>
             <td className="op-col-open"><Link className="op-row-open" to={'/clientes/'+c.id}
               onClick={e=>e.stopPropagation()} aria-label={'Abrir ficha de '+c.name}><ChevronRight size={17}/></Link></td>
           </tr>;
         })}</tbody>
       </table>
       {!list.length&&<Empty title={showArchive?"No hay clientes finalizados":"No hay clientes activos"} body="Prueba otra búsqueda o modifica los filtros."/>}
     </div>
     <footer className="op-table-footer">
       <span>Mostrando <strong>{list.length}</strong> de <strong>{visibleCustomers.length}</strong> clientes</span>
       <span className="clients-footer-note">Solo se han anotado nombres de documentos; los archivos no están almacenados.</span>
       <button type="button" className={'crm-trash-link'+(!showArchive?' is-trash':'')} onClick={()=>{setShowArchive(v=>!v);clearFilters();setDatesOpen(false);setFiltersOpen(false)}}>{showArchive?'Volver a clientes activos':`Papelera (${archivedCustomers.length})`}</button>
     </footer>
   </section>
  </div>
 </div>;
}

export function ClientDetail(){
 const {id}=useParams();const {data,addDocumentName}=useCrm();const [tab,setTab]=useState('Resumen');
 const [selectedPdf,setSelectedPdf]=useState<File|null>(null);
 const [docNotice,setDocNotice]=useState('');
 const c=data.customers.find(x=>x.id===id);if(!c)return <div className="page"><Back to="/clientes" label="Volver a clientes"/><Empty title="Cliente no encontrado" body="Revisa el listado del CRM."/></div>;
 const orders=data.orders.filter(o=>o.customerId===c.id);
 return <div className="page page-crm-record crm-client-detail crm-record-v22"><div className="crm-record-top"><Back to="/clientes" label="Volver a clientes"/><div className="record-hero"><div className="record-identity"><Initials name={c.name}/><div><div className="eyebrow">Cliente · {c.id}</div><h1>{c.name}</h1><div className="record-meta"><MapPin size={14}/>{c.destination}<span>·</span><Pill tone="green">Comprador</Pill></div></div></div><div className="crm-record-actions"><Pill>{orders.length} pedidos</Pill><Button onClick={()=>setTab('Pedidos')}><Package size={16}/>Ver pedidos</Button></div></div>
 <RecordTabs tabs={['Resumen','Pedidos','Documentos']} selected={tab} onSelect={setTab} counts={{Pedidos:orders.length,Documentos:c.documentNames.length}}/></div>
 <RecordBody resetKey={c.id+tab}>
 {tab==='Resumen'&&<><div className="detail-grid"><Panel title="Datos de cliente"><div className="info-grid"><Info label="Cliente" value={c.name}/><Info label="Contacto" value={c.contact}/><Info label="Destino" value={c.destination}/><Info label="Desde" value={dateText(c.createdAt)}/></div><h4 className="minor-title">Observaciones</h4><div className="note-area">{c.notes||'Sin observaciones'}</div></Panel><div className="right-stack"><Panel title="Relación comercial"><div className="crm-record-metrics"><div><strong>{orders.length}</strong><span>Pedidos registrados</span></div><div><strong>{orders.filter(o=>o.factory==='Entregado').length}</strong><span>Entregados</span></div><div><strong>{c.documentNames.length}</strong><span>Referencias</span></div></div><div className="summary-line"><span>Importe de operaciones</span><strong>{money(orders.reduce((a,o)=>a+o.amount,0))}</strong></div><div className="summary-line"><span>Documentos relacionados</span><strong>{c.documentNames.length}</strong></div></Panel><Panel title="Documentos y referencias"><p className="muted">{c.documentNames.length?c.documentNames.join(' · '):'Sin referencias anotadas'}</p><button className="crm-text-link" type="button" onClick={()=>setTab('Documentos')}>Ver documentos <ChevronRight size={16}/></button></Panel></div></div>
 <RelatedRecords title="Historial relacionado" rows={[...orders.map(o=>({kind:"Pedido",id:o.id,description:o.product,status:o.factory,date:o.createdAt,to:"/pedidos/"+o.id})),...data.quotes.filter(q=>orders.some(o=>o.quoteId===q.id)).map(q=>({kind:"Presupuesto",id:q.id,description:q.product,status:q.status,date:q.createdAt,to:"/presupuestos/"+q.id})),...data.opportunities.filter(o=>data.quotes.some(q=>q.opportunityId===o.id&&orders.some(order=>order.quoteId===q.id))).map(o=>({kind:"Oportunidad",id:o.id,description:o.product,status:o.status,date:o.createdAt,to:"/oportunidades/"+o.id}))]}/></>}
 {tab==='Pedidos'&&<Panel title="Historial de pedidos"><div className="simple-list">{orders.map(o=><Link to={'/pedidos/'+o.id} className="simple-item" key={o.id}><Package size={20}/><div><strong>{o.product} · {o.capacity}</strong><small>{o.id} · {dateText(o.createdAt)}</small></div><b>{money(o.amount)}</b><Status value={o.factory}/><ChevronRight size={16}/></Link>)}</div></Panel>}
 {tab==='Documentos'&&<div className="detail-grid crm-client-documents">
  <Panel title="Referencias de documentos">
   <div className="simple-list">{c.documentNames.map((name,i)=><div className="simple-item" key={i}>
     <FileText size={20}/><div><strong>{name}</strong><small>Referencia anotada · archivo no almacenado</small></div></div>)}
     {!c.documentNames.length&&<Empty title="Sin documentos anotados" body="Puedes registrar el nombre de un PDF para recordar qué documento está pendiente de archivar."/>}
   </div>
  </Panel>
  <Panel title="Añadir referencia PDF">
    <p className="crm-inline-help">Selecciona un PDF para guardar únicamente su nombre como referencia interna. El documento no se sube ni se almacena todavía; no selecciones archivos confidenciales.</p>
    <label className="crm-file-picker">
      <UploadCloud size={25}/>
      <strong>{selectedPdf?selectedPdf.name:'Seleccionar archivo PDF'}</strong>
      <span>{selectedPdf?'Archivo seleccionado; solo se conservará el nombre.':'Pulsa para elegir un PDF (sin subida real)'}</span>
      <input type="file" accept="application/pdf,.pdf" aria-label="Elegir referencia PDF" onChange={e=>{
        const next=e.currentTarget.files?.[0]||null;
        if(next&&next.type!=='application/pdf'&&!next.name.toLowerCase().endsWith('.pdf')){setDocNotice('Selecciona un PDF válido.');setSelectedPdf(null);return;}
        setSelectedPdf(next);setDocNotice('');
      }}/>
    </label>
    {docNotice&&<p className="crm-inline-help" role="status">{docNotice}</p>}
    <div className="crm-document-actions">
      <Button disabled={!selectedPdf} onClick={()=>{
        if(!selectedPdf)return;
        if(c.documentNames.includes(selectedPdf.name)){setDocNotice('Esta referencia ya está registrada.');return;}
        addDocumentName(c.id,selectedPdf.name);
        setDocNotice('Nombre del documento anotado. El contenido del PDF no se ha guardado.');
        setSelectedPdf(null);
      }}><Check size={16}/>Anotar nombre del PDF</Button>
      {selectedPdf&&<button type="button" className="crm-record-secondary" onClick={()=>setSelectedPdf(null)}>Cancelar</button>}
    </div>
  </Panel>
 </div>}
 </RecordBody>
 </div>;
}

type OrderListGroup = 'Todos'|'Por confirmar'|'En preparación'|'En tránsito'|'Entregados';
type OrderListSort = 'Recientes'|'Antiguos'|'Entrega más próxima'|'Mayor importe';
const orderGroupMatches=(order:Order,group:OrderListGroup)=>
 group==='Todos'
 ||group==='Por confirmar'&&['Pendiente','Confirmando detalles'].includes(order.factory)
 ||group==='En preparación'&&['En fabricación','Preparado'].includes(order.factory)
 ||group==='En tránsito'&&order.factory==='En tránsito'
 ||group==='Entregados'&&order.factory==='Entregado';

export function Orders(){
 const {data,role,markOrderAlertRead}=useCrm();
 const nav=useNavigate();
 const [search,setSearch]=useState('');
 const [group,setGroup]=useState<OrderListGroup>('Todos');
 const [sort,setSort]=useState<OrderListSort>('Recientes');
 const [factory,setFactory]=useState('Todas las fases');
 const [payment,setPayment]=useState('Todos los pagos');
 const [dateFrom,setDateFrom]=useState('');
 const [dateTo,setDateTo]=useState('');
 const [datesOpen,setDatesOpen]=useState(false);
 const [filtersOpen,setFiltersOpen]=useState(false);
 const [showArchive,setShowArchive]=useState(false);
 const archivedOrders=role==='direccion'?data.orders.filter(isCompletedOrder):[];
 const archivedIds=new Set(archivedOrders.map(o=>o.id));
 const visibleOrders=role==='direccion'?data.orders.filter(o=>archivedIds.has(o.id)===showArchive):data.orders;
 const groups:{id:OrderListGroup;label:string}[]=[
   {id:'Todos',label:'Todos'},
   {id:'Por confirmar',label:'Por confirmar'},
   {id:'En preparación',label:'En preparación'},
   {id:'En tránsito',label:'En tránsito'},
   {id:'Entregados',label:'Entregados'}
 ];
 const query=search.trim().toLocaleLowerCase('es-ES');
 const list=visibleOrders.filter(o=>
   orderGroupMatches(o,group)
   &&(factory==='Todas las fases'||o.factory===factory)
   &&(payment==='Todos los pagos'||o.paymentMode===payment)
   &&(!dateFrom||o.createdAt.slice(0,10)>=dateFrom)
   &&(!dateTo||o.createdAt.slice(0,10)<=dateTo)
   &&[o.id,o.quoteId,o.buyerName,o.product,o.capacity,o.factory,o.paymentMode,...(o.items||[]).map(i=>i.description)]
       .join(' ').toLocaleLowerCase('es-ES').includes(query)
 ).sort((a,b)=>{
   if(sort==='Entrega más próxima')return (a.deliveryDate||'9999-12-31').localeCompare(b.deliveryDate||'9999-12-31')
     ||b.createdAt.localeCompare(a.createdAt);
   if(sort==='Mayor importe')return b.amount-a.amount||b.createdAt.localeCompare(a.createdAt);
   const diff=b.createdAt.localeCompare(a.createdAt);
   return sort==='Antiguos'?-diff:diff;
 });
 const activeFilters=Boolean(query||group!=='Todos'||sort!=='Recientes'||factory!=='Todas las fases'||payment!=='Todos los pagos'||dateFrom||dateTo);
 const clearFilters=()=>{setSearch('');setGroup('Todos');setSort('Recientes');setFactory('Todas las fases');setPayment('Todos los pagos');setDateFrom('');setDateTo('');};
 const dateLabel=dateFrom&&dateTo?clientRangeDate(dateFrom)+' – '+clientRangeDate(dateTo):dateFrom?'Desde '+clientRangeDate(dateFrom):dateTo?'Hasta '+clientRangeDate(dateTo):'Todas las fechas';
 const exportOrders=()=>{
   if(!list.length)return;
   const headers=['Pedido','Presupuesto','Comprador','Producto','Capacidad','Importe del pedido (EUR)','Registro de pago','Estado de preparación','Fecha de registro','Entrega prevista anotada'];
   const safeCell=(raw:string)=>{
     const value=String(raw??'');
     const safe=/^\s*[=+@-]/.test(value)?"'"+value:value;
     return '"'+safe.replace(/"/g,'""')+'"';
   };
   const rows=list.map(o=>[o.id,o.quoteId,o.buyerName,o.product,o.capacity,o.amount.toFixed(2).replace('.',','),o.paymentMode,o.factory,o.createdAt.slice(0,10),o.deliveryDate||'']);
   const csv='\uFEFF'+[headers,...rows].map(row=>row.map(safeCell).join(';')).join('\r\n');
   const file=new Blob([csv],{type:'text/csv;charset=utf-8;'});
   const url=URL.createObjectURL(file);
   const a=document.createElement('a');
   a.href=url;a.download='depofibra-pedidos-'+today()+'.csv';
   document.body.appendChild(a);a.click();a.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <div className="page page-opportunities page-orders op-products-reference-v22 op-reference-related">
  <div className="op-reference-canvas">
   <div className="op-screen-heading">
     <div className="op-heading-copy">
       <h1 id="orders-title">Pedidos</h1>
     </div>
     <div className="op-heading-actions">
       <button type="button" className="op-export-button" disabled={!list.length}
         onClick={exportOrders} title="Exportar pedidos filtrados sin comisiones ni costes privados">
         <Download size={16}/>Exportar
       </button>
       {role==='direccion'&&<Link to="/presupuestos" className="op-new-button"><FileText size={17}/>Ver presupuestos</Link>}
     </div>
   </div>
   {role==='direccion'&&(data.orderAlerts||[]).some(x=>!x.readAt)&&<section className="crm-order-alerts" aria-label="Avisos de Fábrica para Dirección">
     <div className="crm-order-alerts-heading"><Bell size={17}/><div><strong>Actualizaciones de Fábrica</strong><p>Registradas dentro de este navegador. El envío por WhatsApp o correo sigue pendiente de conexión.</p></div></div>
     <div className="crm-order-alerts-list">
       {(data.orderAlerts||[]).filter(x=>!x.readAt).slice(0,5).map(alert=><div key={alert.id} className="crm-order-alert">
         <Link to={'/pedidos/'+alert.orderId+'?tab=Actividad'}><strong>{alert.title} · {alert.orderId}</strong><small>{alert.description}</small></Link>
         <button type="button" onClick={()=>markOrderAlertRead(alert.id)} aria-label={'Marcar leído: '+alert.title+' '+alert.orderId}>Marcar leído</button>
       </div>)}
     </div>
   </section>}
   {role==='direccion'&&<>   <nav className="op-reference-nav" aria-label="Secciones comerciales relacionadas">
     <Link to="/oportunidades">Oportunidades</Link>
     <Link to="/presupuestos">Presupuestos</Link>
     <Link to="/clientes">Clientes</Link>
     <span className="op-reference-nav-current" aria-current="page">Pedidos</span>
   </nav>
</>}
   {role==='direccion'&&showArchive&&<div className="crm-trash-notice" role="status">Historial de pedidos entregados con comisión íntegramente cobrada. No se elimina ningún registro.</div>}
   <div className="op-reference-toolbar op-related-toolbar">
   <nav className="op-phase-tabs" aria-label="Filtrar pedidos por fase de preparación">
     {groups.map(g=><button type="button" key={g.id}
       className={'op-phase-tab'+(group===g.id?' is-active':'')}
       aria-pressed={group===g.id} onClick={()=>{setGroup(g.id);setFactory('Todas las fases')}}>
       <span>{g.label}</span><strong>{visibleOrders.filter(o=>orderGroupMatches(o,g.id)).length}</strong>
     </button>)}
   </nav>
   <div className="op-searchbar">
     <label className="op-search">
       <Search size={18} aria-hidden="true"/>
       <input type="search" value={search} onChange={e=>setSearch(e.target.value)}
         aria-label="Buscar pedido, comprador o producto" placeholder="Buscar pedido, comprador o producto"/>
       {search&&<button type="button" aria-label="Borrar búsqueda" onClick={()=>setSearch('')}><X size={15}/></button>}
     </label>
     <div className="op-searchbar-actions">
       <div className="op-date-range-control">
         <button type="button" className={'op-date-range-trigger'+(dateFrom||dateTo?' has-range':'')}
           aria-expanded={datesOpen} aria-controls="orders-date-range"
           onClick={()=>{setDatesOpen(v=>!v);setFiltersOpen(false)}}>
           <CalendarDays size={17}/><span>{dateLabel}</span><ChevronDown size={15}/>
         </button>
         {datesOpen&&<div className="op-date-popover" id="orders-date-range" role="group" aria-label="Filtrar por fecha de registro">
           <strong>Fecha de registro</strong>
           <div className="op-date-fields">
             <label><span>Desde</span><input type="date" value={dateFrom} max={dateTo||undefined}
               aria-label="Pedidos desde" onChange={e=>setDateFrom(e.target.value)}/></label>
             <label><span>Hasta</span><input type="date" value={dateTo} min={dateFrom||undefined}
               aria-label="Pedidos hasta" onChange={e=>setDateTo(e.target.value)}/></label>
           </div>
           <div className="op-date-buttons">
             <button type="button" onClick={()=>{setDateFrom('');setDateTo('')}}>Borrar fechas</button>
             <button type="button" onClick={()=>setDatesOpen(false)}>Listo</button>
           </div>
         </div>}
       </div>
       <button type="button" className={'op-filter-toggle'+(filtersOpen?' is-active':'')}
         aria-expanded={filtersOpen} aria-controls="orders-advanced-filters"
         onClick={()=>{setFiltersOpen(v=>!v);setDatesOpen(false)}}>
         <Filter size={16}/>Filtros
       </button>
       {activeFilters&&<button type="button" className="op-reset-filters" onClick={clearFilters}>Limpiar</button>}
     </div>
   </div>
   </div>
   {filtersOpen&&<div className="op-advanced-filters" id="orders-advanced-filters">
     <label><span>Fase exacta</span><select aria-label="Filtrar por fase logística"
       value={factory} onChange={e=>setFactory(e.target.value)}>
       <option>Todas las fases</option>{stages.map(s=><option key={s}>{s}</option>)}
     </select></label>
     <label><span>Pago registrado</span><select aria-label="Filtrar por estado de pago"
       value={payment} onChange={e=>setPayment(e.target.value)}>
       <option>Todos los pagos</option>
       <option>Pendiente</option><option>Anticipo verificado</option><option>Pago completo verificado</option>
     </select></label>
     <label><span>Ordenar por</span><select aria-label="Ordenar pedidos"
       value={sort} onChange={e=>setSort(e.target.value as OrderListSort)}>
       <option>Recientes</option><option>Antiguos</option><option>Entrega más próxima</option><option>Mayor importe</option>
     </select></label>
   </div>}
   <section className="op-table-panel" aria-labelledby="orders-title">
     <div className="op-table-scroll" tabIndex={0} role="region"
       aria-label="Listado de pedidos con desplazamiento vertical">
       <table className="op-data-table orders-data-table">
         <thead><tr>
           <th scope="col" className="op-col-id">Pedido</th>
           <th scope="col" className="op-col-client">Comprador</th>
           <th scope="col" className="op-col-product">Producto</th>
           <th scope="col" className="orders-col-payment">Estado de pago</th>
           <th scope="col" className="orders-col-factory">Preparación / entrega</th>
           <th scope="col" className="orders-col-date">Fecha</th>
           <th scope="col" className="op-col-open" aria-label="Acceso a la ficha"></th>
         </tr></thead>
         <tbody>{list.map(o=>{
           const factoryTone=o.factory==='Entregado'?'won':o.factory==='En tránsito'?'shipping':o.factory==='Pendiente'?'draft':'progress';
           const paymentTone=o.paymentMode==='Pendiente'?'pending':o.paymentMode==='Anticipo verificado'?'advance':'paid';
           return <tr key={o.id} className="op-clickable-row" onClick={()=>nav('/pedidos/'+o.id)}>
             <td className="op-col-id"><span className="op-reference">{o.id}</span></td>
             <td className="op-col-client"><div className="op-client-cell">
               <Initials name={o.buyerName}/>
               <div className="op-client-copy">
                 <Link to={'/pedidos/'+o.id} className="op-client-name"
                   onClick={e=>e.stopPropagation()}>{o.buyerName}</Link>
                 <span className="op-client-sub">Presupuesto {o.quoteId}</span>
               </div>
             </div></td>
             <td className="op-col-product"><span className="op-product" title={o.product}>{o.items?.filter(i=>i.kind==='product').length&&o.items.filter(i=>i.kind==='product').length>1
  ?o.items.filter(i=>i.kind==='product').length+' productos':o.product}</span><span className="op-product-sub">{o.items?.length?o.items.length+' conceptos · '+o.capacity:o.capacity||'Por concretar'}</span></td>
             <td className="orders-col-payment"><span className={'orders-status is-'+paymentTone}>{o.paymentMode}</span></td>
             <td className="orders-col-factory"><span className={'orders-status is-'+factoryTone}>{o.factory}</span>
               <span className="orders-delivery">{o.deliveryDate?'Entrega indicada: '+dateText(o.deliveryDate):'Entrega por confirmar'}</span></td>
             <td className="orders-col-date"><time dateTime={o.createdAt}>{dateText(o.createdAt)}</time></td>
             <td className="op-col-open"><Link className="op-row-open" to={'/pedidos/'+o.id}
               onClick={e=>e.stopPropagation()} aria-label={'Abrir pedido '+o.id}><ChevronRight size={17}/></Link></td>
           </tr>;
         })}</tbody>
       </table>
       {!list.length&&<Empty title={role==='direccion'&&showArchive?"No hay pedidos finalizados":"No hay pedidos"} body="Prueba otra búsqueda o modifica los filtros."/>}
     </div>
     <footer className="op-table-footer">
       <span>Mostrando <strong>{list.length}</strong> de <strong>{visibleOrders.length}</strong> pedidos</span>
       <span className="orders-footer-note">Pagos y fechas anotados en este navegador, pendientes de validación documental.</span>
       {role==='direccion'&&<button type="button" className={'crm-trash-link'+(!showArchive?' is-trash':'')} onClick={()=>{setShowArchive(v=>!v);clearFilters();setDatesOpen(false);setFiltersOpen(false)}}>{showArchive?'Volver a pedidos activos':`Papelera (${archivedOrders.length})`}</button>}
     </footer>
   </section>
  </div>
 </div>;
}


/** Flujo de oficina: sin checklists genéricas ni mensajes externos simulados. */
function OrderDisclosure({title,children}:{title:string;children:ReactNode}){
 return <details className="crm-order-disclosure"><summary><span>{title}</span><ChevronDown size={16} aria-hidden="true"/></summary><div className="crm-order-disclosure-content">{children}</div></details>;
}

function FactoryWorkflow({order,updateOrder,onPayment}:{order:Order;
 updateOrder:(id:string,patch:Partial<Order>,eventText?:string)=>void;onPayment:()=>void;}){
 const paid=order.paymentMode!=='Pendiente'&&order.advanceReceived>0;
 const productLines=(order.items||[]).filter(line=>line.kind==='product');
 const products=productLines.length?productLines:[{id:'legacy',description:order.product,quantity:1}];
 const defaultSpec=(key:string):ProductConfiguration=>{
   const found=order.itemConfigurations?.[key];
   if(found)return {...found};
   const prior=products.length===1;
   return {color:prior&&order.color!=='Por confirmar'?order.color:'',
     inletCount:prior?order.inletCount||'':'',outletCount:prior?order.outletCount||'':'',
     inletDiameterMm:prior?order.inletDiameterMm||'':'',outletDiameterMm:prior?order.outletDiameterMm||'':'',
     inletHeightMm:prior?order.inletHeightMm||'':'',outletHeightMm:prior?order.outletHeightMm||'':'',
     notes:prior?order.configurationNotes||'':''};
 };
 const [configs,setConfigs]=useState<Record<string,ProductConfiguration>>(()=>
   Object.fromEntries(products.map(line=>[line.id,defaultSpec(line.id)])));
 const [estimatedDate,setEstimatedDate]=useState(order.deliveryDate||'');
 const updateSpec=(id:string,patch:Partial<ProductConfiguration>)=>
   setConfigs(prev=>({...prev,[id]:{...prev[id],...patch}}));
 const [spoken,setSpoken]=useState(false);
 const [transport,setTransport]=useState(()=>({
   transportCompany:order.transportCompany||'',transportContact:order.transportContact||'',
   departureDate:order.departureDate||'',transportNotes:order.transportNotes||''
 }));
 const [carrierConfirmed,setCarrierConfirmed]=useState(false);
 const [deliveredDate,setDeliveredDate]=useState(order.deliveredAt?.slice(0,10)||today());
 const [deliveryConfirmed,setDeliveryConfirmed]=useState(false);
 const [notice,setNotice]=useState('');
 const numberOk=(s:string)=>s.trim()!==''&&Number.isInteger(Number(s))&&Number(s)>=0;
 const mmOk=(s:string,zeroAllowed=false)=>s.trim()!==''&&Number.isFinite(Number(s))&&(zeroAllowed?Number(s)>=0:Number(s)>0);
 const validSpec=(s:ProductConfiguration)=>Boolean(s?.color.trim())&&numberOk(s.inletCount)&&numberOk(s.outletCount)
   &&(Number(s.inletCount)===0||(mmOk(s.inletDiameterMm)&&mmOk(s.inletHeightMm,true)))
   &&(Number(s.outletCount)===0||(mmOk(s.outletDiameterMm)&&mmOk(s.outletHeightMm,true)));
 const configOk=paid&&products.every(line=>validSpec(configs[line.id]))&&Boolean(estimatedDate)&&spoken;
 const transportOk=Boolean(transport.transportCompany.trim()&&transport.departureDate&&carrierConfirmed);
 const patchConfig=()=>{
   const first=configs[products[0].id];
   const connections=products.length===1?
     'Entradas: '+first.inletCount+' · Ø '+(first.inletDiameterMm||'—')+' mm · altura '+(first.inletHeightMm||'—')+
       ' mm. Salidas: '+first.outletCount+' · Ø '+(first.outletDiameterMm||'—')+' mm · altura '+(first.outletHeightMm||'—')+' mm.':
     'Varias referencias. Consultar las configuraciones técnicas individuales de cada partida.';
   return {itemConfigurations:configs,deliveryDate:estimatedDate,
     color:products.length===1?first.color:'Varios productos',
     inletCount:products.length===1?first.inletCount:undefined,
     outletCount:products.length===1?first.outletCount:undefined,
     inletDiameterMm:products.length===1?first.inletDiameterMm:undefined,
     outletDiameterMm:products.length===1?first.outletDiameterMm:undefined,
     inletHeightMm:products.length===1?first.inletHeightMm:undefined,
     outletHeightMm:products.length===1?first.outletHeightMm:undefined,
     connections,configurationNotes:products.length===1?first.notes:'Consultar anotaciones por producto'};
 };
 const saveConfig=()=>{
   updateOrder(order.id,patchConfig(),'Ficha técnica por producto guardada por la oficina');
   setNotice('Datos técnicos guardados. Comprueba sus medidas antes de fabricar.');
 };
 const startProduction=()=>{
   if(!configOk||order.factory!=='Confirmando detalles')return;
   if(!window.confirm('¿Has hablado con el cliente y confirmado las características de CADA producto, sus medidas y la fecha estimada de entrega?'))return;
   updateOrder(order.id,{...patchConfig(),configurationConfirmedAt:new Date().toISOString(),
     productionStartedAt:new Date().toISOString(),factory:'En fabricación'},
   'Configuración de '+products.length+' partida(s) de producto confirmada. Fabricación iniciada; aviso local a Dirección.');
   setNotice('Fabricación iniciada. Aviso registrado en este CRM; correo y WhatsApp pendientes de conexión.');
 };
 const finishProduction=()=>{
   if(!window.confirm('¿Fábrica ha confirmado que la fabricación ha terminado y el producto está preparado?'))return;
   updateOrder(order.id,{factory:'Preparado'},'Fabricación terminada. Pedido preparado para coordinar transporte.');
   setNotice('Pedido preparado. Ahora corresponde confirmar transporte y descarga.');
 };
 const startShipping=()=>{
   if(!transportOk||order.factory!=='Preparado')return;
   if(!window.confirm('¿Transportista, salida y condiciones de entrega están confirmados?'))return;
   updateOrder(order.id,{...transport,transportConfirmedAt:new Date().toISOString(),factory:'En tránsito'},
     'Transporte confirmado: '+transport.transportCompany+'. Salida prevista '+transport.departureDate+'. Aviso local para Dirección.');
   setNotice('Transporte registrado. Aviso local a Dirección; correo/WhatsApp pendientes de activación.');
 };
 const confirmDelivered=()=>{
   if(!deliveryConfirmed||!deliveredDate||order.factory!=='En tránsito')return;
   if(!window.confirm('¿Está confirmada la entrega real del pedido? La comisión acordada pasará a pendiente de cobro.'))return;
   updateOrder(order.id,{deliveredAt:deliveredDate+'T12:00:00',factory:'Entregado'},
     'Entrega confirmada el '+deliveredDate+'. Comisión pendiente de liquidación al estar entregado.');
   setNotice('Entrega registrada. La comisión pendiente ya figura como exigible para Dirección.');
 };
 const phase=order.factory;
 const PriorConfiguration=phase==='Confirmando detalles'?null:OrderDisclosure;
 return <div className="crm-office-flow">
  <div className="crm-office-top">
   <div><span>PROCESO DE OFICINA Y FÁBRICA</span><h3>{phase}</h3>
    <p>Primero confirma el ingreso; después recoge los detalles con el cliente y registra cada avance.</p></div>
   <span className={'crm-office-pay-status'+(paid?' is-paid':'')}>{paid?<><CheckCircle2 size={15}/>Primer pago verificado</>:<><Clock3 size={15}/>Primer pago pendiente</>}</span>
  </div>
  <div className="crm-office-timeline" aria-label="Fases de trabajo">
    {stages.map((step,index)=><div key={step} className={'crm-office-step'+(index===stages.indexOf(phase)?' is-current':index<stages.indexOf(phase)?' is-complete':'')}>
      <span>{index<stages.indexOf(phase)?<Check size={13}/>:index+1}</span><small>{step}</small>
    </div>)}
  </div>
  {!paid&&<div className="crm-office-gate">
    <strong>1. Comprobar el primer pago</strong>
    <p>El pedido está aceptado. La oficina o Dirección debe comprobar el ingreso antes de confirmar los detalles de fabricación.</p>
    <button type="button" onClick={onPayment}>Ir a Formalización <ChevronRight size={16}/></button>
  </div>}
  {paid&&phase==='Pendiente'&&<div className="crm-office-gate">
    <strong>Pago verificado. Continuar con los detalles</strong>
    <p>El registro es anterior al nuevo flujo. Puedes abrir la preparación sin alterar el pago ya anotado.</p>
    <button type="button" onClick={()=>updateOrder(order.id,{factory:'Confirmando detalles'},'Inicio de coordinación técnica tras comprobar ingreso')}>Continuar con el cliente <ChevronRight size={16}/></button>
  </div>}
  {paid&&phase==='En fabricación'&&<div className="crm-office-gate crm-order-current-action">
    <strong>Fabricación en curso</strong><p>Marca la fabricación como terminada únicamente cuando Fábrica lo haya confirmado.</p>
    <button type="button" className="crm-office-primary" onClick={finishProduction}>Fabricación terminada <ChevronRight size={16}/></button>
  </div>}
  {paid&&phase!=='Pendiente'&&(()=>{const configuration=<div className="crm-office-config">
    <div className="crm-office-section-heading"><div><span>PASO DE CONFIGURACIÓN</span>
      <h4>Detalles de cada producto</h4>
      <p>Se guardan por separado. Si dos unidades necesitan medidas diferentes, crea partidas distintas en el presupuesto.</p></div>
      {order.configurationConfirmedAt&&<span className="crm-office-verified"><CheckCircle2 size={15}/>Confirmado</span>}
    </div>
    {phase==='Confirmando detalles'&&<div className="crm-office-common-date">
      <Field label="Entrega estimada del pedido"><input type="date" value={estimatedDate} onChange={e=>setEstimatedDate(e.target.value)}/></Field>
    </div>}
    <div className="crm-office-products">
      {products.map((item,index)=>{
        const spec=configs[item.id]||defaultSpec(item.id);
        const editable=phase==='Confirmando detalles';
        return <section key={item.id} className="crm-office-product">
          <div className="crm-office-product-head">
            <span>PRODUCTO {index+1}</span><strong>{item.description}</strong><small>Cantidad: {item.quantity}</small>
          </div>
          {editable?<div className="crm-office-fields">
            <Field label="Color / acabado"><input value={spec.color} placeholder="Ej. Blanco · No aplica" onChange={e=>updateSpec(item.id,{color:e.target.value})}/></Field>
            <Field label="Número de entradas"><input type="number" min="0" step="1" value={spec.inletCount} placeholder="0 si no hay" onChange={e=>updateSpec(item.id,{inletCount:e.target.value})}/></Field>
            {Number(spec.inletCount)>0&&<>
              <Field label="Diámetro entradas (mm)"><input type="number" min="0" step="1" value={spec.inletDiameterMm} placeholder="Ej. 63" onChange={e=>updateSpec(item.id,{inletDiameterMm:e.target.value})}/></Field>
              <Field label="Altura entradas desde base (mm)"><input type="number" min="0" step="1" value={spec.inletHeightMm} placeholder="Ej. 250" onChange={e=>updateSpec(item.id,{inletHeightMm:e.target.value})}/></Field>
            </>}
            <Field label="Número de salidas"><input type="number" min="0" step="1" value={spec.outletCount} placeholder="0 si no hay" onChange={e=>updateSpec(item.id,{outletCount:e.target.value})}/></Field>
            {Number(spec.outletCount)>0&&<>
              <Field label="Diámetro salidas (mm)"><input type="number" min="0" step="1" value={spec.outletDiameterMm} placeholder="Ej. 50" onChange={e=>updateSpec(item.id,{outletDiameterMm:e.target.value})}/></Field>
              <Field label="Altura salidas desde base (mm)"><input type="number" min="0" step="1" value={spec.outletHeightMm} placeholder="Ej. 150" onChange={e=>updateSpec(item.id,{outletHeightMm:e.target.value})}/></Field>
            </>}
            <div className="crm-office-field-wide"><Field label="Otras tomas, revestimientos y anotaciones del cliente"><textarea rows={3} value={spec.notes} onChange={e=>updateSpec(item.id,{notes:e.target.value})} placeholder="Posición, accesorios y observaciones concretas de este producto..."/></Field></div>
          </div>:<div className="crm-office-summary">
            <span><b>Color/acabado:</b> {spec.color||'Pendiente'}</span>
            <span><b>Entradas:</b> {spec.inletCount||'0'} · Ø {spec.inletDiameterMm||'—'} mm · altura {spec.inletHeightMm||'—'} mm</span>
            <span><b>Salidas:</b> {spec.outletCount||'0'} · Ø {spec.outletDiameterMm||'—'} mm · altura {spec.outletHeightMm||'—'} mm</span>
            {spec.notes&&<p>{spec.notes}</p>}
          </div>}
        </section>;
      })}
    </div>
    {phase!=='Confirmando detalles'&&<div className="crm-office-date-locked"><b>Entrega estimada:</b> {dateText(order.deliveryDate)}</div>}
    {phase==='Confirmando detalles'&&<div className="crm-office-actions">
      <label className="crm-office-confirm"><input type="checkbox" checked={spoken} onChange={e=>setSpoken(e.target.checked)}/>He hablado con el cliente y confirmado la configuración de todos los productos.</label>
      <div><button type="button" className="crm-office-secondary" onClick={saveConfig}>Guardar anotaciones</button>
      <button type="button" className="crm-office-primary" disabled={!configOk} onClick={startProduction}><Factory size={16}/>Confirmar e iniciar fabricación</button></div>
    </div>}
    {phase==='En fabricación'&&<div className="crm-office-actions">
      <p className="crm-office-locked-note">Configuración confirmada y bloqueada durante la fabricación. Para incidencias utiliza «Anotaciones de oficina».</p>
    </div>}
  </div>;return PriorConfiguration?<PriorConfiguration title="Consultar configuración de los productos">{configuration}</PriorConfiguration>:configuration;})()}
  {paid&&['Preparado','En tránsito','Entregado'].includes(phase)&&(()=>{const shipping=<div className="crm-office-transport">
   <div className="crm-office-section-heading"><div><span>PASO DE TRANSPORTE</span><h4>Transportista y salida</h4>
    <p>Comprobar previamente acceso, medios de descarga y condiciones del porte externo.</p></div>
    {order.transportConfirmedAt&&<span className="crm-office-verified"><CheckCircle2 size={15}/>Confirmado</span>}
   </div>
   {phase==='Preparado'?<>
     <div className="crm-office-fields">
      <Field label="Transportista confirmado"><input value={transport.transportCompany} placeholder="Nombre o referencia" onChange={e=>setTransport(v=>({...v,transportCompany:e.target.value}))}/></Field>
      <Field label="Teléfono o contacto transportista"><input value={transport.transportContact} onChange={e=>setTransport(v=>({...v,transportContact:e.target.value}))}/></Field>
      <Field label="Fecha prevista de salida"><input type="date" value={transport.departureDate} onChange={e=>setTransport(v=>({...v,departureDate:e.target.value}))}/></Field>
      <div className="crm-office-field-wide"><Field label="Acceso, descarga y observaciones de transporte"><textarea rows={3} value={transport.transportNotes} placeholder="¿Quién descarga? ¿Grúa/pluma? ¿Acceso apto?" onChange={e=>setTransport(v=>({...v,transportNotes:e.target.value}))}/></Field></div>
     </div>
     <div className="crm-office-actions"><label className="crm-office-confirm"><input type="checkbox" checked={carrierConfirmed} onChange={e=>setCarrierConfirmed(e.target.checked)}/>He hablado con el transportista y está confirmado</label>
      <div><button type="button" className="crm-office-primary" disabled={!transportOk} onClick={startShipping}><Truck size={16}/>Confirmar transporte y marcar enviado</button></div>
     </div>
   </>:<div className="crm-office-summary">
     <span><b>Transportista:</b> {order.transportCompany||'Sin especificar'}</span>
     <span><b>Salida:</b> {dateText(order.departureDate)}</span>
     {order.transportContact&&<span><b>Contacto:</b> {order.transportContact}</span>}
     {order.transportNotes&&<p>{order.transportNotes}</p>}
   </div>}
  </div>;return phase==='Preparado'?shipping:<OrderDisclosure title="Consultar transporte y salida">{shipping}</OrderDisclosure>;})()}
  {paid&&phase==='En tránsito'&&<div className="crm-office-delivery">
    <div className="crm-office-section-heading"><div><span>PASO DE ENTREGA</span><h4>Confirmar entrega al cliente</h4>
     <p>Al confirmar la entrega, la comisión pendiente quedará disponible para su cobro.</p></div></div>
    <Field label="Fecha real de entrega"><input type="date" value={deliveredDate} max={today()} onChange={e=>setDeliveredDate(e.target.value)}/></Field>
    <div className="crm-office-actions"><label className="crm-office-confirm"><input type="checkbox" checked={deliveryConfirmed} onChange={e=>setDeliveryConfirmed(e.target.checked)}/>Entrega confirmada por cliente o transportista</label>
      <div><button type="button" className="crm-office-primary" disabled={!deliveredDate||deliveredDate>today()||!deliveryConfirmed} onClick={confirmDelivered}><CheckCircle2 size={16}/>Marcar entregado</button></div></div>
  </div>}
  {phase==='Entregado'&&<div className="crm-office-delivered" role="status"><CheckCircle2 size={19}/>
   <div><strong>Pedido entregado{order.deliveredAt?' · '+dateText(order.deliveredAt.slice(0,10)):''}</strong>
   <p>El saldo de comisión, si existe, está pendiente de liquidación. El cobro no se registra automáticamente.</p></div>
  </div>}
  {notice&&<div role="status" className="crm-office-notice"><CheckCircle2 size={16}/>{notice}</div>}
  <p className="crm-office-disclaimer">Los avisos a Dirección quedan anotados en este navegador. No se envían WhatsApp o correos hasta que exista backend, usuarios autenticados y proveedor configurado.</p>
 </div>;
}

export function OrderDetail(){
 const {id}=useParams();
 const [params]=useSearchParams();
 const {data,role,verifyPayment,updateOrder,addCommissionPayment}=useCrm();
 const o=data.orders.find(x=>x.id===id);
 const [tab,setTab]=useState(params.get('tab')||(role==='fabrica'?'Fabricación':'Resumen'));
 const [payment,setPayment]=useState('');
 const [payMode,setPayMode]=useState<Order['paymentMode']>('Anticipo verificado');
 const [paymentChecked,setPaymentChecked]=useState(false);
 const [commission,setCommission]=useState('');
 const [note,setNote]=useState('');
 const [paymentError,setPaymentError]=useState('');
 if(!o)return <div className="page"><Back to="/pedidos" label="Volver a pedidos"/><Empty title="Pedido no encontrado" body="Consulta el listado de pedidos."/></div>;
 const paid=o.paymentMode!=='Pendiente'&&o.advanceReceived>0;
 const balance=Math.max(0,o.commission-o.commissionPaid);
 const payable=o.factory==='Entregado';
 const paymentAmount=Number(payment);
 const canVerify=!paid&&paymentChecked&&payment.trim()!==''&&Number.isFinite(paymentAmount)
   &&paymentAmount>0;
 const tabs=role==='fabrica'?['Resumen','Formalización','Fabricación','Actividad']:['Resumen','Formalización','Fabricación','Comisiones','Actividad'];
 const selected=tabs.includes(tab)?tab:'Resumen';
 const stepIndex=tabs.indexOf(selected);
 const workflowTab=!paid?'Formalización':!payable?'Fabricación':role==='direccion'&&balance>0?'Comisiones':'Actividad';
 const nextLabel=!paid?'Comprobar primer pago':!payable?'Gestionar '+(o.factory==='Preparado'?'transporte':o.factory==='En tránsito'?'entrega':'fabricación'):role==='direccion'&&balance>0?'Revisar comisión':'Ver actividad';
 const sectionDescriptions:Record<string,string>={Resumen:'Datos y siguiente acción',Formalización:'Pago y documentación',Fabricación:'Configuración, fábrica y entrega',Comisiones:'Liquidación comercial',Actividad:'Historial y posventa'};
 const confirmPayment=()=>{
   if(!canVerify)return;
   if(!window.confirm('¿Has comprobado realmente el ingreso de '+money(paymentAmount)+' y quieres dejar constancia?'))return;
   verifyPayment(o.id,payMode,paymentAmount,role==='fabrica'?'Oficina':'Dirección');
   setPaymentError('');setPaymentChecked(false);setPayment('');
 };
 return <div className="page page-crm-record crm-order-office crm-record-v22 crm-order-steps-v22"><div className="crm-record-top">
  <Back to="/pedidos" label="Volver a pedidos"/>
  <div className="record-hero"><div><div className="eyebrow">Pedido · {o.id} · {dateText(o.createdAt)}</div>
   <h1>{o.buyerName}</h1><p>{o.product} · {o.capacity}</p>
   <div className="record-meta"><Status value={o.factory}/><span>·</span>
     <span className={'crm-order-payment-chip'+(paid?' is-paid':'')}>{paid?<CheckCircle2 size={14}/>:<Clock3 size={14}/>} {paid?'Primer pago verificado':'Primer pago pendiente'}</span>
   </div></div><div className="crm-record-actions"><Pill>{role==='fabrica'?'Gestión de oficina':'Ficha de pedido'}</Pill><Button onClick={()=>setTab(workflowTab)}>{nextLabel} <ChevronRight size={16}/></Button></div>
  </div>
  <div className="crm-order-step-nav" aria-label="Recorrido de la ficha"><RecordTabs tabs={tabs} selected={selected} onSelect={setTab}/></div></div>
  <RecordBody resetKey={o.id+selected} showScrollHint>
  <div className="crm-order-step-heading"><span>Paso {stepIndex+1} de {tabs.length} · {selected}</span><p>{sectionDescriptions[selected]}</p></div>
  {selected==='Resumen'&&<><div className="crm-order-overview-grid crm-order-summary-v22"><div className="crm-order-overview-primary"><Panel title="Información general" className="crm-order-general"><div className="info-grid">
    <Info label="Referencia" value={o.id}/><Info label="Producto" value={o.product}/>
    <Info label="Capacidad" value={o.capacity}/><Info label="Fase" value={o.factory}/>
    <Info label="Cliente" value={o.buyerName}/><Info label="Entrega prevista" value={dateText(o.deliveryDate)}/>
    <Info label="Primer pago" value={paid?'Verificado':'Pendiente'}/><Info label="Entrega efectiva" value={o.factory==='Entregado'?(o.deliveredAt?dateText(o.deliveredAt.slice(0,10)):'Fecha no registrada'):'Pendiente'}/>
   </div></Panel><OrderDisclosure title="Ver anotaciones del pedido"><div className="note-area">{o.notes||'Sin observaciones registradas.'}</div></OrderDisclosure><OrderDisclosure title="Ver productos y conceptos del presupuesto"><div className="crm-order-itemized-panel"><Panel title="Productos y conceptos incluidos · presupuesto aceptado">
    <QuoteLineItems items={o.items} total={o.amount} legacyProduct={o.product}/>
    <p className="crm-quote-private-notice">La comisión de Dirección se gestiona aparte y nunca forma parte del total comercial sin IVA.</p>
  </Panel></div></OrderDisclosure></div>
   <div className="crm-order-summary-aside"><Panel title="Estado operativo"><ol className="crm-record-stages">{stages.map((stage,index)=><li key={stage} className={index===stages.indexOf(o.factory)?'is-current':index<stages.indexOf(o.factory)?'is-done':''} aria-current={index===stages.indexOf(o.factory)?'step':undefined}><span aria-hidden="true">{index<stages.indexOf(o.factory)?<Check size={13}/>:index+1}</span><small>{stage}</small></li>)}</ol></Panel><Panel title="Siguiente paso">
     <div className="crm-office-summary-status"><span className={paid?'is-paid':'is-pending'}>{paid?<CheckCircle2 size={18}/>:<Clock3 size={18}/>}</span>
      <div><strong>{paid?'Primer pago comprobado':'Pendiente de comprobar pago'}</strong>
       <p>{!paid?'La oficina o Dirección debe confirmar el ingreso antes de definir el depósito.'
         :o.factory==='Entregado'?'Entrega completada. Revisar comisión pendiente.'
         :o.factory==='En tránsito'?'Confirmar la entrega con el cliente o transportista.'
         :o.factory==='Preparado'?'Coordinar y confirmar el transportista.'
         :o.factory==='En fabricación'?'Esperar confirmación de fabricación terminada.'
         :'Hablar con el cliente y fijar características y fecha estimada.'}</p></div></div>
     <button type="button" className="crm-office-link" onClick={()=>setTab(workflowTab)}>{nextLabel} <ChevronRight size={16}/></button>
   </Panel>
   {role==='direccion'&&<Panel title="Control económico privado"><div className="money-summary"><span>Importe de operación</span><strong>{money(o.amount)}</strong></div>
    <div className="summary-line"><span>Ingreso inicial comprobado</span><strong>{money(o.advanceReceived)}</strong></div>
    <div className="summary-line"><span>Comisión</span><strong>{o.commission<=0?'Sin comisión acordada':payable?money(balance)+' · pendiente de cobro':'No exigible hasta la entrega'}</strong></div>
   </Panel>}<OrderDisclosure title="Ver actividad reciente"><Panel title="Actividad reciente" extra={<button type="button" className="crm-text-link" onClick={()=>setTab('Actividad')}>Ver todo <ChevronRight size={16}/></button>}><Timeline items={o.activity.slice(0,3)}/></Panel></OrderDisclosure></div>
  </div>
  {role==='direccion'&&<OrderDisclosure title="Ver historial relacionado"><RelatedRecords title="Historial relacionado" rows={[...data.customers.filter(c=>c.id===o.customerId).map(c=>({kind:"Cliente",id:c.id,description:c.name,status:"Comprador",date:c.createdAt,to:"/clientes/"+c.id})),...data.quotes.filter(q=>q.id===o.quoteId).map(q=>({kind:"Presupuesto",id:q.id,description:q.product,status:q.status,date:q.createdAt,to:"/presupuestos/"+q.id})),...data.opportunities.filter(op=>data.quotes.some(q=>q.id===o.quoteId&&q.opportunityId===op.id)).map(op=>({kind:"Oportunidad",id:op.id,description:op.product,status:op.status,date:op.createdAt,to:"/oportunidades/"+op.id}))]}/></OrderDisclosure>}</>}
  {selected==='Formalización'&&<div className="detail-grid">
   <Panel title="Comprobación del primer pago">
    {paid?<div className="crm-payment-success" role="status">
      <CheckCircle2 size={24}/><div><strong>Primer pago verificado</strong>
      <p>Ingreso anotado: <b>{money(o.advanceReceived)}</b> · {o.paymentMode}</p>
      <small>{o.paymentVerifiedAt?'Registrado el '+dateText(o.paymentVerifiedAt.slice(0,10)):'Verificación histórica sin fecha exacta registrada'}{o.paymentVerifiedBy?' · '+o.paymentVerifiedBy:''}</small>
      </div></div>:
     <div className="crm-payment-form">
      <p className="muted">Confirma únicamente un ingreso comprobado. El presupuesto muestra el total sin IVA: verifica el importe real contra la documentación de pago, sin asumir un tipo impositivo.</p>
      <div className="form-grid">
       <Field label="Tipo de pago"><select value={payMode} onChange={e=>{setPayMode(e.target.value as Order['paymentMode']);setPaymentError('')}}>
         <option value="Anticipo verificado">Anticipo verificado</option><option value="Pago completo verificado">Pago completo verificado</option>
       </select></Field>
       <Field label="Importe realmente comprobado (€)"><input type="number" required inputMode="decimal" min=".01" step=".01" value={payment}
        onChange={e=>{setPayment(e.target.value);setPaymentError('')}} placeholder="Introduce el importe confirmado"/></Field>
      </div>
      <label className="crm-payment-assertion"><input type="checkbox" checked={paymentChecked} onChange={e=>setPaymentChecked(e.target.checked)}/>
       He comprobado el ingreso con el medio de pago correspondiente.</label>
      {paymentError&&<p role="alert" className="crm-office-error">{paymentError}</p>}
      <button type="button" className="crm-office-primary" disabled={!canVerify} onClick={confirmPayment}><CheckCircle2 size={16}/>Confirmar primer pago</button>
      <p className="crm-inline-help">Al guardar se desbloquea la configuración de los productos. Este primer pago no podrá volver a registrarse ni modificarse desde aquí.</p>
     </div>}
   </Panel>
   <Panel title="Documentación gestionada por oficina"><div className="info-grid">
     <Info label="Presupuesto" value={o.quoteId||'Sin presupuesto vinculado'}/>
     <Info label="Proforma" value="Oficina del fabricante"/>
     <Info label="Factura" value="Oficina del fabricante"/>
     <Info label="PDF" value="Almacenamiento privado pendiente"/>
   </div><p className="crm-inline-help">Los documentos oficiales son externos al CRM y sus archivos aún no están almacenados aquí.</p>
   </Panel>
  </div>}
  {selected==='Fabricación'&&<div className="detail-grid crm-order-factory-grid">
   <Panel title="Seguimiento de fabricación y entrega">
     <FactoryWorkflow key={o.id} order={o} updateOrder={updateOrder} onPayment={()=>setTab('Formalización')}/>
   </Panel>
   <Panel title="Anotaciones e incidencias de oficina">
     <form className="form-stack" onSubmit={(e:FormEvent)=>{e.preventDefault();if(note.trim()){
       updateOrder(o.id,{notes:note.trim()},'Nueva anotación de oficina: '+note.trim());setNote('');
     }}}>
      <Field label="Comentario de seguimiento"><textarea rows={5} value={note} onChange={e=>setNote(e.target.value)}
        placeholder="Incidencias, detalles acordados o cambios comunicados por fábrica..."/></Field>
      <Button type="submit" disabled={!note.trim()}><Plus size={16}/>Guardar anotación</Button>
     </form>
     <div className="crm-office-lastnotes"><strong>Última anotación</strong><p>{o.notes||'No hay anotaciones.'}</p></div>
     <div className="crm-office-disclaimer">El histórico identifica cambios hechos en la interfaz, pero no constituye auditoría de usuarios autenticados.</div>
   </Panel>
  </div>}
  {selected==='Comisiones'&&role==='direccion'&&<div className="detail-grid">
   <Panel title="Liquidación comercial"><div className="big-balance">{money(balance)}
     <span>{o.commission<=0?'sin comisión acordada':payable?'pendiente de liquidar tras la entrega':'no exigible hasta la entrega'}</span></div>
     <div className="summary-line"><span>Comisión acordada</span><strong>{money(o.commission)}</strong></div>
     <div className="summary-line"><span>Comisión registrada como cobrada</span><strong>{money(o.commissionPaid)}</strong></div>
     <div className="commission-meter"><span style={{width:(o.commission?100*o.commissionPaid/o.commission:0)+'%'}}/></div>
     <Pill tone={o.commission<=0?'neutral':balance<=0?'green':payable?'amber':'neutral'}>{o.commission<=0?'Sin comisión':balance<=0?'Pagada':payable?'Pendiente de cobro':'Esperando entrega'}</Pill>
   </Panel>
   <Panel title="Registrar cobro de comisión">
    {payable?<div className="form-stack"><p className="muted">Registra únicamente comisiones cobradas después de confirmar la entrega.</p>
      <Field label="Importe recibido (€)"><input type="number" min=".01" step=".01" max={balance} value={commission} onChange={e=>setCommission(e.target.value)}/></Field>
      <Button disabled={!(Number(commission)>0&&Number(commission)<=balance)} onClick={()=>{addCommissionPayment(o.id,Number(commission));setCommission('')}}><CreditCard size={16}/>Registrar cobro</Button>
    </div>:<div className="crm-office-gate"><Clock3 size={20}/><p>La comisión se cobrará cuando el pedido figure como entregado. Hasta entonces no se puede anotar un nuevo cobro.</p></div>}
   </Panel>
  </div>}
  {selected==='Actividad'&&<div className="detail-grid">
   <Panel title="Cronología del pedido"><Timeline items={o.activity}/></Panel>
   <Panel title="Seguimiento posventa"><div className="note-area">Después de la entrega se conserva el historial para coordinar el cobro de la comisión y la atención posventa.</div>
     <Link to="/agenda" className="btn btn-outline"><CalendarPlus size={16}/>Abrir agenda</Link></Panel>
  </div>}
 </RecordBody>
 <footer className="crm-order-step-footer" aria-label="Navegación por pasos"><button type="button" className="crm-order-step-back" disabled={stepIndex===0} onClick={()=>setTab(tabs[stepIndex-1])}>← Anterior</button><span>{stepIndex+1} de {tabs.length} · {selected}</span>{stepIndex<tabs.length-1?<button type="button" className="crm-order-step-next" onClick={()=>setTab(tabs[stepIndex+1])}>Siguiente: {tabs[stepIndex+1]} <ChevronRight size={16}/></button>:<button type="button" className="crm-order-step-next" onClick={()=>setTab('Resumen')}>Volver al resumen <ChevronRight size={16}/></button>}</footer>
 </div>;
}

export function Commissions(){
 const {data,addCommissionPayment,updateOrder}=useCrm();
 const navigate=useNavigate();
 const [filter,setFilter]=useState('Pendientes');
 const [search,setSearch]=useState('');
 const [quickModal,setQuickModal]=useState(false);
 const [selectedOrder,setSelectedOrder]=useState('');
 const [quickMode,setQuickMode]=useState<'payment'|'agreed'>('payment');
 const [quickAmount,setQuickAmount]=useState('');
 const [quickError,setQuickError]=useState('');
 const openQuick=()=>{
   const first=data.orders.find(o=>o.factory==='Entregado'&&o.commission>o.commissionPaid);
   setQuickMode(first?'payment':'agreed');setSelectedOrder(first?.id||data.orders[0]?.id||'');
   setQuickAmount('');setQuickError('');setQuickModal(true);
 };
 const quickOrder=data.orders.find(o=>o.id===selectedOrder);
 const quickBalance=quickOrder?Math.max(0,quickOrder.commission-quickOrder.commissionPaid):0;
 const quickValue=Number(quickAmount);
 const quickValid=Boolean(quickOrder&&quickAmount.trim()!==''&&Number.isFinite(quickValue)&&quickValue>=0&&
   (quickMode==='payment'?(quickOrder.factory==='Entregado'&&quickValue>0&&quickValue<=quickBalance):(quickValue>=quickOrder.commissionPaid)));
 const saveQuick=(event:FormEvent)=>{
   event.preventDefault();setQuickError('');
   if(!quickOrder||!quickValid){setQuickError('Comprueba el pedido y el importe indicado.');return;}
   if(quickMode==='payment')addCommissionPayment(quickOrder.id,quickValue);
   else updateOrder(quickOrder.id,{commission:quickValue});
   setQuickModal(false);setQuickAmount('');
 };
 // Mantener exactamente la clasificación y los cálculos existentes del store.
 const matchesStatus=(o:Order,status:string)=>
   status==='Todas'
   ||(status==='Pendientes'&&o.factory==='Entregado'&&o.commissionPaid===0&&o.commission>0)
   ||(status==='Parciales'&&o.factory==='Entregado'&&o.commissionPaid>0&&o.commissionPaid<o.commission)
   ||(status==='Pagadas'&&o.commission>0&&o.commissionPaid>=o.commission)
   ||(status==='Por entregar'&&o.factory!=='Entregado'&&o.commission>o.commissionPaid);
 const tabs=['Pendientes','Parciales','Pagadas','Por entregar','Todas'];
 const term=search.trim().toLocaleLowerCase('es-ES');
 const list=data.orders.filter(o=>matchesStatus(o,filter)
   &&[o.buyerName,o.id,o.product,o.capacity].join(' ').toLocaleLowerCase('es-ES').includes(term));
 const earned=data.orders.reduce((a,o)=>a+o.commission,0);
 const paid=data.orders.reduce((a,o)=>a+o.commissionPaid,0);
 const dueNow=data.orders.filter(o=>o.factory==='Entregado').reduce((a,o)=>a+Math.max(0,o.commission-o.commissionPaid),0);
 const notYetDue=data.orders.filter(o=>o.factory!=='Entregado').reduce((a,o)=>a+Math.max(0,o.commission-o.commissionPaid),0);
 return <div className="page page-opportunities page-commissions op-products-reference-v22 op-reference-related">
  <div className="op-reference-canvas">
   <div className="op-screen-heading">
     <div className="op-heading-copy">
       <h1 id="commissions-title">Mis comisiones</h1>
     </div>
     <div className="op-heading-actions">
       <button type="button" className="op-new-button" onClick={openQuick}><Plus size={17}/>Registrar comisión</button>
       <Link to="/pedidos" className="op-export-button"><Package size={16}/>Ver pedidos</Link>
     </div>
   </div>
   <nav className="op-reference-nav" aria-label="Secciones comerciales relacionadas">
     <Link to="/oportunidades">Oportunidades</Link>
     <Link to="/presupuestos">Presupuestos</Link>
     <Link to="/clientes">Clientes</Link>
     <Link to="/pedidos">Pedidos</Link>
     <span className="op-reference-nav-current" aria-current="page">Mis comisiones</span>
   </nav>
   <section className="commission-banners" aria-label="Resumen de comisiones">
     <article className="commission-banner is-generated">
       <div className="commission-banner-heading"><span>Comisiones acordadas</span><span className="commission-banner-icon"><Wallet size={19}/></span></div>
       <strong className="commission-banner-value">{money(earned)}</strong>
       <span className="commission-banner-caption">Total acordado (incluye pedidos aún no entregados)</span>
     </article>
     <article className="commission-banner is-collected">
       <div className="commission-banner-heading"><span>Comisiones cobradas</span><span className="commission-banner-icon"><CheckCircle2 size={19}/></span></div>
       <strong className="commission-banner-value">{money(paid)}</strong>
       <span className="commission-banner-caption">Importes efectivamente registrados como liquidados</span>
     </article>
     <article className="commission-banner is-outstanding">
       <div className="commission-banner-heading"><span>Pendiente de cobro</span><span className="commission-banner-icon"><Clock3 size={19}/></span></div>
       <strong className="commission-banner-value">{money(dueNow)}</strong>
       <span className="commission-banner-caption">Pedidos entregados · {money(notYetDue)} aún no exigibles</span>
     </article>
   </section>
   <div className="op-reference-toolbar op-related-toolbar">
   <nav className="op-phase-tabs commission-tabs" aria-label="Filtrar por estado de comisión">
     {tabs.map(tab=><button key={tab} type="button" className={'op-phase-tab'+(filter===tab?' is-active':'')}
       aria-pressed={filter===tab} onClick={()=>setFilter(tab)}>
       <span>{tab}</span><strong>{data.orders.filter(o=>matchesStatus(o,tab)).length}</strong>
     </button>)}
   </nav>
   <div className="commission-toolbar">
     <label className="op-search">
       <Search size={18} aria-hidden="true"/>
       <input type="search" value={search} onChange={e=>setSearch(e.target.value)}
         aria-label="Buscar comisión por cliente, pedido o producto"
         placeholder="Buscar cliente, pedido o producto"/>
       {search&&<button type="button" aria-label="Borrar búsqueda" onClick={()=>setSearch('')}><X size={15}/></button>}
     </label>
     <span className="commission-toolbar-meta">{list.length} {list.length===1?'registro':'registros'}</span>
   </div>
   </div>
   <section className="op-table-panel commissions-table-panel" aria-labelledby="commissions-title">
     <div className="op-table-scroll" role="region" tabIndex={0} aria-label="Comisiones con desplazamiento vertical">
       <table className="op-data-table commissions-data-table">
         <thead><tr>
           <th scope="col" className="commission-col-client">Cliente / pedido</th>
           <th scope="col" className="commission-col-agreed">Comisión acordada</th>
           <th scope="col" className="commission-col-paid">Cobrado</th>
           <th scope="col" className="commission-col-due">Pendiente</th>
           <th scope="col" className="commission-col-status">Estado</th>
           <th scope="col" className="commission-col-open" aria-label="Acceso a la ficha"></th>
         </tr></thead>
         <tbody>{list.map(o=>{
           const balance=o.commission-o.commissionPaid;
           const state=o.commission<=0?'Sin comisión':o.commissionPaid>=o.commission?'Pagada':o.factory!=='Entregado'?'No exigible':o.commissionPaid===0?'Pendiente de cobro':'Cobro parcial';
           const tone=state==='Sin comisión'?'':state==='Pendiente de cobro'?'is-due':state==='Pagada'?'is-paid':'is-partial';
           const orderUrl='/pedidos/'+o.id+'?tab=Comisiones';
           const customerUrl='/clientes/'+o.customerId;
           return <tr key={o.id} className="op-clickable-row" onClick={()=>navigate(orderUrl)}>
             <td className="commission-col-client"><div className="op-client-cell">
               <Initials name={o.buyerName}/>
               <div className="op-client-copy">
                 <Link to={customerUrl} className="op-client-name commission-client-link"
                   title={'Ver ficha del cliente: '+o.buyerName} onClick={e=>e.stopPropagation()}>{o.buyerName}</Link>
                 <span className="op-client-sub">{o.id}</span>
               </div>
             </div></td>
             <td className="commission-col-agreed"><span className="commission-amount">{money(o.commission)}</span></td>
             <td className="commission-col-paid"><span className="commission-amount">{money(o.commissionPaid)}</span></td>
             <td className="commission-col-due"><strong className={'commission-amount'+(balance>0?' has-balance':'')}>{money(balance)}</strong></td>
             <td className="commission-col-status"><span className={'commission-state '+tone}>{state}</span></td>
             <td className="commission-col-open"><Link to={orderUrl} className="op-row-open"
               aria-label={'Abrir comisiones del pedido '+o.id} onClick={e=>e.stopPropagation()}><ChevronRight size={17}/></Link></td>
           </tr>;
         })}</tbody>
       </table>
       {!list.length&&<Empty title="Sin registros" body="Prueba otra pestaña o modifica la búsqueda."/>}
     </div>
     <footer className="op-table-footer">
       <span>Mostrando <strong>{list.length}</strong> de <strong>{data.orders.length}</strong> pedidos</span>
       <span className="commission-footer-note">Comisiones anotadas · Confirmar los cobros con sus justificantes</span>
     </footer>
   </section>
  </div>
   {quickModal&&<Modal title="Registrar comisión de un pedido" onClose={()=>setQuickModal(false)}>
     <form className="modal-form commission-quick-form" onSubmit={saveQuick}>
       <Field label="Operación"><select required value={selectedOrder} onChange={e=>{setSelectedOrder(e.target.value);setQuickAmount('');setQuickError('')}}>
         <option value="">Selecciona un pedido</option>
         {data.orders.map(o=><option key={o.id} value={o.id}>{o.id} · {o.buyerName} · {o.product}</option>)}
       </select></Field>
       <div className="commission-quick-modes" role="group" aria-label="Operación de comisión">
         <button type="button" className={quickMode==='payment'?'active':''} aria-pressed={quickMode==='payment'} onClick={()=>{setQuickMode('payment');setQuickAmount('')}}>Registrar cobro</button>
         <button type="button" className={quickMode==='agreed'?'active':''} aria-pressed={quickMode==='agreed'} onClick={()=>{setQuickMode('agreed');setQuickAmount('')}}>Comisión acordada</button>
       </div>
       {quickOrder&&<div className="commission-quick-facts"><div><span>Acordada</span><strong>{money(quickOrder.commission)}</strong></div><div><span>Registrada como cobrada</span><strong>{money(quickOrder.commissionPaid)}</strong></div><div><span>Pendiente</span><strong>{money(quickBalance)}</strong></div></div>}
       <Field label={quickMode==='payment'?'Cobro recibido (€)':'Importe acordado total (€)'}><input type="number" required min={quickMode==='payment'?'0.01':String(quickOrder?.commissionPaid||0)} max={quickMode==='payment'?String(quickBalance):undefined} step="0.01" value={quickAmount} onChange={e=>setQuickAmount(e.target.value)} placeholder="0,00"/></Field>
       <p className="commission-quick-hint">{quickMode==='payment'?(quickOrder&&quickOrder.factory!=='Entregado'?'No se pueden registrar nuevas comisiones cobradas hasta que el pedido esté entregado.':'Registra únicamente importes recibidos tras la entrega, sin superar la comisión acordada.'):'Edita la comisión pactada. No se modifican cobros anteriores; el total no puede ser inferior a lo ya cobrado.'}</p>
       {quickError&&<p className="commission-quick-error" role="alert">{quickError}</p>}
       <div className="modal-actions"><Button variant="outline" onClick={()=>setQuickModal(false)}>Cancelar</Button><Button type="submit" disabled={!quickValid}><Check size={16}/>Guardar</Button></div>
     </form>
   </Modal>}
 </div>;
}
export function FactoryHome(){
 const {data}=useCrm();const active=data.orders.filter(o=>o.factory!=='Entregado');
 return <div className="page page-opportunities crm-workspace page-factory">
   <header className="op-screen-heading">
     <div className="op-heading-copy"><h1>Pedidos asignados</h1><p>Consulta el estado de preparación y entrega de los pedidos.</p></div>
     <div className="op-heading-actions"><Link to="/pedidos" className="op-new-button"><Package size={16}/>Ver pedidos</Link></div>
   </header>
   <div className="kpi-grid three crm-workspace-kpis">
     <div className="kpi"><div className="kpi-top">Por revisar<Package size={20}/></div><div className="kpi-value">{active.filter(o=>o.factory==='Pendiente'||o.factory==='Confirmando detalles').length}</div><div className="kpi-foot">Esperando confirmación</div></div>
     <div className="kpi"><div className="kpi-top">En fabricación<Factory size={20}/></div><div className="kpi-value">{active.filter(o=>o.factory==='En fabricación').length}</div><div className="kpi-foot">Preparación registrada</div></div>
     <div className="kpi"><div className="kpi-top">Preparado / en tránsito<Truck size={20}/></div><div className="kpi-value">{active.filter(o=>o.factory==='Preparado'||o.factory==='En tránsito').length}</div><div className="kpi-foot">Seguimiento de salida y entrega</div></div>
   </div>
   <Panel title="Operaciones a cargo" className="factory-orders-panel" extra={<ActionLink to="/pedidos">Ver listado</ActionLink>}>
     <div className="simple-list">{active.map(o=><Link className="simple-item" to={'/pedidos/'+o.id} key={o.id}>
       <Initials name={o.buyerName}/><div><strong>{o.buyerName}</strong><small>{o.id} · {o.capacity}</small></div>
       <Status value={o.factory}/><ChevronRight size={16}/>
     </Link>)}{!active.length&&<Empty title="Sin pedidos en curso" body="No hay operaciones pendientes de preparación en esta vista."/>}</div>
   </Panel>
   <div className="inline-tip top-gap factory-demo-note"><Shield size={16}/> El control de acceso por usuario aún no está activado. No compartas información privada en este entorno.</div>
 </div>;
}
