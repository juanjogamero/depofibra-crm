import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('V28 solo aplica estilos a teléfonos táctiles y conserva escritorio',()=>{
 const css=read('src/crm-phone-v28.css');
 const clean=css.replace(/\/\*[\s\S]*?\*\//g,'').trim();
 assert.ok(clean.startsWith('@media screen and (max-width:767px) and (hover:none) and (pointer:coarse), screen and (max-width:950px) and (max-height:500px) and (hover:none) and (pointer:coarse) {'));
 let depth=0,ended=false;
 for(let i=clean.indexOf('{');i<clean.length;i++){
   if(clean[i]==='{')depth++;
   if(clean[i]==='}'){depth--;if(depth===0){assert.equal(clean.slice(i+1).trim(),'');ended=true;}}
 }
 assert.ok(ended);assert.equal(depth,0);
 assert.match(read('src/main.tsx'),/import '\.\/crm-phone-v28\.css';/);
});
test('V28 mantiene rutas, acciones y navegación de teléfono sin contraer el menú en fichas',()=>{
 const app=read('src/App.tsx'),css=read('src/crm-phone-v28.css');
 assert.ok(app.includes("const PHONE_MEDIA = 'screen and (max-width:767px) and (hover:none) and (pointer:coarse), screen and (max-width:950px) and (max-height:500px) and (hover:none) and (pointer:coarse)'"));
 assert.ok(app.includes('collapsed={phone?false:onFocusedRecord?!detailExpanded:collapsed}'));
 assert.ok(app.includes('phone&&<button type="button" aria-expanded={open}'));
 for(const path of ['/oportunidades','/pedidos','/agenda','/resultados','/finanzas','/catalogo','/transporte','/configuracion']){
   assert.ok(app.includes(path)||read('src/views.tsx').includes(path));
 }
 for(const selector of ['.bottom-bar','.op-data-table tbody tr','.crm-op-profile','.crm-quote-line-fields','.crm-commissions-minimal-v22','.agenda-min-grid','.ri-report-selector','.ri-geo-svg','.fin-analytics-grid','.catalog3-drawer','.transport-fast-main','.df-settings-tabs','.modal-scrim','.crm-real-login','.crm-office-mobile']){
   assert.ok(css.includes(selector),selector);
 }
});
