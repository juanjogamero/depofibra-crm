import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Finanzas V23 comparte margen y superficie comercial sin alterar operaciones',()=>{
 const s=read('src/pages/FinanceAnalytics.tsx');
 const css=read('src/crm-visual-comfort-v22.css').split('/* REG-CRM-V23-FINANZAS-EDITORIAL-0312')[1];
 assert.ok(s.includes('crm-finance-editorial-v23'));
 assert.ok(s.includes('className="fin-editorial-canvas"'));
 assert.ok(css.includes('padding:clamp(16px,2.1vw,28px)!important'));
 assert.ok(css.includes('max-width:1600px'));
 assert.ok(css.includes('border-radius:24px'));
 assert.ok(css.includes('overflow-x:auto'));
 assert.ok(css.includes('grid-template-columns:repeat(4,minmax(0,1fr))'));
 assert.ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
 for(const marker of ['setPeriod(v)','setYear(Number(e.target.value))','setCustomMonth(e.target.value)','setStatus(key)','exportFinance(rows,selectedOrders,label)','<MonthChart rows={rows}','<Settlement generated={generated}','filteredOrders.map','data.commissionPayments||[]','datedPayments.reduce','historicalUndated','Registros del servidor'])assert.ok(s.includes(marker),marker);
 assert.equal((s.match(/<Metric title=/g)||[]).length,4);
 assert.ok(s.includes('Las comisiones no son beneficio neto'));
});
