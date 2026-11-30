import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronRight, Plus, Search, X, CalendarDays, Inbox, FileText } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Dashboard V11 · dirección comercial en una superficie editorial, sin tarjetas decorativas.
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

export default function DashboardCorporateV11(){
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
  const openOrders=data.orders.filter(o=>o.factory!=='Entregado');
  const tasks=useMemo(()=>data.tasks.filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due)),[data.tasks]);
  const filters=[
    {key:'accion' as const,title:'Por atender',count:pending.length},
    {key:'todas' as const,title:'Todas abiertas',count:live.length},
    {key:'ofertar' as const,title:'Por presupuestar',count:quoting.length}
  ];
  const source=filter==='accion'?pending:filter==='ofertar'?quoting:live;
  const rows=source.slice().sort((a,b)=>priority(a,now)-priority(b,now)||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)).slice(0,4);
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
  const hour=new Date().getHours();
  const greeting=hour<12?'Buenos días':hour<20?'Buenas tardes':'Buenas noches';
  const weekDays=Array.from({length:7},(_,i)=>{
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+i);
    const iso=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    return {iso,label:new Intl.DateTimeFormat('es-ES',{weekday:'short'}).format(d).replace('.',''),number:d.getDate(),count:tasks.filter(t=>t.due===iso).length};
  });
  const selectedTasks=(selectedDay===now?tasks:tasks.filter(t=>t.due===selectedDay)).slice(0,2);
  const immediate=pending[0]||live[0];
  const pendingTasks=tasks.slice(0,3);
  const dateLabel=new Intl.DateTimeFormat('es-ES',{weekday:'long',day:'numeric',month:'long'}).format(new Date());

  return <div className="page df8-page df11-page" data-design="corporate-operations-v11">
    <div className="df8-workspace df11-workspace">
      <header className="df11-toolbar">
        <div className="df11-context"><span className="df11-monogram" aria-hidden="true">D</span><strong>DEPOFIBRA</strong><span className="df11-toolbar-rule"/> <span>Dirección comercial</span></div>
        <div className="df11-toolbar-actions">
          <div className="df11-search"><SearchField query={query} setQuery={setQuery} hits={hits} go={go}/></div>
          <Link className="df11-primary df8-new-button" to="/oportunidades/nueva"><Plus size={16} aria-hidden="true"/> Nueva solicitud</Link>
        </div>
      </header>

      <div className="df11-welcome df8-welcome">
        <div className="df11-welcome-copy">
          <div className="df11-eyebrow">INICIO <span>/</span> ACTIVIDAD DEL DÍA</div>
          <h1>{greeting}<span className="df11-period">.</span></h1>
          <p>Este es el estado de tu trabajo comercial.</p>
        </div>
        <time dateTime={now} className="df11-date">{dateLabel}</time>
      </div>

      <nav className="df11-overview" aria-label="Resumen comercial">
        <Link to="/oportunidades" className="df8-stat df11-measure">
          <span>Solicitudes abiertas</span><strong>{live.length}</strong><ArrowUpRight size={17} aria-hidden="true"/>
        </Link>
        <Link to="/oportunidades" className="df8-stat df11-measure">
          <span>Por presupuestar</span><strong>{quoting.length}</strong><ArrowUpRight size={17} aria-hidden="true"/>
        </Link>
        <Link to="/presupuestos" className="df8-stat df11-measure">
          <span>Presupuestos en borrador</span><strong>{drafts.length}</strong><ArrowUpRight size={17} aria-hidden="true"/>
        </Link>
        <Link to="/pedidos" className="df8-stat df11-measure">
          <span>Pedidos en curso</span><strong>{openOrders.length}</strong><ArrowUpRight size={17} aria-hidden="true"/>
        </Link>
      </nav>

      <div className="df11-workbench">
        <section className="df11-ledger" aria-labelledby="df11-ledger-title">
          <div className="df11-ledger-heading">
            <div><span className="df11-caption">PRIORIDADES</span><h2 id="df11-ledger-title">Gestiones prioritarias</h2></div>
            <SectionLink to="/oportunidades">Abrir todas</SectionLink>
          </div>
          <div className="df11-filter-bar" role="group" aria-label="Filtrar solicitudes">
            {filters.map(v=><button type="button" key={v.key} aria-pressed={filter===v.key}
              className={filter===v.key?'is-active':''} onClick={()=>setFilter(v.key)}>{v.title}<span>{v.count}</span></button>)}
          </div>
          <div className="df11-tablehead" aria-hidden="true"><span>CLIENTE Y SOLICITUD</span><span>PRÓXIMA GESTIÓN</span><span>ESTADO</span></div>
          <div className="df11-queue">
            {rows.map(o=><Link className="df8-lead-row df11-entry" key={o.id} to={'/oportunidades/'+o.id} aria-label={'Abrir '+o.name+', '+o.status}>
              <span className="df11-identity"><small>{o.id} <span>·</span> {o.channel}</small><strong>{o.name}</strong><em>{o.product||'Producto por concretar'}{o.capacity?' · '+o.capacity:''}</em></span>
              <span className="df11-next"><strong>{o.nextAction||'Definir siguiente acción'}</strong><small>{labelDate(o.nextDate)}</small></span>
              <span className="df11-status"><Status status={o.status} late={isLate(o,now)}/></span>
              <ChevronRight className="df11-chevron" size={16} aria-hidden="true"/>
            </Link>)}
            {!rows.length&&<p className="df11-empty">No hay gestiones en este filtro. Puedes revisar las demás solicitudes.</p>}
          </div>
          <div className="df11-ledger-foot"><span>Mostrando {rows.length} de {source.length}</span><Link to="/oportunidades">Ir al listado completo <ArrowRight size={14} aria-hidden="true"/></Link></div>
        </section>

        <aside className="df11-aside" aria-label="Agenda y presupuestos">
          <section className="df11-agenda df8-agenda" aria-labelledby="df11-agenda-title">
            <div className="df11-sidehead"><div><span className="df11-caption">PLANIFICACIÓN</span><h2 id="df11-agenda-title">Mi agenda</h2></div><SectionLink to="/agenda">Ver agenda</SectionLink></div>
            <div className="df11-week df8-week" role="group" aria-label="Elegir día de la agenda">
              {weekDays.map(d=><button type="button" key={d.iso} aria-pressed={selectedDay===d.iso} className={selectedDay===d.iso?'is-selected':''}
                title={d.count+' tareas pendientes'} onClick={()=>setSelectedDay(d.iso)}>
                <span>{d.label}</span><strong>{d.number}</strong>{d.count>0&&<i aria-hidden="true"/>}</button>)}
            </div>
            <div className="df11-agenda-list">
              {selectedTasks.map(t=><Link key={t.id} to={'/agenda?fecha='+t.due} className="df11-agenda-entry">
                <span>{dateText(t.due)}</span><strong>{t.title}</strong><ChevronRight size={13} aria-hidden="true"/>
              </Link>)}
              {!selectedTasks.length&&<p className="df11-empty">Sin tareas para este día.</p>}
            </div>
          </section>
          <section className="df11-quotes df8-quote-panel" aria-labelledby="df11-quotes-title">
            <div className="df11-sidehead"><div><span className="df11-caption">OFERTAS</span><h2 id="df11-quotes-title">Mis presupuestos</h2></div><SectionLink to="/presupuestos">Ver todos</SectionLink></div>
            <div className="df11-quote-list">
              {drafts.slice(0,2).map(q=><Link className="df11-quote-entry" key={q.id} to={'/presupuestos/'+q.id}>
                <span><small>{q.id}</small><strong>{q.name}</strong></span><b>{money(q.amount)}</b><ChevronRight size={13} aria-hidden="true"/>
              </Link>)}
              {!drafts.length&&<p className="df11-empty">No hay borradores pendientes.</p>}
            </div>
          </section>
        </aside>
      </div>

      <footer className="df11-bottom">
        <section className="df11-tasks df8-progress" aria-labelledby="df11-tasks-title">
          <div className="df11-bottom-heading"><h2 id="df11-tasks-title">Tareas registradas</h2><SectionLink to="/agenda">Ver tareas</SectionLink></div>
          <div className="df11-task-strip">
            {pendingTasks.map(t=><Link to={'/agenda?fecha='+t.due} key={t.id} className="df11-task-item">
              <small>{dateText(t.due)}</small><strong>{t.title}</strong>
            </Link>)}
            {!pendingTasks.length&&<span className="df11-empty">No hay tareas pendientes.</span>}
          </div>
        </section>
        <div className="df11-nextstep">
          <div className="df11-bottom-heading"><h2>Próximo seguimiento</h2></div>
          {immediate?<Link to={'/oportunidades/'+immediate.id} className="df11-next-link">
            <span><strong>{immediate.name}</strong><small>{immediate.nextAction||'Revisar oportunidad'}</small></span><ArrowUpRight size={18} aria-hidden="true"/>
          </Link>:<Link to="/oportunidades" className="df11-next-link"><span><strong>Sin seguimientos urgentes</strong><small>Revisar oportunidades</small></span><ArrowUpRight size={18} aria-hidden="true"/></Link>}
        </div>
      </footer>
    </div>
  </div>;
}
