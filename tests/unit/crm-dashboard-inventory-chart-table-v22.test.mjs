import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Referencia zona 2: única gráfica verde/limón con tooltip, filtros inferiores y datos reales',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(src,/inventory-chart-panel inventory-chart-refined/);
  assert.match(src,/inventory-chart-legend/);
  assert.match(src,/inventory-floating-tooltip/);
  assert.match(src,/inventory-chart-controls/);
  assert.match(src,/inventory-periods/);
  assert.match(src,/setPeriod\('weeks'\)/);
  assert.match(src,/setPeriod\('days'\)/);
  assert.match(src,/setPeriod\('months'\)/);
  assert.match(src,/const count=opportunities\.filter/);
  assert.match(src,/receivedAt\|\|o\.createdAt/);
  assert.match(src,/onMouseEnter=\{\(\)=>setHover\(i\)\}/);
  assert.match(css,/REG-CRM-V22-CHART-TABLE-FIT-0212/);
  assert.match(css,/\.inventory-chart-legend/);
  assert.match(css,/\.inventory-chart-controls/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});

test('Referencia zona 3: pestañas funcionales filtran por estados y preservan fichas',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(src,/type OpportunityFilter='all'\|'new'\|'quote'\|'followup'\|'closed'/);
  assert.match(src,/setFilter\(item\.key\)/);
  assert.match(src,/o\.status==='Nueva'/);
  assert.match(src,/o\.status==='Por presupuestar'/);
  assert.match(src,/o\.status==='Seguimiento'/);
  assert.match(src,/o\.status==='Aceptada'\|\|o\.status==='Perdida'/);
  assert.match(src,/const latest=filtered\.slice\(0,20\)/);
  assert.match(src,/to=\{'\/oportunidades\/'\+o\.id\}/);
  assert.match(src,/aria-live="polite"/);
  assert.match(css,/inventory-table-filters/);
  assert.match(css,/inventory-list-rows/);
});

test('Escritorio con una pantalla, sin esconder datos; móvil scroll permitido',()=>{
  const css=read('src/crm-dashboard-inventory-v22.css');
  const app=read('src/App.tsx');
  assert.match(css,/@media\(min-width:1100px\) and \(min-height:600px\)/);
  assert.match(css,/overflow:hidden !important/);
  assert.match(css,/\.inventory-latest-refined \.inventory-list-rows \{/);
  assert.match(css,/overflow-y:auto/);
  assert.match(css,/@media \(max-width:1099px\), \(max-height:599px\)/);
  assert.match(app, /<Sidebar mobileOpen=/);
  assert.match(app, /dashboardActions={<CrmTopActions/);
  assert.match(css, /grid-template-columns:\s*minmax\(0,1\.08fr\) minmax\(0,1fr\)/);
});


test('Últimas oportunidades tiene un indicador visible, proporcional y arrastrable solo con desbordamiento',()=>{
  const src=read('src/pages/Dashboard.tsx'),css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(src,/const hasOverflow=scrollMetrics.height>0&&maxScroll>1/);
  assert.match(src,/\{hasOverflow&&<div className="inventory-list-scroll-rail" role="scrollbar"/);
  assert.match(src,/onScroll=\{syncRows\}/);
  assert.match(src,/new ResizeObserver\(syncRows\)/);
  assert.match(src,/setPointerCapture\(event.pointerId\)/);
  assert.match(src,/onKeyDown=\{scrollKey\}/);
  assert.match(css,/\.inventory-table-wrap\.has-rows-overflow/);
  assert.match(css,/\.inventory-list-scroll-thumb/);
});


test('La tabla de Inicio comparte diseño comercial y reserva espacio real a la barra',()=>{
 const src=read('src/pages/Dashboard.tsx'),css=read('src/crm-dashboard-inventory-v22.css');
 const style=css.slice(css.indexOf('REG-CRM-V22-DASHBOARD-COMMERCIAL-TABLE-0212'));
 assert.match(style,/grid-template-columns:minmax\(0,1fr\) 12px/);
 assert.match(style,/grid-column:2;grid-row:2/);
 assert.match(style,/background:#f1f3f5/);
 assert.match(style,/min-height:64px/);
 assert.match(src,/className="inventory-product-cell"[^\n]*<strong>\{o.product\}<\/strong>/);
 assert.doesNotMatch(src,/scrollMetrics\.offset/);
});
