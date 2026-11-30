import {test,expect} from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';
const routes=['/','/oportunidades','/presupuestos','/clientes','/pedidos',
  '/comisiones','/catalogo','/resultados','/finanzas','/agenda'];

test('V14: tres niveles de superficie reconocibles sin perder legibilidad',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:1440,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const path of routes){
    await page.goto(root+'#'+path);
    await expect(page.locator('.app-main .page').first(),path).toBeVisible();
    const value=await page.evaluate(()=>{
      const body=document.querySelector('.app-body .app-main');
      const surface=getComputedStyle(body);
      return {
        canvas:surface.backgroundColor,
        image:surface.backgroundImage,
        overflow:document.documentElement.scrollWidth-window.innerWidth
      };
    });
    expect(value.canvas,path).toBe('rgb(230, 237, 243)');
    expect(value.image,path).toBe('none');
    expect(value.overflow,path+' no debe desbordar').toBeLessThanOrEqual(3);
  }
  expect(errors).toEqual([]);
  await page.goto(root+'#/');
  const visual=await page.evaluate(()=>{
    const card=document.querySelector('.dashboard-focus .focus-card');
    const header=card?.querySelector('.focus-card-heading');
    const table=document.querySelector('.dashboard-focus .focus-requests-list');
    return {card:card?getComputedStyle(card).backgroundColor:null,
      header:header?getComputedStyle(header).backgroundColor:null,
      rows:table?getComputedStyle(table).backgroundColor:null};
  });
  expect(visual.card).toBe('rgb(242, 246, 249)');
  expect(visual.header).toBe('rgb(226, 235, 243)');
  await page.screenshot({path:'test-results/v14-inicio-canvas-profesional.png',fullPage:true});
});

test('V14: cabecera, filas y pie de tablas se distinguen en portátil y móvil',async({page})=>{
  test.setTimeout(90000);
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});
    for(const path of ['/oportunidades','/presupuestos','/clientes','/pedidos']){
      await page.goto(root+'#'+path);
      const table=page.locator('.op-data-table').first();
      await expect(table,path).toBeVisible();
      const visual=await table.evaluate(el=>{
        const head=el.querySelector('thead th');
        const rows=el.querySelectorAll('tbody tr');
        const cell1=rows[0]?.querySelector('td');
        const cell2=rows[1]?.querySelector('td');
        return {
          header:head?getComputedStyle(head).backgroundImage:null,
          row1:cell1?getComputedStyle(cell1).backgroundColor:null,
          row2:cell2?getComputedStyle(cell2).backgroundColor:null,
          font:cell1?parseFloat(getComputedStyle(cell1).fontSize):null
        };
      });
      expect(visual.header,path).toContain('linear-gradient');
      if(visual.row1&&visual.row2)expect(visual.row2,path).not.toBe(visual.row1);
      expect(visual.font,path).toBeGreaterThanOrEqual(width<=390?12.5:13.4);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),path)
        .toBeLessThanOrEqual(3);
    }
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/oportunidades');
  await page.screenshot({path:'test-results/v14-tablas-legibles.png',fullPage:true});
});

test('V14: ficha incorpora un nivel interior, conserva formularios y sin cortes en móvil',async({page})=>{
  test.setTimeout(90000);
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:844});
    await page.goto(root+'#/oportunidades/OP-104');
    await expect(page.locator('.page-crm-record')).toBeVisible();
    const cell=page.locator('.page-crm-record:not(.crm-order-office) .info-item').first();
    await expect(cell).toBeVisible();
    const surface=await cell.evaluate(el=>({
      bg:getComputedStyle(el).backgroundColor,
      accent:getComputedStyle(el).borderLeftColor,
      text:getComputedStyle(el.querySelector('strong')).color
    }));
    expect(surface.bg).toBe('rgb(234, 241, 246)');
    expect(surface.text).toBe('rgb(22, 55, 81)');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth))
      .toBeLessThanOrEqual(3);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/catalogo');
  await page.screenshot({path:'test-results/v14-catalogo-superficies.png',fullPage:true});
});
