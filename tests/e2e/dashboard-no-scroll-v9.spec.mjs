import { test, expect } from '@playwright/test';
const base = 'http://127.0.0.1:4173/depofibra-crm/';

for(const viewport of [
  {width:1280,height:720},
  {width:1366,height:768},
  {width:1440,height:900},
  {width:1920,height:1080}
]){
  test('V9: Inicio completo sin scroll a '+viewport.width+'×'+viewport.height,async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto(base+'#/');
    await expect(page.locator('.df8-page')).toBeVisible();
    await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mis presupuestos'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Mi agenda'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeVisible();
    await expect(page.locator('.df8-stat')).toHaveCount(4);
    const visibleRows=await page.locator('.df8-lead-row').count();
    expect(visibleRows).toBeGreaterThan(0);
    expect(visibleRows).toBeLessThanOrEqual(4);
    const metrics=await page.evaluate(()=>{
      const main=document.querySelector('.app-main');
      const view=document.querySelector('.df8-page');
      const ws=document.querySelector('.df8-workspace');
      const progress=document.querySelector('.df8-progress');
      const agenda=document.querySelector('.df8-agenda');
      const quotes=document.querySelector('.df8-quote-panel');
      const inView=(el)=>{
        const r=el.getBoundingClientRect(),p=main.getBoundingClientRect();
        return r.top>=p.top-2&&r.bottom<=p.bottom+2;
      };
      return {
        scrollMain:main.scrollHeight-main.clientHeight,
        scrollDashboard:view.scrollHeight-view.clientHeight,
        scrollWorkspace:ws.scrollHeight-ws.clientHeight,
        progressVisible:inView(progress),
        agendaVisible:inView(agenda),
        quotesVisible:inView(quotes),
        blue:getComputedStyle(document.querySelector('.df8-new-button')).backgroundColor,
        background:getComputedStyle(view).backgroundColor,
        font:getComputedStyle(document.querySelector('.df8-welcome h1')).fontFamily
      };
    });
    expect(metrics.scrollMain,'Inicio no desplaza .app-main').toBeLessThanOrEqual(2);
    expect(metrics.scrollDashboard,'El propio dashboard no desborda').toBeLessThanOrEqual(2);
    expect(metrics.scrollWorkspace,'El contenido cabe sin ocultarse').toBeLessThanOrEqual(2);
    expect(metrics.progressVisible).toBe(true);
    expect(metrics.agendaVisible).toBe(true);
    expect(metrics.quotesVisible).toBe(true);
    expect(metrics.blue).toBe('rgb(1, 72, 142)');
    expect(metrics.background).toBe('rgb(255, 255, 255)');
    expect(metrics.font).toContain('Plus Jakarta Sans');
    await page.screenshot({path:'test-results/depofibra-v9-'+viewport.width+'.png',fullPage:true});
  });
}

test('V9: sistema visual consistente en oportunidades, presupuestos, clientes, pedidos y catálogo',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const route of ['/oportunidades','/presupuestos','/clientes','/pedidos','/catalogo','/agenda']){
    await page.goto(base+'#'+route);
    await expect(page.locator('.app-main .page').first()).toBeVisible();
    const style=await page.evaluate(()=>{
      const app=document.querySelector('.app-root'),page=document.querySelector('.app-main .page');
      const title=page.querySelector('h1');
      const body=getComputedStyle(app),display=title&&getComputedStyle(title);
      return {
        family:getComputedStyle(page).fontFamily,
        headingFamily:display?.fontFamily||'',
        headingSize:display?parseFloat(display.fontSize):0,
        brand:body.getPropertyValue('--df-brand').trim(),
        navy:body.getPropertyValue('--df-brand-dark').trim(),
        pale:body.getPropertyValue('--df-brand-soft').trim(),
        spacing:body.getPropertyValue('--df-space-4').trim(),
        radius:body.getPropertyValue('--df-radius-panel').trim()
      };
    });
    expect(style.headingFamily,route).toContain('Plus Jakarta Sans');
    expect(style.headingSize,route).toBeGreaterThanOrEqual(20);
    expect(style.brand).toBe('#01488e');
    expect(style.navy).toBe('#002d59');
    expect(style.pale).toBe('#eaf2fb');
    expect(style.spacing).toBe('16px');
    expect(style.radius).toBe('12px');
  }
});

test('V9: móvil conserva el contenido accesible sin recortarlo',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(base+'#/');
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tareas registradas'})).toBeAttached();
  const metrics=await page.evaluate(()=>({
    documentWidth:document.documentElement.scrollWidth,
    windowWidth:window.innerWidth,
    overflowY:getComputedStyle(document.querySelector('.app-main')).overflowY
  }));
  expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.windowWidth+3);
  expect(metrics.overflowY).toBe('auto');
});
