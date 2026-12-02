import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bell, CalendarClock, ChevronDown, ChevronRight, LogOut, Settings2, ShieldCheck, UserRound, PackageCheck, ClipboardList } from 'lucide-react';
import { useCrm } from './store';
import { today } from './domain';

const PROFILE_UPDATE_EVENT = 'depofibra-crm-profile-updated';
type Profile = { displayName: string; photo: string };
type Notice = {
  id: string;
  title: string;
  detail: string;
  path: string;
  kind: 'order' | 'followup' | 'task';
  alertId?: string;
};

function loadProfile(role: 'direccion' | 'fabrica'): Profile {
  const fallback = role === 'direccion' ? 'Dirección' : 'Oficina de Fábrica';
  try {
    const value = JSON.parse(localStorage.getItem('depofibra-crm-profile-demo-v1-' + role) || 'null');
    return {
      displayName: typeof value?.displayName === 'string' && value.displayName.trim() ? value.displayName.trim() : fallback,
      photo: typeof value?.photo === 'string' && value.photo.startsWith('data:image/') ? value.photo : ''
    };
  } catch { return { displayName: fallback, photo: '' }; }
}

export default function CrmTopActions({ onSignOut, showDate=false }: { onSignOut: () => void; showDate?: boolean }) {
  const { role, data, markOrderAlertRead } = useCrm();
  const location = useLocation();
  const root = useRef<HTMLDivElement>(null);
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{if(!showDate)return;const id=window.setInterval(()=>setNow(new Date()),30_000);return()=>window.clearInterval(id)},[showDate]);
  const [active, setActive] = useState<'profile' | 'notifications' | null>(null);
  const [profile, setProfile] = useState<Profile>(() => loadProfile(role));

  useEffect(() => {
    const update = () => setProfile(loadProfile(role));
    update();
    window.addEventListener(PROFILE_UPDATE_EVENT, update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener(PROFILE_UPDATE_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, [role]);

  useEffect(() => { setActive(null); }, [location.pathname]);

  useEffect(() => {
    if (!active) return;
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setActive(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {root.current?.querySelector<HTMLButtonElement>(active==='profile'?'.crm-topbar-avatar-button':'.crm-topbar-bell')?.focus();setActive(null);}
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [active]);

  const currentDay = today();
  const notices: Notice[] = [
    ...(data.orderAlerts || []).filter(a => !a.readAt).map(a => ({
      id: 'order-' + a.id,
      title: a.title,
      detail: a.description,
      path: '/pedidos/' + a.orderId,
      kind: 'order' as const,
      alertId: a.id
    })),
    ...(role === 'direccion'
      ? data.opportunities
          .filter(o => !o.deletedAt && o.nextDate && o.nextDate <= currentDay && o.status !== 'Aceptada' && o.status !== 'Perdida')
          .map(o => ({
            id: 'followup-' + o.id,
            title: o.nextDate === currentDay ? 'Seguimiento para hoy' : 'Seguimiento pendiente',
            detail: o.name + ' · ' + (o.nextAction || o.product),
            path: '/oportunidades/' + o.id,
            kind: 'followup' as const
          }))
      : []),
    ...(role === 'direccion'
      ? data.tasks.filter(t => !t.done && t.due && t.due <= currentDay)
          .map(t => ({
            id: 'task-' + t.id,
            title: t.due === currentDay ? 'Tarea para hoy' : 'Tarea pendiente',
            detail: t.title,
            path: '/agenda?fecha=' + encodeURIComponent(t.due),
            kind: 'task' as const
          }))
      : [])
  ];
  const count = notices.length;
  const toggle = (menu: 'profile' | 'notifications') => setActive(current => current === menu ? null : menu);
  const openNotice = (notice: Notice) => {
    if (notice.kind === 'order' && notice.alertId) markOrderAlertRead(notice.alertId);
    setActive(null);
  };

  return <div className="crm-topbar crm-minimal-utilities" aria-label="Acciones de usuario">
    {showDate&&<div className="crm-utility-date"><time dateTime={now.toISOString()}>{now.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</time><span aria-hidden="true">·</span><strong>{now.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</strong></div>}
    <div className="crm-topbar-actions" ref={root}>
      <div className="crm-topbar-group">
        <button type="button" className={'crm-topbar-bell' + (active === 'notifications' ? ' is-active' : '')}
          aria-label={count ? 'Notificaciones: ' + count + ' pendientes' : 'Notificaciones'}
          aria-controls="crm-topbar-notifications" aria-expanded={active === 'notifications'}
          onClick={() => toggle('notifications')}>
          <Bell size={20} strokeWidth={1.85} aria-hidden="true"/>
          {count > 0 && <span className="crm-topbar-unread" aria-hidden="true"/>}
        </button>
        <button type="button" className={'crm-topbar-avatar-button' + (active === 'profile' ? ' is-active' : '')}
          aria-label="Abrir menú de cuenta"
          aria-controls="crm-topbar-account" aria-expanded={active === 'profile'}
          title={profile.displayName} onClick={() => toggle('profile')}>
          <span className="crm-topbar-avatar">
            {profile.photo ? <img src={profile.photo} alt=""/> : <UserRound size={23} strokeWidth={1.75} aria-hidden="true"/>}
          </span>
          <ChevronDown size={14} className={'crm-profile-chevron'+(active==='profile'?' is-open':'')} aria-hidden="true"/>
        </button>
      </div>
      {active === 'profile' && <nav id="crm-topbar-account" className="crm-topbar-popover crm-topbar-profile" aria-label="Opciones de la cuenta">
        <div className="crm-topbar-profile-heading">
          <span className="crm-topbar-profile-avatar">{profile.photo ? <img src={profile.photo} alt=""/> : <UserRound size={20}/>}</span>
          <span><strong>{profile.displayName}</strong><small>{role === 'direccion' ? 'Administrador' : 'Colaborador'}</small></span>
        </div>
        <div className="crm-topbar-popover-links">
          <NavLink to="/configuracion/perfil" onClick={() => setActive(null)}><UserRound size={17}/> Mi perfil <ChevronRight className="end-icon" size={15}/></NavLink>
          <NavLink to="/configuracion/seguridad" onClick={() => setActive(null)}><ShieldCheck size={17}/> Acceso y seguridad <ChevronRight className="end-icon" size={15}/></NavLink>
          <NavLink to="/configuracion/perfil" onClick={() => setActive(null)}><Settings2 size={17}/> Configuración <ChevronRight className="end-icon" size={15}/></NavLink>
        </div>
        <div className="crm-topbar-popover-footer">
          <button type="button" onClick={() => { setActive(null); onSignOut(); }}><LogOut size={17}/> Cerrar sesión</button>
        </div>
      </nav>}
      {active === 'notifications' && <section id="crm-topbar-notifications" className="crm-topbar-popover crm-topbar-notifications" aria-label="Notificaciones del CRM">
        <div className="crm-topbar-notice-heading"><strong>Notificaciones</strong>{count > 0 && <span>{count} pendientes</span>}</div>
        {count === 0
          ? <div className="crm-topbar-empty"><Bell size={24}/><strong>Todo al día</strong><p>No hay avisos pendientes en el CRM.</p></div>
          : <div className="crm-topbar-notice-list">
              {notices.slice(0, 7).map(n => <Link key={n.id} to={n.path} className="crm-topbar-notice" onClick={() => openNotice(n)}>
                <span className={'crm-topbar-notice-icon kind-' + n.kind}>
                  {n.kind === 'order' ? <PackageCheck size={17}/> : n.kind === 'task' ? <ClipboardList size={17}/> : <CalendarClock size={17}/>}
                </span>
                <span className="crm-topbar-notice-copy"><strong>{n.title}</strong><small>{n.detail}</small></span>
                <ChevronRight size={16} aria-hidden="true"/>
              </Link>)}
              {count > 7 && <div className="crm-topbar-overflow">Y {count - 7} avisos más. Consulta las secciones correspondientes.</div>}
            </div>}
        <p className="crm-topbar-notice-footnote">Avisos internos de datos del CRM. No son correos ni notificaciones push.</p>
      </section>}
    </div>
  </div>;
}
