import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Oportunidades muestra cinco registros iniciales y permite cargar los restantes sin borrar datos',()=>{
 const source=read('src/pages/Sales.tsx');
 assert.match(source,/const OPPORTUNITIES_PAGE_SIZE=5;/);
 assert.match(source,/useState\(OPPORTUNITIES_PAGE_SIZE\)/);
 assert.match(source,/list\.slice\(0,visibleCount\)/);
 assert.match(source,/setVisibleCount\(c=>c\+OPPORTUNITIES_PAGE_SIZE\)/);
 assert.match(source,/visibleList\.length<list\.length/);
 const css=read('src/crm-opportunities-products-reference-v22.css');
 assert.match(css,/height:72px/);
 assert.match(css,/height:66px/);
});
