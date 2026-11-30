import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight, Plus, Search, X, CalendarDays, ClipboardCheck, FileCheck2, Inbox, Bell, Settings2, CircleCheckBig, BarChart3, ListTodo } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Dashboard V10 · misma composición de la referencia elegida por Dirección, marca Depofibra.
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
  const openOrders=data.orders.filter(o=>o.factory!=='Entregado');
  const tasks=useMemo(()=>data.tasks.filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due)),[data.tasks]);
  const filters=[
    {key:'accion' as const,title:'Por atender',count:pending.length},
    {key:'todas' as const,title:'Todas abiertas',count:live.length},
    {key:'ofertar' as const,title:'Por presupuestar',count:quoting.length}
  ];
  const source=filter==='accion'?pending:filter==='ofertar'?quoting:live;
  const rows=source.slice().sort((a,b)=>priority(a,now)-priority(b,now)||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)).slice(0,3);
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
  const selectedTasks=(selectedDay===now?tasks:tasks.filter(t=>t.due===selectedDay)).slice(0,2);
  const todayTasks=tasks.slice(0,3);
  const inboxItems=(pending.length?pending:live).slice(0,3);
  const completedCount=data.tasks.filter(t=>t.done).length;
  const completionRate=data.tasks.length?Math.round(completedCount/data.tasks.length*100):0;
  const immediate=pending[0]||live[0];

  return <div className="page df8-page df10-page" data-design="reference-layout-v10">
    <div className="df8-workspace df10-workspace">
      <header className="df10-topbar" aria-label="Navegación principal del inicio">
        <nav className="df10-topnav" aria-label="Secciones principales">
          <Link className="df10-topnav-active" to="/">Inicio</Link>
          <Link to="/oportunidades">Oportunidades</Link>
          <Link to="/presupuestos">Presupuestos</Link>
        </nav>
        <div className="df10-command"><SearchField query={query} setQuery={setQuery} hits={hits} go={go}/></div>
        <div className="df10-top-actions">
          <Link to="/agenda" className="df10-icon-button" aria-label="Ir a agenda" title="Agenda"><Bell size={17}/></Link>
          <Link to="/configuracion/perfil" className="df10-icon-button" aria-label="Ir a configuración" title="Configuración"><Settings2 size={17}/></Link>
          <Link to="/oportunidades/nueva" className="df8-new-button df10-new-button">Nueva solicitud <Plus size={16} aria-hidden="true"/></Link>
        </div>
      </header>

      <section className="df10-opening" aria-label="Bienvenida y accesos rápidos">
        <div className="df8-welcome df10-greeting">
          <span className="df10-eyebrow">TU ESPACIO DE TRABAJO</span>
          <h1>{greeting}<span className="df10-comma">,</span><br/>¿qué tenemos hoy?</h1>
          <p>Solicitudes, presupuestos y tareas. Todo listo para empezar.</p>
          <time dateTime={now}>{dayLabel}</time>
        </div>
        <Link to="/oportunidades/nueva" className="df8-stat df10-quick-create" title="Registrar nueva solicitud">
          <span className="df10-quick-plus"><Plus size={24} aria-hidden="true"/></span>
          <strong>Nuevo registro</strong>
        </Link>
        <Link to="/oportunidades" className="df8-stat df10-feature-card" aria-label="Abrir oportunidades">
          <div className="df10-feature-art df10-art-a"><Inbox size={40} strokeWidth={1.6} aria-hidden="true"/></div>
          <strong>Organiza solicitudes</strong><small>Revisa y responde contactos.</small>
        </Link>
        <Link to="/presupuestos" className="df8-stat df10-feature-card" aria-label="Abrir presupuestos">
          <div className="df10-feature-art df10-art-b"><FileCheck2 size={40} strokeWidth={1.6} aria-hidden="true"/></div>
          <strong>Prepara ofertas</strong><small>Continúa tus presupuestos.</small>
        </Link>
        <Link to="/agenda" className="df8-stat df10-feature-card" aria-label="Abrir planificación">
          <div className="df10-feature-art df10-art-c"><CalendarDays size={40} strokeWidth={1.6} aria-hidden="true"/></div>
          <strong>Planifica tu día</strong><small>Tareas y seguimientos.</small>
        </Link>
      </section>

      <div className="df10-middle">
        <section className="df10-panel df10-notifications" aria-labelledby="df10-notifications-title">
          <div className="df10-panel-head">
            <h2 id="df10-notifications-title">Notificaciones</h2>
            <SectionLink to="/oportunidades">Ver todas</SectionLink>
          </div>
          <div className="df10-notification-list">
            {inboxItems.map((o,i)=><Link to={'/oportunidades/'+o.id} key={o.id} className={'df8-lead-row df10-notice'+(i===0?' df10-notice-primary':'')}>
              <span className="df10-notice-icon" aria-hidden="true"><Bell size={15}/></span>
              <span className="df10-notice-copy">
                <strong>{o.name}</strong>
                <small>{o.nextAction||o.product||'Revisar oportunidad'}</small>
                <em>{labelDate(o.nextDate)}</em>
              </span>
              <ChevronRight size={15} aria-hidden="true"/>
            </Link>)}
            {!inboxItems.length&&<p className="df10-empty">No hay solicitudes pendientes.</p>}
          </div>
        </section>

        <section className="df10-panel df10-assignments" aria-labelledby="df10-assignments-title">
          <div className="df10-panel-head">
            <h2 id="df10-assignments-title">Gestiones prioritarias</h2>
            <SectionLink to="/oportunidades">Abrir</SectionLink>
          </div>
          <div className="df10-filter" role="group" aria-label="Filtrar solicitudes">
            {filters.map(item=><button type="button" key={item.key}
              className={filter===item.key?'is-active':''} aria-pressed={filter===item.key}
              onClick={()=>setFilter(item.key)}>{item.title}<span>{item.count}</span></button>)}
          </div>
          <div className="df10-assignment-list">
            {rows.slice(0,2).map(o=><Link className="df10-assignment" to={'/oportunidades/'+o.id} key={o.id}>
              <span className="df10-assignment-top"><strong>{o.name}</strong><Status status={o.status} late={isLate(o,now)}/></span>
              <span className="df10-assignment-product">{o.product||'Producto por concretar'}{o.capacity?' · '+o.capacity:''}</span>
              <span className="df10-assignment-next">{o.nextAction||'Definir siguiente acción'} <ArrowUpRight size={13} aria-hidden="true"/></span>
            </Link>)}
            {!rows.length&&<p className="df10-empty">No hay gestiones en este filtro.</p>}
          </div>
          <Link className="df10-inline-create" to="/oportunidades/nueva"><Plus size={14} aria-hidden="true"/> Añadir una solicitud</Link>
        </section>

        <section className="df10-panel df8-agenda df10-calendar" aria-labelledby="df10-calendar-title">
          <div className="df10-panel-head">
            <h2 id="df10-calendar-title">Mi agenda</h2>
            <SectionLink to="/agenda">Ver agenda</SectionLink>
          </div>
          <div className="df10-calendar-month">{new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric'}).format(new Date())}</div>
          <div className="df8-week df10-week" role="group" aria-label="Elegir día de la agenda">
            {weekDays.map(d=><button key={d.iso} type="button" className={selectedDay===d.iso?'is-selected':''}
              aria-pressed={selectedDay===d.iso} title={d.count+' tareas pendientes'} onClick={()=>setSelectedDay(d.iso)}>
              <span>{d.day}</span><strong>{d.number}</strong>{d.count>0&&<i aria-hidden="true"/>}
            </button>)}
          </div>
          <div className="df10-calendar-divider"/>
          <div className="df10-calendar-events">
            {selectedTasks.map(t=><Link key={t.id} to={'/agenda?fecha='+t.due} className="df10-event">
              <span className="df10-event-date">{dateText(t.due)}</span>
              <span className="df10-event-detail"><strong>{t.title}</strong><small>{t.context||'Seguimiento pendiente'}</small></span>
              <ChevronRight size={14} aria-hidden="true"/>
            </Link>)}
            {!selectedTasks.length&&<p className="df10-empty">No hay tareas en este día.</p>}
          </div>
        </section>
      </div>

      <div className="df10-lower">
        <section className="df10-panel df8-progress df10-tasks-panel" aria-labelledby="df10-tasks-title">
          <div className="df10-panel-head">
            <h2 id="df10-tasks-title">Tareas registradas</h2>
            <SectionLink to="/agenda">Ver tareas</SectionLink>
          </div>
          <div className="df10-tasks-summary"><span>Hoy y próximos seguimientos</span><span>{completedCount} de {data.tasks.length} completadas</span></div>
          <div className="df10-task-list">
            {todayTasks.map(t=><Link to={'/agenda?fecha='+t.due} key={t.id} className="df10-task">
              <span className="df10-task-circle" aria-hidden="true"/>
              <span className="df10-task-title"><strong>{t.title}</strong><small>{t.context||'Tarea de seguimiento'}</small></span>
              <span className="df10-task-due">{dateText(t.due)}</span>
              <ChevronRight size={14} aria-hidden="true"/>
            </Link>)}
            {!todayTasks.length&&<p className="df10-empty">No hay tareas pendientes.</p>}
          </div>
        </section>

        <Link to="/resultados" className="df10-highlight">
          <span className="df10-highlight-art"><BarChart3 size={43} strokeWidth={1.5} aria-hidden="true"/></span>
          <strong>Tu actividad, en orden.</strong>
          <p>Consulta la evolución comercial y los próximos pasos.</p>
          <span className="df10-highlight-cta">Ver resultados <ArrowUpRight size={14} aria-hidden="true"/></span>
        </Link>

        <div className="df8-right-column df10-right-bottom">
          <div className="df10-bottom-stats">
            <Link to="/presupuestos" className="df10-panel df8-quote-panel df10-mini-stat">
              <div className="df10-ring"><strong>{drafts.length}</strong></div>
              <span><strong>Mis presupuestos</strong><small>Borradores por terminar</small></span>
            </Link>
            <Link to="/pedidos" className="df10-panel df10-mini-stat">
              <div className="df10-ring df10-ring-alt"><strong>{openOrders.length}</strong></div>
              <span><strong>Pedidos activos</strong><small>Operaciones en curso</small></span>
            </Link>
          </div>
          <section className="df10-panel df8-today df10-followup" aria-labelledby="df10-followup-title">
            <div className="df10-panel-head">
              <h2 id="df10-followup-title">Próximo seguimiento</h2>
              <SectionLink to="/oportunidades">Ver todos</SectionLink>
            </div>
            {immediate?<div className="df10-followup-body">
              <span className="df10-followup-date">{labelDate(immediate.nextDate)}</span>
              <div><strong>{immediate.name}</strong><small>{immediate.nextAction||'Revisar la solicitud'}</small></div>
              <Link to={'/oportunidades/'+immediate.id}>Abrir <ArrowUpRight size={14} aria-hidden="true"/></Link>
            </div>:<div className="df10-followup-body"><p>Sin seguimientos prioritarios.</p><Link to="/oportunidades">Ver oportunidades</Link></div>}
          </section>
        </div>
      </div>
    </div>
  </div>;
}
