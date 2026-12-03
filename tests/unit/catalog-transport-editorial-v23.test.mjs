import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('Catálogo y Transporte comparten retícula editorial sin sustituir el menú general',()=>{
 const css=read('src/crm-visual-comfort-v22.css');
 const catalog=read('src/pages/CatalogManager.tsx');
 const management=read('src/pages/Management.tsx');
 const finance=css.slice(css.indexOf('REG-CRM-V23-FINANZAS-EDITORIAL-0312'),css.indexOf('REG-CRM-V23-CATALOGO-TRANSPORTE-0312'));
 const tools=css.slice(css.indexOf('REG-CRM-V23-CATALOGO-TRANSPORTE-0312'));
 for(const name of ['crm-catalog-editorial-v23','crm-transport-editorial-v23','df-tools-canvas'])assert.ok(tools.includes(name));
 for(const token of ['padding:clamp(16px,2.1vw,28px)!important','max-width:1600px','padding:clamp(20px,2.1vw,32px)','border-radius:24px','background:#eaf2fb!important']){
  assert.ok(finance.includes(token));assert.ok(tools.includes(token));
 }
 assert.ok(catalog.includes('page-catalog catalog3 crm-catalog-editorial-v23'));
 assert.ok(management.includes('page-transport crm-transport-editorial-v23'));
 assert.ok(read('src/App.tsx').includes('<Sidebar mobileOpen={open}'));
 assert.ok(tools.includes('@media(max-width:600px)'));
 assert.ok(tools.includes(':focus-visible'));
});
test('Catálogo mantiene tres pestañas, cambio de categoría dentro de atributos y editores existentes',()=>{
 const catalog=read('src/pages/CatalogManager.tsx');
 for(const section of ['Categorías','Productos','Atributos'])assert.ok(catalog.includes('>'+section+'</button>'));
 assert.ok(catalog.includes("onClick={()=>{setSelectedId(c.id);setQuery('');}}>"));
 assert.ok(catalog.includes("onClick={()=>openCategory(c.id)}"));
 assert.ok(catalog.includes("onClick={()=>setMode('products')}"));
 for(const field of ['saveCategory','saveProduct','saveAttribute','salePriceConfigured','catalog3-table-scroll'])assert.ok(catalog.includes(field));
});
test('Calculadora conserva controles, estado y cautela; ajustes Maps antes y fuera de la tarjeta',()=>{
 const transport=read('src/pages/TransportRouteCalculator.tsx');
 assert.ok(transport.indexOf('<section className="transport-maps-standalone"')<transport.indexOf('<section className="transport-fast"'));
 for(const token of ['onSubmit={calculate}','setKilometres','setDiameter','setSpecial','copyEstimate','onClick={clear}','tariffs.distanceLimit','Sin IVA ni descarga','aria-live="polite"','Configurar Google Maps'])assert.ok(transport.includes(token));
});
