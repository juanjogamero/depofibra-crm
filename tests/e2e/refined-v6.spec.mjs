import { test, expect } from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

test('V6: menú lateral original recuperado, selector animado y plegado funcional',async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  const sidebar=page.locator('.sidebar-reference');
  await expect(sidebar).toBeVisible();
  await expect(page.locator('.crm5-header')).toHaveCount(0);
  await expect(page.locator('.nav-selection-indicator')).toBeAttached();
  await expect(sidebar.locator('a[href="#/oportunidades"]')).toBeVisible();
  await expect(sidebar.locator('a[href="#/presupuestos"]')).toBeVisible();
  await sidebar.locator('a[href="#/oportunidades"]').click();
  await expect(page).toHaveURL(/#\/oportunidades$/);
  await expect(sidebar.locator('a[href="#/oportunidades"]')).toHaveClass(/active/);
  await page.getByRole('button',{name:'Contraer menú lateral'}).click();
  await expect(sidebar).toHaveClass(/is-collapsed/);
  await expect(page.getByRole('button',{name:'Expandir menú lateral'})).toBeVisible();
  await page.getByRole('button',{name:'Expandir menú lateral'}).click();
  await expect(sidebar).not.toHaveClass(/is-collapsed/);
  await expect.poll(async()=>sidebar.evaluate(el=>el.getBoundingClientRect().width),
    {message:'La sidebar completa su animación de expansión'}).toBeGreaterThan(210);
  const measure=await sidebar.evaluate(el=>({
    width:el.getBoundingClientRect().width,
    transition:getComputedStyle(el).transitionProperty
  }));
  expect(measure.width).toBeGreaterThan(210);
  expect(measure.transition).toContain('width');
  expect(errors).toEqual([]);
});

test('V6: Inicio centrado en las gestiones con búsqueda y filtros reales',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:/Buenos días|Buenas tardes|Buenas noches/})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.locator('.df8-stat')).toHaveCount(4);
  await expect(page.locator('.df11-aside')).toBeVisible();
  await expect(page.locator('.df8-lead-row').first()).toBeVisible();
  await page.screenshot({path:'test-results/depofibra-v6-inicio-desktop.png',fullPage:true});
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Por presupuestar/}).click();
  await expect(page.getByRole('button',{name:/Por presupuestar/})).toHaveAttribute('aria-pressed','true');
  const search=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await search.fill('Agro Sierra');
  await expect(page.locator('.df6-search-hits button').first()).toContainText('Agro Sierra');
  await page.locator('.df6-search-hits button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
});

test('V6: oportunidades, ficha, presupuestos y pedidos conservados y rediseñados',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const [path,label,snapshot] of [
    ['/oportunidades','Oportunidades','depofibra-v6-oportunidades.png'],
    ['/oportunidades/OP-104','Agro Sierra','depofibra-v6-ficha.png'],
    ['/presupuestos','Presupuestos','depofibra-v6-presupuestos.png'],
    ['/pedidos','Pedidos','depofibra-v6-pedidos.png']
  ]){
    await page.goto(root+'#'+path);
    await expect(page.getByRole('heading',{name:new RegExp(label)}).first()).toBeVisible();
    await expect(page.locator('.sidebar-reference')).toBeVisible();
    await page.screenshot({path:'test-results/'+snapshot,fullPage:true});
  }
});

test('V6: móvil con menú original y sin desbordamiento global',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:/Buenos días|Buenas tardes|Buenas noches/})).toBeVisible();
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toBeVisible();
  await page.getByRole('button',{name:'Abrir menú lateral'}).click();
  await expect(page.locator('.sidebar-reference')).toHaveClass(/is-open/);
  await expect(page.locator('.sidebar-reference a[href="#/catalogo"]')).toBeVisible();
  await page.getByRole('button',{name:'Cerrar menú'}).click();
  await expect(page.locator('.sidebar-reference')).not.toHaveClass(/is-open/);
  await page.waitForTimeout(300);
  const dim=await page.evaluate(()=>({
    win:window.innerWidth,
    html:document.documentElement.scrollWidth,
    root:document.getElementById('root')?.scrollWidth||0
  }));
  expect(dim.html).toBeLessThanOrEqual(dim.win+3);
  expect(dim.root).toBeLessThanOrEqual(dim.win+3);
  await page.screenshot({path:'test-results/depofibra-v6-movil.png',fullPage:true});
});
