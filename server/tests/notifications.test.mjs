import test from 'node:test';
import assert from 'node:assert/strict';
import { localDateMadrid,nextDate,newOpportunityIds,dueItems,orderTransitions } from '../src/notifications.mjs';

test('hora española, cambio de mes y de año sin avisos falsos', () => {
  assert.equal(localDateMadrid(new Date('2026-12-01T00:30:00Z')), '2026-12-01');
  assert.equal(localDateMadrid(new Date('2026-11-30T22:30:00Z')), '2026-11-30');
  assert.equal(nextDate('2026-12-31'), '2027-01-01');
});
test('solo nuevos IDs generan aviso, no edición ni borrados', () => {
  const prior={opportunities:[{id:'OP-1'}]};
  const next={opportunities:[{id:'OP-1',status:'Seguimiento'},{id:'OP-2'},{id:'OP-2'},{id:'OP-3',deletedAt:'2026-12-01'}]};
  assert.deepEqual(newOpportunityIds(prior,next),['OP-2']);
  assert.deepEqual(newOpportunityIds(next,next),[]);
});
test('fechas de seguimiento y tareas próximas, sin caducidad presupuesta inventada', () => {
  const state={
    opportunities:[
      {id:'OP-1',status:'Nueva',nextDate:'2026-12-02'},
      {id:'OP-2',status:'Perdida',nextDate:'2026-12-02'},
      {id:'OP-3',status:'Nueva',nextDate:'2026-12-04'}
    ],
    tasks:[{id:'TS-1',due:'2026-12-01',done:false},{id:'TS-2',due:'2026-12-02',done:true}],
    quotes:[{id:'QT-1',retainedUntil:'2026-12-02'},
      {id:'QT-2',status:'Enviado',validUntil:'2026-12-02'},
      {id:'QT-3',status:'Borrador',validUntil:'2026-12-02'}]
  };
  assert.deepEqual(dueItems(state,'2026-12-01'),[
    {kind:'opportunity_due',entityId:'OP-1',dueDate:'2026-12-02'},
    {kind:'quote_expiry',entityId:'QT-2',dueDate:'2026-12-02'},
    {kind:'task_due',entityId:'TS-1',dueDate:'2026-12-01'}
  ]);
});

test('avisos de pedidos solo por transición nueva válida, sin importar históricos',()=>{
 const previous={orders:[{id:'P1',factory:'Confirmando detalles'},{id:'P2',factory:'Preparado'},{id:'P3',factory:'Entregado'},{id:'P4',factory:'Pendiente'}]};
 const next={orders:[{id:'P1',factory:'En fabricación'},{id:'P2',factory:'En tránsito'},{id:'P3',factory:'Entregado'},{id:'P4',factory:'Entregado'},{id:'P5',factory:'Entregado'}]};
 assert.deepEqual(orderTransitions(previous,next),[{kind:'order_started',entityId:'P1'},{kind:'order_shipped',entityId:'P2'}]);
 assert.deepEqual(orderTransitions(next,next),[]);
});
