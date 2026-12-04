import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('V31 conserva composición de Inicio y aplica el gradiente al lienzo propio',()=>{
 const css=read('src/crm-dashboard-sales-v25.css'), src=read('src/pages/Dashboard.tsx');
 assert.match(css,/#root \.app-root>\.app-body\.is-dashboard>\.app-main:has\(>\.df-dashboard-sales-v25\)\s*\{[^}]*background-image:radial-gradient/);
 assert.equal((src.match(/className="inventory-summary-card/g)||[]).length,4);
 assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));
 assert.ok(css.includes('grid-template-columns:minmax(0,1.12fr) minmax(0,1fr)'));
 assert.ok(css.includes('@container df-sales (max-width:760px)'));
});
test('V31 respeta movimiento reducido y alto contraste; no anima el fondo',()=>{
 const css=read('src/crm-dashboard-sales-v25.css');
 const finish=css.slice(css.indexOf('REG-CRM-V31-DASHBOARD-CORPORATIVO'));
 assert.ok(finish.includes('@media (prefers-reduced-motion:reduce)'));
 assert.ok(finish.includes('transition:none!important;animation:none!important'));
 assert.ok(finish.includes('@media (forced-colors:active)'));
 assert.ok(finish.includes('@media (hover:hover) and (pointer:fine)'));
 assert.ok(!finish.includes('@keyframes'));
 assert.ok(!finish.includes('transform:'));
 assert.ok(finish.includes('button[aria-pressed="true"]'));
});
