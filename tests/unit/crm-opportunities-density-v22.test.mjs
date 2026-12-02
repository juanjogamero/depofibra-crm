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

test('Barra lateral persistente solo cuando hay desplazamiento, sincronizada y accesible',()=>{
 const source=read('src/pages/Sales.tsx');
 const css=read('src/crm-opportunities-products-reference-v22.css');
 assert.match(source,/const hasListOverflow=scrollMax>1/);
 assert.match(source,/\{hasListOverflow&&<div className="op-scroll-rail" role="scrollbar"/);
 assert.match(source,/onScroll=\{syncListScroll\}/);
 assert.match(source,/setPointerCapture\(event.pointerId\)/);
 assert.match(source,/onKeyDown=\{onScrollRailKey\}/);
 assert.match(source,/new ResizeObserver\(syncListScroll\)/);
 assert.match(css,/\.op-scroll-rail \{[\s\S]*?background:#e9edf0/);
 assert.match(css,/\.op-scroll-thumb \{[\s\S]*?background:#879bab/);
});
