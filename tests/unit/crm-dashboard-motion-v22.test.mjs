import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=(file)=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Gráfica lineal interactiva, datos reales, filtros y movimiento reducido',()=>{
  const src=read('src/pages/Dashboard.tsx');
  const css=read('src/crm-dashboard-inventory-v22.css');
  assert.match(src,/type ChartPeriod='weeks'\|'days'\|'months'/);
  assert.match(src,/setPeriod\('weeks'\)/);
  assert.match(src,/setPeriod\('days'\)/);
  assert.match(src,/setPeriod\('months'\)/);
  assert.match(src,/graphPath/);
  assert.match(src,/setHover\(i\)/);
  assert.match(src,/receivedAt\|\|o\.createdAt/);
  assert.match(css,/@keyframes inventory-line-enter/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/@media \(hover:hover\) and \(pointer:fine\)/);
  assert.doesNotMatch(src,/148\.600|27%|VISA|Saldo total/);
});
test('Las últimas oportunidades se ordenan por fecha y abren su expediente',()=>{
  const src=read('src/pages/Dashboard.tsx');
  assert.match(src,/sort\(\(a,b\)=>/);
  assert.match(src,/\(b\.receivedAt\|\|b\.createdAt\)\.localeCompare\(a\.receivedAt\|\|a\.createdAt\)/);
  assert.match(src,/\/oportunidades\/'\+o\.id/);
  assert.match(src,/opportunityTone\(o\.status\)/);
  assert.match(src,/slice\(0,20\)/);
});
