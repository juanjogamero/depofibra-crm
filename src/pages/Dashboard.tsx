import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, FileText, PackageCheck, Search, Target, UsersRound, X, Plus, CalendarDays, Boxes, Truck, BarChart3, ClipboardList, ChevronDown } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, today, type Opportunity } from '../domain';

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
export default function Dashboard({headerActions}: {headerActions?: ReactNode} = {}){
  const {data,role}=useCrm();
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const refresh=window.setInterval(()=>setNow(new Date()),30_000);
    return ()=>window.clearInterval(refresh);
  },[]);
  const greeting=now.getHours()<12?'Buenos días':now.getHours()<20?'Buenas tardes':'Buenas noches';
  const profile=role==='fabrica'?'Oficina de Fábrica':'Dirección';
  const dateLabel=now.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const timeLabel=now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
  const validOpportunities=data.opportunities.filter(o=>!o.deletedAt);
  const newOpportunities=validOpportunities.filter(o=>o.status==='Nueva').length;
  const todayEntries=validOpportunities.filter(o=>(o.receivedAt||o.createdAt).slice(0,10)===today()).length;
  const sentQuotes=data.quotes.filter(q=>q.status==='Enviado').length;
  // Solo vínculos explícitos customerId: no asociar compradores por similitud de nombre.
  const relatedCustomerIds=new Set(data.orders.map(o=>o.customerId).filter((id):id is string=>Boolean(id)));
  const linkedCustomers=data.customers.filter(c=>relatedCustomerIds.has(c.id)).length;
  const customerOrderPercent=data.customers.length?Math.round(100*linkedCustomers/data.customers.length):0;
  const deliveredOrders=data.orders.filter(o=>o.factory==='Entregado').length;
  const deliveredPercent=data.orders.length?Math.round(100*deliveredOrders/data.orders.length):0;
  const pendingTasks=data.tasks.filter(t=>!t.done).slice().sort((a,b)=>a.due.localeCompare(b.due)||a.id.localeCompare(b.id));
  const dueTasks=pendingTasks.filter(t=>t.due<=today()).length;
  return <div className="page page-dashboard dashboard-hr dashboard-focus inventory-dashboard df-dashboard-home-v24">
    <div className="inventory-dashboard-inner">
      <div className="inventory-dashboard-header">
        <div><h1>{greeting}, <span>{profile}</span></h1></div>
        <div className="inventory-header-utilities">
        <div className="inventory-date-time" aria-label="Fecha y hora actuales">
          <time className="inventory-date-label" dateTime={makeKey(now.getFullYear(),now.getMonth(),now.getDate())}>{dateLabel}</time>
          <span className="inventory-date-divider" aria-hidden="true">·</span>
          <time className="inventory-hour-label" dateTime={timeLabel}>{timeLabel}</time>
        </div>
        {headerActions}
        </div>
      </div>
      <section className="df-home-hero" aria-labelledby="df-home-title">
        <div className="df-home-hero-copy">
          <h2 id="df-home-title">Resumen comercial</h2>
          <p>{dueTasks===0?'No hay tareas vencidas ni previstas para hoy.':dueTasks===1?'1 tarea para hoy o atrasada.':`${dueTasks} tareas para hoy o atrasadas.`} <Link to="/agenda" className="df-home-agenda">Ver agenda <ArrowRight size={14}/></Link></p>
          <div className="df-home-hero-actions">
            <Link to="/oportunidades/nueva" className="df-home-create"><Plus size={18}/> Nueva oportunidad</Link>
            <Link to="/presupuestos/nuevo" className="df-home-quote"><FileText size={17}/> Nuevo presupuesto</Link>
          </div>
        </div>
        {/* Foto: Quentin Martinez / Pexels 29749221, licencia Pexels. Archivo local instalado en VPS. */}
        <div className="df-home-hero-media" aria-hidden="true">
          <img src="/dashboard/olivar-andaluz.jpg" alt="" referrerPolicy="no-referrer" decoding="async" onError={e=>{e.currentTarget.hidden=true}}/>
        </div>
      </section>
      <div className="inventory-summary-grid inventory-summary-reference" aria-label="Indicadores del CRM">
        <Link to="/oportunidades" className="inventory-summary-card is-primary">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><Target size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-body">
            <div className="inventory-metric-core">
            <span className="inventory-metric-label">Oportunidades nuevas</span>
            <strong>{newOpportunities.toLocaleString('es-ES')}</strong>
          </div>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{todayEntries} hoy</span>
            <span className="inventory-metric-description">Entradas registradas</span>
          </div>
        </Link>
        <Link to="/resultados/quotes" className="inventory-summary-card">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><FileText size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-body">
            <div className="inventory-metric-core">
            <span className="inventory-metric-label">Presupuestos</span>
            <strong>{data.quotes.length.toLocaleString('es-ES')}</strong>
          </div>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{sentQuotes} enviados</span>
            <span className="inventory-metric-description">Del total registrado</span>
          </div>
        </Link>
        <Link to="/clientes" className="inventory-summary-card has-gauge gauge-lime">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><UsersRound size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-body">
            <div className="inventory-metric-core">
            <span className="inventory-metric-label">Clientes</span>
            <strong>{data.customers.length.toLocaleString('es-ES')}</strong>
          </div>
          <div className="inventory-metric-gauge" role="img"
               aria-label={customerOrderPercent+' por ciento de clientes con pedido vinculado'}>
            <svg viewBox="0 0 150 88" aria-hidden="true" focusable="false">
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#e1eaf2" strokeWidth="12" strokeLinecap="round"/>
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#397fba" strokeWidth="12" strokeLinecap="round"
                pathLength={100} strokeDasharray={customerOrderPercent+' 100'}/>
            </svg>
            <span><strong>{customerOrderPercent}%</strong><small>Con pedido</small></span>
          </div>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{linkedCustomers} vinculados</span>
            <span className="inventory-metric-description">A pedidos del CRM</span>
          </div>
        </Link>
        <Link to="/pedidos" className="inventory-summary-card has-gauge gauge-rose">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><PackageCheck size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-body">
            <div className="inventory-metric-core">
            <span className="inventory-metric-label">Pedidos</span>
            <strong>{data.orders.length.toLocaleString('es-ES')}</strong>
          </div>
          <div className="inventory-metric-gauge" role="img"
               aria-label={deliveredPercent+' por ciento de pedidos entregados'}>
            <svg viewBox="0 0 150 88" aria-hidden="true" focusable="false">
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#e0eaf4" strokeWidth="12" strokeLinecap="round"/>
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#8db5df" strokeWidth="12" strokeLinecap="round"
                pathLength={100} strokeDasharray={deliveredPercent+' 100'}/>
            </svg>
            <span><strong>{deliveredPercent}%</strong><small>Entregados</small></span>
          </div>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{deliveredOrders} entregados</span>
            <span className="inventory-metric-description">Pedidos registrados</span>
          </div>
        </Link>
      </div>
      <div className="inventory-main-grid df-home-work-grid">
        <LatestOpportunities opportunities={validOpportunities}/>
        <section className="df-home-panel df-home-tasks" aria-labelledby="df-home-tasks-title">
          <div className="df-home-panel-head"><h2 id="df-home-tasks-title"><ClipboardList size={19}/> Tareas pendientes</h2><Link to="/agenda">Ver agenda <ArrowRight size={14}/></Link></div>
          <p className="df-home-panel-sub">{pendingTasks.length} pendientes · {dueTasks} para hoy o atrasadas</p>
          <div className="df-home-task-list">
            {pendingTasks.slice(0,5).map(t=><Link className="df-home-task" key={t.id} to={'/agenda?fecha='+encodeURIComponent(t.due)}>
              <span className="df-home-task-dot" aria-hidden="true"/><span className="df-home-task-copy"><strong>{t.title}</strong>{t.context&&<small>{t.context}</small>}</span>
              <span className={'df-home-due'+(t.due<today()?' is-overdue':t.due===today()?' is-today':'')}>{t.due<today()?'Atrasada':t.due===today()?'Hoy':dateText(t.due)}</span>
            </Link>)}
            {!pendingTasks.length&&<p className="df-home-empty">No tienes tareas pendientes.</p>}
          </div>
        </section>
        <section className="df-home-panel df-home-shortcuts" aria-labelledby="df-home-shortcuts-title">
          <div className="df-home-panel-head"><h2 id="df-home-shortcuts-title">Accesos rápidos</h2></div>
          <div className="df-home-shortcut-grid">
            <Link to="/catalogo" className="df-home-shortcut is-blue"><Boxes size={24}/><span>Catálogo</span></Link>
            <Link to="/transporte" className="df-home-shortcut is-teal"><Truck size={24}/><span>Calcular transporte</span></Link>
            <Link to="/resultados" className="df-home-shortcut is-violet"><BarChart3 size={24}/><span>Resultados</span></Link>
            <Link to="/agenda" className="df-home-shortcut is-amber"><CalendarDays size={24}/><span>Agenda</span></Link>
          </div>
        </section>
      </div>
      <details className="df-home-chart-disclosure">
        <summary>Ver evolución de oportunidades <ChevronDown size={16}/></summary>
        <ActivityLine opportunities={validOpportunities}/>
      </details>
      <div className="inventory-dashboard-search"><QuickSearch/></div>
    </div>
  </div>;
}
