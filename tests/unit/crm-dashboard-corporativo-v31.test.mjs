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

test('V35.2 mantiene focos localizados sobre blanco sin glass',()=>{
 const css=read('src/crm-atmosphere-v32.css'), main=read('src/main.tsx');
 assert.ok(main.indexOf("import './crm-atmosphere-v32.css'")>main.indexOf("import './crm-phone-v28.css'"));
 for(const marker of ['--crm-atmosphere-base:#ffffff','--crm-atmosphere-image:none','.app-main#main-content,','#root:has(>.crm-office-mobile)','.app-main#main-content>.page,','.page.crm-record-v22 .crm-op-workspace','background:transparent!important','background-color:#fff!important','@media (forced-colors:active), print','--crm-atmosphere-base:Canvas']) assert.ok(css.includes(marker),marker);
 for(const marker of ['backdrop-filter','--df-glass','@keyframes','.crm-real-login']) assert.ok(!css.includes(marker),marker);
 assert.equal((css.match(/radial-gradient\(ellipse/g)||[]).length,13);
 for(const color of ['#b3c5d6','#a8bdcf','#afc2d4']) assert.ok(css.includes(color),color);
 assert.ok(css.includes('@media (max-width:767px)'));
 assert.ok(!/(?:^|[;{}])\s*(?:padding|margin|width|height|display|position|grid-template-columns|border-radius)\s*:/.test(css.split('/* REG-CRM-V35-CABECERA-INTEGRADA')[0]));
});

test('V35 integra las utilidades superiores sin franja ni controles nuevos',()=>{
 const css=read('src/crm-atmosphere-v32.css').split('/* REG-CRM-V35-CABECERA-INTEGRADA')[1];
 const app=read('src/App.tsx');
 assert.ok(css);
 assert.match(css,/\.app-body:has\(>\.crm-global-utility\)\s*\{[^}]*background-image:var\(--crm-atmosphere-image\)!important/);
 assert.match(css,/\.app-body:has\(>\.crm-global-utility\)>\.app-main#main-content\s*\{\s*background:transparent!important/);
 assert.match(css,/\.app-body>\.crm-global-utility\s*\{\s*background:transparent!important;\s*background-image:none!important;\s*border:0!important;\s*box-shadow:none!important/);
 assert.ok(app.includes('!onDashboard&&<div className="crm-global-utility"><CrmTopActions onSignOut={signOut} showDate/>'));
 assert.ok(!/backdrop-filter|position\s*:\s*(fixed|absolute)|display\s*:\s*none/.test(css));
});

test('V35.2 deja zonas de blanco puro entre las manchas tanto en escritorio como en móvil',()=>{
 const css=read('src/crm-atmosphere-v32.css');
 const parts=css.split('@media (max-width:767px)');
 for(const part of parts.slice(0,2)){
  const spots=[...part.matchAll(/radial-gradient\(ellipse (\d+)% (\d+)% at (\d+)% (\d+)%,(#[a-f0-9]{6})[^;\n]*?transparent (\d+)%\)/g)].filter(m=>m[5]!=='#ffffff').map(m=>[+m[1],+m[2],+m[3],+m[4],+m[6]/100]);
  assert.ok(spots.length>=5);
  let white=0;
  for(let x=.5;x<100;x++)for(let y=.5;y<100;y++)if(spots.every(([rx,ry,cx,cy,end])=>Math.hypot((x-cx)/rx,(y-cy)/ry)>=end))white++;
  assert.ok(white>=4000,'Al menos 40% del lienzo sin tinta de las manchas');
 }
});
