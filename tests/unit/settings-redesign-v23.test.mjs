import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const account=readFileSync(new URL('../../src/AccountManagement.tsx',import.meta.url),'utf8');
const management=readFileSync(new URL('../../src/pages/Management.tsx',import.meta.url),'utf8');
test('Configuración mantiene rutas, grupos y guardas de administración',()=>{
 assert.ok(management.includes("title:'Tu cuenta'"));
 assert.ok(management.includes("title:'Administración'"));
 assert.ok(management.includes("...(admin?["));
 assert.ok(management.includes("realMode&&allowed"));
 assert.ok(management.includes("Volver a la plataforma"));
});
test('Invitación modal conserva POST, bloqueo de SMTP y acciones exclusivas de Oficina',()=>{
 for(const snippet of ["dialog.showModal()","/api/admin/users',{email,username}","busy||!profile?.mailEnabled","u.role==='oficina'?","action:u.active?'disable':'enable'","{action:'invite'}","Cuenta protegida","visibleUsers.map"])assert.ok(account.includes(snippet),snippet);
});

test('Configuración muestra únicamente su navegación; el menú general se conserva fuera de esa ruta',()=>{
 const app=readFileSync(new URL('../../src/App.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../../src/settings-redesign-v23.css',import.meta.url),'utf8');
 for(const snippet of ["onConfiguration?' df-settings-shell':'')","{!onConfiguration&&<Sidebar","{!onConfiguration&&<BottomBar/>}","{!onConfiguration&&<button type=\"button\" className=\"dashboard-mobile-menu\""])assert.ok(app.includes(snippet),snippet);
 assert.ok(management.includes("Volver a la plataforma"));
 assert.ok(css.includes(".app-root.df-settings-shell"));
});
