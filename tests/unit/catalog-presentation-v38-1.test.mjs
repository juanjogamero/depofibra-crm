import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const {outputText}=ts.transpileModule(read('src/catalogPresentation.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const exports={};
runInNewContext(outputText,{exports});
const {capacityLitres,catalogCapacity,catalogProductLabel,catalogDimensions,compareCatalogProducts}=exports;
const product=(capacity,other={})=>({id:'fixture',name:'Depósito de prueba',capacity,price:0,active:true,family:'Depósitos PRFV',...other});
test('V38.1: formato independiente del texto y origen de la referencia',()=>{
 const manual=product('5.000 L · Ø 1,70 m',{id:'PR-test',diameterMm:1700,lengthMm:2500,description:'Descripción extensa',price:850});
 const imported=product('5.000 L · Ø 1,70 × 2,50 m',{id:'DF-test',diameterMm:1700,lengthMm:2500,description:'5.000L (medidas)'});
 assert.equal(catalogProductLabel(manual),catalogProductLabel(imported));
 assert.equal(catalogCapacity(manual),'5.000 L');
 assert.equal(catalogDimensions(manual),'Ø 1,70 m · Long. 2,50 m');
 assert.equal(manual.price,850);assert.equal(manual.id,'PR-test');assert.equal(manual.description,'Descripción extensa');
 assert.equal(catalogCapacity(product('1.600 L · 4 habitantes')),'1.600 L · 4 habitantes');
 assert.equal(catalogCapacity(product('5.000 L · Ø 1,70 m')),'5.000 L · Ø 1,70 m');
 assert.equal(catalogDimensions(product('600 L')),'');
});
test('V38.1: ordenar litros reales antes que texto y variantes por diámetro',()=>{
 const list=[product('60.000 L'),product('500 L'),product('10.000 L'),product('5.000 L · Ø 2,05 m',{diameterMm:2050,lengthMm:1650}),product('5.000L · Ø 1,70 m',{diameterMm:1700,lengthMm:2500}),product('1.000 L'),product('6.000 L')];
 const ordered=list.slice().sort(compareCatalogProducts);
 assert.deepEqual(ordered.map(p=>capacityLitres(p.capacity)),[500,1000,5000,5000,6000,10000,60000]);
 assert.equal(ordered[2].diameterMm,1700);assert.equal(ordered[3].diameterMm,2050);
 assert.equal(capacityLitres('3 × 2 m'),null);
 assert.equal(capacityLitres('60000L'),60000);
});
test('V38.1: piscinas por longitud real; fosas por litros sin sumar habitantes',()=>{
 const pools=[product('7,1 × 3 m',{lengthMm:7100,widthMm:3000}),product('3 × 2 m',{lengthMm:3000,widthMm:2000}),product('4,5 × 2,5 m',{lengthMm:4500,widthMm:2500})];
 assert.deepEqual(pools.sort(compareCatalogProducts).map(p=>p.lengthMm),[3000,4500,7100]);
 const tanks=[product('2.100 L · 6 habitantes'),product('1.600 L · 4 habitantes')];
 assert.equal(tanks.sort(compareCatalogProducts)[0].capacity,'1.600 L · 4 habitantes');
});
test('V38.1: catálogo, calculadora y selector de presupuestos comparten el orden; no se reescriben los productos',()=>{
 const catalog=read('src/pages/CatalogManager.tsx'),calc=read('src/pages/TransportRouteCalculator.tsx'),sales=read('src/pages/Sales.tsx');
 assert.ok(catalog.includes('.sort(compareCatalogProducts)'));
 assert.ok(catalog.includes('<td><strong>{catalogCapacity(p)}</strong></td>'));
 assert.ok(catalog.includes("{catalogDimensions(p)||'Medidas pendientes'}"));
 assert.ok(catalog.includes("editingProduct?.id||'Se asigna al guardar'"));
 assert.ok(calc.includes('.sort(compareCatalogProducts)'));
 assert.ok(calc.includes('catalogProductLabel(p)'));
 assert.ok(sales.includes('||compareCatalogProducts(a,b)'));
 assert.ok(sales.includes('catalogProductLabel(p)'));
 assert.ok(catalog.includes("setDescription(p?.description||'')"));
});
