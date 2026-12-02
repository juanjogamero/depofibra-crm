import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Cuatro fichas comparten cabecera, navegación y scroll sin cambiar acciones de negocio',()=>{
 const sales=read('src/pages/Sales.tsx'),ops=read('src/pages/Operations.tsx'),layout=read('src/pages/RecordLayoutV22.tsx'),css=read('src/crm-record-detail-v22.css');
 assert.equal((sales.match(/\bcrm-record-v22(?=\s|")/g)||[]).length,2);
 assert.equal((ops.match(/\bcrm-record-v22(?=\s|")/g)||[]).length,2);
 assert.equal((sales.match(/<RecordBody resetKey=/g)||[]).length,2);
 assert.equal((ops.match(/<RecordBody resetKey=/g)||[]).length,2);
 assert.ok(sales.includes('acceptQuote(q.id)'));
 assert.ok(ops.includes('verifyPayment(o.id,payMode,paymentAmount'));
 assert.ok(ops.includes("selected==='Comisiones'&&role==='direccion'"));
 assert.ok(ops.includes('addDocumentName(c.id,selectedPdf.name)'));
 assert.ok(layout.includes('role="scrollbar"'));
 assert.ok(layout.includes('new ResizeObserver(sync)'));
 assert.ok(layout.includes('aria-pressed={selected===t}'));
 assert.ok(css.includes('REG-CRM-V22-RECORD-DETAILS-0212'));
 assert.ok(css.includes('background:#f1f3f5'));
});

test('Pedido V22 conserva las acciones y separa navegación por pasos de estados de negocio',()=>{
 const ops=read('src/pages/Operations.tsx'),css=read('src/crm-record-detail-v22.css');
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 assert.ok(order.includes('crm-order-steps-v22'));
 assert.ok(order.includes('<RecordTabs tabs={tabs} selected={selected} onSelect={setTab}/>'));
 assert.ok(order.includes('onClick={()=>setTab(tabs[stepIndex-1])}'));
 assert.ok(order.includes('onClick={()=>setTab(tabs[stepIndex+1])}'));
 assert.ok(order.includes('onClick={()=>setTab(workflowTab)}'));
 assert.ok(order.includes('verifyPayment(o.id,payMode,paymentAmount'));
 assert.ok(order.includes('addCommissionPayment(o.id,Number(commission))'));
 assert.ok(order.includes("selected==='Comisiones'&&role==='direccion'"));
 assert.ok(order.includes('<FactoryWorkflow'));
 assert.ok(css.includes('.crm-order-summary-v22'));
 assert.ok(css.includes('grid-row:auto!important'));
 assert.ok(css.includes('counter-increment:order-step'));
});
