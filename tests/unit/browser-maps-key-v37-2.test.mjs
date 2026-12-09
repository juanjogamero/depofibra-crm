import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';

const source=readFileSync(new URL('../../src/pages/browserMapsKey.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
function storage(){
 const data=new Map();
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function browser(local=storage(),session=storage()){
 const exports={};
 runInNewContext(outputText,{exports,window:{localStorage:local,sessionStorage:session}});
 return exports;
}
test('sin recordar, una clave de pestaña no pasa a otra pestaña',()=>{
 const local=storage(),tab=browser(local);
 assert.equal(tab.readKey(),'');
 assert.equal(tab.saveKey('test-browser-key'),true);
 assert.equal(tab.readKey(),'test-browser-key');
 assert.equal(browser(local).readKey(),'');
});
test('recordar mantiene la clave tras cerrar la pestaña y permite olvidarla',()=>{
 const local=storage(),tab=browser(local);
 tab.saveKey('test-browser-key');
 assert.equal(tab.rememberKey(' test-browser-key '),true);
 assert.equal(tab.readKey(),'test-browser-key');
 const reopened=browser(local);
 assert.equal(reopened.readKey(),'test-browser-key');
 assert.equal(reopened.readRememberedKey(),'test-browser-key');
 assert.equal(reopened.forgetKey(),true);
 assert.equal(reopened.readKey(),'');
 assert.equal(browser(local).readKey(),'');
});
test('un fallo del almacenamiento permanente no se anuncia como guardado',()=>{
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
 const tab=browser(blocked);
 assert.equal(tab.rememberKey('test-browser-key'),false);
 assert.equal(tab.readKey(),'test-browser-key');
 assert.equal(tab.readRememberedKey(),'');
 assert.equal(tab.forgetKey(),false);
 assert.equal(tab.readKey(),'');
});
test('la calculadora ofrece recordar y olvidar sin incorporar ninguna clave real',()=>{
 const ui=readFileSync(new URL('../../src/pages/TransportRouteCalculator.tsx',import.meta.url),'utf8');
 assert.match(ui,/Guardar en este navegador/);
 assert.match(ui,/Olvidar clave/);
 assert.match(ui,/useState\(readKey\)/);
 assert.match(ui,/calculateGoogleRoute\(apiKey.trim\(\),target\)/);
 assert.match(ui,/type="password"/);
 assert.doesNotMatch(source+ui,/AIza[0-9A-Za-z_-]{35}/);
});
