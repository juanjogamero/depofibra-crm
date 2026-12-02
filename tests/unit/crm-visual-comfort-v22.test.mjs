import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('V22 distingue superficies y conserva desplazamiento nativo y menú compacto',()=>{
 const css=read('src/crm-visual-comfort-v22.css'),main=read('src/main.tsx');
 assert.ok(main.indexOf("import './crm-visual-comfort-v22.css'")>main.indexOf("import './crm-record-detail-v22.css'"));
 for(const marker of ['--crm-v22-canvas:#dfe6ed','--crm-v22-workspace:#e9eef3','--crm-v22-surface:#f8fafc','--crm-v22-line:#c8d3df','scrollbar-width:thin!important','scrollbar-width:none!important','min-height:36px!important'])assert.ok(css.includes(marker),marker);
 for(const path of ['src/pages/Sales.tsx','src/pages/RecordLayoutV22.tsx','src/pages/Dashboard.tsx'])assert.ok(!read(path).includes('role="scrollbar"'),path);
 assert.ok(css.includes('overflow-y:auto!important'));
 const workflow=read('.github/workflows/crm-v22-ux-pages-preview.yml');
 assert.ok(workflow.includes('@rollup/rollup-linux-x64-gnu'));
 assert.ok(workflow.includes('--no-save --package-lock=false'));
});
