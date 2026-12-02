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
