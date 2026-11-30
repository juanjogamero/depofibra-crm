import { test, expect } from '@playwright/test';
const root = 'http://127.0.0.1:4173/depofibra-crm/';

test('V3: prioridad comercial, filtros y búsqueda conectada a fichas reales de la demo', async ({page}) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', {name:'Operaciones comerciales'})).toBeVisible();
  await expect(page.getByText('PRÓXIMA GESTIÓN RECOMENDADA')).toBeVisible();
  await expect(page.locator('.df3-micro-metrics a')).toHaveCount(4);
  await expect(page.locator('.df3-table')).toBeVisible();
  const all = page.getByRole('button', {name:/Todas abiertas/});
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button', {name:/Por presupuestar/}).click();
  await expect(page.getByRole('button', {name:/Por presupuestar/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button', {name:/Requieren atención/}).click();
  const search = page.getByRole('searchbox', {name:'Buscar registros del CRM'});
  await search.fill('Agro Sierra');
  await expect(page.locator('.df3-search-results button').first()).toContainText('Agro Sierra');
  await page.locator('.df3-search-results button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
  expect(errors).toEqual([]);
});

test('V3: captura navegable de inicio, solicitudes, ficha y presupuestos sin alterar datos', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Operaciones comerciales'})).toBeVisible();
  await page.screenshot({path:'test-results/depofibra-v3-inicio-escritorio.png',fullPage:true});
  await page.goto(root+'#/oportunidades');
  await expect(page.getByRole('heading',{name:'Oportunidades'})).toBeVisible();
  await page.screenshot({path:'test-results/depofibra-v3-oportunidades-escritorio.png',fullPage:true});
  await page.goto(root+'#/oportunidades/OP-104');
  await expect(page.getByRole('heading',{name:/Agro Sierra/})).toBeVisible();
  await page.screenshot({path:'test-results/depofibra-v3-ficha-escritorio.png',fullPage:true});
  await page.goto(root+'#/presupuestos');
  await expect(page.getByRole('heading',{name:'Presupuestos'})).toBeVisible();
  await page.screenshot({path:'test-results/depofibra-v3-presupuestos-escritorio.png',fullPage:true});
});

test('V3: navegación y composición móvil sin desbordamiento horizontal global', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Operaciones comerciales'})).toBeVisible();
  await expect(page.locator('.df3-micro-metrics a')).toHaveCount(4);
  await expect(page.getByRole('link',{name:'Nueva solicitud'}).first()).toBeVisible();
  const sizes = await page.evaluate(() => ({
    window:window.innerWidth,
    document:document.documentElement.scrollWidth,
    root:document.getElementById('root')?.scrollWidth || 0
  }));
  expect(sizes.document).toBeLessThanOrEqual(sizes.window+3);
  expect(sizes.root).toBeLessThanOrEqual(sizes.window+3);
  await page.screenshot({path:'test-results/depofibra-v3-movil.png',fullPage:true});
});
