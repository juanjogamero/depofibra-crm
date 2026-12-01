import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Dashboard esencial conserva una gráfica, resumen, entradas, calendario y presupuestos',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-essentials-v22.css');
  assert.match(src,/essentials-dashboard/);
  assert.match(src,/<OpportunityActivity opportunities=\{live\}\/>/);
  assert.match(src,/<FocusRequests opportunities=\{live\}\/>/);
  assert.match(src,/<MiniCalendar tasks=\{data\.tasks\}\/>/);
  assert.match(src,/Resumen comercial/);
  assert.match(src,/Nuevas hoy/);
  assert.match(src,/Seguimientos por atender/);
  assert.match(src,/Por presupuestar/);
  assert.match(src,/Presupuestos/);
  assert.match(src,/Últimas 8 semanas/);
  assert.match(src,/Últimos 8 días/);
  assert.match(src,/toLocaleTimeString\('es-ES'/);
  for(const path of ['/oportunidades','/presupuestos','/agenda']) assert.ok(src.includes(path));
  assert.match(css,/grid-template-columns: minmax\(0, \.91fr\) minmax\(0, 1\.16fr\)/);
  assert.match(css,/grid-template-columns: minmax\(0,1\.45fr\) minmax\(0,\.92fr\) minmax\(0,\.78fr\)/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
test('Cabecera icon-only, búsqueda y notificaciones se preservan',()=>{
  const top=read('src/CrmTopActions.tsx');
  const dash=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-smart-v22.css');
  assert.match(top,/crm-topbar-search/);
  assert.match(top,/depofibra:focus-dashboard-search/);
  assert.match(dash,/searchRef\.current\?\.focus/);
  assert.match(css,/background: transparent !important/);
  assert.match(css,/crm-topbar-bell/);
  assert.match(css,/crm-topbar-avatar-button/);
});
