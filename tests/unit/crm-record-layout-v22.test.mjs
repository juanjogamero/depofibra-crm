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

test('Pedidos muestra aviso accionable de contenido adicional y conserva la información secundaria',()=>{
 const ops=read('src/pages/Operations.tsx'),layout=read('src/pages/RecordLayoutV22.tsx'),css=read('src/crm-record-detail-v22.css');
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 assert.ok(order.includes('resetKey={o.id+selected} showScrollHint'));
 for(const title of ['Ver anotaciones del pedido','Ver productos y conceptos del presupuesto','Ver actividad reciente','Ver historial relacionado'])assert.ok(order.includes(title));
 assert.ok(order.includes('<QuoteLineItems items={o.items}'));
 assert.ok(order.includes('<RelatedRecords title="Historial relacionado"'));
 assert.ok(layout.includes('showScrollHint&&overflow'));
 assert.ok(layout.includes('max-metrics.top>2'));
 assert.ok(layout.includes('onClick={scrollMore}'));
 assert.ok(layout.includes('Hay más contenido debajo'));
 assert.ok(layout.includes('Volver arriba'));
 assert.ok(css.includes('.crm-record-scroll-hint.has-more'));
 assert.ok(ops.includes('onClick={finishProduction}'));
 assert.ok(ops.includes('phase===\'Preparado\'?shipping'));
 assert.ok(ops.includes('Consultar configuración de los productos'));
});

test('Oportunidad V22 adopta perfil de referencia y foco de ruta sin alterar acciones comerciales',()=>{
 const sales=read('src/pages/Sales.tsx'),app=read('src/App.tsx'),css=read('src/crm-record-detail-v22.css');
 const detail=sales.slice(sales.indexOf('export function OpportunityDetail'),sales.indexOf('type QuoteListFilter'));
 for(const marker of ['crm-op-profile','crm-op-workspace','crm-op-profile-tabs','Volver a oportunidades','Preparar presupuesto','beginEdit','deleteOpportunity(o.id)','restoreOpportunity(o.id)','addActivity(o.id,note.trim())','updateOpportunity(o.id,{status:next})','<RelatedRecords title="Historial relacionado"','<RecordBody resetKey={o.id+tab}>','Editar oportunidad','Requisitos técnicos','Necesidad del comprador'])assert.ok(detail.includes(marker),marker);
 assert.ok(app.includes('onOpportunityDetail'));
 assert.ok(app.includes('crm-opportunity-focus'));
 assert.ok(app.includes('collapsed={onFocusedRecord?!detailExpanded:collapsed}'));
 assert.ok(!css.includes('.app-root.crm-opportunity-focus>.sidebar,'));
 assert.ok(css.includes('overflow-y:auto!important'));
 assert.ok(css.includes('.crm-opportunity-profile-v22'));
});

test('Oportunidad mantiene menú contraído navegable y desplazamiento accesible',()=>{
 const app=read('src/App.tsx'),css=read('src/crm-record-detail-v22.css');
 assert.ok(app.includes('collapsed={onFocusedRecord?!detailExpanded:collapsed}'));
 assert.ok(app.includes('onToggle={()=>onFocusedRecord?setDetailExpanded(x=>!x):setCollapsed(x=>!x)}'));
 assert.ok(app.includes('setDetailExpanded(false)'));
 assert.ok(css.includes('.app-root:not(.crm-opportunity-focus) .app-main:has(> .page.crm-record-v22)'));
 assert.ok(css.includes('.app-root.crm-opportunity-focus>.app-body>.app-main:has(> .page.crm-opportunity-profile-v22)'));
 assert.ok(css.includes('overflow-y:auto!important;overscroll-behavior-y:contain'));
 assert.ok(css.includes('scrollbar-gutter:stable'));
 assert.ok(css.includes('REG-CRM-V22-OPPORTUNITY-NAV-SCROLL-0212'));
});

test('Oportunidad mantiene perfil fijo y seguimiento desplazable con los componentes comunes',()=>{
 const sales=read('src/pages/Sales.tsx'),css=read('src/crm-record-detail-v22.css');
 const detail=sales.slice(sales.indexOf('export function OpportunityDetail'),sales.indexOf('type QuoteListFilter'));
 assert.ok(detail.includes('crm-op-profile-identity-copy'));
 assert.ok(detail.includes('<RecordBody resetKey={o.id+tab}>'));
 assert.ok(!detail.includes('showScrollHint'));
 assert.ok(detail.includes('className="crm-op-followup-panel"'));
 const scoped=css.slice(css.indexOf('REG-CRM-V22-OPPORTUNITY-FIXED-PROFILE-0212'));
 assert.ok(scoped.includes('grid-template-rows:minmax(min-content,1fr)'));
 assert.ok(scoped.includes('contain:size;min-height:0;height:auto;overflow:hidden'));
 assert.ok(scoped.includes('overflow-y:auto!important;overflow-x:hidden!important'));
 assert.ok(scoped.includes('padding:var(--record-panel-inset)'));
 assert.ok(scoped.includes('gap:var(--record-gap)'));
 assert.ok(scoped.includes('grid-template-columns:minmax(280px, min(32%, 360px))'));
 assert.ok(scoped.includes('contain:none;overflow:visible'));
});

test('Presupuesto V22 replica ficha económica de dos columnas y conserva la formalización',()=>{
 const sales=read('src/pages/Sales.tsx'),app=read('src/App.tsx'),items=read('src/QuoteLineItems.tsx'),css=read('src/crm-record-detail-v22.css');
 const quote=sales.slice(sales.indexOf('export function QuoteDetail'),sales.indexOf('function Missing'));
 for(const marker of ['crm-quote-invoice-layout','crm-quote-invoice-total','Datos del cliente','Datos de entrega','<QuoteLineItems items={q.items} total={q.amount} legacyProduct={q.product} grouped={quoteTab===\'Conceptos\'}/>','acceptQuote(q.id)','archiveQuote(q.id)','restoreQuote(q.id)','updateQuote(q.id,{validUntil:editValidUntil||undefined})','updateQuote(q.id,{status:currentStatus})','Documentación oficial','Historial relacionado','Comisión interna (aparte)','Porte interno orientativo (no suma)'])assert.ok(quote.includes(marker),marker);
 assert.ok(app.includes('onFocusedRecord=onOpportunityDetail||onQuoteDetail'));
 assert.ok(items.includes('quoteItemsSubtotal(group.lines)'));
 assert.ok(items.includes('grouped=false'));
 assert.ok(items.includes('difference'));
 assert.ok(css.includes('REG-CRM-V22-QUOTE-INVOICE-0212'));
 assert.ok(css.includes('grid-template-columns:minmax(0,2.2fr) minmax(280px,1fr)'));
});

test('Resumen compacto de presupuesto sin duplicar gestión ni documentación',()=>{
 const sales=read('src/pages/Sales.tsx'),css=read('src/crm-record-detail-v22.css');
 const quote=sales.slice(sales.indexOf('export function QuoteDetail'),sales.indexOf('function Missing'));
 assert.ok(quote.includes("quoteTab==='Estado y formalización'&&formalization"));
 assert.ok(quote.includes("quoteTab==='Documentación'&&documentation"));
 assert.ok(quote.includes("quoteTab==='Historial'&&<RelatedRecords"));
 assert.ok(quote.includes("quoteTab==='Conceptos'&&q.details"));
 assert.ok(!quote.includes('{formalization}{documentation}'));
 assert.ok(quote.includes("grouped={quoteTab==='Conceptos'}"));
 assert.ok(quote.includes('Gestionar estado y validez'));
 assert.ok(quote.includes('crm-quote-context-panel'));
 assert.ok(css.includes('REG-CRM-V22-QUOTE-COMPACT-0212'));
 assert.ok(css.includes('--quote-local-gap:12px'));
});

test('Resumen de presupuesto limita altura sin ocultar partidas ni modificar importes',()=>{
 const sales=read('src/pages/Sales.tsx'),css=read('src/crm-record-detail-v22.css');
 const quote=sales.slice(sales.indexOf('export function QuoteDetail'),sales.indexOf('function Missing'));
 assert.ok(quote.includes('summaryGroups.map(group=>'));
 assert.ok(quote.includes('quoteItemsSubtotal(group.lines)'));
 assert.ok(quote.includes('summaryMismatch'));
 assert.ok(quote.includes("quoteTab==='Conceptos'&&<Panel"));
 assert.ok(quote.includes("quoteTab==='Cliente y entrega'&&<Panel"));
 assert.ok(quote.includes('Presupuesto histórico sin partidas detalladas'));
 assert.ok(css.includes('REG-CRM-V22-QUOTE-VIEWPORT-0212'));
 assert.ok(css.includes('min-height:0!important;height:auto!important'));
});
