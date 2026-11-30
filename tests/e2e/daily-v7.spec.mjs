import {test,expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';
test('V7: Inicio es mesa diaria operativa, sin métricas decorativas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:/Buenos días|Buenas tardes|Buenas noches/})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.locator('.df8-stat')).toHaveCount(4);
  await expect(page.locator('.df8-lead-row').first()).toBeVisible();
  await expect(page.getByRole('heading',{name:'Mis presupuestos'})).toBeVisible();
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toHaveAttribute('href','#/oportunidades/nueva');
  await page.screenshot({path:'test-results/depofibra-v8-inicio.png',fullPage:true});
});
test('V7: fichas con borde uniforme sin línea azul decorativa',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const path of ['/oportunidades/OP-104','/presupuestos/PRE-022']){
    await page.goto(root+'#'+path);
    const hero=page.locator('.page-crm-record .record-hero');
    await expect(hero).toBeVisible();
    const border=await hero.evaluate(el=>{
      const s=getComputedStyle(el);
      return {left:s.borderLeftWidth,top:s.borderTopWidth,leftColor:s.borderLeftColor,topColor:s.borderTopColor};
    });
    expect(border.left).toBe('1px');
    expect(border.top).toBe('1px');
    expect(border.leftColor).toBe(border.topColor);
  }
});
test('V7: Inicio móvil navegable sin desbordamiento',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:/Buenos días|Buenas tardes|Buenas noches/})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await page.getByRole('button',{name:'Abrir menú lateral'}).click();
  await expect(page.locator('.sidebar-reference')).toHaveClass(/is-open/);
  await page.getByRole('button',{name:'Cerrar menú'}).click();
  await expect(page.locator('.sidebar-reference')).not.toHaveClass(/is-open/);
  await page.waitForTimeout(350);
  const width=await page.evaluate(()=>({window:innerWidth,html:document.documentElement.scrollWidth}));
  expect(width.html).toBeLessThanOrEqual(width.window+3);
  await page.screenshot({path:'test-results/depofibra-v8-movil.png',fullPage:true});
});
