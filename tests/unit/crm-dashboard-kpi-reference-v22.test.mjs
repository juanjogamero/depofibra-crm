import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(file)=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Fila KPI fiel a referencia: cuatro tarjetas alineadas con una oscura y dos gauges',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/inventory-summary-reference/);
  assert.match(jsx,/inventory-summary-card is-primary/);
  assert.match(jsx,/inventory-summary-card has-gauge gauge-lime/);
  assert.match(jsx,/inventory-summary-card has-gauge gauge-rose/);
  assert.equal((jsx.match(/className="inventory-summary-card/g)||[]).length,4);
  assert.match(css,/REG-CRM-V22-KPI-REFERENCE-0212/);
  assert.match(css,/grid-template-columns: repeat\(4, minmax\(0,1fr\)\)/);
  assert.match(css,/background: #262628/);
  assert.match(jsx,/strokeDasharray=\{customerOrderPercent\+' 100'\}/);
});
test('Las cifras derivan de estados y vínculos explícitos, no porcentajes inventados',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  assert.match(jsx,/status==='Nueva'/);
  assert.match(jsx,/status==='Enviado'/);
  assert.match(jsx,/relatedCustomerIds\.has\(c\.id\)/);
  assert.match(jsx,/o\.factory==='Entregado'/);
  assert.match(jsx,/customerOrderPercent=data\.customers\.length\?Math\.round/);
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
