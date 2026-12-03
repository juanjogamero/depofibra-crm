import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Resultados V22: nueve informes, filtros y datos conservados en una retícula común',()=>{
 const s=read('src/pages/ResultsInsights.tsx'),css=read('src/crm-visual-comfort-v22.css');
 for(const view of ['overview','activity','products','channels','zones','quotes','orders','conversion','sources'])assert.ok(s.includes("view==='"+view+"'"),view);
 for(const marker of ['ResultsExport','ResultsIberiaMap','ResultsTrendReport','ProductsResearch','ChannelsResearch','QuotesResearch','OrdersResearch','FunnelExplorer','ResultsExternalSources','setPeriod(id)','goToReport(e.target.value)','aria-label="Contenido del informe"','Sin conexión','ri-results-secondary'])assert.ok(s.includes(marker)|| (marker==='Sin conexión'&&read('src/pages/ResultsExternalSources.tsx').includes(marker)),marker);
 assert.ok(s.includes('Demo local · Fuentes web sin conectar'));
 assert.ok(css.includes('REG-CRM-V22-RESULTS-MINIMAL-0212'));
 assert.ok(css.includes('.ri-active-content {flex:1 1 auto;min-height:140px;overflow-y:auto!important'));
 assert.ok(read('src/pages/ResultsDecisionPanels.tsx').includes('to="/resultados/quotes"'));
 assert.ok(read('src/pages/ResultsResearchPanels.tsx').includes('to="/oportunidades">Ver oportunidades'));
});


test('Resultados V23 comparte superficie comercial, pestañas antes de filtros y exportación accesible',()=>{
 const s=read('src/pages/ResultsInsights.tsx'),css=read('src/crm-visual-comfort-v22.css');
 const block=css.split('/* REG-CRM-V23-RESULTADOS-EDITORIAL-0312')[1].split('/* REG-CRM-V22-ADAPTIVE-RHYTHM-0212')[0];
 assert.ok(s.includes('crm-results-editorial-v23'));
 assert.ok(s.includes('className="ri-results-canvas"'));
 assert.ok(s.indexOf('className="ri-reports-nav"')<s.indexOf('className="ri-toolbar ri-toolbar-workspace"'));
 assert.ok(s.indexOf('<ResultsExport data=')<s.indexOf('className="ri-reports-nav"'));
 assert.ok(s.includes('aria-label="Cambiar de informe"'));
 assert.ok(s.includes('goToReport(e.target.value)'));
 assert.ok(block.includes('padding:clamp(16px,2.1vw,28px)!important'));
 assert.ok(block.includes('max-width:1600px'));
 assert.ok(block.includes('border-radius:24px'));
 assert.ok(block.includes('overflow-y:auto!important'));
 assert.ok(block.includes('overflow-x:auto'));
 assert.ok(block.includes('.ri-toolbar .ri-report-selector{display:inline-flex;}'));
 assert.ok(read('src/pages/ResultsDecisionPanels.tsx').includes('Datos comerciales del servidor; no representan facturación ni rentabilidad real.'));
});
