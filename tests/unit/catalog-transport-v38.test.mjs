import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const source=readFileSync(new URL('../../src/catalogTransport.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const exports={};
runInNewContext(outputText,{exports});
const {parseCatalogSeed,planCatalogImport,transportBand,trailerQuote}=exports;
const row={destination:'Provincia de prueba',base:[100,200,300,400,600,800,1000,1300],increase:15};
const seed=()=>parseCatalogSeed({schema:'depofibra-catalog-transport-v1',categories:[{key:'vertical',name:'Depósitos verticales base plana',family:'Depósitos PRFV'}],products:[
 {id:'DF-VERTICAL-1-A',categoryKey:'vertical',name:'Depósito A',capacity:'5.000 L · A',description:'Medida A',diameterMm:1700,lengthMm:2500,price:999},
 {id:'DF-VERTICAL-1-B',categoryKey:'vertical',name:'Depósito B',capacity:'5.000 L · B',description:'Medida B',diameterMm:2050,lengthMm:1650}
],trailer:[row]});
const state=()=>({products:[],productCategories:[],transport:{smallRate:0,largeRate:0,buffer:0,distanceLimit:0,specialExtra:0},opportunities:[],orders:[],quotes:[],customers:[],tasks:[]});

test('V38: tramos exactos, salto superior y límite máximo',()=>{
 for(const [mm,index] of [[1,0],[1000,0],[1001,1],[2000,1],[2001,2],[2500,2],[3000,2],[4001,4],[6001,5],[8001,6],[10001,7],[13600,7],[13601,-1],[0,-1],[NaN,-1]])assert.equal(transportBand(mm),index);
 assert.equal(trailerQuote(row,2500,0).total,345);
 assert.equal(trailerQuote({...row,increase:10},2500,150).total,480);
 assert.equal(trailerQuote(row,13601,0),null);
 assert.equal(trailerQuote(undefined,2500,0),null);
 assert.equal(trailerQuote({...row,base:[0,200,300,400,600,800,1000,1300]},2000,0),null);
});

test('V38: importación masiva deja variantes sin precio y no altera datos comerciales',()=>{
 const old=state(),p=planCatalogImport(old,seed());
 assert.equal(p.added,2);assert.equal(p.newCategories,1);
 assert.equal(p.state.products[0].price,0);
 assert.equal(p.state.products[0].salePriceConfigured,false);
 assert.equal(p.state.products[1].lengthMm,1650);
 assert.equal(p.state.transport.distanceLimit,290);
 assert.equal(p.state.transport.specialExtra,150);
 assert.equal(p.state.orders,old.orders);
 assert.equal(p.state.opportunities,old.opportunities);
 p.state.products[0].price=123;
 p.state.products[0].salePriceConfigured=true;
 p.state.transport.trailer[0].base[0]=321;
 const again=planCatalogImport(p.state,seed());
 assert.equal(again.added,0);assert.equal(again.existing,2);
 assert.equal(again.state,p.state);
 assert.equal(again.state.products[0].price,123);
 assert.equal(again.state.transport.trailer[0].base[0],321);
});

test('V38: si una capacidad preexistente es ambigua, no duplicarla ni pisar precio',()=>{
 const old=state();old.productCategories.push({id:'c',name:'Depósitos verticales base plana',family:'Depósitos PRFV',attributes:[]});
 old.products.push({id:'p',categoryId:'c',capacity:'5.000 L',name:'Producto existente',family:'Depósitos PRFV',price:765,active:true,salePriceConfigured:true});
 const p=planCatalogImport(old,seed());
 assert.equal(p.added,0);assert.equal(p.conflicts.length,2);
 assert.equal(p.state.products[0],old.products[0]);assert.equal(p.state.products[0].price,765);
});

test('V38: valida datos y excluye claves no autorizadas del archivo',()=>{
 const s=seed();assert.equal(s.products[0].price,undefined);
 assert.throws(()=>parseCatalogSeed({...s,products:[s.products[0],s.products[0]]}));
 assert.throws(()=>parseCatalogSeed({...s,products:[{...s.products[0],lengthMm:-1}]}));
 assert.throws(()=>parseCatalogSeed({...s,trailer:[{...row,base:[0,200]}]}));
});

test('V38: importe privado no incorporado al código, se carga en el catálogo autenticado',()=>{
 const catalog=readFileSync(new URL('../../src/pages/CatalogManager.tsx',import.meta.url),'utf8');
 const calc=readFileSync(new URL('../../src/pages/TransportRouteCalculator.tsx',import.meta.url),'utf8');
 assert.match(catalog,/Importar todas las referencias/);
 assert.match(catalog,/parseCatalogSeed\(JSON.parse\(await file.text\(\)\)\)/);
 assert.match(calc,/trailerQuote\(row,mm,surcharge\)/);
 assert.match(calc,/setLoadMetres\(p\?\.lengthMm\?String\(p.lengthMm\/1000\)/);
 assert.match(calc,/country==='España'/);
});
