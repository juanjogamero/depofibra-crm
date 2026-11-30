import {test, expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

/* V11 sustituye la plantilla V10: conserva operaciones, elimina recuadros,
 * gradientes y adornos. Esta prueba verifica el nuevo contrato, no el viejo layout. */
for(const size of [{width:1280,height:720},{width:1366,height:768},{width:1440,height:900},{width:1920,height:1080}]){
  test('V11: mesa comercial sobria y sin scroll '+size.width+'x'+size.height,async({page})=>{
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.setViewportSize(size);
    await page.goto(root+'#/');
    await expect(page.locator('.df11-page')).toBeVisible();
    await expect(page.locator('.df11-toolbar')).toBeVisible();
    await expect(page.locator('.df11-overview .df11-measure')).toHaveCount(4);
    await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mi agenda'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mis presupuestos'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Próximo seguimiento'})).toBeVisible();
    await expect(page.locator('.df11-tablehead')).toBeVisible();
    await expect(page.locator('.df11-queue .df11-entry').first()).toBeVisible();
    const metrics=await page.evaluate(()=>{
      const main=document.querySelector('.app-main');
      const view=document.querySelector('.df11-page');
      const workspace=document.querySelector('.df11-workspace');
      const blocks=[...document.querySelectorAll('.df11-toolbar,.df11-welcome,.df11-overview,.df11-workbench,.df11-bottom')];
      const rect=main.getBoundingClientRect();
      const stats=document.querySelector('.df11-measure');
      const sheet=getComputedStyle(view),measure=getComputedStyle(stats);
      const sidebar=document.querySelector('.sidebar-reference').getBoundingClientRect();
      return {
        scrollMain:main.scrollHeight-main.clientHeight,
        scrollView:view.scrollHeight-view.clientHeight,
        scrollWorkspace:workspace.scrollHeight-workspace.clientHeight,
        allVisible:blocks.every(el=>{const r=el.getBoundingClientRect();return r.top>=rect.top-2&&r.bottom<=rect.bottom+2;}),
        sidebarWidth:sidebar.width,
        sheetBackground:sheet.backgroundColor,
        sheetImage:sheet.backgroundImage,
        counterBackground:measure.backgroundColor,
        counterShadow:measure.boxShadow,
        counterRadius:measure.borderRadius,
        button:getComputedStyle(document.querySelector('.df11-primary')).backgroundColor
      };
    });
    expect(metrics.scrollMain).toBeLessThanOrEqual(2);
    expect(metrics.scrollView).toBeLessThanOrEqual(2);
    expect(metrics.scrollWorkspace).toBeLessThanOrEqual(2);
    expect(metrics.allVisible).toBe(true);
    expect(metrics.sidebarWidth).toBeGreaterThan(210);
    expect(metrics.sheetBackground).toBe('rgb(255, 255, 255)');
    expect(metrics.sheetImage).toBe('none');
    expect(metrics.counterBackground).toBe('rgba(0, 0, 0, 0)');
    expect(metrics.counterShadow).toBe('none');
    expect(metrics.counterRadius).toBe('0px');
    expect(metrics.button).toBe('rgb(1, 72, 142)');
    expect(errors).toEqual([]);
    await page.screenshot({path:'test-results/depofibra-v11-mesa-corporativa-'+size.width+'.png',fullPage:true});
  });
}

test('V11: los filtros, el calendario y la búsqueda actúan sobre datos del CRM',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Por presupuestar/}).click();
  await expect(page.getByRole('button',{name:/Por presupuestar/})).toHaveAttribute('aria-pressed','true');
  await page.locator('.df11-week button').nth(1).click();
  await expect(page.locator('.df11-week button').nth(1)).toHaveAttribute('aria-pressed','true');
  const input=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await input.fill('Agro Sierra');
  await expect(page.locator('.df6-search-hits button').first()).toContainText('Agro Sierra');
  await page.locator('.df6-search-hits button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
});

test('V11: experiencia móvil completa, sin desbordamiento horizontal',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeAttached();
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toHaveAttribute('href','#/oportunidades/nueva');
  const metrics=await page.evaluate(()=>({
    viewport:innerWidth,html:document.documentElement.scrollWidth,
    main:document.querySelector('.app-main').scrollWidth,
    overflow:getComputedStyle(document.querySelector('.app-main')).overflowY
  }));
  expect(metrics.html).toBeLessThanOrEqual(metrics.viewport+3);
  expect(metrics.main).toBeLessThanOrEqual(metrics.viewport+3);
  expect(metrics.overflow).toBe('auto');
  await page.screenshot({path:'test-results/depofibra-v11-mobile.png',fullPage:true});
});
