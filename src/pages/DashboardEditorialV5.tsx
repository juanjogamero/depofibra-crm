import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../store';
import { dateText, money, today, type Opportunity } from '../domain';

/**
 * DEPOFIBRA CRM / V5
 * Un centro de operaciones de identidad corporativa, no un dashboard de plantilla.
 * Todos los datos se extraen del CrmProvider. No hay métricas estimadas o ficticias.
 */
type View = 'pendientes'|'todas'|'presupuestar';
type SearchResult = { label: string; meta: string; path: string };
const searchKey = (s: string) => s.toLocaleLowerCase('es-ES').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const open = (o: Opportunity) => !o.deletedAt && !['Aceptada','Perdida'].includes(o.status);
const overdue = (o: Opportunity, now: string) => Boolean(o.nextDate && o.nextDate < now);
const urgent = (o: Opportunity, now: string) => overdue(o,now) || ['Nueva','Por presupuestar'].includes(o.status);
const score = (o: Opportunity, now: string) => overdue(o,now)?0:o.status==='Nueva'?1:o.status==='Por presupuestar'?2:3;

function StatusText({ status, late }: { status: string; late: boolean }) {
  return <span className={'crm5-status'+(late?' is-late':'')}>{late?'Seguimiento vencido':status}</span>;
}
function SectionHead({ index, heading, action, href }: { index: string; heading: string; action: string; href: string }) {
  return <div className="crm5-section-header">
    <div><span className="crm5-section-index">{index}</span><h2>{heading}</h2></div>
    <Link to={href}>{action} <ArrowUpRight size={17} aria-hidden="true"/></Link>
  </div>;
}

export default function DashboardEditorialV5() {
  const { data } = useCrm();
  const navigate = useNavigate();
  const now = today();
  const [view,setView] = useState<View>('pendientes');
  const [query,setQuery] = useState('');
  const [focused,setFocused] = useState(false);

  const opportunities = useMemo(()=>data.opportunities.filter(o=>!o.deletedAt),[data.opportunities]);
  const openRecords = useMemo(()=>opportunities.filter(open),[opportunities]);
  const pending = useMemo(()=>openRecords.filter(o=>urgent(o,now)),[openRecords,now]);
  const toQuote = useMemo(()=>openRecords.filter(o=>o.status==='Por presupuestar'),[openRecords]);
  const drafts = useMemo(()=>data.quotes.filter(q=>!q.archivedAt&&q.status==='Borrador')
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt)),[data.quotes]);
  const sent = useMemo(()=>data.quotes.filter(q=>!q.archivedAt&&q.status==='Enviado'),[data.quotes]);
  const orders = useMemo(()=>data.orders.filter(o=>o.factory!=='Entregado'),[data.orders]);
  const tasks = useMemo(()=>data.tasks.filter(t=>!t.done).sort((a,b)=>a.due.localeCompare(b.due)),[data.tasks]);

  const source=view==='pendientes'?pending:view==='presupuestar'?toQuote:openRecords;
  const records=source.slice().sort((a,b)=>score(a,now)-score(b,now)
    ||(b.receivedAt||b.createdAt).localeCompare(a.receivedAt||a.createdAt)).slice(0,5);
  const hits=useMemo<SearchResult[]>(()=>{
    const needle=searchKey(query.trim());
    if(needle.length<2)return [];
    return [
      ...opportunities.map(o=>({label:o.name,meta:'Solicitud · '+o.product,path:'/oportunidades/'+o.id})),
      ...data.quotes.filter(q=>!q.archivedAt).map(q=>({label:q.name,meta:'Presupuesto · '+q.status,path:'/presupuestos/'+q.id})),
      ...data.customers.map(c=>({label:c.name,meta:'Cliente · '+c.destination,path:'/clientes/'+c.id})),
      ...data.orders.map(o=>({label:o.buyerName,meta:'Pedido · '+o.factory,path:'/pedidos/'+o.id}))
    ].filter(h=>searchKey(h.label+' '+h.meta).includes(needle)).slice(0,6);
  },[query,opportunities,data.quotes,data.customers,data.orders]);
  function openHit(path:string){navigate(path);setQuery('');setFocused(false);}
  function onSubmit(event:FormEvent){event.preventDefault();if(hits[0])openHit(hits[0].path);}
  const todayLabel=new Intl.DateTimeFormat('es-ES',{day:'2-digit',month:'long',year:'numeric'}).format(new Date());

  const stages=[
    {name:'Nuevas',count:opportunities.filter(o=>o.status==='Nueva').length},
    {name:'Cualificación',count:opportunities.filter(o=>o.status==='Cualificación').length},
    {name:'Por presupuestar',count:opportunities.filter(o=>o.status==='Por presupuestar').length},
    {name:'Presupuesto enviado',count:opportunities.filter(o=>o.status==='Presupuesto enviado').length},
    {name:'Seguimiento',count:opportunities.filter(o=>o.status==='Seguimiento').length}
  ];
  return <div className="page crm5-home">
    <div className="crm5-page-content">
      <header className="crm5-intro">
        <div className="crm5-title">
          <span className="crm5-kicker">ÁREA COMERCIAL / DEPOFIBRA</span>
          <h1>Centro de operaciones<span>.</span></h1>
          <p>Solicitudes, presupuestos y compromisos comerciales en una sola vista.</p>
        </div>
        <div className="crm5-title-actions">
          <time dateTime={now}>{todayLabel}</time>
          <Link to="/oportunidades/nueva" className="crm5-new-request"><Plus size={16} aria-hidden="true"/> Nueva solicitud</Link>
        </div>
      </header>

      <section className="crm5-command-strip" aria-label="Situación comercial">
        <Link to="/oportunidades" className="crm5-command-lead">
          <span>PENDIENTES DE ATENCIÓN</span>
          <div><strong>{pending.length}</strong><span>solicitudes que requieren<br/>gestión comercial</span></div>
          <small>Abrir bandeja <ArrowRight size={16} aria-hidden="true"/></small>
        </Link>
        <div className="crm5-command-figures">
          <Link to="/oportunidades"><span>Oportunidades abiertas</span><strong>{openRecords.length}</strong></Link>
          <Link to="/presupuestos"><span>Presupuestos en borrador</span><strong>{drafts.length}</strong></Link>
          <Link to="/presupuestos"><span>Ofertas enviadas</span><strong>{sent.length}</strong></Link>
          <Link to="/pedidos"><span>Pedidos en curso</span><strong>{orders.length}</strong></Link>
        </div>
      </section>

      <div className="crm5-operational-grid">
        <section className="crm5-priorities" aria-labelledby="crm5-priorities-title">
          <SectionHead index="01" heading="Prioridad comercial" action="Todas las oportunidades" href="/oportunidades"/>
          <p className="crm5-section-description">Registros ordenados por fecha pendiente y estado de gestión.</p>
          <div className="crm5-priority-tools">
            <div className="crm5-filters" role="group" aria-label="Filtrar prioridad comercial">
              {([
                {key:'pendientes',label:'Por atender',count:pending.length},
                {key:'todas',label:'Abiertas',count:openRecords.length},
                {key:'presupuestar',label:'Por presupuestar',count:toQuote.length}
              ] as const).map(f=><button type="button" key={f.key} onClick={()=>setView(f.key)}
                aria-pressed={view===f.key} className={view===f.key?'active':''}>{f.label}<span>{f.count}</span></button>)}
            </div>
            <form className="crm5-search" role="search" onSubmit={onSubmit}
              onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>
              <Search size={16} aria-hidden="true"/>
              <input type="search" aria-label="Buscar registros del CRM" value={query}
                placeholder="Buscar registro" autoComplete="off"
                onFocus={()=>setFocused(true)}
                onChange={e=>{setQuery(e.target.value);setFocused(true);}}
                onKeyDown={e=>{if(e.key==='Escape'){setFocused(false);e.currentTarget.blur();}}}/>
              {query&&<button type="button" aria-label="Limpiar búsqueda" onClick={()=>{setQuery('');setFocused(false);}}><X size={14}/></button>}
              {focused&&query.trim().length>=2&&<div className="crm5-search-results" aria-label="Resultados encontrados">
                {hits.length?hits.map(h=><button type="button" key={h.path} onClick={()=>openHit(h.path)}>
                  <strong>{h.label}</strong><small>{h.meta}</small></button>):
                  <p>No hay registros que coincidan.</p>}
              </div>}
            </form>
          </div>
          <div className="crm5-priority-list">
            {records.map((record,i)=><Link className="crm5-priority-record" to={'/oportunidades/'+record.id} key={record.id}>
              <span className="crm5-record-number">{String(i+1).padStart(2,'0')}</span>
              <span className="crm5-record-primary">
                <strong>{record.name}</strong>
                <small>{record.product||'Producto por concretar'}{record.capacity?' · '+record.capacity:''}</small>
              </span>
              <span className="crm5-record-action">
                <span>{record.nextAction||'Definir siguiente acción'}</span>
                <small>{record.nextDate?dateText(record.nextDate):'Sin fecha anotada'}</small>
              </span>
              <StatusText status={record.status} late={overdue(record,now)}/>
              <ArrowUpRight className="crm5-record-arrow" size={18} aria-hidden="true"/>
            </Link>)}
            {!records.length&&<div className="crm5-list-empty"><strong>Sin solicitudes pendientes.</strong>
              <p>Los próximos seguimientos aparecerán aquí cuando estén registrados.</p></div>}
          </div>
          <div className="crm5-list-end"><span>{records.length} de {source.length} registros</span>
            <Link to="/oportunidades">Consultar listado completo <ArrowRight size={15}/></Link>
          </div>
        </section>

        <aside className="crm5-sidebar-panels" aria-label="Seguimiento de ventas">
          <section className="crm5-side-panel" aria-labelledby="crm5-drafts-title">
            <SectionHead index="02" heading="Presupuestos por terminar" action="Ver todos" href="/presupuestos"/>
            <div className="crm5-side-rows">
              {drafts.slice(0,3).map(q=><Link className="crm5-side-row" key={q.id} to={'/presupuestos/'+q.id}>
                <span><strong>{q.name}</strong><small>{q.product}</small></span>
                <b>{money(q.amount)}</b><ArrowUpRight size={15} aria-hidden="true"/>
              </Link>)}
              {!drafts.length&&<p className="crm5-side-empty">No hay presupuestos en borrador.</p>}
            </div>
          </section>
          <section className="crm5-side-panel" aria-labelledby="crm5-tasks-title">
            <SectionHead index="03" heading="Próximos seguimientos" action="Abrir agenda" href="/agenda"/>
            <div className="crm5-side-rows">
              {tasks.slice(0,4).map(t=><Link className="crm5-side-row crm5-side-task" key={t.id} to={'/agenda?fecha='+t.due}>
                <time dateTime={t.due} className={t.due<now?'late':''}>{dateText(t.due)}</time>
                <span><strong>{t.title}</strong><small>{t.context||'Sin contexto asociado'}</small></span>
                <ArrowUpRight size={15} aria-hidden="true"/>
              </Link>)}
              {!tasks.length&&<p className="crm5-side-empty">No hay tareas pendientes.</p>}
            </div>
          </section>
        </aside>
      </div>

      <section className="crm5-process" aria-labelledby="crm5-process-title">
        <div className="crm5-process-heading">
          <div><span className="crm5-kicker">SEGUIMIENTO DE OPORTUNIDADES</span>
            <h2 id="crm5-process-title">Situación del proceso comercial</h2></div>
          <Link to="/resultados">Ver resultados <ArrowUpRight size={16}/></Link>
        </div>
        <div className="crm5-process-stages">
          {stages.map((s,i)=><Link to="/oportunidades" key={s.name} className="crm5-stage">
            <span>{String(i+1).padStart(2,'0')} / {s.name}</span>
            <strong>{s.count}</strong>
          </Link>)}
        </div>
      </section>
      <p className="crm5-data-note">Indicadores calculados a partir de los registros del CRM. No equivalen a ventas cobradas ni beneficio neto.</p>
    </div>
  </div>;
}
