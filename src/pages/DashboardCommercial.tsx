import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Plus, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity, type Quote, type Task } from '../domain';

/**
 * Mesa comercial Depofibra.
 * Muestra exclusivamente registros existentes en el estado del CRM.
 * No incorpora métricas estimadas, clientes inventados o acciones ficticias.
 */
type WorkFilter = 'prioridad' | 'abiertas' | 'presupuesto';
type SearchHit = { label: string; detail: string; to: string };
const fold = (s: string) => s.toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const isOpen = (o: Opportunity) => !o.deletedAt && !['Aceptada', 'Perdida'].includes(o.status);
const isOverdue = (o: Opportunity, now: string) => !!(o.nextDate && o.nextDate < now);
const isActionable = (o: Opportunity, now: string) =>
  isOpen(o) && (isOverdue(o, now) || o.status === 'Nueva' || o.status === 'Por presupuestar');
const priorityScore = (o: Opportunity, now: string) =>
  isOverdue(o, now) ? 0 : o.status === 'Nueva' ? 1 : o.status === 'Por presupuestar' ? 2 : 3;
const createdTime = (o: Opportunity) => o.receivedAt || o.createdAt;
const asDate = (iso: string) => dateText(iso || '');
const fullDate = () => new Intl.DateTimeFormat('es-ES', {
  day: 'numeric', month: 'long', year: 'numeric'
}).format(new Date());

function StateLabel({ status, overdue = false }: { status: string; overdue?: boolean }) {
  return <span className={'commercial-state' + (overdue ? ' is-overdue' : '') + (status === 'Nueva' ? ' is-new' : '')}>
    <span className="commercial-state-dot" aria-hidden="true"/>{overdue ? 'Vencida' : status}
  </span>;
}
function EmptyNote({ title, detail }: { title: string; detail: string }) {
  return <div className="commercial-empty"><strong>{title}</strong><p>{detail}</p></div>;
}
function QuoteRow({ item }: { item: Quote }) {
  return <Link className="commercial-quote-row" to={'/presupuestos/' + item.id}>
    <span className="commercial-quote-main"><strong>{item.name}</strong><small>{item.product || item.id}</small></span>
    <span className="commercial-quote-side"><b>{money(item.amount)}</b><small>Sin IVA</small></span>
    <ArrowRight size={15} aria-hidden="true"/>
  </Link>;
}
function TaskRow({ item, now }: { item: Task; now: string }) {
  const expired = item.due < now;
  return <Link className="commercial-task-row" to={'/agenda?fecha=' + item.due}>
    <span className={'commercial-task-date' + (expired ? ' is-overdue' : '')}>{asDate(item.due)}</span>
    <span className="commercial-task-info"><strong>{item.title}</strong><small>{item.context || 'Sin contexto asociado'}</small></span>
    <ArrowRight size={15} aria-hidden="true"/>
  </Link>;
}

export default function DashboardCommercial() {
  const { data } = useCrm();
  const navigate = useNavigate();
  const now = today();
  const [filter, setFilter] = useState<WorkFilter>('prioridad');
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const opportunities = useMemo(() => data.opportunities.filter(o => !o.deletedAt), [data.opportunities]);
  const open = useMemo(() => opportunities.filter(isOpen), [opportunities]);
  const drafts = useMemo(() => data.quotes.filter(q => !q.archivedAt && q.status === 'Borrador')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.quotes]);
  const submitted = useMemo(() => data.quotes.filter(q => !q.archivedAt && q.status === 'Enviado'), [data.quotes]);
  const tasks = useMemo(() => data.tasks.filter(t => !t.done).sort((a, b) => a.due.localeCompare(b.due)), [data.tasks]);

  const actionable = useMemo(() => open.filter(o => isActionable(o, now)), [open, now]);
  const worklist = useMemo(() => open.filter(o =>
    filter === 'prioridad' ? isActionable(o, now) :
    filter === 'presupuesto' ? o.status === 'Por presupuestar' : true
  ).sort((a, b) => priorityScore(a, now) - priorityScore(b, now) ||
    createdTime(b).localeCompare(createdTime(a))).slice(0, 7), [open, filter, now]);

  const searchHits = useMemo<SearchHit[]>(() => {
    const needle = fold(search.trim());
    if (needle.length < 2) return [];
    return [
      ...opportunities.map(o => ({ label: o.name, detail: 'Solicitud · ' + o.product, to: '/oportunidades/' + o.id })),
      ...data.quotes.filter(q => !q.archivedAt).map(q => ({ label: q.name, detail: 'Presupuesto · ' + q.status, to: '/presupuestos/' + q.id })),
      ...data.customers.map(c => ({ label: c.name, detail: 'Cliente · ' + c.destination, to: '/clientes/' + c.id })),
      ...data.orders.map(o => ({ label: o.buyerName, detail: 'Pedido · ' + o.factory, to: '/pedidos/' + o.id }))
    ].filter(hit => fold(hit.label + ' ' + hit.detail).includes(needle)).slice(0, 6);
  }, [opportunities, data.quotes, data.customers, data.orders, search]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    if (searchHits[0]) {
      navigate(searchHits[0].to);
      setSearch('');
      setSearchFocused(false);
    }
  }

  const overdueTasks = tasks.filter(t => t.due < now).length;
  const overdueOpportunities = open.filter(o => isOverdue(o, now)).length;
  const orderCount = data.orders.filter(o => o.factory !== 'Entregado').length;
  const topFilters: { value: WorkFilter; label: string; count: number }[] = [
    { value: 'prioridad', label: 'Requieren atención', count: actionable.length },
    { value: 'abiertas', label: 'Todas abiertas', count: open.length },
    { value: 'presupuesto', label: 'Por presupuestar', count: open.filter(o => o.status === 'Por presupuestar').length }
  ];

  return <div className="page commercial-desk">
    <div className="commercial-desk-topbar">
      <div className="commercial-desk-breadcrumb"><span>Depofibra</span><span className="commercial-slash">/</span><strong>Área comercial</strong></div>
      <span className="commercial-topbar-meta">{fullDate()}</span>
    </div>

    <main className="commercial-desk-body">
      <div className="commercial-pagehead">
        <div>
          <p className="commercial-overline">DIRECCIÓN · VENTAS</p>
          <h1>Mesa comercial</h1>
          <p className="commercial-page-description">Una vista para saber qué atender y qué operación continuar.</p>
        </div>
        <div className="commercial-page-actions">
          <Link to="/presupuestos/nuevo" className="commercial-outline-action">Nuevo presupuesto</Link>
          <Link to="/oportunidades/nueva" className="commercial-primary-action"><Plus size={16}/> Nueva solicitud</Link>
        </div>
      </div>

      <div className="commercial-command-row">
        <form className="commercial-search" role="search" onSubmit={submitSearch}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSearchFocused(false); }}>
          <Search size={17} aria-hidden="true"/>
          <input type="search" aria-label="Buscar registros del CRM"
            placeholder="Buscar cliente, solicitud, presupuesto o pedido"
            autoComplete="off" value={search}
            onFocus={() => setSearchFocused(true)}
            onChange={event => { setSearch(event.target.value); setSearchFocused(true); }}
            onKeyDown={event => { if (event.key === 'Escape') { setSearchFocused(false); event.currentTarget.blur(); } }}/>
          {search && <button type="button" aria-label="Limpiar búsqueda" onClick={() => {setSearch(''); setSearchFocused(false);}}><X size={15}/></button>}
          {searchFocused && search.trim().length >= 2 && <div className="commercial-search-results" aria-label="Resultados de búsqueda">
            {searchHits.length ? searchHits.map(hit => <button type="button" key={hit.to} onClick={() => {
              navigate(hit.to); setSearch(''); setSearchFocused(false);
            }}><strong>{hit.label}</strong><span>{hit.detail}</span></button>) :
              <p>Sin coincidencias en los registros del CRM.</p>}
          </div>}
        </form>
        <span className="commercial-lookup-note">Búsqueda en registros disponibles</span>
      </div>

      <section className="commercial-summary" aria-label="Resumen de cartera">
        <Link to="/oportunidades" className="commercial-summary-item">
          <span>Solicitudes abiertas</span><strong>{open.length.toLocaleString('es-ES')}</strong><small>{overdueOpportunities ? overdueOpportunities + ' con seguimiento vencido' : 'En gestión'}</small>
        </Link>
        <Link to="/presupuestos" className="commercial-summary-item">
          <span>Presupuestos por revisar</span><strong>{drafts.length.toLocaleString('es-ES')}</strong><small>Guardados como borrador</small>
        </Link>
        <Link to="/presupuestos" className="commercial-summary-item">
          <span>Ofertas enviadas</span><strong>{submitted.length.toLocaleString('es-ES')}</strong><small>Registradas en el CRM</small>
        </Link>
        <Link to="/pedidos" className="commercial-summary-item">
          <span>Pedidos pendientes</span><strong>{orderCount.toLocaleString('es-ES')}</strong><small>Sin entrega confirmada</small>
        </Link>
      </section>

      <div className="commercial-main-grid">
        <section className="commercial-primary-section" aria-labelledby="commercial-work-title">
          <div className="commercial-section-head">
            <div>
              <p className="commercial-overline">PRIORIDAD COMERCIAL</p>
              <h2 id="commercial-work-title">Bandeja de trabajo</h2>
              <p>Solicitudes y seguimientos que necesitan una decisión.</p>
            </div>
            <Link className="commercial-section-link" to="/oportunidades">Abrir oportunidades <ArrowRight size={15}/></Link>
          </div>
          <div className="commercial-tabs" role="group" aria-label="Filtro de bandeja">
            {topFilters.map(tab => <button type="button" key={tab.value}
              aria-pressed={filter === tab.value} className={filter === tab.value ? 'is-active' : ''}
              onClick={() => setFilter(tab.value)}>{tab.label}<span>{tab.count}</span></button>)}
          </div>
          <div className="commercial-work-table-scroll">
            <table className="commercial-work-table">
              <thead><tr><th>Cliente / solicitud</th><th>Producto</th><th>Estado</th><th>Próximo paso</th><th><span className="commercial-visually-hidden">Abrir ficha</span></th></tr></thead>
              <tbody>{worklist.map(item => {
                const overdue = isOverdue(item, now);
                return <tr key={item.id}>
                  <td><Link className="commercial-table-name" to={'/oportunidades/' + item.id}>{item.name}</Link>
                    <small>{item.channel} · {item.destination || 'Destino por concretar'}</small></td>
                  <td><span>{item.product || 'Producto pendiente'}</span><small>{item.capacity || 'Capacidad por concretar'}</small></td>
                  <td><StateLabel status={item.status} overdue={overdue}/></td>
                  <td><strong className="commercial-table-next">{item.nextAction || (item.status === 'Nueva' ? 'Revisar consulta' : 'Definir siguiente acción')}</strong>
                    <small className={overdue ? 'commercial-date-overdue' : ''}>{item.nextDate ? asDate(item.nextDate) : 'Sin fecha anotada'}</small></td>
                  <td><Link to={'/oportunidades/' + item.id} className="commercial-open-record" aria-label={'Abrir ' + item.name}>Abrir <ArrowRight size={14}/></Link></td>
                </tr>;
              })}</tbody>
            </table>
            {!worklist.length && <EmptyNote title="No hay solicitudes en este filtro." detail={filter === 'prioridad' ? 'Las solicitudes prioritarias aparecerán aquí cuando necesiten atención.' : 'Puedes consultar el historial desde Oportunidades.'}/>}
          </div>
          <div className="commercial-table-footer">
            <span>{worklist.length} de {filter === 'prioridad' ? actionable.length : filter === 'presupuesto' ? topFilters[2].count : open.length} solicitudes</span>
            <Link to="/oportunidades">Ver listado completo <ArrowRight size={15}/></Link>
          </div>
        </section>

        <aside className="commercial-side-column" aria-label="Trabajo pendiente">
          <section className="commercial-side-section" aria-labelledby="commercial-quotes-title">
            <div className="commercial-side-head">
              <div><h2 id="commercial-quotes-title">Borradores pendientes</h2><p>Presupuestos sin enviar</p></div>
              <Link to="/presupuestos" aria-label="Abrir presupuestos">Ver todos</Link>
            </div>
            <div>{drafts.slice(0, 4).map(q => <QuoteRow key={q.id} item={q}/>)}
              {!drafts.length && <EmptyNote title="Ningún borrador pendiente." detail="Los presupuestos guardados sin enviar aparecerán aquí."/>}
            </div>
          </section>
          <section className="commercial-side-section" aria-labelledby="commercial-tasks-title">
            <div className="commercial-side-head">
              <div><h2 id="commercial-tasks-title">Agenda inmediata</h2><p>{overdueTasks ? overdueTasks + ' tareas vencidas' : 'Seguimientos programados'}</p></div>
              <Link to="/agenda" aria-label="Abrir agenda">Ver agenda</Link>
            </div>
            <div>{tasks.slice(0, 4).map(task => <TaskRow key={task.id} item={task} now={now}/>)}
              {!tasks.length && <EmptyNote title="Sin tareas pendientes." detail="Cuando programes una tarea en Agenda, aparecerá aquí."/>}
            </div>
          </section>
        </aside>
      </div>

      <div className="commercial-footer-line">
        <span>La información procede de los registros del CRM; los importes mostrados son precios de venta sin IVA.</span>
        <Link to="/resultados">Ver análisis comercial <ArrowRight size={15}/></Link>
      </div>
    </main>
  </div>;
}
