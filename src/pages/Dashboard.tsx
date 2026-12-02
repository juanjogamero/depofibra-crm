import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BarChart3, FileText, PackageCheck, Search, Target, UsersRound, X } from 'lucide-react';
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
    x:36+i*(728/Math.max(1,bins.length-1)),
    y:190-(b.count/max)*122
  }));
  const graphPath=coords.reduce((path,p,i)=>{
    if(i===0)return 'M '+p.x+' '+p.y;
    const prev=coords[i-1];
    const mx=(prev.x+p.x)/2;
    return path+' C '+mx+' '+prev.y+', '+mx+' '+p.y+', '+p.x+' '+p.y;
  },'');
  const areaPath=graphPath+' L '+coords[coords.length-1].x+' 190 L '+coords[0].x+' 190 Z';
  const selected=hover!==null?hover:bins.length-1;
  const selectedPoint=coords[selected], selectedBin=bins[selected];
  const sum=bins.reduce((n,b)=>n+b.count,0);
  return <section className="inventory-chart-panel" aria-labelledby="inventory-chart-heading">
    <div className="inventory-panel-heading">
      <div>
        <div className="inventory-title-line"><BarChart3 size={18}/><h2 id="inventory-chart-heading">Evolución de oportunidades</h2></div>
        <p>Solicitudes recibidas en el CRM</p>
      </div>
      <div className="inventory-periods" role="group" aria-label="Periodo de la gráfica">
        <button type="button" className={period==='weeks'?'is-current':''} aria-pressed={period==='weeks'}
          onClick={()=>{setPeriod('weeks');setHover(null);}}>8 semanas</button>
        <button type="button" className={period==='days'?'is-current':''} aria-pressed={period==='days'}
          onClick={()=>{setPeriod('days');setHover(null);}}>30 días</button>
        <button type="button" className={period==='months'?'is-current':''} aria-pressed={period==='months'}
          onClick={()=>{setPeriod('months');setHover(null);}}>6 meses</button>
      </div>
    </div>
    <div className="inventory-chart-summary"><strong>{sum}</strong><span>entradas en el periodo</span></div>
    <div className="inventory-line-figure">
      <svg viewBox="0 0 800 238" preserveAspectRatio="none" role="img"
        aria-label={'Evolución de oportunidades: '+bins.map(b=>b.detail+', '+b.count).join('; ')}>
        <defs>
          <linearGradient id="inventory-line-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#b6cb9f" stopOpacity=".36"/>
            <stop offset="100%" stopColor="#c5d5b5" stopOpacity=".025"/>
          </linearGradient>
        </defs>
        {[68,129,190].map((y,i)=><g key={y}>
          <line x1="36" x2="764" y1={y} y2={y} stroke="#dde5e2" strokeDasharray="3 7"/>
          <text x="7" y={y+4} fill="#81908b" fontSize="12">{i===0?max:i===1?Math.round(max/2):0}</text>
        </g>)}
        <path d={areaPath} fill="url(#inventory-line-area)"/>
        <path d={graphPath} fill="none" stroke="#90a97b" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>
        {coords.map((p,i)=><circle key={bins[i].id} cx={p.x} cy={p.y} r={i===selected?5.5:3.2}
          fill={i===selected?'#335e35':'#91ae82'} stroke="#fff" strokeWidth="2"
          vectorEffect="non-scaling-stroke"/>)}
        <line x1={selectedPoint.x} x2={selectedPoint.x} y1={selectedPoint.y} y2="190" stroke="#96b28c" strokeDasharray="4 5"/>
        <g transform={'translate('+Math.max(68,Math.min(700,selectedPoint.x))+','+Math.max(14,selectedPoint.y-30)+')'}>
          <rect x="-45" y="-25" width="90" height="27" rx="8" fill="#243a32"/>
          <text x="0" y="-7" fill="#fff" fontSize="12" fontWeight="600" textAnchor="middle">{selectedBin.count} {selectedBin.count===1?'entrada':'entradas'}</text>
        </g>
      </svg>
      <div className="inventory-graph-targets" style={{gridTemplateColumns:"repeat("+bins.length+", minmax(0,1fr))"}}>
        {bins.map((b,i)=><button type="button" key={b.id}
          aria-label={b.detail+': '+b.count+(b.count===1?' oportunidad':' oportunidades')}
          className={i===selected?'is-active':''}
          onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(null)}
          onFocus={()=>setHover(i)} onBlur={()=>setHover(null)}>
          <span>{b.label}</span>
        </button>)}
      </div>
    </div>
    <div className="inventory-chart-foot">
      <span>{selectedBin.detail} · {selectedBin.count} {selectedBin.count===1?'solicitud':'solicitudes'}</span>
      <Link to="/oportunidades">Ver todas <ArrowRight size={15}/></Link>
    </div>
  </section>;
}
function LatestOpportunities({opportunities}:{opportunities:Opportunity[]}) {
  const latest=[...opportunities].sort((a,b)=>
    (b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)||b.id.localeCompare(a.id)
  ).slice(0,7);
  return <section className="inventory-latest-panel" aria-labelledby="inventory-latest-heading">
    <div className="inventory-panel-heading">
      <div>
        <div className="inventory-title-line"><Target size={18}/><h2 id="inventory-latest-heading">Últimas oportunidades</h2></div>
        <p>Entradas más recientes, ordenadas por fecha</p>
      </div>
      <Link className="inventory-view-all" to="/oportunidades">Ver todas <ArrowRight size={15}/></Link>
    </div>
    <div className="inventory-table-wrap">
      <div className="inventory-list-head"><span>Contacto</span><span>Producto</span><span>Estado</span><span>Entrada</span></div>
      <div className="inventory-list-rows">
        {latest.map(o=>{
          const date=receivedDate(o);
          return <Link key={o.id} to={'/oportunidades/'+o.id} className="inventory-opportunity-row">
            <span className="inventory-contact-cell">
              <span className="inventory-contact-avatar">{initials(o.name)}</span>
              <span className="inventory-contact-name"><strong title={o.name}>{o.name}</strong><small>{o.id}</small></span>
            </span>
            <span className="inventory-product-cell" title={o.product+' · '+o.capacity}>{o.product}{o.capacity?' · '+o.capacity:''}</span>
            <span className={'inventory-stage inventory-stage-'+opportunityTone(o.status)}>{o.status}</span>
            <span className="inventory-date-cell" title={date.label+(date.hour?', '+date.hour:'')}>{date.date}{date.hour?<small>{date.hour}</small>:null}</span>
          </Link>;
        })}
        {!latest.length&&<div className="inventory-empty">Todavía no hay oportunidades registradas.</div>}
      </div>
    </div>
    <div className="inventory-list-foot"><span>Hasta {latest.length} registros recientes</span><Link to="/oportunidades">Abrir oportunidades <ArrowRight size={15}/></Link></div>
  </section>;
}
export default function Dashboard(){
  const {data,role}=useCrm();
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const refresh=window.setInterval(()=>setNow(new Date()),30_000);
    return ()=>window.clearInterval(refresh);
  },[]);
  const greeting=now.getHours()<12?'Buenos días':now.getHours()<20?'Buenas tardes':'Buenas noches';
  const profile=role==='fabrica'?'Oficina de Fábrica':'Dirección';
  const dateLabel=now.toLocaleDateString('es-ES',{weekday:'short',day:'numeric',month:'long',year:'numeric'}).replace('.','');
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
  return <div className="page page-dashboard dashboard-hr dashboard-focus inventory-dashboard">
    <div className="inventory-dashboard-inner">
      <div className="inventory-dashboard-header">
        <div><h1>{greeting}, <span>{profile}</span></h1><p>Tu actividad comercial, de un vistazo.</p></div>
        <div className="inventory-date-time">
          <time dateTime={makeKey(now.getFullYear(),now.getMonth(),now.getDate())}>{dateLabel}</time>
          <time dateTime={timeLabel}>{timeLabel}</time>
        </div>
      </div>
      <div className="inventory-summary-grid inventory-summary-reference" aria-label="Indicadores del CRM">
        <Link to="/oportunidades" className="inventory-summary-card is-primary">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><Target size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-core">
            <span className="inventory-metric-label">Oportunidades nuevas</span>
            <strong>{newOpportunities.toLocaleString('es-ES')}</strong>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{todayEntries} hoy</span>
            <span className="inventory-metric-description">Entradas registradas</span>
          </div>
        </Link>
        <Link to="/presupuestos" className="inventory-summary-card">
          <div className="inventory-metric-top">
            <span className="inventory-metric-icon"><FileText size={19} strokeWidth={2}/></span>
            <span className="inventory-metric-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span>
          </div>
          <div className="inventory-metric-core">
            <span className="inventory-metric-label">Presupuestos</span>
            <strong>{data.quotes.length.toLocaleString('es-ES')}</strong>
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
          <div className="inventory-metric-core">
            <span className="inventory-metric-label">Clientes</span>
            <strong>{data.customers.length.toLocaleString('es-ES')}</strong>
          </div>
          <div className="inventory-metric-gauge" role="img"
               aria-label={customerOrderPercent+' por ciento de clientes con pedido vinculado'}>
            <svg viewBox="0 0 150 88" aria-hidden="true" focusable="false">
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#eef1eb" strokeWidth="12" strokeLinecap="round"/>
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#c7ed43" strokeWidth="12" strokeLinecap="round"
                pathLength={100} strokeDasharray={customerOrderPercent+' 100'}/>
            </svg>
            <span><strong>{customerOrderPercent}%</strong><small>Con pedido</small></span>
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
          <div className="inventory-metric-core">
            <span className="inventory-metric-label">Pedidos</span>
            <strong>{data.orders.length.toLocaleString('es-ES')}</strong>
          </div>
          <div className="inventory-metric-gauge" role="img"
               aria-label={deliveredPercent+' por ciento de pedidos entregados'}>
            <svg viewBox="0 0 150 88" aria-hidden="true" focusable="false">
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#f3edf0" strokeWidth="12" strokeLinecap="round"/>
              <path d="M 13 74 A 62 62 0 0 1 137 74" fill="none" stroke="#e98aa5" strokeWidth="12" strokeLinecap="round"
                pathLength={100} strokeDasharray={deliveredPercent+' 100'}/>
            </svg>
            <span><strong>{deliveredPercent}%</strong><small>Entregados</small></span>
          </div>
          <div className="inventory-metric-footer">
            <span className="inventory-metric-chip">{deliveredOrders} entregados</span>
            <span className="inventory-metric-description">Pedidos registrados</span>
          </div>
        </Link>
      </div>
      <div className="inventory-main-grid">
        <ActivityLine opportunities={validOpportunities}/>
        <LatestOpportunities opportunities={validOpportunities}/>
      </div>
      <div className="inventory-dashboard-search"><QuickSearch/></div>
    </div>
  </div>;
}
