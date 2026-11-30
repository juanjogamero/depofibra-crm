import { test, expect } from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';

test('V5: navegación superior corporativa y menú completo sin perder rutas',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  const nav=page.getByRole('navigation',{name:'Navegación principal'});
  await expect(nav).toBeVisible();
  await expect(page.locator('.crm5-header')).toBeVisible();
  await expect(page.locator('.sidebar-reference')).toBeHidden();
  await expect(page.getByRole('heading',{name:'Centro de operaciones'})).toBeVisible();
  await expect(nav.getByRole('link',{name:/Oportunidades/})).toBeVisible();
  await nav.getByRole('button',{name:/Más/}).click();
  const extra=page.getByRole('navigation',{name:'Otras herramientas'});
  await expect(extra.getByRole('link',{name:'Resultados e informes'})).toBeVisible();
  await expect(extra.getByRole('link',{name:'Catálogo'})).toBeVisible();
  await expect(extra.getByRole('link',{name:'Transporte'})).toBeVisible();
  await extra.getByRole('link',{name:'Resultados e informes'}).click();
  await expect(page).toHaveURL(/#\/resultados/);
  await page.goto(root+'#/');
  await page.getByRole('button',{name:/Dirección/}).click();
  await expect(page.getByRole('link',{name:'Mi perfil'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Cerrar sesión'})).toBeVisible();
  expect(errors).toEqual([]);
});

test('V5: datos comerciales, filtros, búsqueda y capturas de escritorio',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Centro de operaciones'})).toBeVisible();
  await expect(page.locator('.crm5-command-strip')).toBeVisible();
  await expect(page.locator('.crm5-priority-record').first()).toBeVisible();
  await expect(page.locator('.crm5-command-figures a')).toHaveCount(4);
  await page.screenshot({path:'test-results/corporativo-v5-inicio.png',fullPage:true});
  await page.getByRole('button',{name:/Abiertas/}).click();
  await expect(page.getByRole('button',{name:/Abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Por presupuestar/}).click();
  await expect(page.getByRole('button',{name:/Por presupuestar/})).toHaveAttribute('aria-pressed','true');
  const search=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await search.fill('Agro Sierra');
  await expect(page.locator('.crm5-search-results button').first()).toContainText('Agro Sierra');
  await page.locator('.crm5-search-results button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
  await page.goto(root+'#/oportunidades');
  await expect(page.getByRole('heading',{name:'Oportunidades'})).toBeVisible();
  await page.screenshot({path:'test-results/corporativo-v5-oportunidades.png',fullPage:true});
  await page.goto(root+'#/oportunidades/OP-104');
  await expect(page.getByRole('heading',{name:/Agro Sierra/})).toBeVisible();
  await page.screenshot({path:'test-results/corporativo-v5-ficha.png',fullPage:true});
  await page.goto(root+'#/presupuestos');
  await expect(page.getByRole('heading',{name:'Presupuestos'})).toBeVisible();
  await page.screenshot({path:'test-results/corporativo-v5-presupuestos.png',fullPage:true});
  await page.goto(root+'#/pedidos');
  await expect(page.getByRole('heading',{name:'Pedidos'})).toBeVisible();
  await page.screenshot({path:'test-results/corporativo-v5-pedidos.png',fullPage:true});
});

test('V5: navegación móvil original y ausencia de desbordamiento global',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.locator('.crm5-header')).toBeHidden();
  await expect(page.getByRole('heading',{name:'Centro de operaciones'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Abrir menú lateral'})).toBeVisible();
  await page.getByRole('button',{name:'Abrir menú lateral'}).click();
  await expect(page.locator('.sidebar-reference')).toHaveClass(/is-open/);
  await expect(page.locator('.sidebar-reference a[href="#/oportunidades"]')).toBeVisible();
  await page.getByRole('button',{name:'Cerrar menú'}).click();
  await expect(page.locator('.sidebar-reference')).not.toHaveClass(/is-open/);
  await expect(page.locator('.nav-backdrop')).not.toHaveClass(/is-visible/);
  await page.waitForTimeout(300); // terminar la transición antes de fotografiar la pantalla
  const widths=await page.evaluate(()=>({
    viewport:window.innerWidth,
    document:document.documentElement.scrollWidth,
    root:document.getElementById('root')?.scrollWidth||0
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport+3);
  expect(widths.root).toBeLessThanOrEqual(widths.viewport+3);
  await page.screenshot({path:'test-results/corporativo-v5-movil.png',fullPage:true});
});
