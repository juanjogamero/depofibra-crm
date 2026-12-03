import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEmail,officeOrders } from '../src/accounts.mjs';
import { createApiServer } from '../src/http.mjs';
import { makeSession } from '../src/security.mjs';
test('validación de correo y proyección Oficina sin datos privados',()=>{
 assert.equal(normalizeEmail('  TEST@example.test '),'test@example.test');
 assert.throws(()=>normalizeEmail('invalid'));
 const result=officeOrders({orders:[{id:'p',product:'PRFV',capacity:'10000',factory:'Pendiente',deliveryDate:'',amount:2000,commission:80,buyerName:'Cliente',notes:'privado'}]});
 assert.deepEqual(result,[{id:'p',product:'PRFV',capacity:'10000',factory:'Pendiente',deliveryDate:''}]);
});
test('Oficina no puede administrar cuentas ni acceder al workspace',async()=>{
 const token=makeSession().token;
 const server=createApiServer({session:async()=>({id:'x',role:'oficina'})},'https://crm.example.test');
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  for(const path of ['/api/admin/users','/api/admin/activity','/api/workspace','/api/opportunities']){
   const response=await fetch('http://127.0.0.1:'+server.address().port+path,{headers:{Cookie:'crm_session='+token}});
   assert.equal(response.status,403);
  }
 }finally{await new Promise(r=>server.close(r));}
});
