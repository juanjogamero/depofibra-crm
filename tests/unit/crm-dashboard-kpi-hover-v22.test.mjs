import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Las cuatro tarjetas conservan flecha y enlaces; hover rota el icono sin desplazar la tarjeta',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.equal((jsx.match(/className="inventory-summary-card/g)||[]).length,4);
  assert.equal((jsx.match(/className="inventory-metric-arrow"/g)||[]).length,4);
  assert.match(css,/REG-CRM-V22-KPI-ARROW-HOVER-20261202/);
  const added=css.slice(css.indexOf('REG-CRM-V22-KPI-ARROW-HOVER-20261202'));
  assert.match(added,/\.inventory-metric-arrow > svg/);
  assert.match(added,/transform:rotate\(45deg\) translateX\(1px\)/);
  assert.match(added,/\.inventory-summary-card:hover \.inventory-metric-arrow/);
  assert.match(added,/\.inventory-summary-card:focus-visible \.inventory-metric-arrow/);
  assert.match(added,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(added,/transition:none !important/);
});
