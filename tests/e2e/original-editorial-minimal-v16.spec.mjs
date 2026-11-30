import {test,expect} from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';

test('V16: listado de clientes sobrio, con nombres de alto contraste y controles intactos',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/clientes');
  const area=page.locator('.app-main .page-clients');
  await expect(area).toBeVisible();
  const table=area.locator('.clients-data-table').first();
  await expect(table).toBeVisible();
  const visual=await table.evaluate(el=>{
    const head=el.querySelector('thead th');
    const first=el.querySelector('tbody tr:nth-child(1) td');
    const second=el.querySelector('tbody tr:nth-child(2) td');
    const primary=el.querySelector('.op-client-name');
    return {
      headerColor:getComputedStyle(head).color,
      primaryColor:getComputedStyle(primary).color,
      primarySize:parseFloat(getComputedStyle(primary).fontSize),
      firstBg:getComputedStyle(first).backgroundColor,
      secondBg:getComputedStyle(second).backgroundColor
    };
  });
  expect(visual.headerColor).toBe('rgb(110, 120, 129)');
  expect(visual.primaryColor).toBe('rgb(32, 45, 55)');
  expect(visual.primarySize).toBeGreaterThanOrEqual(14.5);
  expect(visual.firstBg).toBe('rgb(255, 255, 255)');
  expect(visual.secondBg).toBe('rgb(252, 252, 253)');
  await expect(area.locator('.op-search input')).toBeVisible();
  await expect(area.locator('.op-new-button')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(3);
  await page.screenshot({path:'test-results/v16-clientes-editorial-1440.png',fullPage:true});
});

test('V16: Inicio y catálogo sin cabeceras azules, con hover completo accesible',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  const card=page.locator('.dashboard-focus .focus-requests');
  const heading=card.locator('.focus-card-heading');
  await expect(card).toBeVisible();
  expect(await heading.evaluate(el=>getComputedStyle(el).backgroundColor))
    .toBe('rgb(255, 255, 255)');
  const row=card.locator('.focus-request-row').first();
  await row.hover();
  await expect.poll(()=>row.evaluate(el=>getComputedStyle(el).backgroundColor))
    .toBe('rgb(216, 234, 246)');
  await page.screenshot({path:'test-results/v16-inicio-hover-1440.png',fullPage:true});
  await page.goto(root+'#/catalogo');
  const work=page.locator('.page-catalog.catalog3 .catalog3-workspace').first();
  await expect(work).toBeVisible();
  expect(await work.evaluate(el=>getComputedStyle(el).backgroundColor))
    .toBe('rgb(255, 255, 255)');
  await page.screenshot({path:'test-results/v16-catalogo-editorial-1440.png',fullPage:true});
});

test('V16: lectura uniforme en móvil y controles editables sin scroll horizontal',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const route of ['/','/oportunidades','/presupuestos','/clientes','/pedidos',
    '/oportunidades/OP-104','/catalogo','/resultados','/agenda']){
    await page.goto(root+'#'+route);
    await expect(page.locator('.app-main .page').first(),route).toBeVisible();
    const doc=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-window.innerWidth,
      canvas:getComputedStyle(document.querySelector('.app-main')).backgroundColor
    }));
    expect(doc.overflow,route).toBeLessThanOrEqual(3);
    expect(doc.canvas,route).toBe('rgb(247, 248, 250)');
  }
  expect(errors).toEqual([]);
  await page.goto(root+'#/oportunidades/nueva');
  const field=page.locator('.form-field input').first();
  await expect(field).toBeVisible();
  expect(await field.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
});
