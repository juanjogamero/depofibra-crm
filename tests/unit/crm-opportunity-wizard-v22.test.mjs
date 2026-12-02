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
 for(const field of ['name','originChannel','contact','alias','conversation','product','capacity','destination','message','nextDate'])assert.ok(wizard.includes('form.'+field),field);
 assert.ok(wizard.includes('attributeAnswers:'));
 assert.ok(wizard.includes('el.showModal()'));
});

test('El formulario indica el desplazamiento solo cuando hay campos fuera de vista',()=>{
 const wizard=read('src/pages/OpportunityWizard.tsx'),css=read('src/pages/opportunity-wizard-v22.css');
 assert.ok(wizard.includes('const hasOverflow=scrollMax>1'));
 assert.ok(wizard.includes('role="scrollbar"'));
 assert.ok(wizard.includes('onScroll={syncScroll}'));
 assert.ok(wizard.includes('new ResizeObserver(syncScroll)'));
 assert.ok(wizard.includes('Más campos abajo'));
 assert.ok(wizard.includes('setPointerCapture(event.pointerId)'));
 assert.ok(css.includes('.op-wizard-scroll-rail'));
 assert.ok(css.includes('min-height:0;min-width:0'));
});

test('El alta solo solicita origen de captación, sin atribuir un canal de contacto no indicado',()=>{
 const wizard=read('src/pages/OpportunityWizard.tsx');
 assert.doesNotMatch(wizard,/Canal de contacto|form\.channel|op-wizard-channels|name="op-channel"/);
 assert.ok(wizard.includes('label="Origen de captación"'));
 assert.ok(wizard.includes("channel:'Otro'"));
 assert.ok(wizard.includes('originChannel:form.originChannel||undefined'));
 assert.ok(wizard.includes("<dt>Origen de captación</dt><dd>{form.originChannel||'No identificado'}</dd>"));
});
