import {test,expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

test('V17: Oportunidades recupera jerarquía tranquila sin perder columnas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto(root+'#/oportunidades');
  const area=page.locator('.page.page-opportunities').first();
  const table=area.locator('.op-data-table');
  await expect(table).toBeVisible();
  expect(await table.locator('thead th').allTextContents()).toEqual(
    expect.arrayContaining(['N.º','Cliente','Producto solicitado','Localidad','Recibida','Estado',''])
  );
  const css=await page.evaluate(()=>{
    const list=document.querySelector('.page.page-opportunities');
    const tab=list.querySelector('.op-phase-tab');
    const name=list.querySelector('.op-client-name');
    const avatar=list.querySelector('.op-client-cell .initials');
    const header=list.querySelector('.op-data-table thead th');
    const status=list.querySelector('.op-status-pill');
    const sidebar=document.querySelector('.sidebar.sidebar-reference');
    const first=list.querySelector('.op-data-table tbody tr');
    return {
      tabFont:parseFloat(getComputedStyle(tab).fontSize),
      nameFont:parseFloat(getComputedStyle(name).fontSize),
      avatarWidth:Math.round(avatar.getBoundingClientRect().width),
      headerColor:getComputedStyle(header).color,
      sidebar:getComputedStyle(sidebar).backgroundColor,
      statusFont:parseFloat(getComputedStyle(status).fontSize),
      rowHeight:Math.round(first.getBoundingClientRect().height),
      widthOverflow:document.documentElement.scrollWidth-window.innerWidth
    };
  });
  expect(css.sidebar).toBe('rgb(17, 43, 67)');
  expect(css.tabFont).toBeLessThanOrEqual(12.1);
  expect(css.nameFont).toBeGreaterThanOrEqual(14.4);
  expect(css.avatarWidth).toBeLessThanOrEqual(31);
  expect(css.statusFont).toBeLessThanOrEqual(11.5);
  expect(css.rowHeight).toBeLessThanOrEqual(66);
  expect(css.widthOverflow).toBeLessThanOrEqual(3);
  const pill=area.locator('.op-status-pill').filter({hasText:'Por presupuestar'});
  if(await pill.count()) {
    await expect(pill.first()).toHaveCSS('white-space','nowrap');
    const overflow=await pill.first().evaluate(el=>el.scrollWidth-el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  }
  expect(errors).toEqual([]);
  await page.screenshot({path:'test-results/v17-oportunidades-calmadas-1440.png',fullPage:true});
});

test('V17: filtros, fases y CTA siguen accesibles y operativos',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/oportunidades');
  const filter=page.locator('.op-filter-toggle').first();
  await expect(filter).toBeVisible();
  const newButton=page.locator('.op-new-button').first();
  await expect(newButton).toBeVisible();
  await expect(page.locator('.op-export-button').first()).toBeVisible();
  await filter.click();
  await expect(page.locator('.op-advanced-filters')).toBeVisible();
  await filter.click();
  await expect(page.locator('.op-advanced-filters')).toHaveCount(0);
  const tabs=page.locator('.op-phase-tabs .op-phase-tab');
  expect(await tabs.count()).toBeGreaterThan(2);
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-pressed','true');
  await tabs.first().click();
  await newButton.click();
  await expect(page.locator('.modal-form')).toBeVisible();
});

test('V17: diseño de listas legible en portátil y móvil, sin scroll lateral',async({page})=>{
  test.setTimeout(90000);
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  for(const viewport of [{width:1366,height:768},{width:390,height:844}]){
    await page.setViewportSize(viewport);
    for(const route of ['/oportunidades','/presupuestos','/clientes','/pedidos','/agenda']){
      await page.goto(root+'#'+route);
      await expect(page.locator('.app-main .page').first(),route).toBeVisible();
      const visual=await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth-window.innerWidth,
        canvas:getComputedStyle(document.querySelector('.app-main')).backgroundColor
      }));
      expect(visual.overflow,route+' at '+viewport.width).toBeLessThanOrEqual(3);
      expect(visual.canvas).toBe('rgb(247, 248, 250)');
    }
  }
  expect(errors).toEqual([]);
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/oportunidades');
  await page.screenshot({path:'test-results/v17-oportunidades-movil-390.png',fullPage:true});
});
