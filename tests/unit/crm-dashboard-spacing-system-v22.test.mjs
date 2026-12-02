import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../../'+file,import.meta.url), 'utf8');

test('four KPI cards have a dedicated in-flow body, separating numbers and gauges from footnotes', () => {
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.equal((jsx.match(/className="inventory-summary-card/g)||[]).length,4);
  assert.equal((jsx.match(/className="inventory-metric-body"/g)||[]).length,4);
  assert.match(css,/REG-CRM-V22-SPACING-SYSTEM-20261202/);
  assert.match(css,/\.inventory-summary-grid\.inventory-summary-reference \.inventory-metric-body \{/);
  assert.match(css,/\.inventory-summary-grid\.inventory-summary-reference \.inventory-metric-gauge \{\s*position:relative;/);
  assert.match(css,/\.inventory-summary-grid\.inventory-summary-reference \.inventory-metric-footer \{/);
  assert.match(css,/border-top:1px solid rgba\(126,161,190,.18\)/);
});

test('balanced space at dashboard, chart and table, with scroll only when content cannot fit', () => {
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(css,/\.inventory-dashboard \.inventory-dashboard-inner \{\s*gap:clamp\(19px,2\.65vh,28px\)/);
  assert.match(css,/\.inventory-main-grid \{\s*gap:clamp\(18px,1\.7vw,26px\)/);
  assert.match(css,/@media\(min-width:1200px\) and \(min-height:600px\)/);
  assert.match(css,/@media\(max-width:1199px\)/);
  assert.match(css,/@media\(max-width:620px\)/);
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css,/overflow-y:auto !important/);
});

test('no change to chart data, list filtering, routing, or the Depofibra brand colors',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/<ActivityLine opportunities=\{validOpportunities\}\/>/);
  assert.match(jsx,/<LatestOpportunities opportunities=\{validOpportunities\}\/>/);
  for(const path of ['/oportunidades','/presupuestos','/clientes','/pedidos']) assert.ok(jsx.includes(path));
  assert.match(css,/background:#002d59/);
  assert.match(css,/background:#01488e/);
  assert.match(css,/background:#eaf2fb !important/);
});
