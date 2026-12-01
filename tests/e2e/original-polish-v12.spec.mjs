import {test,expect} from '@playwright/test';
const root='http://127.0.0.1:4173/depofibra-crm/';
const routes=['/','/oportunidades','/presupuestos','/clientes','/pedidos','/comisiones','/agenda','/resultados','/finanzas','/catalogo','/transporte','/configuracion/perfil'];

test('V12: conserva Inicio y rutas del CRM original con marca y jerarquía uniforme',async({page})=>{
  test.setTimeout(120000);
  await page.setViewportSize({width:1440,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const path of routes){
    await page.goto(root+'#'+path);
    await expect(page.locator('.app-main .page').first(),path).toBeVisible();
    const m=await page.evaluate(()=>{
      const app=document.querySelector('.app-root'),page=document.querySelector('.app-main .page');
      const h1=page.querySelector('h1'),value=(s)=>getComputedStyle(app).getPropertyValue(s).trim();
      return {
        family:getComputedStyle(app).fontFamily,bodySize:parseFloat(getComputedStyle(app).fontSize),
        mainTitle:h1?getComputedStyle(h1).fontFamily:'',
        mainSize:h1?parseFloat(getComputedStyle(h1).fontSize):null,
        brand:value('--dfr-brand'),navy:value('--dfr-navy'),ink:value('--dfr-ink'),
        padding:page.getBoundingClientRect().width,overflow:document.documentElement.scrollWidth-window.innerWidth
      };
    });
    expect(m.family,path).toContain('Inter');
    expect(m.bodySize,path).toBeGreaterThanOrEqual(14);
    if(m.mainTitle)expect(m.mainTitle,path).toContain('Plus Jakarta Sans');
    if(m.mainSize!==null)expect(m.mainSize,path).toBeGreaterThanOrEqual(21);
    expect(m.brand).toBe('#01488e');
    expect(m.navy).toBe('#002d59');
    expect(m.overflow,path+' no debe desbordar').toBeLessThanOrEqual(3);
  }
  expect(errors).toEqual([]);
  await page.goto(root+'#/');
  await expect(page.locator('.dashboard-focus')).toBeVisible();
  await page.screenshot({path:'test-results/v12-inicio-1440.png',fullPage:true});
});

test('V17: tablas comerciales con densidad equilibrada, encabezados legibles y acciones',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const path of ['/oportunidades','/presupuestos','/clientes','/pedidos']){
    await page.goto(root+'#'+path);
    const table=page.locator('.op-data-table').first();
    await expect(table,path).toBeVisible();
    const data=await table.evaluate(el=>{
      const th=el.querySelector('thead th'),td=el.querySelector('tbody td'),row=el.querySelector('tbody tr');
      const h=th&&getComputedStyle(th),d=td&&getComputedStyle(td);
      return {
        headings:h?parseFloat(h.fontSize):0,
        cells:d?parseFloat(d.fontSize):0,
        paddingTop:d?parseFloat(d.paddingTop):0,
        paddingBottom:d?parseFloat(d.paddingBottom):0,
        border:d?.borderBottomColor||'',
        rowHeight:row?.getBoundingClientRect().height||0
      };
    });
    expect(data.headings,path).toBeGreaterThanOrEqual(11.9);
    expect(data.cells,path).toBeGreaterThanOrEqual(13.4);
    // V20 mantiene 8px en oportunidades y usa 6px en las otras tablas compactadas.
    const minPadding=['/presupuestos','/clientes','/pedidos'].includes(path)?6:8;
    expect(data.paddingTop,path).toBeGreaterThanOrEqual(minPadding);
    expect(data.paddingBottom,path).toBeGreaterThanOrEqual(minPadding);
    expect(data.rowHeight,path).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({path:'test-results/v12-pedidos-1440.png',fullPage:true});
});

test('V12: formularios y fichas mantienen accesibilidad y rutas',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const path of ['/oportunidades/nueva','/presupuestos/nuevo','/oportunidades/OP-104','/presupuestos/PRE-022']){
    await page.goto(root+'#'+path);
    await expect(page.locator('.app-main .page').first(),path).toBeVisible();
    const p=await page.evaluate(()=>{
      const input=document.querySelector('.form-field input,.form-field select,.op-search input');
      return {fieldFont:input?parseFloat(getComputedStyle(input).fontSize):null,
              overflow:document.documentElement.scrollWidth-window.innerWidth};
    });
    if(p.fieldFont!==null)expect(p.fieldFont,path).toBeGreaterThanOrEqual(13.5);
    expect(p.overflow).toBeLessThanOrEqual(3);
  }
});

test('V12: navegación y fuentes legibles en móvil sin scroll lateral',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  for(const path of ['/','/oportunidades','/presupuestos','/clientes','/agenda','/catalogo']){
    await page.goto(root+'#'+path);
    await expect(page.locator('.app-main .page').first(),path).toBeVisible();
    const values=await page.evaluate(()=>({
      width:document.documentElement.scrollWidth-window.innerWidth,
      font:parseFloat(getComputedStyle(document.querySelector('.app-root')).fontSize)
    }));
    expect(values.width,path).toBeLessThanOrEqual(3);
    expect(values.font).toBeGreaterThanOrEqual(14);
  }
  await page.goto(root+'#/oportunidades/nueva');
  const input=page.locator('.form-field input').first();
  await expect(input).toBeVisible();
  expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await page.goto(root+'#/');
  await page.screenshot({path:'test-results/v12-inicio-movil.png',fullPage:true});
});
