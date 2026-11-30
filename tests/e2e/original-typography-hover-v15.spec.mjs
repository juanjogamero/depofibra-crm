import {test,expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

test('V15: hover ocupa toda la fila de Inicio, incluido el estado y la flecha',async({page})=>{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    await page.setViewportSize(viewport);
    await page.goto(root+'#/');
    const list=page.locator('.dashboard-focus .focus-requests-list');
    const row=list.locator('.focus-request-row').first();
    await expect(row).toBeVisible();
    const geometry=await page.evaluate(()=>{
      const l=document.querySelector('.dashboard-focus .focus-requests-list');
      const r=l.querySelector('.focus-request-row');
      const lr=l.getBoundingClientRect(),rr=r.getBoundingClientRect();
      return {difference:Math.abs(lr.left-rr.left),widthDifference:Math.abs(lr.width-rr.width),
        paddingLeft:getComputedStyle(l).paddingLeft};
    });
    expect(geometry.difference).toBeLessThan(2);
    expect(geometry.widthDifference).toBeLessThan(20); // scrollbar visible can consume width
    expect(geometry.paddingLeft).toBe('0px');
    await row.hover();
    // Esperar a que termine el transition CSS de 150 ms. El valor inicial
    // transparente no es un fallo de hover, sino la animación en su primer frame.
    await expect.poll(async()=>row.evaluate(el=>getComputedStyle(el).backgroundColor))
      .toBe('rgb(216, 234, 246)');
    await expect.poll(async()=>row.evaluate(el=>getComputedStyle(el).boxShadow))
      .toContain('inset');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(3);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  const row=page.locator('.dashboard-focus .focus-requests-list .focus-request-row').first();
  await row.hover();
  await page.screenshot({path:'test-results/v15-hover-correcto-1440.png',fullPage:true});
});

test('V15: se eliminan rayas azules decorativas sin alterar paneles',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ['/','/oportunidades/OP-104','/catalogo']){
    await page.goto(root+'#'+route);
    await expect(page.locator('.app-main .page').first()).toBeVisible();
    const sel=route==='/'?'.dashboard-focus .focus-requests':
      route==='/catalogo'?'.page-catalog.catalog3 .catalog3-workspace':
      '.page-crm-record:not(.crm-order-office) .detail-grid>.panel:first-child';
    const panel=page.locator(sel).first();
    await expect(panel).toBeVisible();
    const css=await panel.evaluate(el=>{
      const s=getComputedStyle(el);
      return {shadow:s.boxShadow,top:s.borderTopWidth,color:s.borderTopColor};
    });
    expect(css.shadow,route).not.toContain('inset 0px 3px');
    expect(parseFloat(css.top),route).toBeLessThanOrEqual(1);
    expect(css.color,route).not.toBe('rgb(1, 72, 142)');
  }
});

test('V15: tipografía de referencia aplicada en tablas y paneles',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ['/oportunidades','/presupuestos','/clientes','/pedidos']){
    await page.goto(root+'#'+route);
    const table=page.locator('.op-data-table').first();
    await expect(table).toBeVisible();
    const css=await table.evaluate(el=>{
      const h=el.querySelector('thead th');
      const t=el.querySelector('tbody td');
      const n=el.querySelector('.op-client-name,.commission-client-link');
      return {heading:parseFloat(getComputedStyle(h).fontSize),
        cell:parseFloat(getComputedStyle(t).fontSize),
        primary:n?parseFloat(getComputedStyle(n).fontSize):null,
        font:getComputedStyle(t).fontFamily};
    });
    expect(css.heading,route).toBeGreaterThanOrEqual(11.6);
    expect(css.cell,route).toBeGreaterThanOrEqual(13.5);
    if(css.primary!==null)expect(css.primary,route).toBeGreaterThanOrEqual(14.5);
    expect(css.font,route).toContain('Inter');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),route).toBeLessThanOrEqual(3);
  }
  await page.goto(root+'#/clientes');
  await page.screenshot({path:'test-results/v15-clientes-tipografia-1440.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/clientes');
  const name=page.locator('.op-data-table .op-client-name').first();
  await expect(name).toBeVisible();
  expect(await name.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12.8);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(3);
});
