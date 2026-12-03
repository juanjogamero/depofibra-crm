import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Presupuesto V26 mantiene alta, partidas, validaciones y separación de datos internos',()=>{
 const s=read('src/pages/Sales.tsx');const q=s.slice(s.indexOf('export function QuoteNew()'),s.indexOf('export function QuoteDetail'));
 for(const marker of ['crm-quote-editorial-v26','crm-quote-canvas','title="Datos internos"','title="Resumen económico"','title="Guardar presupuesto"','chooseCatalog(line.id,e.target.value)','addQuote({opportunityId:opId','disabled={!canSave}','quoteItemsSubtotal(parsed)','status:sent?\'Enviado\':\'Borrador\'','onClick={()=>addLine(\'shipping\')}'])assert.ok(q.includes(marker),marker);
 assert.ok(q.indexOf('title="Resumen económico"')<q.indexOf('title="Datos internos"'));
 assert.ok(q.indexOf('title="Datos internos"')<q.indexOf('title="Guardar presupuesto"'));
});
test('Resultados V26 conserva nueve informes y elimina límites de mapa y gráfica',()=>{
 const s=read('src/pages/ResultsInsights.tsx'),css=read('src/crm-quote-results-v26.css');
 for(const view of ['overview','activity','products','channels','zones','quotes','orders','conversion','sources'])assert.ok(s.includes("view==='"+view+"'"),view);
 for(const marker of ['ResultsExport','ResultsIberiaMap','ResultsTrendReport','setPeriod(id)','goToReport(e.target.value)'])assert.ok(s.includes(marker),marker);
 assert.ok(css.includes('crm-results-readable-v26 .ri-active-content'));
 assert.match(css,/\.ri-geo-svg\{[^}]*max-height:none;aspect-ratio:850\/520/);
 assert.match(css,/\.ri-trend-chart\{[^}]*max-height:none;height:auto;aspect-ratio:950\/350/);
 assert.ok(css.includes('@container reports-v26 (max-width:820px)'));
 assert.ok(css.includes('@container quote-v26 (max-width:860px)'));
 assert.ok(read('src/main.tsx').includes("import './crm-quote-results-v26.css'"));
});
