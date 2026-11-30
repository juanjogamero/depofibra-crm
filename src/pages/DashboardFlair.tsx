import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, CalendarDays, Clock3, FileText,
  Inbox, PackageCheck, Plus, Search, Send, X
} from 'lucide-react';
import { useCrm } from '../store';
import { dateText, today, type Opportunity } from '../domain';

/**
 * Dashboard Flair × Depofibra.
 * Todas las cifras se derivan del estado del CRM. Sin métricas inventadas,
 * datos de demostración añadidos ni llamadas a servicios externos.
 */
type Series = 'solicitudes' | 'presupuestos';
type SearchHit = { title: string; meta: string; href: string };
type Metric = { title: string; value: number; detail: string; href: string; icon: typeof Inbox; tone: 'blue' | 'dark' };

function monthKey(date: Date): string {
  return String(date.getFullYear()) + '-' + String(date.getMonth() + 1).padStart(2, '0');
}
function isoMonth(value: string | undefined): string {
  return (value || '').slice(0, 7);
}
function recentMonths(): { key: string; label: string; full: string }[] {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return {
      key: monthKey(d),
      label: new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(d).replace('.', ''),
      full: new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(d)
    };
  });
}
function plain(value: string): string {
  return value.toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}
function isOpen(o: Opportunity): boolean {
  return !o.deletedAt && o.status !== 'Aceptada' && o.status !== 'Perdida';
}
function Graph({ labels, values, name }: { labels: { key: string; label: string; full: string }[]; values: number[]; name: string }) {
  const max = Math.max(1, ...values);
  const left = 40;
  const right = 760;
  const top = 24;
  const bottom = 180;
  const point = (n: number, i: number) => {
    const x = left + (right - left) * i / (values.length - 1);
    const y = bottom - (n / max) * (bottom - top);
    return { x, y };
  };
  const positions = values.map(point);
  const path = positions.map((p, i) => (i === 0 ? 'M ' : ' L ') + p.x + ' ' + p.y).join('');
  const area = path + ' L ' + right + ' ' + bottom + ' L ' + left + ' ' + bottom + ' Z';
  const sum = values.reduce((a, b) => a + b, 0);

  return <div className="flair-graph-body">
    {sum === 0 && <p className="flair-chart-empty">Todavía no hay registros en estos seis meses.</p>}
    <svg className="flair-graph" viewBox="0 0 800 220" role="img"
      aria-label={'Evolución mensual de ' + name + ': ' + labels.map((m, i) => m.full + ', ' + values[i]).join('; ')}>
      <title>Evolución mensual de {name}</title>
      {[0, 1, 2, 3].map(n => {
        const y = top + n * (bottom - top) / 3;
        return <line key={n} x1={left} x2={right} y1={y} y2={y} className="flair-graph-grid"/>;
      })}
      <path d={area} className="flair-graph-area"/>
      <path d={path} className="flair-graph-line"/>
      {positions.map((p, i) => <g key={labels[i].key}>
        <circle cx={p.x} cy={p.y} r="5.5" className="flair-graph-point">
          <title>{labels[i].full}: {values[i]}</title>
        </circle>
        <text x={p.x} y="207" textAnchor="middle" className="flair-graph-month">{labels[i].label}</text>
      </g>)}
    </svg>
  </div>;
}

function RankBars({ rows, empty }: { rows: { name: string; count: number }[]; empty: string }) {
  const max = Math.max(1, ...rows.map(r => r.count));
  if (!rows.length) return <p className="flair-panel-empty">{empty}</p>;
  return <div className="flair-ranks">
    {rows.map(row => <div className="flair-rank" key={row.name}>
      <div className="flair-rank-heading"><span>{row.name}</span><strong>{row.count}</strong></div>
      <div className="flair-rank-track"><span style={{ width: (row.count / max) * 100 + '%' }}/></div>
    </div>)}
  </div>;
}

export default function DashboardFlair() {
  const { data } = useCrm();
  const navigate = useNavigate();
  const [series, setSeries] = useState<Series>('solicitudes');
  const [search, setSearch] = useState('');

  const opportunities = data.opportunities.filter(o => !o.deletedAt);
  const active = opportunities.filter(isOpen);
  const quotes = data.quotes.filter(q => !q.archivedAt);
  const openOrders = data.orders.filter(o => o.factory !== 'Entregado');
  const pendingTasks = data.tasks.filter(t => !t.done).sort((a, b) => a.due.localeCompare(b.due));
  const overdue = pendingTasks.filter(t => t.due < today()).length;
  const metrics: Metric[] = [
    { title: 'Solicitudes abiertas', value: active.length, detail: 'En gestión comercial', href: '/oportunidades', icon: Inbox, tone: 'blue' },
    { title: 'Presupuestos borrador', value: quotes.filter(q => q.status === 'Borrador').length, detail: 'Pendientes de preparación', href: '/presupuestos', icon: FileText, tone: 'dark' },
    { title: 'Ofertas enviadas', value: quotes.filter(q => q.status === 'Enviado').length, detail: 'Registradas como enviadas', href: '/presupuestos', icon: Send, tone: 'blue' },
    { title: 'Pedidos en curso', value: openOrders.length, detail: 'Pendientes de entrega', href: '/pedidos', icon: PackageCheck, tone: 'dark' }
  ];

  const months = useMemo(recentMonths, []);
  const monthly = months.map(month => {
    const items = series === 'solicitudes' ? opportunities : quotes;
    return items.filter(item => isoMonth(item.createdAt) === month.key).length;
  });
  const channelCounts = Array.from(
    opportunities.reduce((acc, o) => {
      const key = o.originChannel || o.channel || 'Sin identificar';
      acc.set(key, (acc.get(key) || 0) + 1);
      return acc;
    }, new Map<string, number>())
  ).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
  const statusCounts = [
    { name: 'Nuevas', count: active.filter(o => o.status === 'Nueva').length },
    { name: 'Por presupuestar', count: active.filter(o => o.status === 'Por presupuestar').length },
    { name: 'Seguimiento', count: active.filter(o => o.status === 'Seguimiento' || o.status === 'Cualificación' || o.status === 'Presupuesto enviado').length },
    { name: 'Aceptadas', count: opportunities.filter(o => o.status === 'Aceptada').length }
  ].filter(r => r.count > 0);

  const urgent = [...active].sort((a, b) => {
    const score = (o: Opportunity) => o.nextDate && o.nextDate < today() ? 0 : o.status === 'Nueva' ? 1 : o.status === 'Por presupuestar' ? 2 : 3;
    return score(a) - score(b) || (b.receivedAt || b.createdAt).localeCompare(a.receivedAt || a.createdAt);
  }).slice(0, 6);

  const hits = useMemo<SearchHit[]>(() => {
    const term = plain(search.trim());
    if (term.length < 2) return [];
    return [
      ...opportunities.map(o => ({ title: o.name, meta: 'Oportunidad · ' + o.product, href: '/oportunidades/' + o.id })),
      ...quotes.map(q => ({ title: q.name, meta: 'Presupuesto · ' + q.status, href: '/presupuestos/' + q.id })),
      ...data.customers.map(c => ({ title: c.name, meta: 'Cliente · ' + c.destination, href: '/clientes/' + c.id })),
      ...data.orders.map(o => ({ title: o.buyerName, meta: 'Pedido · ' + o.factory, href: '/pedidos/' + o.id }))
    ].filter(item => plain(item.title + ' ' + item.meta).includes(term)).slice(0, 6);
  }, [search, data]);

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (hits[0]) {
      navigate(hits[0].href);
      setSearch('');
    }
  };
  const date = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return <div className="page flair-dashboard">
    <header className="flair-topbar">
      <div className="flair-breadcrumb"><span>Dirección</span><span className="flair-divider">/</span><strong>Inicio</strong></div>
      <form className="flair-global-search" role="search" onSubmit={submitSearch}>
        <Search size={17} aria-hidden="true"/>
        <input type="search" aria-label="Buscar registros del CRM" placeholder="Buscar en el CRM..."
          value={search} onChange={event => setSearch(event.target.value)} autoComplete="off"/>
        {search && <button type="button" className="flair-search-clear" aria-label="Limpiar búsqueda" onClick={() => setSearch('')}><X size={15}/></button>}
        {search.trim().length >= 2 && <div className="flair-search-results" role="listbox" aria-label="Coincidencias">
          {hits.length ? hits.map(item => <button type="button" key={item.href} role="option" aria-selected={false}
            onClick={() => { navigate(item.href); setSearch(''); }}><strong>{item.title}</strong><small>{item.meta}</small></button>)
            : <p>Sin coincidencias</p>}
        </div>}
      </form>
    </header>

    <div className="flair-content">
      <div className="flair-intro">
        <div><span className="flair-eyebrow">PANEL COMERCIAL</span><h1>Visión general</h1><p>{date} · Datos del CRM, sin estimaciones</p></div>
        <Link to="/oportunidades/nueva" className="flair-primary-action"><Plus size={17}/> Nueva solicitud</Link>
      </div>

      <div className="flair-metrics" aria-label="Indicadores comerciales">
        {metrics.map(item => <Link to={item.href} key={item.title} className={'flair-metric flair-metric-' + item.tone}>
          <div className="flair-metric-head"><span>{item.title}</span><item.icon size={18} aria-hidden="true"/></div>
          <strong className="flair-metric-value">{item.value.toLocaleString('es-ES')}</strong>
          <div className="flair-metric-foot"><span>{item.detail}</span><ArrowUpRight size={17} aria-hidden="true"/></div>
        </Link>)}
      </div>

      <section className="flair-surface flair-overview-graph" aria-labelledby="flair-trend-title">
        <div className="flair-panel-head">
          <div><h2 id="flair-trend-title">Evolución comercial</h2><p>Registros creados durante los últimos seis meses</p></div>
          <div className="flair-switch" role="group" aria-label="Serie del gráfico">
            <button type="button" className={series === 'solicitudes' ? 'selected' : ''} aria-pressed={series === 'solicitudes'} onClick={() => setSeries('solicitudes')}>Solicitudes</button>
            <button type="button" className={series === 'presupuestos' ? 'selected' : ''} aria-pressed={series === 'presupuestos'} onClick={() => setSeries('presupuestos')}>Presupuestos</button>
          </div>
        </div>
        <Graph labels={months} values={monthly} name={series}/>
      </section>

      <div className="flair-insights">
        <section className="flair-surface flair-insight" aria-labelledby="flair-channels-title">
          <div className="flair-panel-head"><div><h2 id="flair-channels-title">Canales de captación</h2><p>Origen indicado en las solicitudes</p></div><Link to="/resultados/channels" aria-label="Ver informe de canales"><ArrowUpRight size={18}/></Link></div>
          <RankBars rows={channelCounts} empty="Aún no hay solicitudes con canal registrado."/>
        </section>
        <section className="flair-surface flair-insight" aria-labelledby="flair-status-title">
          <div className="flair-panel-head"><div><h2 id="flair-status-title">Estado comercial</h2><p>Distribución actual de las oportunidades</p></div><Link to="/oportunidades" aria-label="Ver todas las oportunidades"><ArrowUpRight size={18}/></Link></div>
          <RankBars rows={statusCounts} empty="No hay oportunidades para mostrar."/>
        </section>
      </div>

      <div className="flair-bottom-grid">
        <section className="flair-surface flair-worklist" aria-labelledby="flair-queue-title">
          <div className="flair-panel-head"><div><h2 id="flair-queue-title">Solicitudes que requieren atención</h2><p>Primero las vencidas y las nuevas</p></div><Link className="flair-link" to="/oportunidades">Ver todas <ArrowRight size={16}/></Link></div>
          <div className="flair-table-scroll">
            <table className="flair-queue-table">
              <thead><tr><th>Solicitud</th><th>Producto</th><th>Estado</th><th>Seguimiento</th><th><span className="flair-sr-only">Abrir</span></th></tr></thead>
              <tbody>{urgent.map(o => <tr key={o.id}>
                <td><Link to={'/oportunidades/' + o.id} className="flair-record-title">{o.name}</Link><small>{o.id}</small></td>
                <td><span>{o.product}</span><small>{o.capacity || 'Capacidad por concretar'}</small></td>
                <td><span className={'flair-status' + (o.status === 'Nueva' ? ' is-new' : '')}>{o.status}</span></td>
                <td>{o.nextDate ? <time dateTime={o.nextDate}>{dateText(o.nextDate)}</time> : 'Sin fecha'}</td>
                <td><Link className="flair-row-go" to={'/oportunidades/' + o.id} aria-label={'Abrir ' + o.name}><ArrowRight size={17}/></Link></td>
              </tr>)}</tbody>
            </table>
            {urgent.length === 0 && <p className="flair-table-empty">No hay solicitudes pendientes. Puedes consultar el historial en Oportunidades.</p>}
          </div>
        </section>

        <section className="flair-surface flair-task-panel" aria-labelledby="flair-task-title">
          <div className="flair-panel-head"><div><h2 id="flair-task-title">Próximas tareas</h2><p>{overdue > 0 ? overdue + ' vencidas · ' : ''}{pendingTasks.length} pendientes</p></div><CalendarDays size={18} aria-hidden="true"/></div>
          <div className="flair-task-list">
            {pendingTasks.slice(0,4).map(t => <Link to={'/agenda?fecha=' + t.due} className="flair-task-item" key={t.id}>
              <span className={'flair-task-dot' + (t.due < today() ? ' overdue' : '')}/>
              <span><strong>{t.title}</strong><small>{t.context || 'Sin contexto'} · {dateText(t.due)}</small></span>
              <ArrowRight size={15} aria-hidden="true"/>
            </Link>)}
            {!pendingTasks.length && <p className="flair-panel-empty">Sin tareas pendientes.</p>}
          </div>
          <Link to="/agenda" className="flair-task-footer"><Clock3 size={15}/> Abrir agenda <ArrowRight size={15}/></Link>
        </section>
      </div>
      <p className="flair-footnote">Depofibra CRM · Indicadores calculados sobre registros disponibles. No representan facturación ni beneficio neto.</p>
    </div>
  </div>;
}
