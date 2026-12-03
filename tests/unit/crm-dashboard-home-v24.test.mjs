import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('Inicio V25 reproduce cuatro KPI, dos paneles centrales y dos inferiores sin banner',()=>{
 const src=read('src/pages/Dashboard.tsx');
 const css=read('src/crm-dashboard-sales-v25.css');
 assert.equal((src.match(/className="inventory-summary-card/g)||[]).length,4);
 assert.equal((src.match(/<ActivityLine opportunities=\{validOpportunities\}\/>/g)||[]).length,1);
 assert.ok(src.includes('lineView?<ActivityLine'));
 assert.ok(src.includes('<CommercialReport data={data} opportunities={validOpportunities}/>'));
 assert.ok(src.includes('<LatestOpportunities opportunities={validOpportunities}/>'));
 assert.ok(src.includes('<Destinations data={data}/>'));
 assert.ok(!src.includes('df-home-hero'));
 assert.ok(!src.includes('olivar-andaluz.jpg'));
 assert.ok(!src.includes('depositos-tipos.jpg'));
 assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));
 assert.ok(css.includes('grid-template-columns:minmax(0,1.12fr) minmax(0,1fr)'));
 assert.ok(css.includes('@container df-sales (max-width:760px)'));
 assert.ok(read('src/main.tsx').includes("import './crm-dashboard-sales-v25.css'"));
});
test('Inicio V25 usa altas reales por periodo, fases de pedidos y destinos vinculados',()=>{
 const src=read('src/pages/Dashboard.tsx');
 assert.ok(src.includes('data.orders.filter(o=>inPeriod(o.createdAt))'));
 assert.ok(src.includes('data.quotes.filter(q=>inPeriod(q.createdAt))'));
 assert.ok(src.includes('validOpportunities.filter(o=>inPeriod(o.receivedAt||o.createdAt))'));
 assert.ok(src.includes("orders.filter(o=>o.factory==='Entregado').length"));
 assert.ok(src.includes("orders.filter(o=>o.factory==='Pendiente').length"));
 assert.ok(src.includes("orders.filter(o=>o.factory!=='Pendiente'&&o.factory!=='Entregado').length"));
 assert.ok(src.includes('customers.get(o.customerId)?.destination.trim()'));
 assert.ok(src.includes('Sin destino vinculado'));
 assert.ok(src.includes('data.tasks.filter(t=>!t.done&&t.due<=today())'));
 assert.ok(src.includes('Aún no hay pedidos registrados.'));
 assert.ok(src.includes('Number.isFinite(o.amount)'));
 assert.ok(!src.includes('Margen bruto'));
});
test('Inicio V25 conserva búsqueda, filtros de oportunidades, fecha/hora y acciones válidas',()=>{
 const src=read('src/pages/Dashboard.tsx');
 const views=read('src/views.tsx');
 assert.ok(src.includes('<QuickSearch/>'));
 assert.ok(src.includes('{headerActions}'));
 assert.ok(src.includes('setFilter(item.key)'));
 for(const path of ['/oportunidades/nueva','/presupuestos/nuevo','/pedidos','/agenda','/clientes']){
  assert.ok(src.includes('to="'+path+'"'),path);
  assert.ok(views.includes('path="'+path+'"'),path);
 }
 assert.ok(src.includes('to="/resultados"'));
 assert.ok(views.includes('path="/resultados/*"'));
 assert.ok(!src.includes('role="scrollbar"'));
});
