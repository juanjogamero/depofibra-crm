import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('El tooltip es HTML, nítido, oculto por defecto y el gráfico completo capta el ratón',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/className="inventory-chart-stage"/);
  assert.match(jsx,/onMouseMove=\{event=>\{/);
  assert.match(jsx,/moveOnPlot\(event\.clientX,rect\.left,rect\.width\)/);
  assert.match(jsx,/onMouseLeave=\{\(\)=>setHover\(null\)\}/);
  assert.match(jsx,/selectedPoint&&selectedBin&&<div className=/);
  assert.match(jsx,/inventory-floating-tooltip/);
  assert.match(css,/REG-CRM-V22-READABILITY-HOVER-0212/);
  assert.match(css,/inventory-chart-stage svg/);
  assert.match(css,/pointer-events:none/);
  assert.match(css,/inventory-floating-tooltip strong/);
  assert.match(css,/animation:none !important/);
  assert.doesNotMatch(jsx,/<text x=/);
});

test('Menos filas visibles, desplazamiento exclusivo del listado, cabecera compacta',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/const latest=filtered\.slice\(0,20\)/);
  assert.match(css,/\.inventory-latest-refined \.inventory-list-rows \{/);
  assert.match(css,/max-height:206px/);
  assert.match(css,/overflow-y:auto/);
  assert.match(css,/\.inventory-dashboard-header p \{display:none;\}/);
  assert.match(css,/background:#e9eef2 !important/);
  assert.match(css,/box-shadow:0 9px 24px/);
});
