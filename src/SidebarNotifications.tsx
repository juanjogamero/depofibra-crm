import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Bell, CalendarClock, ChevronRight, ClipboardList, PackageCheck, X } from 'lucide-react';
import { useCrm } from './store';
import { today } from './domain';

type Notice = {
  id: string;
  title: string;
  detail: string;
  path: string;
  kind: 'order' | 'followup' | 'task';
  alertId?: string;
};

export default function SidebarNotifications({ collapsed, closeMobile }: {
  collapsed: boolean;
  closeMobile: () => void;
}) {
  const { role, data, markOrderAlertRead } = useCrm();
  const location = useLocation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 110, left: 260 });

  const day = today();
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
          .filter(o => !o.deletedAt && o.nextDate && o.nextDate <= day && o.status !== 'Aceptada' && o.status !== 'Perdida')
          .map(o => ({
            id: 'followup-' + o.id,
            title: o.nextDate === day ? 'Seguimiento para hoy' : 'Seguimiento pendiente',
            detail: o.name + ' · ' + (o.nextAction || o.product),
            path: '/oportunidades/' + o.id,
            kind: 'followup' as const
          }))
      : []),
    ...(role === 'direccion'
      ? data.tasks.filter(t => !t.done && t.due && t.due <= day)
          .map(t => ({
            id: 'task-' + t.id,
            title: t.due === day ? 'Tarea para hoy' : 'Tarea pendiente',
            detail: t.title,
            path: '/agenda?fecha=' + encodeURIComponent(t.due),
            kind: 'task' as const
          }))
      : [])
  ];

  const toggle = () => {
    if (open) { setOpen(false); return; }
    const rect = triggerRef.current?.getBoundingClientRect();
    const availableWidth = window.innerWidth;
    const panelWidth = Math.min(360, availableWidth - 24);
    const left = Math.max(12, Math.min((rect?.right ?? 260) + 10, availableWidth - panelWidth - 12));
    const top = Math.max(12, Math.min((rect?.top ?? 120) - 30, window.innerHeight - 230));
    setPosition({ left, top });
    setOpen(true);
  };

  useEffect(() => { setOpen(false); }, [location.pathname, collapsed, role]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!(e.target instanceof Node)) return;
      if (!triggerRef.current?.contains(e.target) && !popoverRef.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const dismiss = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('resize', dismiss);
    };
  }, [open]);

  const openNotice = (notice: Notice) => {
    if (notice.kind === 'order' && notice.alertId) markOrderAlertRead(notice.alertId);
    setOpen(false);
    closeMobile();
  };

  return <div className="sidebar-notices-entry">
    <button ref={triggerRef} type="button" className={'nav-link sidebar-notices-trigger' + (open ? ' is-expanded' : '')}
      title="Notificaciones del CRM" aria-label={'Notificaciones' + (notices.length ? ', ' + notices.length + ' pendientes' : '')}
      aria-expanded={open} aria-controls="sidebar-crm-notifications" onClick={toggle}>
      <Bell size={18} strokeWidth={1.9}/>
      <span>Notificaciones</span>
      {notices.length > 0 && <span className="sidebar-notices-count">{notices.length}</span>}
    </button>
    {open && createPortal(<section id="sidebar-crm-notifications" ref={popoverRef}
      className="sidebar-notices-panel crm-topbar-notifications"
      style={{ top: position.top, left: position.left, maxHeight: 'calc(100vh - ' + (position.top + 12) + 'px)' }}
      aria-label="Notificaciones del CRM">
      <div className="crm-topbar-notice-heading">
        <strong>Notificaciones</strong>
        <div className="sidebar-notices-panel-actions">
          {notices.length > 0 && <span>{notices.length} pendientes</span>}
          <button type="button" aria-label="Cerrar notificaciones" onClick={() => {setOpen(false);triggerRef.current?.focus();}}><X size={17}/></button>
        </div>
      </div>
      {notices.length === 0
        ? <div className="crm-topbar-empty"><Bell size={24}/><strong>Todo al día</strong><p>No hay avisos pendientes en el CRM.</p></div>
        : <div className="crm-topbar-notice-list">
          {notices.slice(0, 7).map(n => <Link key={n.id} to={n.path} className="crm-topbar-notice" onClick={() => openNotice(n)}>
            <span className={'crm-topbar-notice-icon kind-' + n.kind}>
              {n.kind === 'order' ? <PackageCheck size={17}/> : n.kind === 'task' ? <ClipboardList size={17}/> : <CalendarClock size={17}/>}
            </span>
            <span className="crm-topbar-notice-copy"><strong>{n.title}</strong><small>{n.detail}</small></span>
            <ChevronRight size={16} aria-hidden="true"/>
          </Link>)}
          {notices.length > 7 && <div className="crm-topbar-overflow">Y {notices.length - 7} avisos más. Consulta las secciones correspondientes.</div>}
        </div>}
      <p className="crm-topbar-notice-footnote">Avisos internos del CRM, no mensajes push ni correos.</p>
    </section>, document.body)}
  </div>;
}
