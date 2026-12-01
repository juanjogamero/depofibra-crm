import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('El movimiento V22 se limita al Dashboard y preserva el ajuste en escritorio', () => {
  const css = read('src/crm-dashboard-quix-v22.css');
  assert.match(css, /REG-CRM-V22-QUIX-FIT-20261201/);
  assert.match(css, /REG-CRM-V22-MOTION-20261201/);
  assert.match(css, /@keyframes quix-v22-arrive/);
  assert.match(css, /@keyframes quix-v22-bar-rise/);
  assert.match(css, /@keyframes quix-v22-line-draw/);
  assert.match(css, /@keyframes quix-v22-month-in/);
  assert.match(css, /@media \(min-width: 1000px\) and \(min-height: 690px\)/);
  assert.match(css, /\.quix-dashboard \.quix-bottom-grid \.focus-request-row/);
  assert.match(css, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /animation: none !important;/);
  assert.match(css, /transition: none !important;/);
});

test('El Dashboard conserva rutas, tareas, lista y datos verificados en gráficos', () => {
  const tsx = read('src/pages/Dashboard.tsx');
  assert.match(tsx, /<QuickSearch\/>/);
  assert.match(tsx, /<FocusRequests opportunities=\{liveOpportunities\}\/>/);
  assert.match(tsx, /<MiniCalendar tasks=\{data\.tasks\}\/>/);
  assert.match(tsx, /to="\/oportunidades"/);
  assert.match(tsx, /to="\/presupuestos"/);
  assert.match(tsx, /data-hint=\{m\.label/);
  assert.match(tsx, /key=\{year\+"-"\+m\}/);
  assert.match(tsx, /m\.count/);
});
