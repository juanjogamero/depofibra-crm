import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(file)=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Microinteracciones del Dashboard admiten movimiento reducido y vista compacta',()=>{
  const css=read('src/crm-dashboard-quix-v22.css');
  const essentials=read('src/crm-dashboard-essentials-v22.css');
  assert.match(css,/REG-CRM-V22-MOTION-20261201/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
  assert.match(essentials,/@keyframes essential-bar-enter/);
  assert.match(essentials,/@media\(hover:hover\) and \(pointer:fine\)/);
  assert.match(essentials,/@media\(prefers-reduced-motion:reduce\)/);
  assert.match(essentials,/@media\(min-width:1180px\) and \(min-height:735px\)/);
  assert.match(essentials, /overflow:hidden !important/);
});
test('Gráfico con datos de registro y calendario interactivo sin datos ficticios',()=>{
  const src=read('src/pages/Dashboard.tsx');
  assert.match(src,/<QuickSearch\/>/);
  assert.match(src,/<FocusRequests opportunities=\{live\}\/>/);
  assert.match(src,/<MiniCalendar tasks=\{data\.tasks\}\/>/);
  assert.match(src,/key=\{year\+"-"\+m\}/);
  assert.match(src,/receivedAt\|\|o\.createdAt/);
  assert.match(src,/const count=opportunities\.filter/);
  assert.match(src,/setPeriod\(event\.target\.value as PeriodMode\)/);
  assert.doesNotMatch(src,/148\.600|27%|Últimas 8 semanas.*42/);
});
