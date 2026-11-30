import {test,expect} from '@playwright/test';

const root='http://127.0.0.1:4173/depofibra-crm/';

/* Inventario completo de pantallas de Dirección en la demo.
 * Cada caso debe renderizar sin errores, sin overflow horizontal ni cambios
 * de marca; todas se comprueban sin editar datos de cliente. */
const screens=[
  {path:'/',name:'01-inicio',sel:'.dashboard-focus .focus-requests'},
  {path:'/oportunidades',name:'02-oportunidades-referencia',sel:'.page-opportunities .op-table-panel'},
  {path:'/presupuestos',name:'03-presupuestos',sel:'.page-quotes .op-table-panel'},
  {path:'/clientes',name:'04-clientes',sel:'.page-clients .op-table-panel'},
  {path:'/pedidos',name:'05-pedidos',sel:'.page-orders .op-table-panel'},
  {path:'/comisiones',name:'06-comisiones',sel:'.page-commissions .commissions-table-panel'},
  {path:'/agenda',name:'07-agenda',sel:'.page-agenda.agenda-pro .agenda-pro-calendar'},
  {path:'/resultados',name:'08-resultados',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/activity',name:'09-resultados-evolucion',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/products',name:'10-resultados-productos',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/channels',name:'11-resultados-canales',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/zones',name:'12-resultados-zonas',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/quotes',name:'13-resultados-presupuestos',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/orders',name:'14-resultados-pedidos',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/conversion',name:'15-resultados-conversion',sel:'.page-results-insights .ri-header'},
  {path:'/resultados/sources',name:'16-resultados-seo',sel:'.page-results-insights .ri-header'},
  {path:'/finanzas',name:'17-finanzas',sel:'.page-finance.finance-analytics .fin-metrics'},
  {path:'/catalogo',name:'18-catalogo',sel:'.page-catalog.catalog3 .catalog3-workspace'},
  {path:'/transporte',name:'19-transporte',sel:'.page-transport .transport-fast'},
  {path:'/configuracion/perfil',name:'20-configuracion-perfil',sel:'.page-settings .settings-panel'},
  {path:'/configuracion/seguridad',name:'21-configuracion-seguridad',sel:'.page-settings .settings-panel'},
  {path:'/oportunidades/OP-104',name:'22-ficha-oportunidad',sel:'.page-crm-record .record-hero'},
  {path:'/presupuestos/PRE-022',name:'23-ficha-presupuesto',sel:'.page-crm-record .record-hero'},
  {path:'/clientes/CLI-001',name:'26-ficha-cliente',sel:'.page-crm-record .record-hero'},
  {path:'/pedidos/PED-203',name:'27-ficha-pedido',sel:'.page-crm-record .record-hero'},
  {path:'/configuracion/actividad',name:'28-registro-actividad',sel:'.page-settings .settings-panel'},
  {path:'/oportunidades/nueva',name:'24-alta-oportunidad',sel:'.page-crm-form .panel'},
  {path:'/presupuestos/nuevo',name:'25-alta-presupuesto',sel:'.page-crm-form .panel'},
];

test('V18: 28 pantallas revisadas una a una en escritorio sin desbordamientos',async({page})=>{
  test.setTimeout(180000);
  await page.setViewportSize({width:1440,height:900});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  for(const s of screens){
    await page.goto(root+'#'+s.path);
    await expect(page.locator(s.sel).first(),s.path).toBeVisible();
    const computed=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-window.innerWidth,
      sidebar:getComputedStyle(document.querySelector('.sidebar.sidebar-reference')).backgroundColor,
      canvas:getComputedStyle(document.querySelector('.app-main')).backgroundColor,
    }));
    expect(computed.overflow,s.path).toBeLessThanOrEqual(3);
    expect(computed.sidebar,s.path).toBe('rgb(0, 45, 89)');
    expect(computed.canvas,s.path).toBe('rgb(247, 248, 250)');
    await page.screenshot({path:'test-results/v18-'+s.name+'-1440.png',fullPage:true});
  }
  expect(errors).toEqual([]);
});

test('V18: pantallas funcionales en móvil sin scroll lateral',async({page})=>{
  test.setTimeout(180000);
  await page.setViewportSize({width:390,height:844});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  for(const s of screens.filter(x=>!x.name.startsWith('09-')&&!x.name.startsWith('10-')&&!x.name.startsWith('11-')&&!x.name.startsWith('12-')&&!x.name.startsWith('13-')&&!x.name.startsWith('14-')&&!x.name.startsWith('15-'))){
    await page.goto(root+'#'+s.path);
    await expect(page.locator('.app-main .page').first(),s.path).toBeVisible();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    expect(overflow,s.path).toBeLessThanOrEqual(3);
  }
  expect(errors).toEqual([]);
  await page.goto(root+'#/clientes');
  await page.screenshot({path:'test-results/v18-clientes-390.png',fullPage:true});
});

test('V18: Oportunidades aprobada conserva tamaños, color y datos',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/oportunidades');
  const styles=await page.evaluate(()=>{
    const root=document.querySelector('.page.page-opportunities:not(.page-clients):not(.page-quotes):not(.page-orders)');
    const th=root.querySelector('.op-data-table thead th');
    const name=root.querySelector('.op-client-name');
    const row=root.querySelector('.op-data-table tbody tr');
    return {
      thColor:getComputedStyle(th).color,
      thSize:parseFloat(getComputedStyle(th).fontSize),
      nameColor:getComputedStyle(name).color,
      nameSize:parseFloat(getComputedStyle(name).fontSize),
      rowHeight:Math.round(row.getBoundingClientRect().height)
    };
  });
  expect(styles.thColor).toBe('rgb(110, 120, 129)');
  expect(styles.nameColor).toBe('rgb(32, 45, 55)');
  expect(styles.thSize).toBeGreaterThanOrEqual(11.9);
  expect(styles.nameSize).toBeGreaterThanOrEqual(14.4);
  expect(styles.rowHeight).toBeLessThanOrEqual(66);
});

test('V18: listas Clientes, Pedidos y Presupuestos comparten el lenguaje V17',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for(const path of ['/clientes','/pedidos','/presupuestos']){
    await page.goto(root+'#'+path);
    const table=page.locator('.op-data-table').first();
    await expect(table).toBeVisible();
    const vals=await table.evaluate(el=>{
      const th=el.querySelector('thead th'),name=el.querySelector('.op-client-name'),td=el.querySelector('tbody td');
      return {
        thColor:getComputedStyle(th).color,
        thSize:parseFloat(getComputedStyle(th).fontSize),
        nameColor:name?getComputedStyle(name).color:null,
        nameSize:name?parseFloat(getComputedStyle(name).fontSize):null,
        rowHeight:Math.round(td.closest('tr').getBoundingClientRect().height),
        border:getComputedStyle(td).borderBottomColor
      };
    });
    expect(vals.thColor,path).toBe('rgb(110, 120, 129)');
    expect(vals.thSize,path).toBeGreaterThanOrEqual(11.9);
    if(vals.nameColor)expect(vals.nameColor,path).toBe('rgb(32, 45, 55)');
    if(vals.nameSize)expect(vals.nameSize,path).toBeGreaterThanOrEqual(14.4);
    expect(vals.rowHeight,path).toBeLessThanOrEqual(87);
  }
});

test('V18: fichas, resultados, finanzas, agenda y catálogo usan superficies neutras',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  const checks=[
    ['/oportunidades/OP-104','.page-crm-record .record-hero'],
    ['/presupuestos/PRE-022','.page-crm-record .record-hero'],
    ['/resultados','.page-results-insights .ri-focus-overview'],
    ['/finanzas','.page-finance.finance-analytics .fin-panel'],
    ['/agenda','.page-agenda.agenda-pro .agenda-pro-calendar'],
    ['/catalogo','.page-catalog.catalog3 .catalog3-workspace'],
    ['/configuracion/perfil','.page-settings .settings-panel'],
  ];
  for(const [path,sel] of checks){
    await page.goto(root+'#'+path);
    const panel=page.locator(sel).first();
    await expect(panel,path).toBeVisible();
    const color=await panel.evaluate(el=>getComputedStyle(el).backgroundColor);
    expect(color,path).toBe('rgb(255, 255, 255)');
  }
});


test('V18: el botón de primera nota se ve sin recortes y Agenda cabe en portátil',async({page})=>{
  for(const viewport of [{width:1440,height:900},{width:1024,height:850}]){
    await page.setViewportSize(viewport);
    await page.goto(root+'#/agenda');
    const noteList=page.locator('.page-agenda.agenda-pro .agenda-pro-note-list');
    const btn=noteList.getByRole('button',{name:'Crear primera nota'});
    await expect(btn).toBeVisible();
    const p=await page.evaluate(()=>{
      const list=document.querySelector('.agenda-pro-note-list');
      const button=list?.querySelector('.agenda-pro-note-empty button');
      const tasks=document.querySelector('.agenda-pro-tasks');
      if(!list||!button||!tasks)return null;
      return {
        buttonBottom:button.getBoundingClientRect().bottom,
        visibleBottom:list.getBoundingClientRect().bottom,
        tasksBottom:tasks.getBoundingClientRect().bottom,
        listScroll:list.scrollTop
      };
    });
    expect(p).not.toBeNull();
    expect(p.buttonBottom,'CTA notas no debe quedar tapado a '+viewport.width)
      .toBeLessThanOrEqual(p.visibleBottom+2);
    expect(p.listScroll).toBe(0);
    if(viewport.width>=1200)expect(p.tasksBottom).toBeLessThanOrEqual(viewport.height+2);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto(root+'#/agenda');
  await page.screenshot({path:'test-results/v18-agenda-cta-visible-1440.png',fullPage:true});
});
