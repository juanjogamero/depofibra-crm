import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Alta, avisos y perfil están en el sidebar; la cabecera anterior no se renderiza',()=>{
  const app=read('src/App.tsx');
  const css=read('src/crm-sidebar-actions-v22.css');
  assert.match(app, /className="sidebar-quick-create"/);
  assert.match(app, /to="\/oportunidades\/nueva"/);
  assert.match(app, /<SidebarNotifications collapsed=\{collapsed\} closeMobile=\{onClose\}\/>/);
  assert.match(app, /className="sidebar-bottom sidebar-account-bottom"/);
  assert.match(app, /className="sidebar-account-trigger"/);
  assert.match(app, /className="sidebar-account-logout"/);
  assert.doesNotMatch(app, /<CrmTopActions/);
  assert.match(css, /\.sidebar\.sidebar-reference \.sidebar-bottom\.sidebar-account-bottom/);
  assert.match(css, /display:block !important/);
});

test('El centro lateral conserva los avisos reales y el marcado como leído',()=>{
  const source=read('src/SidebarNotifications.tsx');
  assert.match(source, /data\.orderAlerts/);
  assert.match(source, /data\.opportunities/);
  assert.match(source, /data\.tasks/);
  assert.match(source, /markOrderAlertRead\(notice\.alertId\)/);
  assert.match(source, /createPortal/);
  assert.match(source, /aria-expanded=\{open\}/);
  assert.match(source, /event\.key === 'Escape'/);
});

test('Búsqueda, roles y salida conservan sus rutas sin controles en la cabecera',()=>{
  const app=read('src/App.tsx');
  const dash=read('src/pages/Dashboard.tsx');
  const topCSS=read('src/crm-topbar-actions-v22.css');
  assert.match(app, /role==='direccion'&&<NavLink to="\/oportunidades\/nueva"/);
  assert.match(app, /role==='direccion'&&<button type="button" className="nav-link sidebar-search-action"/);
  assert.match(app, /depofibra:focus-dashboard-search/);
  assert.match(dash, /searchRef\.current\?\.focus/);
  assert.match(app, /onSignOut\(\)/);
  assert.doesNotMatch(topCSS, /\.sidebar\.sidebar-reference \.sidebar-bottom\.sidebar-account-bottom \{ display: none !important; \}/);
});
