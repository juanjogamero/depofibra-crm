import {test,expect} from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';

test('V19: Inicio presenta bienvenida clara y paneles de idéntica altura',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(root+'#/');
  await expect(page.locator('.focus-greeting h1')).toBeVisible();
  await expect(page.locator('.focus-greeting p')).toContainText('Todo lo que importa');
  const op=page.locator('.focus-main>.focus-requests');
  const cal=page.locator('.focus-main>.focus-calendar');
  await expect(op).toBeVisible();
  await expect(cal).toBeVisible();
  const o=await op.boundingBox(),c=await cal.boundingBox();
  expect(o).not.toBeNull();expect(c).not.toBeNull();
  expect(Math.abs(o.y-c.y)).toBeLessThanOrEqual(2);
  expect(Math.abs(o.height-c.height)).toBeLessThanOrEqual(2);
  expect(o.height).toBeGreaterThan(300);
  const info=await page.evaluate(()=>({
    brand:getComputedStyle(document.querySelector('.sidebar.sidebar-reference')).backgroundColor,
    title:getComputedStyle(document.querySelector('.focus-greeting h1')).color,
    canvas:getComputedStyle(document.querySelector('.app-main')).backgroundColor,
    overflow:document.documentElement.scrollWidth-window.innerWidth
  }));
  expect(info.brand).toBe('rgb(0, 45, 89)');
  expect(info.canvas).toBe('rgb(247, 248, 250)');
  expect(info.overflow).toBeLessThanOrEqual(3);
  await page.screenshot({path:'test-results/v19-inicio-1440.png',fullPage:true});
  expect(errors).toEqual([]);
});

test('V19: calendario conserva mes, día seleccionado y acceso a tareas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/');
  const month=page.locator('.focus-calendar .hr-month-selector>span');
  const old=await month.textContent();
  await page.getByRole('button',{name:'Mes siguiente'}).click();
  await expect(month).not.toHaveText(old);
  const day=page.locator('.focus-calendar .hr-calendar-day').filter({hasText:/^15$/}).first();
  await day.click();
  await expect(page.locator('.hr-calendar-inspector')).toBeVisible();
  await expect(page.locator('.hr-calendar-inspector-head button')).toBeVisible();
  await page.locator('.hr-calendar-inspector-head button').click();
  await expect(page.locator('.hr-calendar-inspector')).toHaveCount(0);
  await expect(page.getByRole('link',{name:/Anotar tarea/}).first()).toHaveAttribute('href',/\/agenda\?fecha=.*nueva=1/);
  await page.getByRole('link',{name:/Ver oportunidades/}).first().click();
  await expect(page).toHaveURL(/#\/oportunidades/);
});

test('V19: bienvenida y calendario accesibles en móvil sin scroll lateral',async({page})=>{
  for(const viewport of [{width:390,height:844},{width:768,height:960},{width:1024,height:768}]){
    await page.setViewportSize(viewport);
    await page.goto(root+'#/');
    await expect(page.locator('.focus-greeting')).toBeVisible();
    await expect(page.locator('.focus-calendar .hr-calendar-days')).toBeVisible();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    expect(overflow,JSON.stringify(viewport)).toBeLessThanOrEqual(3);
    const card=page.locator('.focus-main>.focus-calendar');
    const opp=page.locator('.focus-main>.focus-requests');
    const c=await card.boundingBox(),o=await opp.boundingBox();
    expect(c).not.toBeNull();expect(o).not.toBeNull();
    if(viewport.width<=840)expect(Math.abs(c.height-o.height)).toBeLessThanOrEqual(2);
    await page.screenshot({path:'test-results/v19-inicio-'+viewport.width+'.png',fullPage:true});
  }
});
