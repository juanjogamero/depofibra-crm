import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(file)=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Fila KPI fiel a referencia: cuatro tarjetas alineadas con una azul y una minigráfica real',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-sales-v25.css');
  assert.match(jsx,/inventory-summary-reference/);
  assert.match(jsx,/inventory-summary-card is-primary/);
  assert.match(jsx,/inventory-summary-card df-sales-amount/);
  assert.match(jsx,/inventory-summary-card df-sales-spark/);
  assert.equal((jsx.match(/className="inventory-summary-card/g)||[]).length,4);
  assert.match(css,/REG-CRM-V25-DASHBOARD-SALESMONK/);
  assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));
  assert.ok(css.includes('background:#01488e!important'));
  assert.ok(jsx.includes('data.orders.filter(o=>o.createdAt.slice(0,7)===month).length'));
});
test('Las cifras derivan de estados y vínculos explícitos, no porcentajes inventados',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  assert.match(jsx,/status==='Nueva'/);
  assert.match(jsx,/status==='Enviado'/);
  assert.match(jsx,/relatedCustomerIds\.has\(c\.id\)/);
  assert.match(jsx,/o\.factory==='Entregado'/);
  assert.ok(jsx.includes('data.customers.filter(c=>relatedCustomerIds.has(c.id)).length'));
  assert.ok(jsx.includes('data.orders.reduce((sum,o)=>sum+(Number.isFinite(o.amount)?o.amount:0),0)'));
  assert.match(jsx,/deliveredPercent=data\.orders\.length\?Math\.round/);
  assert.doesNotMatch(jsx,/\+\s*17\.8%|\+\s*12\.8%|2,580|2,380/);
});
test('En esta fase no se sustituyen el gráfico ni la tabla de oportunidades',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  assert.match(jsx,/<ActivityLine opportunities=\{validOpportunities\}\/>/);
  assert.match(jsx,/<LatestOpportunities opportunities=\{validOpportunities\}\/>/);
  assert.match(jsx,/function ActivityLine\(/);
  assert.match(jsx,/function LatestOpportunities\(/);
});
