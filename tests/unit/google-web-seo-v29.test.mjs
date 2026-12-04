import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');

test('Google V29 only requests the snapshot in real mode, never demo or storage',()=>{
 const s=read('src/pages/ResultsExternalSources.tsx');
 assert.match(s,/const isReal=import.meta.env.VITE_APP_MODE==='real'/);
 assert.match(s,/if\(!isReal\)return;[\s\S]*request<Snapshot>\('\/api\/google-analytics'/);
 assert.doesNotMatch(s,/localStorage|sessionStorage|dangerouslySetInnerHTML|oauth2|private\.pem/);
 assert.ok(s.includes('controller.abort()'));
 assert.ok(s.includes('[401,403]'));
});
test('Google V29 covers all returned dimensions and keeps undefined distinct from zero',()=>{
 const s=read('src/pages/ResultsExternalSources.tsx');
 for(const key of ['query','page','country','device','date','sessionDefaultChannelGroup','landingPage','deviceCategory','eventName','screenPageViews','activeUsers','keyEvents','eventCount','sessions','clicks','impressions','ctr','position']){
  assert.ok(s.includes("'"+key+"'"),key);
 }
 assert.match(s,/typeof value==='number'&&Number.isFinite\(value\)/);
 assert.match(s,/style:'percent'/);
 assert.ok(s.includes('snapshot.stale'));
 assert.ok(s.includes("snapshot.status==='partial'"));
 assert.ok(s.includes('Consultas web atribuibles: aún no verificadas'));
});
test('V29 preserves the nine reports and labels web periods and export scope separately',()=>{
 const r=read('src/pages/ResultsInsights.tsx');
 for(const id of ['overview','activity','products','channels','zones','quotes','orders','conversion','sources'])assert.ok(r.includes("view==='"+id+"'"),id);
 assert.ok(r.includes('El filtro comercial de arriba no modifica los 28 días'));
 assert.ok(read('src/pages/ResultsExport.tsx').includes('Esta exportación comercial no incluye GA4, Search Console'));
 assert.ok(read('src/main.tsx').includes("import './crm-phone-v28.css'"));
});
