import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Agenda V27 adapta la superficie al contenido y mantiene scroll natural',()=>{
 const css=read('src/crm-agenda-fit-v27.css');
 const rule=selector=>css.split('}').find(x=>x.includes(selector))||'';
 for(const name of ['.agenda-min-surface','.agenda-min-grid','.agenda-min-workspace']){
   assert.match(rule(name),/overflow:visible/);
 }
 assert.match(rule('.agenda-min-surface'),/height:auto!important/);
 assert.match(rule('.agenda-min-surface'),/flex:0 0 auto/);
 assert.match(rule('.agenda-min-grid'),/grid-template-rows:auto/);
 assert.match(rule('.agenda-pro-task-rows'),/max-height:none!important/);
 assert.match(rule('.agenda-pro-task-rows'),/overflow:visible!important/);
 assert.match(rule('.app-main {'),/overflow-y:auto!important/);
 assert.match(css,/@media\(max-width:1099px\)/);
 assert.match(read('src/main.tsx'),/import '\.\/crm-agenda-fit-v27\.css';/);
});
