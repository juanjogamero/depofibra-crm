import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * Depofibra CRM · Centro comercial v3.
 * Vista ejecutiva operativa. Solo lee datos del CrmProvider.
 * Mantiene inalterados los circuitos de oportunidad, oferta, cliente y pedido.
 */
type WorkMode = 'atencion' | 'todas' | 'presupuestar';
type SearchHit = { title: string; type: string; path: string };
const normalize = (value: string) => value.toLocaleLowerCase('es-ES')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const isActive = (o: Opportunity) => !o.deletedAt && !['Aceptada', 'Perdida'].includes(o.status);
const isLate = (o: Opportunity, date: string) => Boolean(o.nextDate && o.nextDate < date);
const needsAction = (o: Opportunity, date: string) =>
  isLate(o, date) || o.status === 'Nueva' || o.status === 'Por presupuestar';
const priority = (o: Opportunity, date: string) =>
  isLate(o, date) ? 0 : o.status === 'Nueva' ? 1 : o.status === 'Por presupuestar' ? 2 : 3;
const requestDate = (o: Opportunity) => (o.receivedAt || o.createdAt || '').slice(0, 10);
const formatDay = (iso: string) => iso ? dateText(iso) : 'Por definir';

function SearchBox({ hits, value, setValue, onGo }: {
  hits: SearchHit[]; value: string; setValue: (value: string) => void; onGo: (path: string) => void;
}) {
  const [focused, setFocused] = useState(false);
  function submit(event: FormEvent) { event.preventDefault(); if (hits[0]) onGo(hits[0].path); }
  return <form className="df3-search" role="search" onSubmit={submit}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
    <Search size={17} aria-hidden="true"/>
    <input aria-label="Buscar registros del CRM" type="search"
      autoComplete="off" placeholder="Buscar por cliente, referencia o producto"
      value={value} onChange={event => { setValue(event.target.value); setFocused(true); }}
      onFocus={() => setFocused(true)}
      onKeyDown={event => { if (event.key === 'Escape') { setFocused(false); event.currentTarget.blur(); } }}/>
    {value && <button type="button" aria-label="Borrar búsqueda" onClick={() => { setValue(''); setFocused(false); }}><X size={15}/></button>}
    {focused && value.trim().length >= 2 && <div className="df3-search-results" aria-label="Resultados de búsqueda">
      {hits.length ? hits.map(hit => <button type="button" key={hit.path}
        onClick={() => onGo(hit.path)}><strong>{hit.title}</strong><small>{hit.type}</small></button>)
        : <p>No hay registros que coincidan.</p>}
    </div>}
  </form>;
}

function Status({ name, late }: { name: string; late: boolean }) {
  return <span className={'df3-status' + (late ? ' late' : '') + (name === 'Nueva' ? ' fresh' : '')}>
    <i aria-hidden="true"/>{late ? 'Seguimiento vencido' : name}
  </span>;
}

export default function DashboardV3() {
  const { data } = useCrm();
  const navigate = useNavigate();
  const now = today();
  const [mode, setMode] = useState<WorkMode>('atencion');
  const [query, setQuery] = useState('');
  const opportunities = useMemo(() => data.opportunities.filter(o => !o.deletedAt), [data.opportunities]);
  const active = useMemo(() => opportunities.filter(isActive)
    .sort((a, b) => priority(a, now) - priority(b, now)
      || requestDate(b).localeCompare(requestDate(a))), [opportunities, now]);
  const actionable = active.filter(o => needsAction(o, now));
  const toQuote = active.filter(o => o.status === 'Por presupuestar');
  const list = (mode === 'atencion' ? actionable : mode === 'presupuestar' ? toQuote : active).slice(0, 7);
  const next = actionable[0];
  const drafts = data.quotes.filter(q => !q.archivedAt && q.status === 'Borrador')
    .sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  const sent = data.quotes.filter(q => !q.archivedAt && q.status === 'Enviado');
  const pendingTasks = data.tasks.filter(t => !t.done).sort((a,b) => a.due.localeCompare(b.due));
  const activeOrders = data.orders.filter(o => o.factory !== 'Entregado');
  const searches = useMemo<SearchHit[]>(() => {
    const term = normalize(query.trim());
    if (term.length < 2) return [];
    return [
      ...opportunities.map(o => ({ title: o.name, type: 'Solicitud · ' + o.product, path: '/oportunidades/' + o.id })),
      ...data.quotes.filter(q => !q.archivedAt).map(q => ({ title: q.name, type: 'Presupuesto · ' + q.status, path: '/presupuestos/' + q.id })),
      ...data.customers.map(c => ({ title: c.name, type: 'Cliente · ' + c.destination, path: '/clientes/' + c.id })),
      ...data.orders.map(o => ({ title: o.buyerName, type: 'Pedido · ' + o.factory, path: '/pedidos/' + o.id }))
    ].filter(x => normalize(x.title + ' ' + x.type).includes(term)).slice(0, 6);
  }, [query, opportunities, data]);
  const go = (path: string) => { navigate(path); setQuery(''); };
  const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const tabs: { key: WorkMode; title: string; count: number }[] = [
    { key: 'atencion', title: 'Requieren atención', count: actionable.length },
    { key: 'todas', title: 'Todas abiertas', count: active.length },
    { key: 'presupuestar', title: 'Por presupuestar', count: toQuote.length }
  ];

  return <div className="page df3-page">
    <div className="df3-masthead">
      <div className="df3-masthead-path"><span>DEPOFIBRA</span><span className="df3-masthead-separator">/</span><strong>Dirección comercial</strong></div>
      <div className="df3-masthead-meta"><span>CRM privado</span><span className="df3-dot"/><time>{date}</time></div>
    </div>

    <div className="df3-workspace">
      <header className="df3-intro">
        <div className="df3-intro-title">
          <span className="df3-section-marker">01 · CENTRO DE ACTIVIDAD</span>
          <h1>Operaciones comerciales</h1>
          <p>Prioridades, oportunidades y presupuestos. Todo en un mismo lugar.</p>
        </div>
        <div className="df3-intro-actions">
          <Link to="/presupuestos/nuevo" className="df3-action-secondary">Preparar presupuesto</Link>
          <Link to="/oportunidades/nueva" className="df3-action-primary"><Plus size={16}/> Nueva solicitud</Link>
        </div>
      </header>

      <div className="df3-tools">
        <SearchBox hits={searches} value={query} setValue={setQuery} onGo={go}/>
        <span>Vista de trabajo · {date}</span>
      </div>

      <div className="df3-top-grid">
        <section className="df3-feature" aria-labelledby="df3-next-title">
          <div className="df3-feature-kicker"><span className="df3-feature-mark">01</span><span>PRÓXIMA GESTIÓN RECOMENDADA</span></div>
          {next ? <>
            <div className="df3-feature-main">
              <div><h2 id="df3-next-title">{next.name}</h2>
                <p>{next.product}{next.capacity ? ' · ' + next.capacity : ''}</p></div>
              <Status name={next.status} late={isLate(next, now)}/>
            </div>
            <div className="df3-feature-bottom">
              <div><span>SIGUIENTE ACCIÓN</span><strong>{next.nextAction || (next.status === 'Nueva' ? 'Revisar la solicitud' : 'Preparar presupuesto')}</strong></div>
              <div><span>SEGUIMIENTO</span><strong>{formatDay(next.nextDate)}</strong></div>
              <Link to={'/oportunidades/' + next.id}>Abrir expediente <ArrowRight size={16}/></Link>
            </div>
          </> : <div className="df3-feature-empty">
            <h2 id="df3-next-title">Sin gestiones urgentes</h2>
            <p>Las nuevas solicitudes y los seguimientos pendientes aparecerán aquí.</p>
            <Link to="/oportunidades">Ver oportunidades <ArrowRight size={15}/></Link>
          </div>}
        </section>
        <section className="df3-micro-metrics" aria-label="Indicadores comerciales">
          <Link to="/oportunidades"><span>Solicitudes abiertas</span><strong>{active.length.toLocaleString('es-ES')}</strong><small>En gestión</small></Link>
          <Link to="/presupuestos"><span>Ofertas en borrador</span><strong>{drafts.length.toLocaleString('es-ES')}</strong><small>Pendientes de envío</small></Link>
          <Link to="/presupuestos"><span>Ofertas enviadas</span><strong>{sent.length.toLocaleString('es-ES')}</strong><small>Registradas como enviadas</small></Link>
          <Link to="/pedidos"><span>Pedidos pendientes</span><strong>{activeOrders.length.toLocaleString('es-ES')}</strong><small>Sin entrega confirmada</small></Link>
        </section>
      </div>

      <div className="df3-content-grid">
        <section className="df3-pipeline" aria-labelledby="df3-table-title">
          <div className="df3-panel-heading">
            <div><span className="df3-section-marker">02 · VENTAS EN CURSO</span><h2 id="df3-table-title">Bandeja comercial</h2>
              <p>Responde primero a las solicitudes con seguimiento pendiente.</p></div>
            <Link to="/oportunidades">Ver todas <ArrowRight size={15}/></Link>
          </div>
          <div className="df3-tabs" role="group" aria-label="Filtrar bandeja comercial">
            {tabs.map(tab => <button type="button" key={tab.key} onClick={() => setMode(tab.key)}
              aria-pressed={mode === tab.key} className={mode === tab.key ? 'is-active' : ''}>
              {tab.title} <span>{tab.count}</span></button>)}
          </div>
          <div className="df3-table-wrap">
            <table className="df3-table">
              <thead><tr><th>Solicitud</th><th>Producto</th><th>Estado</th><th>Próximo movimiento</th><th><span className="df3-sr-only">Abrir</span></th></tr></thead>
              <tbody>{list.map((o) => <tr key={o.id}>
                <td><Link to={'/oportunidades/' + o.id} className="df3-record-name">{o.name}</Link>
                  <small>{o.channel} · {o.destination || 'Destino por concretar'}</small></td>
                <td>{o.product || 'Por concretar'}<small>{o.capacity || 'Capacidad por concretar'}</small></td>
                <td><Status name={o.status} late={isLate(o, now)}/></td>
                <td><b>{o.nextAction || 'Definir siguiente acción'}</b><small>{formatDay(o.nextDate)}</small></td>
                <td><Link className="df3-open" to={'/oportunidades/' + o.id} aria-label={'Abrir ' + o.name}><ChevronRight size={17}/></Link></td>
              </tr>)}</tbody>
            </table>
            {!list.length && <div className="df3-empty">No hay solicitudes en este filtro. Puedes consultar el resto desde Oportunidades.</div>}
          </div>
          <div className="df3-table-foot"><span>Mostrando {list.length} de {mode === 'atencion' ? actionable.length : mode === 'todas' ? active.length : toQuote.length} solicitudes</span>
            <Link to="/oportunidades">Ir al listado completo <ArrowRight size={15}/></Link></div>
        </section>

        <aside className="df3-rail" aria-label="Seguimiento comercial">
          <section className="df3-rail-section">
            <div className="df3-rail-head"><span className="df3-section-marker">03 · PROPUESTAS</span><h2>Presupuestos por terminar</h2>
              <Link to="/presupuestos">Ir a presupuestos <ArrowRight size={15}/></Link></div>
            {drafts.length ? <div className="df3-rail-list">{drafts.slice(0,4).map(q=>
              <Link to={'/presupuestos/'+q.id} key={q.id} className="df3-rail-item">
                <span><strong>{q.name}</strong><small>{q.product}</small></span><b>{money(q.amount)}</b></Link>)}</div> :
              <p className="df3-rail-empty">No hay ofertas en borrador.</p>}
          </section>
          <section className="df3-rail-section">
            <div className="df3-rail-head"><span className="df3-section-marker">04 · SEGUIMIENTO</span><h2>Próximos compromisos</h2>
              <Link to="/agenda">Abrir agenda <ArrowRight size={15}/></Link></div>
            {pendingTasks.length ? <div className="df3-rail-list">{pendingTasks.slice(0,4).map(t=>
              <Link key={t.id} to={'/agenda?fecha='+t.due} className="df3-rail-item df3-task">
                <span className={'df3-task-date'+(t.due<now?' is-late':'')}>{formatDay(t.due)}</span>
                <span><strong>{t.title}</strong><small>{t.context || 'Sin contexto asociado'}</small></span></Link>)}</div> :
              <p className="df3-rail-empty">No hay tareas pendientes.</p>}
          </section>
        </aside>
      </div>
      <footer className="df3-page-footer"><span>DEPOFIBRA / CRM · Datos procedentes de los registros disponibles, sin estimaciones.</span>
        <Link to="/resultados">Análisis comercial <ArrowRight size={15}/></Link></footer>
    </div>
  </div>;
}
