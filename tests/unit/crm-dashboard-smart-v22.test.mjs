import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Dashboard comercial conserva cuatro indicadores, actividad y últimas oportunidades',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(src,/inventory-dashboard/);
  assert.match(src,/Oportunidades nuevas/);
  assert.match(src,/newOpportunities=validOpportunities\.filter\(o=>o\.status==='Nueva'\)/);
  for(const name of ['Presupuestos','Ventas confirmadas','Pedidos entregados','Clientes'])assert.ok(src.includes(name));
  assert.match(src,/<ActivityLine opportunities=\{validOpportunities\}\/>/);
  assert.match(src,/<LatestOpportunities opportunities=\{validOpportunities\}\/>/);
  assert.doesNotMatch(src,/<MiniCalendar|<FocusRequests|<OpportunityActivity|<FollowUpSummary/);
  assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css,/grid-template-columns:minmax\(0,1\.07fr\) minmax\(0,1fr\)/);
  assert.match(css,/border-top-left-radius:28px/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
});

test('Dashboard mantiene búsqueda por icono, fecha/hora y navegación',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const top=read('src/App.tsx');
  assert.match(src,/searchRef\.current\?\.focus/);
  assert.doesNotMatch(top,/openSidebarSearch|Buscar en CRM/);
  assert.match(src,/toLocaleTimeString\('es-ES'/);
  for(const route of ['/oportunidades','/presupuestos','/clientes','/pedidos']) assert.ok(src.includes(route));
  assert.match(src,/data\.opportunities\.filter\(o=>!o\.deletedAt\)/);
  assert.match(src,/data\.quotes\.length/);
  assert.match(src,/data\.customers\.length/);
  assert.match(src,/data\.orders\.length/);
});
