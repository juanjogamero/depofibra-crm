import {test,expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';

test('V4 comercial: orden, filtros y búsqueda ligados a registros existentes',async({page})=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Actividad comercial'})).toBeVisible();
  await expect(page.locator('.ops4-statline a')).toHaveCount(4);
  await expect(page.getByRole('heading',{name:'Bandeja comercial'})).toBeVisible();
  await page.getByRole('button',{name:/Todas abiertas/}).click();
  await expect(page.getByRole('button',{name:/Todas abiertas/})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:/Por presupuestar/}).click();
  await expect(page.getByRole('button',{name:/Por presupuestar/})).toHaveAttribute('aria-pressed','true');
  const search=page.getByRole('searchbox',{name:'Buscar registros del CRM'});
  await search.fill('Agro Sierra');
  await expect(page.locator('.ops4-search-results button').first()).toContainText('Agro Sierra');
  await page.locator('.ops4-search-results button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
  expect(errors).toEqual([]);
});

test('V4 escritorio: tabla comercial, oportunidades, ficha y presupuestos sin pérdida de rutas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Actividad comercial'})).toBeVisible();
  await expect(page.locator('.ops4-table')).toBeVisible();
  const styles=await page.locator('.ops4-statline').evaluate(el=>({background:getComputedStyle(el).backgroundColor,shadow:getComputedStyle(el).boxShadow}));
  expect(styles.shadow).toBe('none');
  await page.screenshot({path:'test-results/operativo-v4-inicio.png',fullPage:true});
  await page.goto(root+'#/oportunidades');
  await expect(page.getByRole('heading',{name:'Oportunidades'})).toBeVisible();
  await page.screenshot({path:'test-results/operativo-v4-oportunidades.png',fullPage:true});
  await page.goto(root+'#/oportunidades/OP-104');
  await expect(page.getByRole('heading',{name:/Agro Sierra/})).toBeVisible();
  await page.screenshot({path:'test-results/operativo-v4-ficha.png',fullPage:true});
  await page.goto(root+'#/presupuestos');
  await expect(page.getByRole('heading',{name:'Presupuestos'})).toBeVisible();
  await page.screenshot({path:'test-results/operativo-v4-presupuestos.png',fullPage:true});
});

test('V4 móvil: controles visibles y ninguna barra global horizontal',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'#/');
  await expect(page.getByRole('heading',{name:'Actividad comercial'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Nueva solicitud/}).first()).toBeVisible();
  const dim=await page.evaluate(()=>({
    viewport:window.innerWidth,
    document:document.documentElement.scrollWidth,
    root:document.getElementById('root')?.scrollWidth||0
  }));
  expect(dim.document).toBeLessThanOrEqual(dim.viewport+3);
  expect(dim.root).toBeLessThanOrEqual(dim.viewport+3);
  await page.screenshot({path:'test-results/operativo-v4-movil.png',fullPage:true});
});
