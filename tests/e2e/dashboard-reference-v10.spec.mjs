import {test, expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

for(const size of [{width:1280,height:720},{width:1366,height:768},{width:1440,height:900},{width:1920,height:1080}]){
  test('V10: estructura fiel a referencia sin scroll '+size.width+'x'+size.height,async({page})=>{
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.setViewportSize(size);
    await page.goto(root+'#/');
    await expect(page.locator('.df10-page')).toBeVisible();
    await expect(page.locator('.df10-topbar')).toBeVisible();
    await expect(page.locator('.df10-opening')).toBeVisible();
    await expect(page.locator('.df10-quick-create')).toBeVisible();
    await expect(page.locator('.df10-feature-card')).toHaveCount(3);
    await expect(page.locator('.df10-middle > section')).toHaveCount(3);
    await expect(page.locator('.df10-lower > *')).toHaveCount(3);
    await expect(page.getByRole('heading',{name:'Notificaciones'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mi agenda'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mis presupuestos'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Próximo seguimiento'})).toBeVisible();
    await expect(page.locator('.df10-highlight')).toHaveAttribute('href','#/resultados');
    const metrics=await page.evaluate(()=>{
      const main=document.querySelector('.app-main');
      const wrap=document.querySelector('.df10-workspace');
      const screenshot=document.querySelector('.df10-page');
      const blocks=[...document.querySelectorAll('.df10-topbar,.df10-opening,.df10-middle,.df10-lower')];
      const rect=main.getBoundingClientRect();
      const parts=blocks.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right};});
      const sidebar=document.querySelector('.sidebar-reference').getBoundingClientRect();
      return {mainScroll:main.scrollHeight-main.clientHeight,
        viewScroll:screenshot.scrollHeight-screenshot.clientHeight,
        layoutScroll:wrap.scrollHeight-wrap.clientHeight,
        sidebarWidth:sidebar.width,parts,
        viewportHeight:rect.height,aboveTop:Math.min(...parts.map(p=>p.top))-rect.top,
        underBottom:Math.max(...parts.map(p=>p.bottom))-rect.bottom,
        brand:getComputedStyle(document.querySelector('.df10-highlight')).backgroundColor,
        visible:blocks.every(el=>{const r=el.getBoundingClientRect();return r.top>=rect.top-2&&r.bottom<=rect.bottom+2;})};
    });
    expect(metrics.mainScroll).toBeLessThanOrEqual(2);
    expect(metrics.viewScroll).toBeLessThanOrEqual(2);
    expect(metrics.layoutScroll).toBeLessThanOrEqual(2);
    expect(metrics.visible).toBe(true);
    expect(metrics.sidebarWidth).toBeGreaterThanOrEqual(60);
    expect(metrics.sidebarWidth).toBeLessThanOrEqual(90);
    expect(metrics.brand).toBe('rgb(1, 72, 142)');
    expect(errors).toEqual([]);
    await page.screenshot({path:'test-results/depofibra-v10-referencia-'+size.width+'.png',fullPage:true});
  });
}

test('V10: tarjetas comerciales y buscador usan rutas reales',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.locator('.df8-lead-row').first()).toBeVisible();
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.locator('.df10-week button').nth(1).click();
  await expect(page.locator('.df10-week button').nth(1)).toHaveAttribute('aria-pressed','true');
  const input=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await input.fill('Agro Sierra');
  await expect(page.locator('.df6-search-hits button').first()).toContainText('Agro Sierra');
  await page.locator('.df6-search-hits button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
});

test('V10: en móvil no se ocultan enlaces ni desborda horizontalmente',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Notificaciones'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeAttached();
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toBeVisible();
  const metrics=await page.evaluate(()=>({
    viewport:innerWidth,html:document.documentElement.scrollWidth,
    main:document.querySelector('.app-main').scrollWidth,
    overflow:getComputedStyle(document.querySelector('.app-main')).overflowY
  }));
  expect(metrics.html).toBeLessThanOrEqual(metrics.viewport+3);
  expect(metrics.main).toBeLessThanOrEqual(metrics.viewport+3);
  expect(metrics.overflow).toBe('auto');
  await page.screenshot({path:'test-results/depofibra-v10-movil.png',fullPage:true});
});
