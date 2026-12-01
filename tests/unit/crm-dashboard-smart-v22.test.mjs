import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Dashboard con tres módulos superiores e inferiores conserva operaciones existentes',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-smart-v22.css');
  assert.match(src,/smart-dashboard/);
  assert.match(src,/<MonthlyActivity opportunities=\{liveOpportunities\}\/>/);
  assert.match(src,/<FocusRequests opportunities=\{liveOpportunities\}\/>/);
  assert.match(src,/<MiniCalendar tasks=\{data\.tasks\}\/>/);
  assert.match(src,/<FollowUpSummary opportunities=\{open\}\/>/);
  for (const route of ['/oportunidades','/presupuestos','/clientes','/agenda']) {
    assert.ok(src.includes(route),'Debe conservar navegación a '+route);
  }
  assert.match(css,/grid-template-columns: minmax\(0,\.98fr\) minmax\(0,1\.25fr\) minmax\(0,\.98fr\)/);
  assert.match(css,/grid-template-columns: minmax\(0,1\.52fr\) minmax\(0,1\.02fr\) minmax\(0,\.98fr\)/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
});
test('Cabecera icon-only sin tira blanca conecta a búsqueda real',()=>{
  const src=read('src/CrmTopActions.tsx');
  const dash=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-smart-v22.css');
  assert.match(src,/crm-topbar-search/);
  assert.match(src,/depofibra:focus-dashboard-search/);
  assert.match(dash,/searchRef\.current\?\.focus/);
  assert.match(css,/background: transparent !important/);
  assert.match(css,/crm-topbar-bell/);
  assert.match(css,/crm-topbar-avatar-button/);
});
