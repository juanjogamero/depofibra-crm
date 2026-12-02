import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Oportunidades permite desplazarse por todos los registros sin pulsar Cargar más',()=>{
 const source=read('src/pages/Sales.tsx').split('export function Opportunities(){')[1].split('export function OpportunityNew()')[0];
 assert.doesNotMatch(source,/visibleCount|visibleList|OPPORTUNITIES_PAGE_SIZE|op-reference-load-more|Cargar más/);
 assert.match(source,/<tbody>\{list\.map\(o=>/);
 assert.match(source,/className="op-reference-card-list">\s*\{list\.map\(o=>/);
 assert.match(source,/ref=\{listScrollRef\} className="op-table-scroll"/);
 assert.match(source,/listScrollRef\.current\.scrollTop=0/);
 assert.match(source,/<strong>\{list\.length\}<\/strong>/);
 const css=read('src/crm-opportunities-products-reference-v22.css');
 assert.match(css,/height:72px/);
 assert.match(css,/height:66px/);
 assert.match(css,/max-height:calc\(40px \+ 5 \* var\(--op-visible-row-height\)\) !important/);
 assert.match(css,/overflow-y:auto !important/);
});

test('Oportunidades usa una única barra nativa',()=>{const source=read('src/pages/Sales.tsx');assert.ok(!source.includes('className="op-scroll-rail"'));assert.ok(source.includes('ref={listScrollRef} className="op-table-scroll"'));});
