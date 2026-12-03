import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('V22 distingue superficies y conserva desplazamiento nativo y menú compacto',()=>{
 const css=read('src/crm-visual-comfort-v22.css'),main=read('src/main.tsx');
 assert.ok(main.indexOf("import './crm-visual-comfort-v22.css'")>main.indexOf("import './crm-record-detail-v22.css'"));
 for(const marker of ['--crm-v22-canvas:#f5f6f7','--crm-v22-workspace:#ffffff','--crm-v22-surface:#ffffff','--crm-v22-line:#cddae6','scrollbar-width:thin!important','scrollbar-width:none!important','min-height:36px!important'])assert.ok(css.includes(marker),marker);
 for(const path of ['src/pages/Sales.tsx','src/pages/RecordLayoutV22.tsx','src/pages/Dashboard.tsx'])assert.ok(!read(path).includes('role="scrollbar"'),path);
 assert.ok(css.includes('overflow-y:auto!important'));
});
// La infraestructura de Pages no forma parte del contexto Docker de la aplicación.
test('Pages verifica el binario opcional de Rollup',{skip:!existsSync(new URL('../../.github/workflows/crm-v22-ux-pages-preview.yml',import.meta.url))},()=>{
 const workflow=read('.github/workflows/crm-v22-ux-pages-preview.yml');
 assert.ok(workflow.includes('@rollup/rollup-linux-x64-gnu'));
 assert.ok(workflow.includes('--no-save --package-lock=false'));
});

test('El fondo gris sutil conserva las superficies blancas y las zonas de lectura en azul hielo',()=>{const css=read('src/crm-visual-comfort-v22.css');assert.ok(css.includes('REG-CRM-V22-WHITE-CANVAS-0212'));assert.ok(css.includes('--crm-v22-canvas:#f5f6f7'));assert.ok(css.includes('--crm-v22-surface:#ffffff'));assert.ok(css.includes('--crm-v22-workspace:#ffffff'));assert.ok(css.includes('--crm-v22-table-head:#edf4fa'));assert.ok(css.includes('background:#f6f9fc!important'));assert.ok(css.includes('border:1px solid var(--crm-v22-line);border-radius:10px'));});

test('La capa de confort no blanquea la tarjeta destacada de oportunidades',()=>{const css=read('src/crm-visual-comfort-v22.css'),dashboard=read('src/crm-dashboard-inventory-v22.css'),source=read('src/pages/Dashboard.tsx');assert.ok(css.includes('.inventory-summary-card:not(.is-primary)'));assert.ok(!css.includes('.inventory-latest-panel,.inventory-summary-card,.agenda-pro-calendar'));assert.match(css,/\.inventory-summary-card\.is-primary\s*\{\s*background-color:#002d59!important;border-color:#002d59!important/);assert.match(dashboard,/\.inventory-summary-card\.is-primary \.inventory-metric-core > strong\s*\{\s*color:#fff/);assert.ok(source.includes('className="inventory-summary-card is-primary"'));});

test('Las fichas conservan el fondo blanco y el seguimiento aprovecha el ancho disponible',()=>{const css=read('src/crm-visual-comfort-v22.css'),sales=read('src/pages/Sales.tsx');const o=sales.slice(sales.indexOf('export function OpportunityDetail'),sales.indexOf('type QuoteListFilter'));assert.ok(css.includes('REG-CRM-V22-WARM-COMPACT-DETAIL-0212'));assert.ok(css.includes('--crm-v22-workspace:#ffffff'));assert.ok(css.includes('@container (min-width:760px)'));assert.ok(o.includes('className="form-stack crm-op-followup-grid"'));assert.ok(o.includes('className="crm-op-note-compose"'));assert.ok(o.includes('<Timeline items={o.activity}/>'));assert.ok(o.includes('addActivity(o.id,note.trim())'));assert.ok(o.includes('updateOpportunity(o.id,{nextDate:e.target.value})'));assert.ok(o.includes('updateOpportunity(o.id,{nextAction:e.target.value})'));});

test('El color de las fichas queda limitado a cabecera y pestañas',()=>{const css=read('src/crm-visual-comfort-v22.css');assert.ok(css.includes('REG-CRM-V22-WHITE-RECORD-HEADER-0212'));assert.ok(css.includes('--crm-v22-workspace:#ffffff'));assert.ok(css.includes('--crm-v22-record-heading:#eaf2fb'));assert.ok(!css.includes('#faf8f4'));assert.match(css,/\.crm-op-workspace-header\s*\{\s*background:var\(--crm-v22-record-heading\)!important/);assert.match(css,/\.crm-op-workspace>\.detail-tabs\s*\{\s*background:var\(--crm-v22-record-heading\)!important/);});

test('Menú y perfiles comparten ritmo adaptable sin ocultar datos ni comprimir submenús',()=>{const css=read('src/crm-visual-comfort-v22.css');const scoped=css.slice(css.indexOf('REG-CRM-V22-ADAPTIVE-RHYTHM-0212'),css.indexOf('REG-CRM-V24-INICIO-VISUAL-0312'));for(const marker of ['(min-height:740px)','--profile-section-space:clamp','--profile-row-space:clamp','padding-block:var(--profile-row-space)!important','.crm-client-profile-v22 .crm-op-profile','.crm-order-profile-v22 .crm-op-profile','.crm-opportunity-profile-v22 .crm-op-profile-registration','(max-height:739px)','--nav-row-height:clamp','--nav-group-space:clamp',':not(:has(.ri-sidebar-subnav))'])assert.ok(scoped.includes(marker),marker);assert.ok(!scoped.includes('overflow:hidden'));assert.ok(!scoped.includes('display:none'));});
