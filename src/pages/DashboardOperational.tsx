import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * DEPOFIBRA · Inicio operativo V4.
 * Inspiración: principios de legibilidad de herramientas B2B reales.
 * La vista solo lee el estado del CRM. No cambia el modelo de negocio ni genera datos.
 */
type QueueFilter = 'pendientes' | 'todas' | 'presupuestar';
type Hit = { name: string; description: string; path: string };
const fold = (value: string) => value.toLocaleLowerCase('es-ES')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const active = (o: Opportunity) => !o.deletedAt && !['Aceptada', 'Perdida'].includes(o.status);
const late = (o: Opportunity, date: string) => !!(o.nextDate && o.nextDate < date);
const attention = (o: Opportunity, date: string) =>
  late(o, date) || o.status === 'Nueva' || o.status === 'Por presupuestar';
const rank = (o: Opportunity, date: string) =>
  late(o, date) ? 0 : o.status === 'Nueva' ? 1 : o.status === 'Por presupuestar' ? 2 : 3;
const recentDate = (o: Opportunity) => o.receivedAt || o.createdAt || '';

function QuietStatus({ status, expired }: { status: string; expired: boolean }) {
  return <span className={'ops4-status' + (expired ? ' is-late' : '')}>
    <span className="ops4-status-mark" aria-hidden="true"/>
    {expired ? 'Seguimiento vencido' : status}
  </span>;
}

export default function DashboardOperational() {
  const { data } = useCrm();
  const navigate = useNavigate();
  const date = today();
  const [filter, setFilter] = useState<QueueFilter>('pendientes');
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const opportunities = useMemo(() => data.opportunities.filter(o => !o.deletedAt), [data.opportunities]);
  const live = useMemo(() => opportunities.filter(active), [opportunities]);
  const pending = useMemo(() => live.filter(o => attention(o, date)), [live, date]);
  const needQuote = useMemo(() => live.filter(o => o.status === 'Por presupuestar'), [live]);
  const draftQuotes = useMemo(() => data.quotes.filter(q => !q.archivedAt && q.status === 'Borrador')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.quotes]);
  const tasks = useMemo(() => data.tasks.filter(t => !t.done)
    .sort((a, b) => a.due.localeCompare(b.due)), [data.tasks]);
  const ordersInProgress = data.orders.filter(o => o.factory !== 'Entregado');

  const list = (filter === 'pendientes' ? pending : filter === 'presupuestar' ? needQuote : live)
    .slice().sort((a, b) => rank(a, date) - rank(b, date) ||
      recentDate(b).localeCompare(recentDate(a))).slice(0, 9);
  const listTotal = filter === 'pendientes' ? pending.length : filter === 'presupuestar' ? needQuote.length : live.length;
  const overdueTasks = tasks.filter(t => t.due < date).length;

  const hits = useMemo<Hit[]>(() => {
    const term = fold(query.trim());
    if (term.length < 2) return [];
    return [
      ...opportunities.map(o => ({ name: o.name, description: 'Oportunidad · ' + o.product, path: '/oportunidades/' + o.id })),
      ...data.quotes.filter(q => !q.archivedAt).map(q => ({ name: q.name, description: 'Presupuesto · ' + q.status, path: '/presupuestos/' + q.id })),
      ...data.customers.map(c => ({ name: c.name, description: 'Cliente · ' + c.destination, path: '/clientes/' + c.id })),
      ...data.orders.map(o => ({ name: o.buyerName, description: 'Pedido · ' + o.factory, path: '/pedidos/' + o.id }))
    ].filter(item => fold(item.name + ' ' + item.description).includes(term)).slice(0, 7);
  }, [opportunities, data.quotes, data.customers, data.orders, query]);

  function go(path: string) { navigate(path); setQuery(''); setFocused(false); }
  function submitSearch(event: FormEvent) { event.preventDefault(); if (hits[0]) go(hits[0].path); }

  const tabs: { key: QueueFilter; label: string; amount: number }[] = [
    { key: 'pendientes', label: 'Por atender', amount: pending.length },
    { key: 'todas', label: 'Todas abiertas', amount: live.length },
    { key: 'presupuestar', label: 'Por presupuestar', amount: needQuote.length }
  ];

  return <div className="page ops4-page">
    <div className="ops4-topline">
      <div><span>Depofibra</span><span className="ops4-separator">/</span><strong>Gestión comercial</strong></div>
      <span className="ops4-environment">CRM · Dirección</span>
    </div>

    <div className="ops4-inner">
      <header className="ops4-heading">
        <div>
          <h1>Actividad comercial</h1>
          <p>Consulta de operaciones, ofertas y seguimientos.</p>
        </div>
        <Link className="ops4-primary" to="/oportunidades/nueva"><Plus size={15} aria-hidden="true"/> Nueva solicitud</Link>
      </header>

      <div className="ops4-statline" aria-label="Situación de ventas">
        <Link to="/oportunidades"><strong>{live.length}</strong><span>Oportunidades abiertas</span></Link>
        <Link to="/presupuestos"><strong>{draftQuotes.length}</strong><span>Presupuestos en borrador</span></Link>
        <Link to="/pedidos"><strong>{ordersInProgress.length}</strong><span>Pedidos pendientes</span></Link>
        <Link to="/agenda"><strong>{overdueTasks}</strong><span>Tareas vencidas</span></Link>
      </div>

      <section className="ops4-worklist" aria-labelledby="ops4-work-title">
        <div className="ops4-list-heading">
          <div><h2 id="ops4-work-title">Bandeja comercial</h2>
            <span>Solicitudes ordenadas por necesidad de seguimiento</span></div>
          <Link to="/oportunidades" className="ops4-text-link">Ver oportunidades <ArrowRight size={15} aria-hidden="true"/></Link>
        </div>

        <div className="ops4-toolbar">
          <div className="ops4-filters" role="group" aria-label="Filtrar bandeja comercial">
            {tabs.map(t => <button key={t.key} type="button" className={filter === t.key ? 'is-active' : ''}
              aria-pressed={filter === t.key} onClick={() => setFilter(t.key)}>{t.label}<span>{t.amount}</span></button>)}
          </div>
          <form className="ops4-search" role="search" onSubmit={submitSearch}
            onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}>
            <Search size={16} aria-hidden="true"/>
            <input type="search" aria-label="Buscar registros del CRM" value={query}
              onFocus={() => setFocused(true)}
              onKeyDown={e => { if (e.key === 'Escape') { setFocused(false); e.currentTarget.blur(); } }}
              onChange={e => { setQuery(e.target.value); setFocused(true); }}
              placeholder="Buscar cliente o referencia" autoComplete="off"/>
            {query && <button type="button" aria-label="Borrar búsqueda" onClick={() => { setQuery(''); setFocused(false); }}><X size={14}/></button>}
            {focused && query.trim().length >= 2 && <div className="ops4-search-results" aria-label="Coincidencias">
              {hits.length ? hits.map(hit => <button key={hit.path} type="button" onClick={() => go(hit.path)}>
                <strong>{hit.name}</strong><small>{hit.description}</small>
              </button>) : <p>Sin coincidencias.</p>}
            </div>}
          </form>
        </div>

        <div className="ops4-table-wrap">
          <table className="ops4-table">
            <thead><tr>
              <th>Solicitud</th><th>Producto</th><th>Estado</th><th>Próxima acción</th><th>Fecha</th><th><span className="ops4-sr-only">Abrir ficha</span></th>
            </tr></thead>
            <tbody>{list.map(o => <tr key={o.id}>
              <td><Link className="ops4-row-name" to={'/oportunidades/' + o.id}>{o.name}</Link>
                <small>{o.id} · {o.channel}</small></td>
              <td><span className="ops4-row-product">{o.product || 'Por concretar'}</span>
                <small>{o.capacity || 'Capacidad pendiente'}{o.destination ? ' · ' + o.destination : ''}</small></td>
              <td><QuietStatus status={o.status} expired={late(o, date)}/></td>
              <td><span className="ops4-next-action">{o.nextAction || (o.status === 'Nueva' ? 'Revisar consulta' : 'Definir próximo paso')}</span></td>
              <td><time dateTime={o.nextDate || undefined} className={late(o, date) ? 'ops4-late-date' : ''}>
                {o.nextDate ? dateText(o.nextDate) : 'Sin fecha'}</time></td>
              <td><Link className="ops4-row-open" to={'/oportunidades/' + o.id} aria-label={'Abrir ' + o.name}><ChevronRight size={17}/></Link></td>
            </tr>)}</tbody>
          </table>
          {!list.length && <div className="ops4-empty">No hay solicitudes en este filtro.</div>}
        </div>
        <div className="ops4-list-foot"><span>{list.length} de {listTotal} solicitudes</span>
          <Link to="/oportunidades">Abrir listado completo <ArrowRight size={14}/></Link></div>
      </section>

      <div className="ops4-lower">
        <section aria-labelledby="ops4-quotes-title">
          <div className="ops4-lower-heading"><h2 id="ops4-quotes-title">Presupuestos por finalizar</h2>
            <Link to="/presupuestos">Ver todos <ArrowRight size={15}/></Link></div>
          <div className="ops4-simple-rows">
            {draftQuotes.slice(0, 4).map(q => <Link key={q.id} to={'/presupuestos/' + q.id} className="ops4-simple-row">
              <span><strong>{q.name}</strong><small>{q.product}</small></span>
              <b>{money(q.amount)}</b><ChevronRight size={16} aria-hidden="true"/>
            </Link>)}
            {!draftQuotes.length && <p className="ops4-no-items">No hay presupuestos pendientes de finalizar.</p>}
          </div>
        </section>
        <section aria-labelledby="ops4-tasks-title">
          <div className="ops4-lower-heading"><h2 id="ops4-tasks-title">Próximos seguimientos</h2>
            <Link to="/agenda">Ir a agenda <ArrowRight size={15}/></Link></div>
          <div className="ops4-simple-rows">
            {tasks.slice(0, 4).map(t => <Link key={t.id} to={'/agenda?fecha=' + t.due} className="ops4-simple-row">
              <span className={'ops4-task-date' + (t.due < date ? ' is-late' : '')}>{dateText(t.due)}</span>
              <span><strong>{t.title}</strong><small>{t.context || 'Sin contexto asociado'}</small></span>
              <ChevronRight size={16} aria-hidden="true"/>
            </Link>)}
            {!tasks.length && <p className="ops4-no-items">No hay seguimientos pendientes.</p>}
          </div>
        </section>
      </div>
      <div className="ops4-disclaimer">Cifras calculadas a partir de los registros disponibles. Los importes corresponden a ofertas comerciales, no a beneficio.</div>
    </div>
  </div>;
}
