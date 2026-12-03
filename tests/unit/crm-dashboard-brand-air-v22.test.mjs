import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(path)=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Header date/time is minimalist, text-only and without decorative boxes',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/inventory-date-time/);
  assert.match(jsx,/inventory-date-label/);
  assert.match(jsx,/inventory-hour-label/);
  assert.doesNotMatch(jsx,/<CalendarDays size=\{18\}/);
  assert.doesNotMatch(jsx,/<Clock3 size=\{18\}/);
  assert.match(css,/REG-CRM-V22-NEUTRAL-DETAIL-20261202/);
  assert.match(css,/background:transparent !important/);
  assert.match(css,/REG-CRM-V22-BRAND-AIR-20261202/);
  assert.match(css,/grid-template-rows:minmax\(62px,9vh\) auto minmax\(0,1fr\)/);
  assert.match(css,/\.inventory-date-divider/);
});

test('Latest opportunities fill the panel with internal scrolling and no invented records',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(jsx,/const latest=filtered\.slice\(0,20\)/);
  assert.match(jsx,/opportunities\.sort|sorted=\[\.\.\.opportunities\]/);
  assert.match(css,/\.inventory-latest-refined \.inventory-list-rows \{/);
  assert.match(css,/max-height:none !important/);
  assert.match(css,/overflow-y:auto !important/);
  assert.match(css,/flex:1 0 47px/);
  assert.match(css,/@media \(min-width:1100px\) and \(min-height:600px\)/);
});

test('Dashboard primarily uses Depofibra blues, not reference lime/pink',()=>{
  const jsx=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(css,/background:#eaf2fb !important/);
  assert.match(css,/background:#002d59/);
  assert.match(css,/background:#01488e/);
  const current=read('src/crm-dashboard-sales-v25.css');
  assert.match(current,/background:#01488e!important/);
  assert.match(current,/background:#b3d6f3/);
  assert.match(jsx,/stroke="#166eb4"/);
  assert.match(css,/box-shadow:0 10px 26px rgba\(0,45,89/);
});
