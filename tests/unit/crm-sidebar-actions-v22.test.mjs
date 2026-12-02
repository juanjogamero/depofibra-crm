import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Alta permanece en el lateral; búsqueda lateral retirada; avisos y perfil junto a la fecha',()=>{
  const app=read('src/App.tsx'),dash=read('src/pages/Dashboard.tsx'),top=read('src/CrmTopActions.tsx');
  assert.match(app,/className="sidebar-quick-create"/);
  assert.match(app,/to="\/oportunidades\?nueva=1"/);
  assert.doesNotMatch(app,/className="nav-link sidebar-search-action"|Buscar en CRM/);
  assert.doesNotMatch(app,/<SidebarNotifications|className="sidebar-account-trigger"/);
  assert.match(app,/dashboardActions={<CrmTopActions/);
  assert.match(app,/className="crm-global-utility"/);
  assert.match(dash,/inventory-header-utilities/);
  assert.match(dash,/\{headerActions\}/);
  assert.match(top,/crm-topbar-bell/);
  assert.match(top,/crm-profile-chevron/);
  assert.match(top,/onSignOut\(\)/);
});

test('El centro superior conserva los avisos reales y el marcado como leído',()=>{
  const source=read('src/CrmTopActions.tsx');
  assert.match(source,/data\.orderAlerts/);
  assert.match(source,/data\.opportunities/);
  assert.match(source,/data\.tasks/);
  assert.match(source,/markOrderAlertRead\(notice\.alertId\)/);
  assert.match(source,/aria-expanded=/);
  assert.match(source,/event\.key === 'Escape'/);
});

test('Se conservan los roles y la búsqueda original',()=>{
  const app=read('src/App.tsx'),dash=read('src/pages/Dashboard.tsx');
  assert.match(app,/role==='direccion'&&<NavLink to="\/oportunidades\?nueva=1"/);
  assert.doesNotMatch(app,/openSidebarSearch|searchRequested/);
  assert.match(dash,/searchRef\.current\?\.focus/);
});
