import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('el estilo editorial V22 precede a fichas y al ajuste de confort visual compartido', () => {
  const main = read('src/main.tsx');
  const imports = [...main.matchAll(/import '\.\/([^']+\.css)';/g)].map((hit) => hit[1]);
  assert.deepEqual(imports.slice(-10), ['crm-estudio-ux-v22.css','crm-record-detail-v22.css','crm-visual-comfort-v22.css','settings-redesign-v23.css','crm-dashboard-sales-v25.css','crm-quote-results-v26.css','crm-agenda-fit-v27.css','crm-phone-v28.css','crm-atmosphere-v32.css','crm-refinamiento-v37.css']);
  assert.match(read('src/settings-redesign-v23.css'), /\.page\.df-settings-redesign/);
  assert.match(read('src/crm-visual-comfort-v22.css'), /REG-CRM-V22-VISUAL-COMFORT-0212/);
  const detail = read('src/crm-record-detail-v22.css');
  assert.match(detail, /\.page\.page-crm-record\.crm-record-v22/);
  assert.doesNotMatch(detail, /\.page-opportunities|\.inventory-dashboard|\.sidebar-reference/);
});

test('la ficha mantiene visibles los datos clave y permite abrir los secundarios', () => {
  const sales = read('src/pages/Sales.tsx');
  const detail = sales.slice(sales.indexOf('export function OpportunityDetail'), sales.indexOf('type QuoteListFilter'));
  assert.ok(detail.includes('crm-op-profile-tabs'));
  assert.ok(detail.includes('Datos de contacto'));
  assert.ok(detail.includes('Datos de consulta'));
  assert.ok(detail.includes('onClick={()=>setProfileTab(t)}'));
  assert.ok(detail.includes("profileTab==='Contacto'"));
  assert.ok(detail.includes('aria-pressed={profileTab===t}'));
  for (const field of ['Producto', 'Capacidad', 'Localidad', 'Contacto', 'Origen de captación', 'Referencia', 'Alias', 'Canal de contacto', 'Registrado']) {
    assert.ok(detail.includes('label="' + field + '"'), 'Campo conservado: ' + field);
  }
  assert.match(detail, /<Info label="Origen de captación" value={o.originChannel/);
});

test('el acabado aporta legibilidad, foco y navegación adaptativa', () => {
  const css = read('src/crm-estudio-ux-v22.css');
  for (const selector of [
    '.app-body .app-main', '.sidebar.sidebar-reference',
    '.dashboard-focus .focus-center-stage',
    '.app-main .page.page-opportunities .op-table-panel',
    '.app-main .page.crm-opportunity-detail .detail-grid',
    '.ux-detail-disclosure', ':focus-visible',
    '@media (max-width:900px)', '@media (max-width:600px)',
    '@media (prefers-reduced-motion:reduce)'
  ]) {
    assert.ok(css.includes(selector), 'Falta selector ' + selector);
  }
});
