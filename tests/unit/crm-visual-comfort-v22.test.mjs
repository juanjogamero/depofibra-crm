import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('V22 distingue superficies y conserva desplazamiento nativo y menú compacto',()=>{
 const css=read('src/crm-visual-comfort-v22.css'),main=read('src/main.tsx');
 assert.ok(main.indexOf("import './crm-visual-comfort-v22.css'")>main.indexOf("import './crm-record-detail-v22.css'"));
 for(const marker of ['--crm-v22-canvas:#ffffff','--crm-v22-workspace:#f5f9fd','--crm-v22-surface:#ffffff','--crm-v22-line:#cddae6','scrollbar-width:thin!important','scrollbar-width:none!important','min-height:36px!important'])assert.ok(css.includes(marker),marker);
 for(const path of ['src/pages/Sales.tsx','src/pages/RecordLayoutV22.tsx','src/pages/Dashboard.tsx'])assert.ok(!read(path).includes('role="scrollbar"'),path);
 assert.ok(css.includes('overflow-y:auto!important'));
 const workflow=read('.github/workflows/crm-v22-ux-pages-preview.yml');
 assert.ok(workflow.includes('@rollup/rollup-linux-x64-gnu'));
 assert.ok(workflow.includes('--no-save --package-lock=false'));
});

test('El fondo blanco se mantiene y las zonas de lectura se separan por bordes y azul hielo',()=>{const css=read('src/crm-visual-comfort-v22.css');assert.ok(css.includes('REG-CRM-V22-WHITE-CANVAS-0212'));assert.ok(css.includes('--crm-v22-canvas:#ffffff'));assert.ok(css.includes('--crm-v22-table-head:#edf4fa'));assert.ok(css.includes('background:#f6f9fc!important'));assert.ok(css.includes('border:1px solid var(--crm-v22-line);border-radius:10px'));});

test('La capa de confort no blanquea la tarjeta destacada de oportunidades',()=>{const css=read('src/crm-visual-comfort-v22.css'),dashboard=read('src/crm-dashboard-inventory-v22.css'),source=read('src/pages/Dashboard.tsx');assert.ok(css.includes('.inventory-summary-card:not(.is-primary)'));assert.ok(!css.includes('.inventory-latest-panel,.inventory-summary-card,.agenda-pro-calendar'));assert.match(css,/\.inventory-summary-card\.is-primary\s*\{\s*background-color:#002d59!important;border-color:#002d59!important/);assert.match(dashboard,/\.inventory-summary-card\.is-primary \.inventory-metric-core > strong\s*\{\s*color:#fff/);assert.ok(source.includes('className="inventory-summary-card is-primary"'));});
