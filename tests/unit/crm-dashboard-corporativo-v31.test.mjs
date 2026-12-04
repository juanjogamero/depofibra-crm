import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('V31 conserva composición de Inicio y aplica el gradiente al lienzo propio',()=>{
 const css=read('src/crm-dashboard-sales-v25.css'), src=read('src/pages/Dashboard.tsx');
 assert.match(css,/#root \.app-root>\.app-body\.is-dashboard>\.app-main:has\(>\.df-dashboard-sales-v25\)\s*\{[^}]*background-image:var\(--crm-atmosphere-image,none\)/);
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

test('V32 centraliza el fondo en todas las rutas de Dirección y Oficina sin pintar los paneles',()=>{
 const css=read('src/crm-atmosphere-v32.css'), main=read('src/main.tsx');
 assert.ok(main.indexOf("import './crm-atmosphere-v32.css'")>main.indexOf("import './crm-phone-v28.css'"));
 assert.ok((css.match(/radial-gradient\(ellipse/g)||[]).length>=8);
 assert.ok(css.includes('.app-main#main-content,'));
 assert.ok(css.includes('#root:has(>.crm-office-mobile)'));
 assert.ok(css.includes('.app-main#main-content>.page,'));
 assert.ok(css.includes('.page.crm-record-v22 .crm-op-workspace'));
 assert.ok(css.includes('background:transparent!important'));
 assert.ok(css.includes('@media (max-width:767px)'));
 assert.ok(css.includes('@media (forced-colors:active), print'));
 assert.ok(css.includes('--crm-atmosphere-image:none'));
 assert.ok(!css.includes('.crm-real-login'));
 assert.ok(!css.includes('@keyframes'));
 assert.ok(!css.split('REG-CRM-V33-LIQUID-GLASS')[0].includes('backdrop-filter'));
});

test('V32.1 distribuye manchas en las zonas superior, central e inferior del lienzo',()=>{
 const css=read('src/crm-atmosphere-v32.css');
 const desktop=css.slice(0,css.indexOf('@media (max-width:767px)'));
 for(const marker of ['at 15% 14%','at 79% 9%','at 91% 43%','at 36% 49%','at 7% 75%','at 69% 86%','at 96% 98%','background-size:100% 100%!important','background-attachment:scroll!important','background-color:rgba(255,255,255,.52)!important'])assert.ok(desktop.includes(marker),marker);
 assert.ok(css.includes('at 5% 53%'));
 assert.ok(css.includes('at 95% 77%'));
 assert.ok(css.includes('.inventory-dashboard-inner {'));
});

test('V33 glass mantiene fondo V32 y limita efectos a pantalla con respaldo accesible',()=>{
 const css=read('src/crm-atmosphere-v32.css').split('REG-CRM-V33-LIQUID-GLASS')[1];
 assert.ok(css);
 for(const marker of ['@media screen and (forced-colors:none)','@supports','backdrop-filter:blur(18px) saturate(155%)','background-color:var(--df-glass-fill)!important','prefers-reduced-transparency:reduce','inventory-summary-card:not(.is-primary)']) assert.ok(css.includes(marker),marker);
 assert.ok(!/\b(?:padding|margin|width|height|display|position|grid-template-columns|border-radius)\s*:/.test(css));
 assert.ok(!css.includes('.crm-real-login'));
});

test('V33.1 supera fondos opacos y conserva contraste y selección de filas',()=>{
 const css=read('src/crm-atmosphere-v32.css').split('REG-CRM-V33-LIQUID-GLASS')[1];
 for(const marker of ['rgba(244,251,255,.38)','--df-glass-fill:transparent','#root #main-content .df-dashboard-sales-v25 :is(.df-sales-panel,.inventory-chart-refined,.inventory-latest-refined)','op-reference-canvas :is(.op-table-panel,.op-data-table,.op-table-scroll)','background-color:var(--df-glass-row)!important',':not(:hover):not(:focus-within):not([aria-selected="true"])','backdrop-filter:none']) assert.ok(css.includes(marker),marker);
 assert.ok(css.includes('--df-glass-fill:#fff'));
});
