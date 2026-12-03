import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('fecha y hora son dos elementos tipográficos sin módulos ni iconos',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/<time className="inventory-date-label"/);
  assert.match(jsx,/<time className="inventory-hour-label"/);
  assert.match(jsx,/className="inventory-date-divider"/);
  const header=jsx.slice(jsx.indexOf('<div className="inventory-date-time"'),jsx.indexOf('{headerActions}',jsx.indexOf('<div className="inventory-date-time"')));assert.ok(header.includes('inventory-date-label'));assert.doesNotMatch(header,/<CalendarDays/);
  assert.doesNotMatch(header,/<Clock3/);
  assert.match(css,/REG-CRM-V22-NEUTRAL-DETAIL-20261202/);
  assert.match(css,/\.inventory-dashboard \.inventory-date-time \{\s*display:flex;[\s\S]*?background:transparent !important;/);
});

test('la tabla no estira una fila y se adapta a cero o una oportunidad',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/latest\.length<=1\?' is-sparse':''/);
  assert.match(jsx,/setFilter\(item\.key\)/);
  assert.match(jsx,/filtered\.slice\(0,20\)/);
  assert.match(css,/\.inventory-main-grid > \.inventory-latest-refined\.is-sparse \{/);
  assert.match(css,/align-self:start/);
  assert.match(css,/\.inventory-latest-refined\.is-sparse \.inventory-opportunity-row \{/);
  assert.match(css,/flex:0 0 56px/);
  assert.match(css,/\.inventory-latest-refined \.inventory-opportunity-row,[\s\S]*?flex:0 0 auto/);
});

test('fondo gris neutro y tabla editorial: el azul corporativo se usa como acento',()=>{
  const css=read('src/crm-dashboard-inventory-v22.css');
  const mark=css.indexOf('REG-CRM-V22-NEUTRAL-DETAIL-20261202');
  assert.ok(mark>=0);
  const recent=css.slice(mark);
  assert.match(recent,/background:#f4f5f6 !important/);
  assert.match(recent,/background:#fff/);
  assert.match(recent,/border-bottom:1px solid #e5e9ec/);
  assert.match(recent,/border-bottom:2px solid #01488e/);
  assert.match(recent,/\.inventory-metric-footer \{/);
  assert.match(recent,/\.inventory-summary-card\.is-primary \{/);
});
