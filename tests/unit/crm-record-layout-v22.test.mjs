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
 assert.ok(!layout.includes('role="scrollbar"'));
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
 assert.ok(order.includes('crm-order-profile-v22'));
 assert.ok(!order.includes('crm-order-step-footer'));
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
 assert.ok(order.includes('resetKey={o.id+selected}'));
 for(const title of ['Última anotación','Productos y conceptos del pedido','Añadir anotación o incidencia','Ver historial relacionado'])assert.ok(order.includes(title));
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
 for(const marker of ['crm-op-profile','crm-op-workspace','crm-op-profile-tabs','Volver a oportunidades','Preparar presupuesto','beginEdit','deleteOpportunity(o.id)','restoreOpportunity(o.id)','addActivity(o.id,note.trim())','updateOpportunity(o.id,{status:next})','<RelatedRecords title="Historial relacionado"','<RecordBody resetKey={o.id+tab+(tab===\'Presupuestos\'?(selectedQuote?.id||\'\'):\'\')}>','Editar oportunidad','Requisitos técnicos','Necesidad del comprador'])assert.ok(detail.includes(marker),marker);
 assert.ok(app.includes('onOpportunityDetail'));
 assert.ok(app.includes('crm-opportunity-focus'));
 assert.ok(app.includes('collapsed={phone?false:onFocusedRecord?!detailExpanded:collapsed}'));
 assert.ok(!css.includes('.app-root.crm-opportunity-focus>.sidebar,'));
 assert.ok(css.includes('overflow-y:auto!important'));
 assert.ok(css.includes('.crm-opportunity-profile-v22'));
});

test('Oportunidad mantiene menú contraído navegable y desplazamiento accesible',()=>{
 const app=read('src/App.tsx'),css=read('src/crm-record-detail-v22.css');
 assert.ok(app.includes('collapsed={phone?false:onFocusedRecord?!detailExpanded:collapsed}'));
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
 assert.ok(detail.includes('<RecordBody resetKey={o.id+tab+(tab===\'Presupuestos\'?(selectedQuote?.id||\'\'):\'\')}>'));
 assert.ok(!detail.includes('showScrollHint'));
 assert.ok(detail.includes('className="crm-op-followup-panel"'));
 const scoped=css.slice(css.indexOf('REG-CRM-V22-OPPORTUNITY-FIXED-PROFILE-0212'));
 assert.ok(scoped.includes('grid-template-rows:minmax(0,1fr)'));
 assert.ok(scoped.includes('contain:size;min-height:0;height:auto;overflow:hidden'));
 assert.ok(scoped.includes('overflow-y:auto!important;overflow-x:hidden!important'));
 assert.ok(scoped.includes('padding:var(--record-panel-inset)'));
 assert.ok(scoped.includes('gap:var(--record-gap)'));
 assert.ok(scoped.includes('grid-template-columns:minmax(280px, min(32%, 360px))'));
 assert.ok(scoped.includes('contain:none;overflow:visible'));
});



test('Presupuesto integrado en oportunidad sin perder acciones y con rutas antiguas compatibles',()=>{
 const sales=read('src/pages/Sales.tsx'),app=read('src/App.tsx'),views=read('src/views.tsx'),items=read('src/QuoteLineItems.tsx'),css=read('src/crm-record-detail-v22.css');
 const quote=sales.slice(sales.indexOf('export function QuoteDetail'),sales.indexOf('function Missing'));
 const opportunity=sales.slice(sales.indexOf('export function OpportunityDetail'),sales.indexOf('type QuoteListFilter'));
 for(const marker of ['crm-quote-document-sheet','crm-quote-document-amount','<QuoteLineItems items={q.items} total={q.amount} legacyProduct={q.product} compact={embedded}/>','acceptQuote(q.id)','archiveQuote(q.id)','restoreQuote(q.id)','updateQuote(q.id,{validUntil:editValidUntil||undefined})','updateQuote(q.id,{status:target})','Documentación oficial','Historial relacionado','Comisión interna (aparte)','Porte interno orientativo (no suma)','Características y condiciones anotadas','Más opciones','canDecide=!q.archivedAt&&!linked','window.confirm','<RecordBody resetKey={q.id}>'])assert.ok(quote.includes(marker),marker);
 assert.ok(quote.includes("saveStatus('Aceptado')"));
 assert.ok(quote.includes("saveStatus('Rechazado')"));
 assert.ok(quote.includes("target==='Rechazado'&&!window.confirm"));
 assert.ok(quote.includes('optionsOpen&&createPortal(<Modal'));
 assert.ok(quote.includes('if(!embedded)nav'));
 assert.ok(quote.includes('if(opportunity)return <Navigate replace'));
 assert.ok(opportunity.includes('<QuoteDocument key={selectedQuote.id} quoteId={selectedQuote.id} embedded/>'));
 assert.ok(opportunity.includes('quotes.length>1'));
 assert.ok(opportunity.includes("params.get('quote')"));
 assert.ok(!app.includes("label:'Presupuestos',path:'/presupuestos'"));
 assert.ok(!app.includes("to:'/presupuestos',label:'Precios'"));
 assert.ok(views.includes('path="/presupuestos" element={<LegacyQuoteAccess/>}'));
 assert.ok(items.includes('difference'));
 assert.ok(items.includes('Este registro anterior no incluye precios por partida'));
 assert.ok(css.includes('REG-CRM-V22-QUOTE-IN-OPPORTUNITY-0212'));
});

test('Fichas con carril fino y oportunidad con carcasa fija en escritorio',()=>{
 const css=read('src/crm-record-detail-v22.css'),sales=read('src/pages/Sales.tsx');
 const scoped=css.slice(css.indexOf('REG-CRM-V22-SLIM-DATA-SCROLL-0212'));
 assert.ok(scoped.includes('grid-template-columns:minmax(0,1fr) 8px;gap:6px'));
 assert.ok(scoped.includes('.app-main:has(> .page.crm-opportunity-profile-v22) {overflow:hidden!important;min-height:0!important;}'));
 assert.ok(scoped.includes('grid-template-rows:minmax(0,1fr);flex:1 1 0!important;min-height:0!important;overflow:hidden!important'));
 assert.ok(scoped.includes('.crm-record-body-scroll {overflow-y:auto!important;min-height:0;}'));
 assert.ok(css.includes('width:8px;background:transparent'));
 assert.ok(css.includes('inset:0 2px;background:#e1e9ef'));
 assert.ok(css.includes('flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden'));
 assert.ok(sales.includes('className="crm-op-profile-fields" tabIndex={0} role="region"'));
});

test('Presupuesto integrado muestra solo conceptos y un total, sin inventar el desglose histórico',()=>{
 const sales=read('src/pages/Sales.tsx'),items=read('src/QuoteLineItems.tsx'),css=read('src/crm-record-detail-v22.css');
 const q=sales.slice(sales.indexOf('function QuoteDocument'),sales.indexOf('function Missing'));
 assert.ok(q.includes('{!embedded&&<div className="crm-quote-document-meta">'));
 assert.ok(q.includes('{!embedded&&<h2>Conceptos incluidos</h2>}'));
 assert.ok(q.includes('{!embedded&&q.details&&'));
 assert.ok(q.includes('compact={embedded}'));
 assert.ok(q.includes("saveStatus('Aceptado')"));
 assert.ok(q.includes("saveStatus('Rechazado')"));
 assert.ok(items.includes('if(!items?.length&&compact)'));
 assert.ok(items.includes('TOTAL REGISTRADO'));
 assert.ok(items.includes('Sin desglose por partida'));
 assert.ok(items.includes('IVA sin confirmar'));
 assert.ok(items.includes('quoteItemTotal(item)'));
 assert.ok(css.includes('REG-CRM-V22-QUOTE-MINIMAL-0212'));
});

test('Clientes y pedidos comparten perfil, pestañas y scroll de oportunidades',()=>{
 const ops=read('src/pages/Operations.tsx'),app=read('src/App.tsx'),css=read('src/crm-record-detail-v22.css');
 const client=ops.slice(ops.indexOf('export function ClientDetail'),ops.indexOf('type OrderListGroup'));
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 for(const detail of [client,order]) {
  for(const marker of ['crm-opportunity-profile-v22','crm-op-profile','crm-op-workspace','crm-op-profile-fields','crm-op-profile-primary','<RecordTabs','<RecordBody'])assert.ok(detail.includes(marker),marker);
  assert.ok(!detail.includes('showScrollHint'));
 }
 assert.ok(client.includes("tabs={['Resumen','Pedidos','Documentos']}"));
 assert.ok(order.includes("role==='fabrica'?['Resumen','Formalización','Fabricación','Actividad']"));
 assert.ok(order.includes("selected==='Comisiones'&&role==='direccion'"));
 assert.ok(app.includes('onProfileDetail=onOpportunityDetail||onClientDetail||onOrderDetail'));
 assert.ok(css.includes('REG-CRM-V22-UNIFIED-PROFILES-0212'));
});

test('Pedido consulta sencilla y acciones por fase sin duplicar datos ni alterar condiciones',()=>{
 const ops=read('src/pages/Operations.tsx'),css=read('src/crm-record-detail-v22.css');
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 const summary=order.slice(order.indexOf("{selected==='Resumen'"),order.indexOf("{selected==='Formalización'"));
 const workflow=ops.slice(ops.indexOf('function FactoryWorkflow'),ops.indexOf('export function OrderDetail'));
 assert.ok(summary.includes('crm-order-minimal-items'));
 assert.ok(!summary.includes('crm-record-stages'));
 assert.ok(!summary.includes('Control económico privado'));
 assert.ok(!summary.includes('Historial relacionado'));
 assert.ok(!order.includes('crm-op-profile-actions'));
 assert.ok(!workflow.includes('crm-office-timeline'));
 assert.ok(workflow.includes('if(!configOk'));
 assert.ok(workflow.includes('if(!transportOk'));
 assert.ok(workflow.includes('if(!deliveryConfirmed'));
 assert.ok(workflow.indexOf('className="crm-office-delivery"')<workflow.indexOf('Consultar configuración de los productos'));
 assert.ok(order.includes('payable&&balance>0'));
 assert.ok(order.includes('verifyPayment(o.id,payMode,paymentAmount'));
 assert.ok(css.includes('REG-CRM-V22-ORDER-MINIMAL-0212'));
});

test('Acceso a cliente mediante icono junto a la acción principal del pedido',()=>{
 const ops=read('src/pages/Operations.tsx'),css=read('src/crm-record-detail-v22.css');
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 const row=order.slice(order.indexOf('className="crm-order-primary-row"'),order.indexOf('className="crm-op-profile-registration"'));
 assert.ok(row.includes('onClick={()=>setTab(workflowTab)}'));
 assert.ok(row.includes("role==='direccion'&&customer&&<Link"));
 assert.ok(row.includes("to={'/clientes/'+customer.id}"));
 assert.ok(row.includes('aria-label="Abrir ficha del cliente"'));
 assert.ok(row.includes('<UserRound'));
 assert.ok(!order.includes('crm-order-client-link'));
 assert.ok(css.includes('REG-CRM-V22-ORDER-CLIENT-ICON-0212'));
});

test('Perfil de pedido aprovecha el espacio con progreso de solo lectura y fecha separada',()=>{
 const ops=read('src/pages/Operations.tsx'),css=read('src/crm-record-detail-v22.css');
 const order=ops.slice(ops.indexOf('export function OrderDetail'),ops.indexOf('export function Commissions'));
 const progress=order.slice(order.indexOf('className="crm-order-profile-progress"'),order.indexOf('</aside>'));
 assert.ok(progress.includes('stages.map'));
 assert.ok(progress.includes('stages.indexOf(o.factory)'));
 assert.ok(progress.includes('aria-current'));
 assert.ok(!progress.includes('onClick'));
 assert.ok(!progress.includes('updateOrder'));
 assert.ok(css.includes('REG-CRM-V22-ORDER-PROFILE-PROGRESS-0212'));
 assert.ok(css.includes('margin:16px 0 20px'));
});
