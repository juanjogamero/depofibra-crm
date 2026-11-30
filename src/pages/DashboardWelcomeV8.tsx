import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Dashboard V8 · inspirado solo en las tres referencias visuales aportadas por Dirección.
 * El almacenamiento, los permisos y las acciones de negocio permanecen fuera.
 * No se inventan métricas ni se modifican registros.
 */
type Filter = 'accion'|'todas'|'ofertar';
type Hit = { title: string; desc: string; path: string };
const fold = (s: string) => s.toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const isOpen = (o: Opportunity) => !o.deletedAt && !['Aceptada','Perdida'].includes(o.status);
const isLate = (o: Opportunity, date: string) => Boolean(o.nextDate && o.nextDate < date);
const needsAction = (o: Opportunity, date: string) =>
  isLate(o, date) || ['Nueva','Por presupuestar'].includes(o.status);
const priority = (o: Opportunity, date: string) =>
  isLate(o,date) ? 0 : o.status === 'Nueva' ? 1 : o.status === 'Por presupuestar' ? 2 : 3;
const labelDate = (iso: string) => iso ? dateText(iso) : 'Sin fecha';

function SearchField({ query,setQuery,hits,go }: {
  query:string;setQuery:(q:string)=>void;hits:Hit[];go:(path:string)=>void;
}) {
  const [focused,setFocused] = useState(false);
  function submit(e:FormEvent) {e.preventDefault();if(hits[0])go(hits[0].path);}
  return <form role="search" className="df6-search" onSubmit={submit}
    onBlur={e => {if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>
    <Search size={16} aria-hidden="true"/>
    <input type="search" aria-label="Buscar registros del CRM" placeholder="Buscar cliente, referencia…" autoComplete="off"
      value={query} onChange={e=>{setQuery(e.target.value);setFocused(true);}}
      onFocus={()=>setFocused(true)}
      onKeyDown={e=>{if(e.key==='Escape'){setFocused(false);e.currentTarget.blur();}}}/>
    {query&&<button type="button" aria-label="Limpiar búsqueda" onClick={()=>{setQuery('');setFocused(false);}}><X size={14}/></button>}
    {focused && query.trim().length>=2&&<div className="df6-search-hits" aria-label="Coincidencias">
      {hits.length?hits.map(hit=><button type="button" key={hit.path} onClick={()=>{go(hit.path);setFocused(false);}}>
        <strong>{hit.title}</strong><small>{hit.desc}</small></button>)
        :<p>No hay registros que coincidan.</p>}
    </div>}
  </form>;
}

function Status({status,late}:{status:string;late:boolean}) {
  return <span className={'df6-state'+(late?' df6-state--late':'')}>
    <span aria-hidden="true" className="df6-state-dot"/>{late?'Seguimiento vencido':status}
  </span>;
}
function SectionLink({to,children}:{to:string;children:string}){
  return <Link to={to} className="df6-section-link">{children}<ArrowUpRight size={15} aria-hidden="true"/></Link>;
}

export default function DashboardWelcomeV8(){
  const {data}=useCrm();
  const navigate=useNavigate();
  const now=today();
  const [filter,setFilter]=useState<Filter>('accion');
  const [query,setQuery]=useState('');
  const opportunities=useMemo(()=>data.opportunities.filter(o=>!o.deletedAt),[data.opportunities]);
  const live=useMemo(()=>opportunities.filter(isOpen),[opportunities]);
  const pending=useMemo(()=>live.filter(o=>needsAction(o,now)).slice()
    .sort((a,b)=>priority(a,now)-priority(b,now)||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)),[live,now]);
  const quoting=useMemo(()=>live.filter(o=>o.status==='Por presupuestar'),[live]);
  const drafts=useMemo(()=>data.quotes.filter(q=>!q.archivedAt&&q.status==='Borrador')
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),[data.quotes]);
  const sent=data.quotes.filter(q=>!q.archivedAt&&q.status==='Enviado');
  const openOrders=data.orders.filter(o=>o.factory!=='Entregado');
  const tasks=useMemo(()=>data.tasks.filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due)),[data.tasks]);
  const filters=[
    {key:'accion' as const,title:'Por atender',count:pending.length},
    {key:'todas' as const,title:'Todas abiertas',count:live.length},
    {key:'ofertar' as const,title:'Por presupuestar',count:quoting.length}
  ];
  const source=filter==='accion'?pending:filter==='ofertar'?quoting:live;
  const rows=source.slice().sort((a,b)=>priority(a,now)-priority(b,now)||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)).slice(0,5);
  const first=pending[0];
  const hits=useMemo<Hit[]>(()=>{
    const term=fold(query.trim());
    if(term.length<2)return [];
    return [
      ...opportunities.map(o=>({title:o.name,desc:'Oportunidad · '+o.product,path:'/oportunidades/'+o.id})),
      ...data.quotes.filter(q=>!q.archivedAt).map(q=>({title:q.name,desc:'Presupuesto · '+q.status,path:'/presupuestos/'+q.id})),
      ...data.customers.map(c=>({title:c.name,desc:'Cliente · '+c.destination,path:'/clientes/'+c.id})),
      ...data.orders.map(o=>({title:o.buyerName,desc:'Pedido · '+o.factory,path:'/pedidos/'+o.id}))
    ].filter(h=>fold(h.title+' '+h.desc).includes(term)).slice(0,7);
  },[query,opportunities,data.quotes,data.customers,data.orders]);
  const dayLabel = new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
  const go=(path:string)=>{navigate(path);setQuery('');};

  const [selectedDay,setSelectedDay]=useState(now);
  const hours=new Date().getHours();
  const greeting=hours<12?'Buenos días':hours<20?'Buenas tardes':'Buenas noches';
  const weekDays=Array.from({length:7},(_,index)=>{
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+index);
    const iso=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    return {iso,day:new Intl.DateTimeFormat('es-ES',{weekday:'short'}).format(d).replace('.',''),number:d.getDate(),count:tasks.filter(t=>t.due===iso).length};
  });
  const selectedTasks=selectedDay===now?tasks.slice(0,4):tasks.filter(t=>t.due===selectedDay).slice(0,4);
  const completedCount=data.tasks.filter(t=>t.done).length;
  const completionRate=data.tasks.length?Math.round(completedCount/data.tasks.length*100):0;
  const immediate=pending[0];

  return <div className="page df8-page" data-design="inspired-welcome-v8">
    <div className="df8-workspace">
      <header className="df8-header">
        <div className="df8-welcome">
          <span className="df8-label">TU ESPACIO DE TRABAJO <span aria-hidden="true">·</span> DEPOFIBRA CRM</span>
          <h1>{greeting}<span className="df8-hello-dot">.</span></h1>
          <p>Todo lo importante para avanzar con tu jornada comercial, en un solo lugar.</p>
          <time dateTime={now}>{dayLabel}</time>
        </div>
        <div className="df8-header-tools">
          <div className="df8-command"><SearchField query={query} setQuery={setQuery} hits={hits} go={go}/></div>
          <Link to="/oportunidades/nueva" className="df8-new-button"><Plus size={17} aria-hidden="true"/> Nueva solicitud</Link>
        </div>
      </header>

      <section className="df8-overview" aria-label="Resumen comercial con cifras del CRM">
        <Link to="/oportunidades" className="df8-stat df8-stat--apricot">
          <span className="df8-stat-top">Oportunidades abiertas <ArrowUpRight size={16} aria-hidden="true"/></span>
          <strong>{live.length}</strong>
          <span className="df8-stat-foot">Ver solicitudes <ArrowRight size={13} aria-hidden="true"/></span>
        </Link>
        <Link to="/oportunidades" className="df8-stat df8-stat--blue">
          <span className="df8-stat-top">Por presupuestar <ArrowUpRight size={16} aria-hidden="true"/></span>
          <strong>{quoting.length}</strong>
          <span className="df8-stat-foot">Pendientes de oferta <ArrowRight size={13} aria-hidden="true"/></span>
        </Link>
        <Link to="/presupuestos" className="df8-stat df8-stat--lilac">
          <span className="df8-stat-top">Presupuestos en borrador <ArrowUpRight size={16} aria-hidden="true"/></span>
          <strong>{drafts.length}</strong>
          <span className="df8-stat-foot">Continuar ofertas <ArrowRight size={13} aria-hidden="true"/></span>
        </Link>
        <Link to="/pedidos" className="df8-stat df8-stat--mint">
          <span className="df8-stat-top">Pedidos en curso <ArrowUpRight size={16} aria-hidden="true"/></span>
          <strong>{openOrders.length}</strong>
          <span className="df8-stat-foot">Consultar pedidos <ArrowRight size={13} aria-hidden="true"/></span>
        </Link>
      </section>

      <div className="df8-layout">
        <div className="df8-main-column">
          <section className="df8-panel df8-priority-panel" aria-labelledby="df8-focus-title">
            <div className="df8-panel-heading">
              <div><span className="df8-label">ACTIVIDAD COMERCIAL</span><h2 id="df8-focus-title">Gestiones prioritarias</h2>
                <p>Solicitudes que requieren respuesta o seguimiento.</p></div>
              <SectionLink to="/oportunidades">Ver todas</SectionLink>
            </div>
            <div className="df8-filter-bar" role="group" aria-label="Filtrar solicitudes">
              {filters.map(item=><button type="button" key={item.key} className={filter===item.key?'is-active':''}
                aria-pressed={filter===item.key} onClick={()=>setFilter(item.key)}>
                {item.title}<span>{item.count}</span></button>)}
            </div>
            <div className="df8-lead-list">
              {rows.map(o=><Link key={o.id} to={'/oportunidades/'+o.id} className="df8-lead-row" aria-label={'Abrir '+o.name+', '+o.status}>
                <div className="df8-lead-avatar" aria-hidden="true">{o.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()}</div>
                <div className="df8-lead-info"><span className="df8-lead-id">{o.id} · {o.channel}</span>
                  <strong>{o.name}</strong><small>{o.product||'Producto por concretar'}{o.capacity?' · '+o.capacity:''}</small></div>
                <div className="df8-lead-next"><span>{o.nextAction||'Definir siguiente acción'}</span><small>{labelDate(o.nextDate)}</small></div>
                <Status status={o.status} late={isLate(o,now)}/>
                <ChevronRight className="df8-lead-chevron" size={17} aria-hidden="true"/>
              </Link>)}
              {!rows.length&&<div className="df8-empty"><CheckCircle2 size={22} aria-hidden="true"/>
                <strong>No hay solicitudes en esta vista.</strong><p>Consulta otro filtro o crea una nueva oportunidad.</p></div>}
            </div>
            <div className="df8-panel-footer"><span>Mostrando {rows.length} de {source.length}</span><Link to="/oportunidades">Abrir el listado <ArrowRight size={14} aria-hidden="true"/></Link></div>
          </section>

          <div className="df8-bottom-grid">
            <section className="df8-panel df8-quote-panel" aria-labelledby="df8-quotes-title">
              <div className="df8-panel-heading df8-panel-heading--compact"><div><span className="df8-label">POR TERMINAR</span><h2 id="df8-quotes-title">Mis presupuestos</h2></div><SectionLink to="/presupuestos">Ver todos</SectionLink></div>
              <div className="df8-quote-list">
                {drafts.slice(0,3).map(q=><Link key={q.id} to={'/presupuestos/'+q.id} className="df8-quote-row">
                  <div><small>{q.id}</small><strong>{q.name}</strong><span>{q.product||'Producto pendiente'}</span></div>
                  <b>{money(q.amount)}</b><ChevronRight size={15} aria-hidden="true"/>
                </Link>)}
                {!drafts.length&&<p className="df8-empty-inline">Sin borradores pendientes.</p>}
              </div>
            </section>
            <section className="df8-panel df8-access-panel" aria-labelledby="df8-access-title">
              <div className="df8-panel-heading df8-panel-heading--compact"><div><span className="df8-label">ACCESOS ÚTILES</span><h2 id="df8-access-title">¿Por dónde seguimos?</h2></div></div>
              <div className="df8-access-links">
                <Link to="/presupuestos/nuevo"><span className="df8-access-symbol">+</span><span>Crear presupuesto</span><ArrowUpRight size={17} aria-hidden="true"/></Link>
                <Link to="/clientes"><span className="df8-access-symbol">⌕</span><span>Buscar cliente</span><ArrowUpRight size={17} aria-hidden="true"/></Link>
                <Link to="/pedidos"><span className="df8-access-symbol">↗</span><span>Consultar pedidos</span><ArrowUpRight size={17} aria-hidden="true"/></Link>
              </div>
            </section>
          </div>
        </div>

        <aside className="df8-right-column" aria-label="Tu jornada y agenda">
          <section className="df8-today" aria-labelledby="df8-today-title">
            <div className="df8-today-head"><span className="df8-label">PARA EMPEZAR</span><span className="df8-today-count">{pending.length} pendientes</span></div>
            <h2 id="df8-today-title">Un buen día empieza por lo importante.</h2>
            {immediate?<><p>Tu siguiente gestión</p><strong>{immediate.name}</strong>
              <span className="df8-today-action">{immediate.nextAction||'Revisar solicitud'}{immediate.nextDate?' · '+dateText(immediate.nextDate):''}</span>
              <Link to={'/oportunidades/'+immediate.id}>Abrir oportunidad <ArrowUpRight size={16} aria-hidden="true"/></Link></>
              :<><p>Las solicitudes urgentes están al día.</p>
                <Link to="/oportunidades">Ver oportunidades <ArrowUpRight size={16} aria-hidden="true"/></Link></>}
          </section>

          <section className="df8-panel df8-agenda" aria-labelledby="df8-agenda-title">
            <div className="df8-panel-heading df8-panel-heading--compact"><div><span className="df8-label">PLANIFICACIÓN</span><h2 id="df8-agenda-title">Mi agenda</h2></div><SectionLink to="/agenda">Abrir agenda</SectionLink></div>
            <div className="df8-week" role="group" aria-label="Elegir día de la agenda">
              {weekDays.map(d=><button key={d.iso} type="button" aria-pressed={selectedDay===d.iso}
                className={selectedDay===d.iso?'is-selected':''} onClick={()=>setSelectedDay(d.iso)} title={d.count+' tareas pendientes'}>
                <span>{d.day}</span><strong>{d.number}</strong>{d.count>0&&<i aria-hidden="true"/>}
              </button>)}
            </div>
            <div className="df8-agenda-list">
              {selectedTasks.map(t=><Link to={'/agenda?fecha='+t.due} className="df8-agenda-item" key={t.id}>
                <span className={'df8-agenda-date'+(t.due<now?' is-late':'')}>{dateText(t.due)}</span>
                <span className="df8-agenda-title"><strong>{t.title}</strong>{t.context&&<small>{t.context}</small>}</span><ChevronRight size={14} aria-hidden="true"/>
              </Link>)}
              {!selectedTasks.length&&<p className="df8-empty-inline">No hay tareas pendientes para este día.</p>}
            </div>
          </section>

          <section className="df8-panel df8-progress" aria-labelledby="df8-progress-title">
            <div className="df8-panel-heading df8-panel-heading--compact"><div><span className="df8-label">SEGUIMIENTO</span><h2 id="df8-progress-title">Tareas registradas</h2></div></div>
            <div className="df8-progress-summary"><strong>{completionRate}%</strong><span>{completedCount} completadas de {data.tasks.length} tareas</span></div>
            <div className="df8-progress-track" role="progressbar" aria-label="Tareas completadas" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100}><span style={{width:completionRate+'%'}}/></div>
            <Link to="/agenda">Gestionar tareas <ArrowRight size={14} aria-hidden="true"/></Link>
          </section>
        </aside>
      </div>
      <p className="df8-note">Las cifras proceden de registros del CRM. Esta vista de revisión usa datos ficticios y almacenamiento local.</p>
    </div>
  </div>;
}
