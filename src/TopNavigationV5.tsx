import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, FileText, UsersRound, PackageCheck,
  CalendarDays, BarChart3, ChartPie, Wallet, Boxes, Truck,
  Settings2, ChevronDown, LogOut, UserRound
} from 'lucide-react';
import { useCrm } from './store';

/** Navegación corporativa horizontal en escritorio. La navegación móvil
 * existente se mantiene como alternativa de acceso completa.
 * No se altera autenticación, roles ni control de permisos del CRM.
 */
type NavItem = { path: string; label: string; icon: typeof LayoutDashboard };
export default function TopNavigationV5({ onSignOut }: { onSignOut: () => void }) {
  const { role, data } = useCrm();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const container = useRef<HTMLElement>(null);
  const pending = data.opportunities.filter(o => !o.deletedAt && o.status !== 'Aceptada' && o.status !== 'Perdida').length;
  const main: NavItem[] = role === 'fabrica'
    ? [{ path:'/fabrica', label:'Mis pedidos', icon:PackageCheck }, { path:'/pedidos', label:'Pedidos', icon:PackageCheck }]
    : [
        {path:'/',label:'Inicio',icon:LayoutDashboard},
        {path:'/oportunidades',label:'Oportunidades',icon:Inbox},
        {path:'/presupuestos',label:'Presupuestos',icon:FileText},
        {path:'/clientes',label:'Clientes',icon:UsersRound},
        {path:'/pedidos',label:'Pedidos',icon:PackageCheck},
        {path:'/agenda',label:'Agenda',icon:CalendarDays}
      ];
  const secondary: NavItem[] = role === 'fabrica'
    ? [{path:'/configuracion/perfil',label:'Configuración',icon:Settings2}]
    : [
        {path:'/resultados',label:'Resultados e informes',icon:BarChart3},
        {path:'/finanzas',label:'Finanzas',icon:ChartPie},
        {path:'/comisiones',label:'Comisiones',icon:Wallet},
        {path:'/catalogo',label:'Catálogo',icon:Boxes},
        {path:'/transporte',label:'Transporte',icon:Truck},
        {path:'/configuracion/perfil',label:'Configuración',icon:Settings2}
      ];

  useEffect(() => { setMoreOpen(false); setAccountOpen(false); }, [location.pathname]);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setMoreOpen(false); setAccountOpen(false);
      }
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const active = (path: string) =>
    path === '/' ? location.pathname === '/' :
    location.pathname === path || location.pathname.startsWith(path + '/');
  const secondaryActive = secondary.some(item => active(item.path));
  return <header ref={container} className="crm5-header">
    <NavLink to={role === 'fabrica' ? '/fabrica' : '/'} className="crm5-logo" aria-label="Depofibra, ir al inicio">
      <img src="https://depofibra.com/images/depofibra_brand_assets/depofibra-logo-horizontal.png?v=20261113"
        width={512} height={84} decoding="async" alt="Depofibra"/>
      <span>CRM</span>
    </NavLink>
    <div className="crm5-vertical-line" aria-hidden="true"/>
    <nav className="crm5-main-navigation" aria-label="Navegación principal">
      {main.map(item => <NavLink key={item.path} to={item.path} end={item.path === '/'}
        className={'crm5-nav-link' + (active(item.path) ? ' is-current' : '')}>
        <span>{item.label}</span>
        {item.path === '/oportunidades' && pending > 0 && <small aria-label={pending + ' abiertas'}>{pending}</small>}
      </NavLink>)}
      <div className="crm5-menu-holder">
        <button type="button" className={'crm5-nav-link crm5-menu-button'+(moreOpen||secondaryActive?' is-current':'')}
          onClick={() => { setMoreOpen(v => !v); setAccountOpen(false); }}
          aria-expanded={moreOpen} aria-controls="crm5-more-menu">
          Más <ChevronDown size={14} aria-hidden="true"/>
        </button>
        {moreOpen && <nav className="crm5-popup-menu" id="crm5-more-menu" aria-label="Otras herramientas">
          <p>CONTROL Y HERRAMIENTAS</p>
          {secondary.map(item => <NavLink key={item.path} to={item.path}
            className={active(item.path)?'is-current':''}>
            <item.icon size={16} aria-hidden="true"/>
            <span>{item.label}</span>
          </NavLink>)}
        </nav>}
      </div>
    </nav>
    <div className="crm5-header-end">
      <span className="crm5-private-label">ENTORNO PRIVADO</span>
      <div className="crm5-menu-holder">
        <button type="button" className="crm5-account-trigger" aria-expanded={accountOpen}
          aria-controls="crm5-account-menu" onClick={() => { setAccountOpen(v=>!v); setMoreOpen(false); }}>
          <span className="crm5-account-symbol"><UserRound size={16}/></span>
          <span>{role === 'direccion' ? 'Dirección' : 'Fábrica'}</span>
          <ChevronDown size={13}/>
        </button>
        {accountOpen && <div className="crm5-popup-menu crm5-account-menu" id="crm5-account-menu">
          <p>CUENTA</p>
          <NavLink to="/configuracion/perfil"><UserRound size={16}/> Mi perfil</NavLink>
          <NavLink to="/configuracion/seguridad"><Settings2 size={16}/> Seguridad</NavLink>
          <button type="button" className="crm5-signout" onClick={() => { setAccountOpen(false); onSignOut(); }}>
            <LogOut size={16}/> Cerrar sesión
          </button>
        </div>}
      </div>
    </div>
  </header>;
}
