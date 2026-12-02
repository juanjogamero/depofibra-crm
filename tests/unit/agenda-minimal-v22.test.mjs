import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Agenda V22 conserva calendario, tareas, notas y avisos en una vista minimalista',()=>{
 const source=read('src/pages/Management.tsx'),css=read('src/crm-estudio-ux-v22.css'),app=read('src/App.tsx');
 const agenda=source.slice(source.indexOf('export function Agenda'),source.indexOf('export function',source.indexOf('export function Agenda')+25));
 for(const marker of ['setWorkspace','addTask(title.trim(),due,context.trim()','toggleTask(t.id)','updateInternalNote(noteId,item)','addInternalNote(item)','deleteInternalNote(n.id)','pinned:!n.pinned','reminderMinutes','setSearchParams({fecha:date})','aria-label="Listado de notas internas"','aria-label="Tareas de trabajo"','Todas las fechas'])assert.ok(agenda.includes(marker),marker);
 assert.ok(agenda.includes("workspace==='notes'&&role==='direccion'"));
 assert.ok(!agenda.includes('dayTasks.slice(0,3)'));
 assert.ok(css.includes('REG-CRM-V22-AGENDA-MINIMAL-0212'));
 assert.ok(css.includes('min-height:90px;max-height:none;overflow-y:auto'));
 assert.ok(app.includes("onAgendaList?' crm-agenda-focus':''"));
});
