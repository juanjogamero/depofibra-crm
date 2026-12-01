import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('el sidebar conserva la navegación, permisos y acciones originales', () => {
  const app = read('src/App.tsx');
  const pages = [
    ['/','Inicio'], ['/oportunidades','Oportunidades'],
    ['/presupuestos','Presupuestos'], ['/clientes','Clientes'],
    ['/pedidos','Pedidos'], ['/comisiones','Mis comisiones'],
    ['/agenda','Agenda y notas'], ['/resultados','Resultados'],
    ['/finanzas','Finanzas'], ['/catalogo','Catálogo'],
    ['/transporte','Calculadora de transporte'],
    ['/fabrica','Mis pedidos'],
  ];
  for (const [route, label] of pages) {
    assert.ok(app.includes("path:'"+route+"'"), 'Falta ruta ' + route);
    assert.ok(app.includes("label:'"+label+"'"), 'Falta etiqueta ' + label);
  }
  assert.match(app, /role === 'fabrica'/);
  assert.match(app, /role==='direccion'&&<div className="sidebar-primary-action">/);
  assert.match(app, /to="\/oportunidades\/nueva"/);
  assert.match(app, /setResultsExpanded\(v=>!v\)/);
  assert.match(app, /ri-sidebar-subnav/);
  assert.match(app, /sidebar-account-trigger/);
  assert.match(app, /sidebar-signout/);
  assert.match(app, /onSignOut/);
  assert.match(app, /nav-backdrop/);
});

test('la barra estrecha replica accesos ya existentes, sin nuevos apartados', () => {
  const app=read('src/App.tsx');
  assert.match(app, /const railGroups: Group\[\] = groups;/);
  assert.match(app, /sidebar-rail-expand/);
  assert.match(app, /sidebar-main-pane/);
  assert.match(app, /aria-label=\{n\.label\}/);
  assert.match(app, /setAccountOpen\(true\)/);
  assert.match(app, /role==='direccion'&&/);
});

test('la capa visual V23 es final y aislada del contenido del CRM', () => {
  const main=read('src/main.tsx');
  const css=read('src/crm-sidebar-dual-reference-v23.css');
  const imports=[...main.matchAll(/import '\.\/([^']+\.css)';/g)].map(x=>x[1]);
  assert.equal(imports.at(-1),'crm-sidebar-dual-reference-v23.css');
  assert.match(css,/\.sidebar\.sidebar-reference\.sidebar-dual-rail/);
  for(const rule of [
    '.sidebar-dual-rail .sidebar-rail',
    '.sidebar-dual-rail .sidebar-pane',
    '.sidebar-dual-rail .nav-scroll .nav-link.active',
    '.sidebar-dual-rail .ri-sidebar-subnav',
    '.sidebar-dual-rail .sidebar-account-menu',
    '.sidebar-dual-rail.is-collapsed .sidebar-pane',
    '@media (max-width:840px)',
    '@media (prefers-reduced-motion:reduce)',
    ':focus-visible'
  ]) {
    assert.ok(css.includes(rule),'Falta regla ' + rule);
  }
  assert.doesNotMatch(css,/\.app-main|\.page-dashboard|\.op-table-panel/);
});

test('expandido solo panel, contraído solo rail, móvil solo panel y fondo corporativo',()=>{
  const css=read('src/crm-sidebar-dual-reference-v23.css');
  assert.match(css,/\.sidebar-dual-rail \.sidebar-rail \{display:none!important;\}/);
  assert.match(css,/\.sidebar-dual-rail\.is-collapsed \.sidebar-pane \{display:none!important;\}/);
  assert.match(css,/\.sidebar-dual-rail\.is-collapsed \.sidebar-rail\s*\{[\s\S]*?display:flex!important;/);
  assert.match(css,/@media \(max-width:840px\)\s*\{[\s\S]*?\.sidebar-dual-rail \.sidebar-rail \{display:none!important;\}/);
  assert.match(css,/--side-navy:#002D59/);
  assert.match(css,/--side-gradient:linear-gradient\(180deg,#002D59 0%,#063C6B 100%\)/);
  assert.match(css,/\.sidebar-dual-rail \.nav-scroll \.nav-link\.active/);
});

test('el modo real continúa dependiendo del control de acceso previo y no de la vista previa',()=>{
  const main=read('src/main.tsx');
  const gate=read('src/RealGate.tsx');
  assert.match(main,/VITE_APP_MODE === 'real'/);
  assert.match(gate,/identity\?\.role === 'direccion'/);
  assert.match(gate,/<App onSecureLogout=\{logout\}\/>/);
});
