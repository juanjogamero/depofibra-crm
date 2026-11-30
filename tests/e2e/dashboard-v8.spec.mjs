import { test, expect } from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

test('V8: bienvenida inspirada en las tres referencias con tarjetas pastel y tareas reales',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.locator('.df8-page')).toBeVisible();
  await expect(page.getByRole('heading',{name:/Buenos días|Buenas tardes|Buenas noches/})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await expect(page.locator('.df8-stat')).toHaveCount(4);
  await expect(page.locator('.df8-right-column .df8-today')).toBeVisible();
  await expect(page.locator('.df8-week button')).toHaveCount(7);
  await expect(page.getByRole('heading',{name:'Mis presupuestos'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toHaveAttribute('href','#/oportunidades/nueva');
  await expect(page.locator('.df8-lead-row').first()).toBeVisible();
  await page.locator('.df8-week button').nth(1).click();
  await expect(page.locator('.df8-week button').nth(1)).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.screenshot({path:'test-results/depofibra-v8-desktop.png',fullPage:true});
  expect(errors).toEqual([]);
});

test('V8: móvil sin desbordamiento y menú lateral original operativo',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.locator('.df8-stat')).toHaveCount(4);
  await expect(page.getByRole('heading',{name:'Gestiones prioritarias'})).toBeVisible();
  await page.getByRole('button',{name:'Abrir menú lateral'}).click();
  await expect(page.locator('.sidebar-reference')).toHaveClass(/is-open/);
  await page.getByRole('button',{name:'Cerrar menú'}).click();
  await expect(page.locator('.sidebar-reference')).not.toHaveClass(/is-open/);
  await page.waitForTimeout(330);
  const sizes=await page.evaluate(()=>({
    viewport:innerWidth,html:document.documentElement.scrollWidth,
    root:document.getElementById('root')?.scrollWidth||0
  }));
  expect(sizes.html).toBeLessThanOrEqual(sizes.viewport+3);
  expect(sizes.root).toBeLessThanOrEqual(sizes.viewport+3);
  await page.screenshot({path:'test-results/depofibra-v8-mobile.png',fullPage:true});
});

test('V8: búsqueda del Inicio abre la ficha, sin inventar ni modificar clientes',async({page})=>{
  await page.goto(root+'#/');
  const input=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await input.fill('Agro Sierra');
  await expect(page.locator('.df6-search-hits button').first()).toContainText('Agro Sierra');
  await page.locator('.df6-search-hits button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
});
