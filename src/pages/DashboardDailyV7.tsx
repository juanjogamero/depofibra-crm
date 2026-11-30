import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Dirección comercial V7 · mesa diaria funcional del CRM.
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

export default function DashboardDailyV7(){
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


  const dueTasks=tasks.filter(t=>t.due<=now).slice(0,4);
  const upcomingTasks=(dueTasks.length?dueTasks:tasks.slice(0,4));
  const attentionCount=pending.length+dueTasks.length;
  return <div className="page df7-page" data-design="daily-workspace-v7">
    <div className="df7-workspace">
      <header className="df7-head">
        <div className="df7-heading">
          <span className="df7-context">DEPOFIBRA <span aria-hidden="true">/</span> ESPACIO DE TRABAJO</span>
          <h1>Tu jornada comercial</h1>
          <p>Organiza las próximas gestiones, responde solicitudes y avanza presupuestos.</p>
        </div>
        <div className="df7-head-actions">
          <time dateTime={now}>{dayLabel}</time>
          <Link className="df7-quiet-action" to="/presupuestos/nuevo">Nuevo presupuesto</Link>
          <Link className="df7-primary-action" to="/oportunidades/nueva"><Plus size={16} aria-hidden="true"/>Nueva solicitud</Link>
        </div>
      </header>

      <section className="df7-metrics" aria-label="Indicadores comerciales actuales">
        <div className="df7-metric-intro"><span>VISIÓN GENERAL</span><strong>En este momento</strong></div>
        <Link to="/oportunidades" className="df7-metric"><strong>{live.length}</strong><span>Oportunidades abiertas</span></Link>
        <Link to="/oportunidades" className="df7-metric"><strong>{quoting.length}</strong><span>Por presupuestar</span></Link>
        <Link to="/presupuestos" className="df7-metric"><strong>{drafts.length}</strong><span>Presupuestos en borrador</span></Link>
        <Link to="/pedidos" className="df7-metric"><strong>{openOrders.length}</strong><span>Pedidos en curso</span></Link>
      </section>

      <div className="df7-columns">
        <main className="df7-primary-column">
          <section className="df7-queue" aria-labelledby="df7-queue-title">
            <header className="df7-section-header">
              <div>
                <span className="df7-kicker">TU LISTA DE TRABAJO</span>
                <h2 id="df7-queue-title">Qué necesita atención</h2>
                <p>{attentionCount} {attentionCount===1?'gestión identificada':'gestiones identificadas'} entre solicitudes prioritarias y tareas vencidas o de hoy.</p>
              </div>
              <SectionLink to="/oportunidades">Abrir oportunidades</SectionLink>
            </header>
            <div className="df7-toolbar">
              <div role="group" aria-label="Filtrar gestiones" className="df7-filters">
                {filters.map(item=><button key={item.key} type="button" onClick={()=>setFilter(item.key)}
                  className={filter===item.key?'is-active':''} aria-pressed={filter===item.key}>
                  {item.title}<span>{item.count}</span>
                </button>)}
              </div>
              <SearchField query={query} setQuery={setQuery} hits={hits} go={go}/>
            </div>
            <div className="df7-table-labels" aria-hidden="true">
              <span>CLIENTE / PRODUCTO</span><span>SIGUIENTE ACCIÓN</span><span>ESTADO</span><span>FECHA</span>
            </div>
            <div className="df7-queue-list">
              {rows.map(o=><Link className="df7-queue-row" to={'/oportunidades/'+o.id} key={o.id}
                aria-label={'Abrir '+o.name+', '+o.status}>
                <span className="df7-client">
                  <span className="df7-reference">{o.id} · {o.channel}</span>
                  <strong>{o.name}</strong>
                  <small>{o.product||'Producto pendiente de definir'}{o.capacity?' · '+o.capacity:''}</small>
                </span>
                <span className="df7-next-action">{o.nextAction||'Definir siguiente acción'}</span>
                <Status status={o.status} late={isLate(o,now)}/>
                <span className={'df7-date'+(isLate(o,now)?' is-late':'')}>{labelDate(o.nextDate)}
                  <ChevronRight size={16} aria-hidden="true"/>
                </span>
              </Link>)}
              {!rows.length&&<div className="df7-empty"><CheckCircle2 size={20} aria-hidden="true"/>
                <strong>No hay registros en este filtro.</strong>
                <p>Prueba otra vista o consulta todas las oportunidades.</p>
              </div>}
            </div>
            <footer className="df7-list-footer"><span>{rows.length} de {source.length} solicitudes</span>
              <Link to="/oportunidades">Ver listado completo <ArrowRight size={14} aria-hidden="true"/></Link></footer>
          </section>

          <section className="df7-quote-section" aria-labelledby="df7-quotes-title">
            <header className="df7-section-header">
              <div><span className="df7-kicker">PRESUPUESTOS</span><h2 id="df7-quotes-title">Ofertas por terminar</h2>
                <p>Continúa los borradores que todavía no están enviados.</p></div>
              <SectionLink to="/presupuestos">Ver todos</SectionLink>
            </header>
            <div className="df7-quote-list">
              {drafts.slice(0,4).map(q=><Link key={q.id} to={'/presupuestos/'+q.id} className="df7-quote-row">
                <span><small>{q.id}</small><strong>{q.name}</strong><em>{q.product||'Producto no indicado'}</em></span>
                <b>{money(q.amount)}</b><ChevronRight size={16} aria-hidden="true"/>
              </Link>)}
              {!drafts.length&&<div className="df7-compact-empty">No hay presupuestos en borrador.</div>}
            </div>
          </section>
        </main>

        <aside className="df7-side" aria-label="Organización del día">
          <section className="df7-next-panel">
            <div className="df7-side-heading"><span className="df7-kicker">EN PRIMER LUGAR</span><span className="df7-priority-count">{pending.length} pendientes</span></div>
            <h2>Tu próxima gestión</h2>
            {first?<div className="df7-next-content">
              <strong>{first.name}</strong>
              <p>{first.nextAction||'Revisar la solicitud'}</p>
              <span className={isLate(first,now)?'df7-overdue':''}>{first.nextDate?'Previsto: '+dateText(first.nextDate):'Sin fecha fijada'}</span>
              <Link to={'/oportunidades/'+first.id}>Abrir solicitud <ArrowUpRight size={16} aria-hidden="true"/></Link>
            </div>:<div className="df7-next-content">
              <strong>No hay solicitudes prioritarias pendientes.</strong>
              <p>Puedes revisar el resto de oportunidades o trabajar en presupuestos.</p>
              <Link to="/oportunidades">Ver oportunidades <ArrowUpRight size={16} aria-hidden="true"/></Link>
            </div>}
          </section>

          <section className="df7-tasks" aria-labelledby="df7-tasks-title">
            <header className="df7-side-heading"><div><span className="df7-kicker">ORGANIZACIÓN</span><h2 id="df7-tasks-title">Tareas próximas</h2></div>
              <SectionLink to="/agenda">Agenda</SectionLink></header>
            <div className="df7-tasks-list">
              {upcomingTasks.map(t=><Link key={t.id} to={'/agenda?fecha='+t.due} className="df7-task">
                <span className={'df7-task-time'+(t.due<now?' is-late':'')}>{dateText(t.due)}</span>
                <strong>{t.title}</strong>
                <ChevronRight size={15} aria-hidden="true"/>
              </Link>)}
              {!upcomingTasks.length&&<p className="df7-compact-empty">No hay tareas pendientes.</p>}
            </div>
          </section>
          <section className="df7-shortcuts" aria-labelledby="df7-shortcuts-title">
            <h2 id="df7-shortcuts-title">Accesos directos</h2>
            <Link to="/agenda">Agenda y notas <ArrowUpRight size={15} aria-hidden="true"/></Link>
            <Link to="/clientes">Buscar clientes <ArrowUpRight size={15} aria-hidden="true"/></Link>
            <Link to="/pedidos">Seguir pedidos <ArrowUpRight size={15} aria-hidden="true"/></Link>
          </section>
        </aside>
      </div>
      <p className="df7-footnote">Vista basada en los registros disponibles en el CRM. No implica conexiones nuevas ni garantías sobre importes, entregas o disponibilidad.</p>
    </div>
  </div>;
}
