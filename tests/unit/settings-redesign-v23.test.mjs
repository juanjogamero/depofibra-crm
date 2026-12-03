import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const account=readFileSync(new URL('../../src/AccountManagement.tsx',import.meta.url),'utf8');
const management=readFileSync(new URL('../../src/pages/Management.tsx',import.meta.url),'utf8');
test('Configuración conserva secciones, rutas y guardas de administración en pestañas',()=>{
 for(const snippet of ["id:'perfil'","id:'seguridad'","id:'usuarios'","id:'actividad'","id:'transporte'","id:'datos'","...(admin?[","realMode&&allowed",'className="df-settings-tabs"',"sections.map","section===id?' active':''","aria-current={section===id?'page':undefined}"])assert.ok(management.includes(snippet),snippet);
 assert.ok(!management.includes('className="df-settings-brand"'));
 assert.ok(!management.includes('className="settings-sections"'));
});
test('Invitación modal conserva POST, bloqueo de SMTP y acciones exclusivas de Oficina',()=>{
 for(const snippet of ["dialog.showModal()","/api/admin/users',{email,username}","busy||!profile?.mailEnabled","u.role==='oficina'?","action:u.active?'disable':'enable'","{action:'invite'}","Cuenta protegida","visibleUsers.map"])assert.ok(account.includes(snippet),snippet);
});

test('Configuración conserva menú global y navegación móvil sin reemplazarlos',()=>{
 const app=readFileSync(new URL('../../src/App.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../../src/settings-redesign-v23.css',import.meta.url),'utf8');
 for(const snippet of ['<Sidebar mobileOpen=','<BottomBar phone={phone} open={open} onMenu={()=>setOpen(x=>!x)}/>','className="dashboard-mobile-menu"','className="crm-global-utility"'])assert.ok(app.includes(snippet),snippet);
 assert.ok(!app.includes('!onConfiguration&&'));
 assert.ok(!app.includes('df-settings-shell'));
 assert.ok(css.includes('.df-settings-tabs'));
 assert.ok(css.includes('overflow-x:auto'));
 assert.ok(!css.includes('.df-settings-shell'));
});
