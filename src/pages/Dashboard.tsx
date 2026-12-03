import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FileText, PackageCheck, Search, Target, UsersRound, X, Plus, CalendarDays, Boxes, Truck, BarChart3, ClipboardList, ChevronDown } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, today, money, type Opportunity, type CrmState } from '../domain';

function makeKey(year:number,month:number,date:number) {
  return year+'-'+String(month+1).padStart(2,'0')+'-'+String(date).padStart(2,'0');
}
function receivedDate(o:Opportunity) {
  const parsed=o.receivedAt?new Date(o.receivedAt):null;
  const valid=parsed&&!Number.isNaN(parsed.getTime());
  const date=valid?parsed:new Date(o.createdAt+'T12:00:00');
  return {
    date:date.toLocaleDateString('es-ES',{day:'numeric',month:'short'}).replace('.',''),
    label:date.toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}),
    hour:valid?date.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}):''
  };
}
type QuickMatch={title:string;detail:string;destination:string;type:string;keywords:string};
const fold=(s:string)=>s.toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function QuickSearch(){
  const {data}=useCrm();
  const navigate=useNavigate();
  const searchRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const focusSearch=()=>{searchRef.current?.focus();};
    window.addEventListener('depofibra:focus-dashboard-search',focusSearch);
    return ()=>window.removeEventListener('depofibra:focus-dashboard-search',focusSearch);
  },[]);
  const [query,setQuery]=useState('');
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(0);
  const matches=useMemo(()=>{
    const term=fold(query.trim());
    if(term.length<2)return [];
    const all:QuickMatch[]=[
      ...data.opportunities.filter(o=>!o.deletedAt).map(o=>({title:o.product,detail:o.name+' · '+o.id+' · '+o.capacity,type:'Oportunidad',destination:'/oportunidades/'+o.id,keywords:[o.product,o.name,o.id,o.capacity,o.channel,o.destination,o.contact].join(' ')})),
      ...data.customers.map(c=>({title:c.name,detail:c.destination+' · '+c.id,type:'Cliente',destination:'/clientes/'+c.id,keywords:[c.name,c.id,c.destination,c.contact].join(' ')})),
      ...data.quotes.map(q=>({title:q.name,detail:q.product+' · '+q.id,type:'Presupuesto',destination:'/presupuestos/'+q.id,keywords:[q.name,q.product,q.id,q.status].join(' ')})),
      ...data.orders.map(o=>({title:o.buyerName,detail:o.product+' · '+o.id,type:'Pedido',destination:'/pedidos/'+o.id,keywords:[o.buyerName,o.id,o.product,o.capacity,o.factory].join(' ')})),
      ...data.tasks.map(t=>({title:t.title,detail:t.context+' · '+dateText(t.due),type:'Tarea',destination:'/agenda?fecha='+t.due,keywords:[t.title,t.context,t.due].join(' ')}))
    ];
    return all.filter(x=>fold(x.keywords).includes(term)).slice(0,7);
  },[query,data]);
  const go=(item:QuickMatch)=>{setOpen(false);setQuery('');setActive(0);navigate(item.destination);};
  return <div className="focus-search" role="search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setOpen(false);}}>
    <div className={'focus-search-field'+(open?' is-open':'')}>
      <Search size={19} aria-hidden="true"/>
      <input ref={searchRef} type="search" aria-label="Buscar en todo el CRM" aria-expanded={open&&query.trim().length>=2} aria-controls="focus-search-results"
        autoComplete="off" value={query} placeholder="Buscar clientes, oportunidades, presupuestos o pedidos..."
        onFocus={()=>setOpen(true)}
        onChange={e=>{setQuery(e.target.value);setActive(0);setOpen(true);}}
        onKeyDown={e=>{
          if(e.key==='Escape'){setOpen(false);e.currentTarget.blur();}
          if(e.key==='ArrowDown'&&matches.length){e.preventDefault();setOpen(true);setActive(i=>(i+1)%matches.length);}
          if(e.key==='ArrowUp'&&matches.length){e.preventDefault();setOpen(true);setActive(i=>(i-1+matches.length)%matches.length);}
          if(e.key==='Enter'&&matches.length){e.preventDefault();go(matches[Math.min(active,matches.length-1)]);}
        }}/>
      {query&&<button type="button" className="focus-search-clear" aria-label="Limpiar búsqueda" onClick={()=>{setQuery('');setActive(0);setOpen(false);}}><X size={15}/></button>}
      <span className="focus-search-hint">Búsqueda rápida</span>
    </div>
    {open&&query.trim().length>=2&&<div className="focus-search-results" id="focus-search-results" aria-label="Resultados de búsqueda">
      <div className="focus-search-results-label">Resultados en registros locales</div>
      {matches.length?matches.map((item,i)=><button type="button" key={item.type+item.destination} className={'focus-search-result'+(i===active?' is-active':'')}
        onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActive(i)} onClick={()=>go(item)}>
        <span className="focus-search-result-kind">{item.type}</span>
        <span className="focus-search-result-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
        <ArrowRight size={15} aria-hidden="true"/>
      </button>):<div className="focus-search-none">No hay coincidencias. Prueba otra palabra, nombre o referencia.</div>}
    </div>}
  </div>;
}

function initials(name:string) {
  const clean=name.replace(/\s*·\s*ejemplo$/i,'').trim().split(/\s+/).filter(Boolean);
  return clean.length>1?(clean[0][0]+clean[clean.length-1][0]).toLocaleUpperCase('es-ES'):(clean[0]||'?').slice(0,2).toLocaleUpperCase('es-ES');
}
function opportunityTone(status:Opportunity['status']):string {
  if(status==='Nueva')return 'new';
  if(status==='Aceptada')return 'won';
  if(status==='Perdida')return 'lost';
  if(status==='Por presupuestar')return 'quote';
  if(status==='Presupuesto enviado')return 'sent';
  return 'progress';
}
type ChartPeriod='weeks'|'days'|'months';
type GraphBin={id:string;label:string;detail:string;count:number};
function ActivityLine({opportunities}:{opportunities:Opportunity[]}) {
  const [period,setPeriod]=useState<ChartPeriod>('weeks');
  const [hover,setHover]=useState<number|null>(null);
  const reference=new Date(today()+'T12:00:00');
  const monday=new Date(reference.getFullYear(),reference.getMonth(),reference.getDate());
  monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const binCount=period==='months'?6:period==='days'?6:8;
  const bins:GraphBin[]=Array.from({length:binCount},(_,i)=>{
    let start:Date;
    let end:Date;
    if(period==='months'){
      start=new Date(reference.getFullYear(),reference.getMonth()-(binCount-1-i),1);
      end=new Date(start.getFullYear(),start.getMonth()+1,1);
    }else if(period==='weeks'){
      start=new Date(monday);
      start.setDate(monday.getDate()-(binCount-1-i)*7);
      end=new Date(start);
      end.setDate(start.getDate()+7);
    }else{
      start=new Date(reference);
      start.setDate(reference.getDate()-((binCount-1-i)*5+4));
      end=new Date(start);
      end.setDate(start.getDate()+5);
    }
    const from=makeKey(start.getFullYear(),start.getMonth(),start.getDate());
    const until=makeKey(end.getFullYear(),end.getMonth(),end.getDate());
    const count=opportunities.filter(o=>{
      const key=(o.receivedAt||o.createdAt).slice(0,10);
      return key>=from&&key<until;
    }).length;
    return {
      id:from,
      label:period==='months'
        ?start.toLocaleDateString('es-ES',{month:'short'}).replace('.','')
        :start.toLocaleDateString('es-ES',{day:'numeric',month:'short'}).replace('.',''),
      detail:period==='months'
        ?start.toLocaleDateString('es-ES',{month:'long',year:'numeric'})
        :start.toLocaleDateString('es-ES',{day:'numeric',month:'long'})+' – '+new Date(end.getTime()-86400000).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}),
      count
    };
  });
  const max=Math.max(1,...bins.map(b=>b.count));
  const coords=bins.map((b,i)=>({
    x:42+i*(717/Math.max(1,bins.length-1)),
    y:192-(b.count/max)*123
  }));
  const graphPath=coords.reduce((path,p,i)=>{
    if(i===0)return 'M '+p.x+' '+p.y;
    const prev=coords[i-1];
    const mx=(prev.x+p.x)/2;
    return path+' C '+mx+' '+prev.y+', '+mx+' '+p.y+', '+p.x+' '+p.y;
  },'');
  const areaPath=graphPath+' L '+coords[coords.length-1].x+' 192 L '+coords[0].x+' 192 Z';
  const sum=bins.reduce((n,b)=>n+b.count,0);
  const selectedPoint=hover===null?null:coords[hover];
  const selectedBin=hover===null?null:bins[hover];
  const moveOnPlot=(clientX:number,left:number,width:number)=>{
    if(width<=0)return;
    const fraction=Math.max(0,Math.min(1,(clientX-left)/width));
    const selectedIndex=Math.round(Math.max(0,Math.min(1,(fraction-42/800)/(717/800)))*(bins.length-1));
    setHover(selectedIndex);
  };
  return <section className="inventory-chart-panel inventory-chart-refined" aria-labelledby="inventory-chart-heading">
    <div className="inventory-panel-heading">
      <div>
        <div className="inventory-title-line"><h2 id="inventory-chart-heading">Evolución de oportunidades</h2></div>
        <p>Solicitudes recibidas por periodo</p>
      </div>
      <div className="inventory-chart-legend" aria-label={sum+' oportunidades recibidas en el periodo'}>
        <span className="inventory-legend-dot"/>
        <span>{sum} registradas</span>
      </div>
    </div>
    <div className="inventory-plot">
      <div className="inventory-chart-stage"
        onMouseMove={event=>{
          const rect=event.currentTarget.getBoundingClientRect();
          moveOnPlot(event.clientX,rect.left,rect.width);
        }}
        onMouseLeave={()=>setHover(null)}>
        <svg viewBox="0 0 800 226" preserveAspectRatio="none" role="img"
          aria-label={'Evolución de oportunidades: '+bins.map(b=>b.detail+', '+b.count).join('; ')}>
          <defs>
            <linearGradient id="inventory-line-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#88b7e5" stopOpacity=".38"/>
              <stop offset="100%" stopColor="#eaf2fb" stopOpacity=".03"/>
            </linearGradient>
          </defs>
          {[70,131,192].map(y=><line key={y} x1="42" x2="759" y1={y} y2={y} stroke="#d6e5f1" strokeDasharray="3 7" vectorEffect="non-scaling-stroke"/>)}
          <path d={areaPath} fill="url(#inventory-line-area)"/>
          <path className="inventory-line-path" d={graphPath} fill="none" stroke="#166eb4" strokeWidth="2.7" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>
          {selectedPoint&&<>
            <line x1={selectedPoint.x} x2={selectedPoint.x} y1="32" y2="192"
              stroke="#5c95c1" strokeDasharray="4 5" strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>
            <circle cx={selectedPoint.x} cy={selectedPoint.y} r="5.6" fill="#01488e" stroke="#fff" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
          </>}
        </svg>
        <div className="inventory-axis-scale" aria-hidden="true">
          <span>{max}</span><span>{Math.round(max/2)}</span><span>0</span>
        </div>
        {selectedPoint&&selectedBin&&<div className={'inventory-floating-tooltip'+(selectedPoint.y<103?' is-below':'')}
          style={{left:'clamp(74px, '+(selectedPoint.x/800*100)+'%, calc(100% - 74px))',top:(selectedPoint.y/226*100)+'%'}}
          aria-hidden="true">
          <strong>{selectedBin.count} {selectedBin.count===1?'oportunidad':'oportunidades'}</strong>
          <small>{selectedBin.detail}</small>
        </div>}
      </div>
      <div className="inventory-graph-targets" style={{gridTemplateColumns:"repeat("+bins.length+", minmax(0,1fr))"}}>
        {bins.map((bin,i)=><button type="button" key={bin.id}
          aria-label={bin.detail+': '+bin.count+(bin.count===1?' oportunidad':' oportunidades')}
          className={hover===i?'is-active':''}
          onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}
          onFocus={()=>setHover(i)} onBlur={()=>setHover(null)}>
          <span>{bin.label}</span>
        </button>)}
      </div>
    </div>
    <div className="inventory-chart-controls">
      <div className="inventory-periods" role="group" aria-label="Periodo de la gráfica">
        <button type="button" className={period==='weeks'?'is-current':''} aria-pressed={period==='weeks'}
          onClick={()=>{setPeriod('weeks');setHover(null);}}>8 semanas</button>
        <button type="button" className={period==='days'?'is-current':''} aria-pressed={period==='days'}
          onClick={()=>{setPeriod('days');setHover(null);}}>30 días</button>
        <button type="button" className={period==='months'?'is-current':''} aria-pressed={period==='months'}
          onClick={()=>{setPeriod('months');setHover(null);}}>6 meses</button>
      </div>
      <Link to="/oportunidades" className="inventory-chart-more">Ver oportunidades <ArrowRight size={14}/></Link>
    </div>
  </section>;
}
type OpportunityFilter='all'|'new'|'quote'|'followup'|'closed';
function LatestOpportunities({opportunities}:{opportunities:Opportunity[]}) {
  const [filter,setFilter]=useState<OpportunityFilter>('all');
  const sorted=[...opportunities].sort((a,b)=>
    (b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)||b.id.localeCompare(a.id)
  );
  const filtered=sorted.filter(o=>
    filter==='all'?true:
    filter==='new'?o.status==='Nueva':
    filter==='quote'?o.status==='Por presupuestar':
    filter==='followup'?o.status==='Seguimiento'||o.status==='Cualificación'||o.status==='Presupuesto enviado':
    o.status==='Aceptada'||o.status==='Perdida'
  );
  const latest=filtered.slice(0,20);
  const rowsRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(rowsRef.current)rowsRef.current.scrollTop=0;},[filter]);
  const filters:{key:OpportunityFilter;label:string}[]=[
    {key:'all',label:'Todas'},{key:'new',label:'Nuevas'},
    {key:'quote',label:'Por presupuestar'},{key:'followup',label:'Seguimiento'},
    {key:'closed',label:'Cerradas'}
  ];
  return <section className={'inventory-latest-panel inventory-latest-refined'+(latest.length<=1?' is-sparse':'')} aria-labelledby="inventory-latest-heading">
    <div className="inventory-panel-heading">
      <div>
        <div className="inventory-title-line"><h2 id="inventory-latest-heading">Últimas oportunidades</h2></div>
        <p>Contactos recientes y situación comercial</p>
      </div>
      <Link className="inventory-view-all" to="/oportunidades">Ver todas <ArrowRight size={15}/></Link>
    </div>
    <div className="inventory-table-filters" role="group" aria-label="Filtrar oportunidades por estado">
      {filters.map(item=><button type="button" key={item.key}
        className={filter===item.key?'is-active':''} aria-pressed={filter===item.key}
        onClick={()=>setFilter(item.key)}>{item.label}</button>)}
    </div>
    <div className="inventory-table-wrap">
      <div className="inventory-list-head"><span>Contacto</span><span>Producto</span><span>Estado</span><span>Entrada</span></div>
      <div className="inventory-list-rows" id="inventory-latest-rows" ref={rowsRef} tabIndex={0} role="region" aria-label="Listado desplazable de últimas oportunidades" aria-live="polite">
        {latest.map(o=>{
          const date=receivedDate(o);
          return <Link key={o.id} to={'/oportunidades/'+o.id} className="inventory-opportunity-row">
            <span className="inventory-contact-cell">
              <span className="inventory-contact-avatar">{initials(o.name)}</span>
              <span className="inventory-contact-name"><strong title={o.name}>{o.name}</strong><small>{o.id}</small></span>
            </span>
            <span className="inventory-product-cell" title={o.product+' · '+o.capacity}><strong>{o.product}</strong>{o.capacity&&<small>{o.capacity}</small>}</span>
            <span className={'inventory-stage inventory-stage-'+opportunityTone(o.status)} title={o.status}>{o.status==='Presupuesto enviado'?'Presupuestada':o.status}</span>
            <span className="inventory-date-cell" title={date.label+(date.hour?', '+date.hour:'')}>{date.date}{date.hour?<small>{date.hour}</small>:null}</span>
          </Link>;
        })}
        {!latest.length&&<div className="inventory-empty">
          {filter==='all'?'Todavía no hay oportunidades registradas.':'No hay oportunidades en este estado.'}
        </div>}
      </div>
    </div>
    <div className="inventory-list-foot">
      <span>{filtered.length} {filtered.length===1?'oportunidad':'oportunidades'} en este filtro</span>
      <Link to="/oportunidades">Abrir listado <ArrowRight size={15}/></Link>
    </div>
  </section>;
}
type DashboardPeriod='all'|'month'|'30days';
const numberText=(n:number)=>n.toLocaleString('es-ES');
const amountText=(n:number)=>money(n);

function CommercialReport({data,opportunities}:{data:CrmState;opportunities:Opportunity[]}) {
 const [period,setPeriod]=useState<DashboardPeriod>('all');
 const [lineView,setLineView]=useState(false);
 const current=today();
 const from=period==='month'?current.slice(0,7)+'-01':period==='30days'?(()=>{
  const d=new Date(current+'T12:00:00');d.setDate(d.getDate()-29);
  return makeKey(d.getFullYear(),d.getMonth(),d.getDate());
 })():'';
 const inPeriod=(date:string)=>period==='all'||(date.slice(0,10)>=from&&date.slice(0,10)<=current);
 const quotes=data.quotes.filter(q=>inPeriod(q.createdAt));
 const orders=data.orders.filter(o=>inPeriod(o.createdAt));
 const received=opportunities.filter(o=>inPeriod(o.receivedAt||o.createdAt));
 const delivered=orders.filter(o=>o.factory==='Entregado').length;
 const bars=[
  {label:'Oportunidades',value:received.length,color:'blue'},
  {label:'Presupuestos',value:quotes.length,color:'light'},
  {label:'Pedidos',value:orders.length,color:'navy'},
  {label:'Entregados',value:delivered,color:'teal'}
 ];
 const max=Math.max(1,...bars.map(b=>b.value));
 const amount=orders.reduce((sum,o)=>sum+(Number.isFinite(o.amount)?o.amount:0),0);
 const phases=[
  {label:'En curso',count:orders.filter(o=>o.factory!=='Pendiente'&&o.factory!=='Entregado').length,color:'#01488e'},
  {label:'Pendientes',count:orders.filter(o=>o.factory==='Pendiente').length,color:'#b7d5f1'},
  {label:'Entregados',count:delivered,color:'#409b88'}
 ];
 let offset=0;
 const arcData=phases.filter(p=>p.count>0).map(p=>{
  const share=100*p.count/Math.max(1,orders.length);
  const gap=phases.filter(p=>p.count>0).length>1?Math.min(2.4,share*.25):0;
  const segment={...p,offset:offset+gap/2,length:Math.max(0,share-gap)};
  offset+=share;return segment;
 });
 return <div className="df-sales-report-row">
  <section className="df-sales-panel df-sales-activity" aria-labelledby="df-activity-title">
   <div className="df-sales-panel-head">
    <div><h2 id="df-activity-title">Actividad comercial</h2><p>{lineView?'Solicitudes por fecha':'Registros por fecha de alta'}</p></div>
    <div className="df-sales-panel-controls">
     {!lineView&&<select aria-label="Periodo de actividad y pedidos" value={period} onChange={e=>setPeriod(e.target.value as DashboardPeriod)}><option value="all">Todo el periodo</option><option value="month">Este mes</option><option value="30days">30 días</option></select>}
     <button type="button" aria-pressed={lineView} className="df-sales-mode" onClick={()=>setLineView(v=>!v)}>{lineView?'Ver barras':'Evolución'}</button>
    </div>
   </div>
   {lineView?<ActivityLine opportunities={opportunities}/>:<div className="df-sales-bar-body">
    <div className="df-sales-bars" role="group" aria-label="Número de registros por categoría">
     {bars.map(b=><div className="df-sales-bar-column" key={b.label}>
      <div className="df-sales-bar-track"><div className={'df-sales-bar-fill is-'+b.color} style={{height:(b.value/max*100)+'%'}}/><span className="df-sales-bar-value" style={{bottom:'min('+String(b.value/max*100)+'%, calc(100% - 25px))'}}>{numberText(b.value)}</span></div>
      <span className="df-sales-bar-label">{b.label}</span>
     </div>)}
    </div>
    <div className="df-sales-activity-total">
     <span>Importe de pedidos</span><strong>{amountText(amount)}</strong><small>Importe registrado · no es beneficio</small>
     <Link to="/resultados">Ver resultados <ArrowUpRight size={14}/></Link>
    </div>
   </div>}
  </section>
  <section className="df-sales-panel df-sales-orders" aria-labelledby="df-orders-title">
   <div className="df-sales-panel-head"><div><h2 id="df-orders-title">Estado de pedidos</h2><p>{period==='all'?'Todos los pedidos':period==='month'?'Altas de este mes':'Altas de los últimos 30 días'}</p></div><Link className="df-sales-panel-link" to="/pedidos">Ver pedidos <ArrowUpRight size={14}/></Link></div>
   <div className="df-sales-ring-body">
    <div className="df-sales-ring" role="img" aria-label={orders.length+' pedidos. '+phases.map(p=>p.label+': '+p.count).join(', ')}>
     <svg viewBox="0 0 180 180" aria-hidden="true">
      <circle cx="90" cy="90" r="67" fill="none" stroke="#edf1f5" strokeWidth="23"/>
      {arcData.map(a=><circle key={a.label} cx="90" cy="90" r="67" fill="none" stroke={a.color} strokeWidth="23" pathLength="100" strokeDasharray={a.length+' '+(100-a.length)} strokeDashoffset={-a.offset} transform="rotate(-90 90 90)"/>)}
     </svg>
     <div><strong>{numberText(orders.length)}</strong><span>Pedidos totales</span></div>
    </div>
    <div className="df-sales-ring-legend">{phases.map(p=><div key={p.label}><strong>{numberText(p.count)}</strong><span><i style={{background:p.color}}/>{p.label}</span></div>)}</div>
   </div>
  </section>
 </div>;
}

function Destinations({data}:{data:CrmState}){
 const customers=new Map(data.customers.map(c=>[c.id,c]));
 const groups=new Map<string,{label:string;count:number}>();
 for(const o of data.orders){
  const destination=o.customerId?customers.get(o.customerId)?.destination.trim():'';
  const label=destination||'Sin destino vinculado';
  const key=fold(label);
  const previous=groups.get(key);
  groups.set(key,{label:previous?.label||label,count:(previous?.count||0)+1});
 }
 const rows=[...groups.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'es'));
 const top=rows.slice(0,4);
 if(rows.length>4)top.push({label:'Otros destinos',count:rows.slice(4).reduce((n,r)=>n+r.count,0)});
 const total=data.orders.reduce((sum,o)=>sum+(Number.isFinite(o.amount)?o.amount:0),0);
 return <section className="df-sales-panel df-sales-destinations" aria-labelledby="df-destinations-title">
  <div className="df-sales-panel-head"><div><h2 id="df-destinations-title">Pedidos por destino</h2><p>Según cliente vinculado · todos los pedidos</p></div><Link className="df-sales-panel-link" to="/clientes">Clientes <ArrowUpRight size={14}/></Link></div>
  <div className="df-sales-destination-total"><strong>{amountText(total)}</strong><span>Importe total de pedidos registrados</span></div>
  <div className="df-sales-destination-list">
   {top.map(r=><div className="df-sales-destination-row" key={r.label}><div><span title={r.label}>{r.label}</span><strong>{r.count}</strong></div><div className="df-sales-destination-track"><span style={{width:(100*r.count/Math.max(1,data.orders.length))+'%'}}/></div></div>)}
   {!top.length&&<p className="df-sales-empty">Aún no hay pedidos registrados.</p>}
  </div>
 </section>;
}
export default function Dashboard({headerActions}: {headerActions?: ReactNode} = {}){
  const {data}=useCrm();
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const refresh=window.setInterval(()=>setNow(new Date()),30_000);
    return ()=>window.clearInterval(refresh);
  },[]);
  const dateLabel=now.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const timeLabel=now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  const validOpportunities=data.opportunities.filter(o=>!o.deletedAt);
  const newOpportunities=validOpportunities.filter(o=>o.status==='Nueva').length;
  const todayEntries=validOpportunities.filter(o=>(o.receivedAt||o.createdAt).slice(0,10)===today()).length;
  const sentQuotes=data.quotes.filter(q=>q.status==='Enviado').length;
  const relatedCustomerIds=new Set(data.orders.map(o=>o.customerId).filter((id):id is string=>Boolean(id)));
  const linkedCustomers=data.customers.filter(c=>relatedCustomerIds.has(c.id)).length;
  const deliveredOrders=data.orders.filter(o=>o.factory==='Entregado').length;
  const deliveredPercent=data.orders.length?Math.round(100*deliveredOrders/data.orders.length):0;
  const orderTotal=data.orders.reduce((sum,o)=>sum+(Number.isFinite(o.amount)?o.amount:0),0);
  const dueTasks=data.tasks.filter(t=>!t.done&&t.due<=today()).length;
  const monthCounts=Array.from({length:6},(_,i)=>{
   const d=new Date(now.getFullYear(),now.getMonth()-5+i,1);
   const month=makeKey(d.getFullYear(),d.getMonth(),1).slice(0,7);
   return data.orders.filter(o=>o.createdAt.slice(0,7)===month).length;
  });
  const peak=Math.max(1,...monthCounts);
  const points=monthCounts.map((n,i)=>[i*48,48-n/peak*40]);
  const spark=points.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
  return <div className="page page-dashboard dashboard-hr dashboard-focus inventory-dashboard df-dashboard-sales-v25">
   <div className="inventory-dashboard-inner">
    <div className="df-sales-topbar">
     <div className="inventory-dashboard-search"><QuickSearch/></div>
     <div className="inventory-header-utilities">
      <div className="inventory-date-time" aria-label="Fecha y hora actuales">
       <time className="inventory-date-label" dateTime={makeKey(now.getFullYear(),now.getMonth(),now.getDate())}>{dateLabel}</time>
       <span className="inventory-date-divider" aria-hidden="true">·</span>
       <time className="inventory-hour-label" dateTime={timeLabel}>{timeLabel}</time>
      </div>
      {headerActions}
     </div>
    </div>
    <div className="inventory-dashboard-header">
     <div><h1>Dashboard</h1><p>Resumen de la actividad comercial de Depofibra.</p></div>
     <div className="df-sales-heading-actions">
      <Link to="/agenda" className="df-sales-agenda"><CalendarDays size={16}/> Agenda{dueTasks>0&&<span>{dueTasks}</span>}</Link>
      <Link to="/presupuestos/nuevo"><FileText size={16}/> Presupuesto</Link>
      <Link to="/oportunidades/nueva" className="df-sales-add"><Plus size={17}/> Oportunidad</Link>
     </div>
    </div>
    <div className="inventory-summary-grid inventory-summary-reference" aria-label="Indicadores del CRM">
     <Link to="/oportunidades" className="inventory-summary-card is-primary">
      <div className="inventory-metric-top"><span className="inventory-metric-label">Oportunidades nuevas</span><span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></div>
      <div className="inventory-metric-body"><div className="inventory-metric-core"><strong>{numberText(newOpportunities)}</strong><span className="inventory-metric-chip">{todayEntries} hoy</span></div></div>
      <div className="inventory-metric-footer"><span className="inventory-metric-description">En estado Nueva</span></div>
     </Link>
     <Link to="/resultados/quotes" className="inventory-summary-card">
      <div className="inventory-metric-top"><span className="inventory-metric-label">Presupuestos</span><span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></div>
      <div className="inventory-metric-body"><div className="inventory-metric-core"><strong>{numberText(data.quotes.length)}</strong><span className="inventory-metric-chip">{sentQuotes} enviados</span></div></div>
      <div className="inventory-metric-footer"><span className="inventory-metric-description">Del total registrado</span></div>
     </Link>
     <Link to="/pedidos" className="inventory-summary-card df-sales-amount">
      <div className="inventory-metric-top"><span className="inventory-metric-label">Ventas confirmadas</span><span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></div>
      <div className="inventory-metric-body"><div className="inventory-metric-core"><strong>{amountText(orderTotal)}</strong></div></div>
      <div className="inventory-metric-footer"><span className="inventory-metric-description">{linkedCustomers} de {data.customers.length} clientes con pedido</span></div>
     </Link>
     <Link to="/pedidos" className="inventory-summary-card df-sales-spark">
      <div className="inventory-metric-top"><span className="inventory-metric-label">Pedidos entregados</span><span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></div>
      <div className="inventory-metric-body"><div className="inventory-metric-core"><strong>{data.orders.length?deliveredPercent+'%':'—'}</strong><span className="inventory-metric-chip">{deliveredOrders} de {data.orders.length}</span></div></div>
      <div className="inventory-metric-footer"><span className="inventory-metric-description">Altas de pedidos · 6 meses</span></div>
      <svg className="df-sales-sparkline" viewBox="0 0 240 52" preserveAspectRatio="none" role="img" aria-label={'Pedidos registrados en los últimos seis meses: '+monthCounts.join(', ')}>
       <defs><linearGradient id="df-sales-spark-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9ccaf1" stopOpacity=".6"/><stop offset="100%" stopColor="#e9f5ed" stopOpacity=".7"/></linearGradient></defs>
       <path d={spark+' L240 52 L0 52 Z'} fill="url(#df-sales-spark-fill)"/><path d={spark} stroke="#166eb4" strokeWidth="1.8" vectorEffect="non-scaling-stroke" fill="none"/>
      </svg>
     </Link>
    </div>
    <CommercialReport data={data} opportunities={validOpportunities}/>
    <div className="inventory-main-grid df-sales-bottom-row">
     <LatestOpportunities opportunities={validOpportunities}/>
     <Destinations data={data}/>
    </div>
   </div>
  </div>;
}
