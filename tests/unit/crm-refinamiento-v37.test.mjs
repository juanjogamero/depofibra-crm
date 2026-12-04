import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('V37: títulos, buscador y filtros de Agenda sobre los componentes existentes',()=>{
 const css=read('src/crm-refinamiento-v37.css'), main=read('src/main.tsx');
 const dashboard=read('src/pages/Dashboard.tsx'), management=read('src/pages/Management.tsx');
 assert.ok(main.indexOf("import './crm-refinamiento-v37.css'")>main.indexOf("import './crm-atmosphere-v32.css'"));
 for(const marker of ['df-sales-topbar','inventory-dashboard-search','focus-search-field']) {
  assert.ok(dashboard.includes(marker));assert.ok(css.includes(marker));
 }
 for(const marker of ['agenda-min-tabs','agenda-pro-pills','agenda-pro-tasks-tools','agenda-pro-task-search','agenda-pro-notes-search']) {
  assert.ok(management.includes(marker));assert.ok(css.includes(marker));
 }
 assert.ok(css.includes('padding:16px 0 12px!important'));
 assert.ok(css.includes('color:#01488e!important'));
 assert.ok(css.includes('button:focus-visible'));
 assert.ok(css.includes('[aria-pressed="true"]'));
 assert.ok(css.includes('border-top-left-radius:0!important'));
 assert.ok(css.includes('forced-colors:none'));
 assert.doesNotMatch(css,/backdrop-filter|@keyframes|display\s*:\s*none|\.crm-real-login/);
});
test('V37: gráficos y mapa compactos sin retirar las funciones ni las nueve rutas',()=>{
 const css=read('src/crm-refinamiento-v37.css');
 const map=read('src/pages/ResultsIberiaMap.tsx'),trend=read('src/pages/ResultsTrendReport.tsx');
 for(const marker of ['ri-geo-svg','ri-geo-zoom','ri-geo-body']) {assert.ok(map.includes(marker));assert.ok(css.includes(marker));}
 for(const marker of ['ri-trend-chart','ri-trend-chart-scroll']) {assert.ok(trend.includes(marker));assert.ok(css.includes(marker));}
 assert.ok(css.includes('max-width:560px!important'));
 assert.ok(css.includes('max-height:345px!important'));
 assert.ok(css.includes('max-width:820px'));
 assert.ok(css.includes('max-height:310px'));
 assert.ok(css.includes('overflow-x:auto!important'));
 assert.ok(css.includes('@container reports-v26 (max-width:780px)'));
 for(const marker of ['ri-panel','ri-study-section','ri-digital-report','ri-trend-report','ri-geo-card'])assert.ok(css.includes(marker));
});

test('V37.1 comparte cabecera y márgenes de los tres listados sin imponer altura de tabla',()=>{
 const css=read('src/crm-refinamiento-v37.css').split('REG-CRM-V37-1-LISTADOS-ALINEADOS')[1];
 const sales=read('src/pages/Sales.tsx'),ops=read('src/pages/Operations.tsx');
 assert.ok(sales.includes('page page-opportunities op-products-reference-v22'));
 assert.ok(ops.includes('page-clients op-products-reference-v22 op-reference-related'));
 assert.ok(ops.includes('page-orders op-products-reference-v22 op-reference-related'));
 for(const marker of [':is(:not(.op-reference-related),.page-clients,.page-orders)','padding:20px clamp(20px,2.1vw,32px) 14px!important','margin:0 0 10px!important','margin:0 0 12px!important','scrollbar-gutter:stable','@media(max-width:840px)'])assert.ok(css.includes(marker),marker);
 assert.doesNotMatch(css,/\.op-data-table|\.op-table-scroll|\.op-table-panel|display\s*:\s*none/);
});
