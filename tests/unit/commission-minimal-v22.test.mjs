import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Mis comisiones distingue exigible, no exigible y cobrado; permite liquidar solo tras entrega',()=>{
 const ops=read('src/pages/Operations.tsx'),css=read('src/crm-estudio-ux-v22.css');
 const screen=ops.slice(ops.indexOf('export function Commissions'),ops.indexOf('export function FactoryHome'));
 for(const marker of ['Pendiente de cobro','Esperando entrega','Cobrado','quickValue<=quickBalance','quickValue>=quickOrder.commissionPaid','addCommissionPayment(quickOrder.id,quickValue)','updateOrder(quickOrder.id,{commission:quickValue})','openQuick(o.id)','crm-commissions-minimal-v22']) assert.ok(screen.includes(marker),marker);
 assert.ok(screen.includes("status==='Por cobrar'&&o.factory==='Entregado'&&o.commission>o.commissionPaid"));
 assert.ok(screen.includes('Math.max(0,o.commission-o.commissionPaid)'));
 assert.ok(css.includes('REG-CRM-V22-COMMISSIONS-MINIMAL-0212'));
 assert.ok(css.includes('scrollbar-width:thin'));
});
