import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Alta unificada desde menú, listado y ruta histórica',()=>{
 const app=read('src/App.tsx'),sales=read('src/pages/Sales.tsx'),wizard=read('src/pages/OpportunityWizard.tsx');
 assert.ok(app.includes('to="/oportunidades?nueva=1"'));
 assert.ok(sales.includes('onClick={openCreate}'));
 assert.ok(sales.includes('createParams.get(\'nueva\')===\'1\''));
 assert.ok(sales.includes('<Navigate replace to="/oportunidades?nueva=1"/>'));
 assert.ok(sales.includes('<OpportunityWizard onClose={closeCreate}'));
 assert.equal((wizard.match(/addOpportunity\(\{/g)||[]).length,1);
 assert.ok(wizard.includes('if(step<steps.length-1)'));
 for(const field of ['name','channel','originChannel','contact','alias','conversation','product','capacity','destination','message','nextDate'])assert.ok(wizard.includes('form.'+field),field);
 assert.ok(wizard.includes('attributeAnswers:'));
 assert.ok(wizard.includes('el.showModal()'));
});
