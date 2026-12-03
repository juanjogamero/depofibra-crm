import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('Inicio V24 conserva cuatro indicadores reales y la gráfica solo bajo demanda',()=>{
 const src=read('src/pages/Dashboard.tsx');
 const css=read('src/crm-visual-comfort-v22.css').split('REG-CRM-V24-INICIO-VISUAL-0312')[1];
 assert.equal((src.match(/className="inventory-summary-card/g)||[]).length,4);
 assert.equal((src.match(/<ActivityLine opportunities=\{validOpportunities\}\/>/g)||[]).length,1);
 assert.match(src,/<details className="df-home-chart-disclosure">[\s\S]*?<ActivityLine opportunities=\{validOpportunities\}\/>[\s\S]*?<\/details>/);
 assert.match(css,/\.inventory-metric-gauge svg\{display:none;\}/);
 assert.match(css,/\.inventory-summary-card\.is-primary\{/);
 for(const token of ['#e9f2fc','#fcf4e8','#edf7f3','#f1eefb','@container df-home (max-width:830px)'])assert.ok(css.includes(token),token);
});

test('Inicio V24 usa fotografía local y accesos existentes; tareas reales no ficticias',()=>{
 const src=read('src/pages/Dashboard.tsx');
 const views=read('src/views.tsx');
 assert.ok(src.includes('src="/dashboard/olivar-andaluz.jpg"'));
 assert.ok(src.includes('Quentin Martinez / Pexels 29749221'));
 assert.ok(!src.includes('depositos-tipos.jpg'));
 assert.ok(src.includes('referrerPolicy="no-referrer"'));
 assert.ok(src.includes('data.tasks.filter(t=>!t.done)'));
 assert.ok(src.includes('pendingTasks.slice(0,5).map'));
 assert.ok(src.includes('No tienes tareas pendientes.'));
 assert.ok(src.includes('<LatestOpportunities opportunities={validOpportunities}/>'));
 for(const path of ['/oportunidades/nueva','/presupuestos/nuevo','/catalogo','/transporte','/agenda']){
  assert.ok(src.includes('to="'+path+'"'),path);
  assert.ok(views.includes('path="'+path+'"'),path);
 }
 assert.ok(src.includes('to="/resultados"'));
 assert.ok(views.includes('path="/resultados/*"'));
});

test('Cabecera editorial integra fotografía, contraste y accesos sin corte curvo',()=>{
 const src=read('src/pages/Dashboard.tsx');
 const css=read('src/crm-visual-comfort-v22.css').split('REG-CRM-V24-CABECERA-EDITORIAL-0312')[1];
 const hero=css.slice(0,css.indexOf('.inventory-summary-grid'));
 assert.ok(hero.includes('isolation:isolate'));
 assert.ok(hero.includes('.df-home-hero::before'));
 assert.ok(hero.includes('linear-gradient(90deg,#002d59'));
 assert.ok(hero.includes('object-fit:cover'));
 assert.ok(!css.includes('border-radius:110px 0 0 0'));
 assert.ok(!css.includes('border-radius:44px 0 0 0'));
 assert.ok(src.includes('dueTasks===0?'));
 assert.ok(src.includes('className="df-home-agenda"'));
 assert.ok(!src.includes('DEPOFIBRA · ESPACIO DE TRABAJO'));
});
