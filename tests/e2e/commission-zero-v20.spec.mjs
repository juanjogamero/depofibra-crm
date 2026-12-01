import { test, expect } from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';

test('V20: un pedido sin comision acordada no figura como comision pagada',async({page})=>{
  await page.goto(root+'#/comisiones');
  await expect(page.getByRole('heading',{name:'Mis comisiones'})).toBeVisible();

  await expect.poll(async()=>page.evaluate(()=>{
    const raw=localStorage.getItem('depofibra-crm-demo-v1');
    return Boolean(raw&&JSON.parse(raw).orders.some(o=>o.id==='PED-201'));
  })).toBe(true);

  await page.evaluate(()=>{
    const key='depofibra-crm-demo-v1';
    const state=JSON.parse(localStorage.getItem(key));
    const order=state.orders.find(o=>o.id==='PED-201');
    order.commission=0;
    order.commissionPaid=0;
    localStorage.setItem(key,JSON.stringify(state));
  });
  await page.reload();

  const rows=page.locator('.commissions-data-table tbody tr');
  await page.getByRole('button',{name:/Pagadas/}).click();
  await expect(rows.filter({hasText:'PED-201'})).toHaveCount(0);

  await page.getByRole('button',{name:/Todas/}).click();
  const orderRow=rows.filter({hasText:'PED-201'});
  await expect(orderRow).toBeVisible();
  await expect(orderRow.locator('.commission-state')).toHaveText('Sin comisión');
  await orderRow.locator('.op-row-open').click();

  await expect(page.locator('.big-balance')).toContainText('sin comisión acordada');
  await expect(page.getByText('Sin comisión',{exact:true})).toBeVisible();
});
