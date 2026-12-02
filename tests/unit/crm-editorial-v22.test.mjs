import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('el estilo editorial V22 es la última capa general; solo las fichas tienen una capa posterior acotada', () => {
  const main = read('src/main.tsx');
  const imports = [...main.matchAll(/import '\.\/([^']+\.css)';/g)].map((hit) => hit[1]);
  assert.deepEqual(imports.slice(-2), ['crm-estudio-ux-v22.css','crm-record-detail-v22.css']);
  const detail = read('src/crm-record-detail-v22.css');
  assert.match(detail, /\.page\.page-crm-record\.crm-record-v22/);
  assert.doesNotMatch(detail, /\.page-opportunities|\.inventory-dashboard|\.sidebar-reference/);
});

test('la ficha mantiene visibles los datos clave y permite abrir los secundarios', () => {
  const sales = read('src/pages/Sales.tsx');
  assert.match(sales, /<details className="ux-detail-disclosure">/);
  assert.match(sales, /<summary>Información adicional<\/summary>/);
  for (const field of ['Producto', 'Capacidad', 'Localidad', 'Contacto', 'Origen de captación', 'Referencia']) {
    assert.ok(sales.includes('label="' + field + '"'), 'Campo conservado: ' + field);
  }
  assert.match(sales, /<Info label="Origen de captación" value={o.originChannel/);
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
