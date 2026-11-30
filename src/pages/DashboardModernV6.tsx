import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Dirección comercial V6 · capa visual del CRM.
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

export default function DashboardModernV6(){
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

  return <div className="page df6-page">
    <div className="df6-workspace">
      <header className="df6-page-head">
        <div className="df6-page-head-copy">
          <div className="df6-eyebrow"><span className="df6-brand-line" aria-hidden="true"/> ESPACIO COMERCIAL <span className="df6-eyebrow-separator">/</span> DEPOFIBRA</div>
          <h1>Actividad comercial</h1>
          <p>Tu mesa de trabajo para solicitudes, ofertas y seguimientos.</p>
        </div>
        <div className="df6-header-actions">
          <time dateTime={now}>{dayLabel}</time>
          <Link to="/oportunidades/nueva" className="df6-primary"><Plus size={17}/> Nueva solicitud</Link>
        </div>
      </header>

      <section className="df6-snapshot" aria-label="Situación actual">
        <div className="df6-snapshot-label"><span>Situación actual</span><small>Información del CRM</small></div>
        <Link to="/oportunidades"><strong>{live.length}</strong><span>Oportunidades abiertas</span></Link>
        <Link to="/presupuestos"><strong>{drafts.length}</strong><span>Ofertas en borrador</span></Link>
        <Link to="/presupuestos"><strong>{sent.length}</strong><span>Ofertas enviadas</span></Link>
        <Link to="/pedidos"><strong>{openOrders.length}</strong><span>Pedidos pendientes</span></Link>
      </section>

      <div className="df6-primary-grid">
        <section className="df6-list-sheet" aria-labelledby="df6-list-title">
          <div className="df6-sheet-heading">
            <div><span className="df6-overline">OPERACIONES</span><h2 id="df6-list-title">Bandeja comercial</h2>
              <p>Empieza por las solicitudes que necesitan una respuesta.</p></div>
            <SectionLink to="/oportunidades">Ver todas</SectionLink>
          </div>
          <div className="df6-toolbar">
            <div className="df6-filter-wrap" role="group" aria-label="Filtrar solicitudes">
              {filters.map(item=><button type="button" key={item.key} onClick={()=>setFilter(item.key)}
                className={filter===item.key?'active':''} aria-pressed={filter===item.key}>
                {item.title}<span>{item.count}</span></button>)}
            </div>
            <SearchField query={query} setQuery={setQuery} hits={hits} go={go}/>
          </div>
          <div className="df6-list">
            {rows.map(o=><Link to={'/oportunidades/'+o.id} className={'df6-list-row'+(isLate(o,now)?' is-late':'')} key={o.id}>
              <span className="df6-row-main"><strong>{o.name}</strong>
                <small>{o.product||'Producto por confirmar'}{o.capacity?' · '+o.capacity:''}</small></span>
              <span className="df6-row-followup"><b>{o.nextAction||'Definir siguiente acción'}</b>
                <small>{labelDate(o.nextDate)}</small></span>
              <Status status={o.status} late={isLate(o,now)}/>
              <ChevronRight className="df6-row-chevron" size={18} aria-hidden="true"/>
            </Link>)}
            {!rows.length&&<div className="df6-empty"><CheckCircle2 size={21}/><strong>Sin asuntos en esta vista.</strong>
              <p>Consulta los demás registros desde Oportunidades.</p></div>}
          </div>
          <div className="df6-sheet-footer"><span>Mostrando {rows.length} de {source.length}</span>
            <Link to="/oportunidades">Ir a oportunidades <ArrowRight size={14}/></Link></div>
        </section>

        <aside className="df6-focus-column" aria-label="Próximo trabajo comercial">
          <section className="df6-focus-panel">
            <div className="df6-focus-top"><span>PRIORIDAD DEL DÍA</span><span className="df6-focus-pulse" aria-hidden="true"/></div>
            <div className="df6-focus-figure"><strong>{pending.length}</strong><p>solicitudes que requieren<br/>tu atención</p></div>
            <div className="df6-focus-rule"/>
            {first?<div className="df6-focus-next">
              <span>SIGUIENTE GESTIÓN</span>
              <h2>{first.name}</h2>
              <p>{first.nextAction||'Revisar solicitud'}{first.nextDate?' · '+dateText(first.nextDate):''}</p>
              <Link to={'/oportunidades/'+first.id}>Abrir expediente <ArrowUpRight size={17}/></Link>
            </div>:<div className="df6-focus-next">
              <h2>Seguimiento al día</h2><p>Las próximas consultas aparecerán aquí.</p>
              <Link to="/oportunidades">Abrir oportunidades <ArrowUpRight size={16}/></Link>
            </div>}
          </section>
          <div className="df6-action-strip">
            <span>ACCESO RÁPIDO</span>
            <Link to="/presupuestos/nuevo">Preparar presupuesto <ArrowRight size={15}/></Link>
            <Link to="/agenda">Consultar agenda <ArrowRight size={15}/></Link>
          </div>
        </aside>
      </div>

      <div className="df6-bottom-grid">
        <section className="df6-secondary" aria-labelledby="df6-quotes-title">
          <div className="df6-secondary-head"><div><span className="df6-overline">OFERTAS</span>
            <h2 id="df6-quotes-title">Presupuestos por finalizar</h2></div>
            <SectionLink to="/presupuestos">Ver presupuestos</SectionLink></div>
          {drafts.slice(0,4).map(q=><Link key={q.id} to={'/presupuestos/'+q.id} className="df6-secondary-row">
            <div><strong>{q.name}</strong><small>{q.product}</small></div>
            <b>{money(q.amount)}</b><ChevronRight size={17} aria-hidden="true"/>
          </Link>)}
          {!drafts.length&&<p className="df6-secondary-empty">No hay presupuestos en borrador.</p>}
        </section>
        <section className="df6-secondary" aria-labelledby="df6-tasks-title">
          <div className="df6-secondary-head"><div><span className="df6-overline">SEGUIMIENTO</span>
            <h2 id="df6-tasks-title">Próximas tareas</h2></div>
            <SectionLink to="/agenda">Abrir agenda</SectionLink></div>
          {tasks.slice(0,4).map(task=><Link to={'/agenda?fecha='+task.due} key={task.id}
            className="df6-secondary-row df6-task-row">
            <time dateTime={task.due} className={task.due<now?'is-late':''}>{dateText(task.due)}</time>
            <div><strong>{task.title}</strong><small>{task.context||'Sin contexto asociado'}</small></div>
            <ChevronRight size={17} aria-hidden="true"/>
          </Link>)}
          {!tasks.length&&<p className="df6-secondary-empty">No hay tareas pendientes.</p>}
        </section>
      </div>
      <p className="df6-data-note">Los indicadores reflejan exclusivamente registros del CRM. Los importes de presupuesto no son beneficio neto.</p>
    </div>
  </div>;
}
