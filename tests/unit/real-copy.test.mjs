import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const file = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

/**
 * Regression de mensajes: el frontend se construye en modo demo y en modo
 * real. No debe afirmar "solo navegador" mientras guarda en PostgreSQL.
 * Además de estas comprobaciones de fuente, el workflow construye ambos
 * artefactos con TypeScript.
 */
for (const [path, realText] of [
  ['src/ui.tsx', 'CRM privado: los cambios se guardan en PostgreSQL.'],
  ['src/pages/Sales.tsx', 'Los cambios se guardan en el servidor; hasta validar el CRM'],
  ['src/pages/Management.tsx', 'Las notas se guardan en PostgreSQL.'],
  ['src/pages/Operations.tsx', 'Los estados de pago y las fechas se registran en el servidor'],
]) {
  test('aviso diferenciado por modo en ' + path, () => {
    const source = file(path);
    assert.ok(source.includes("import.meta.env.VITE_APP_MODE==='real'"));
    assert.ok(source.includes(realText));
  });
}

test('la ayuda del CRM original distingue la sesión autenticada', () => {
  const source = file('src/App.tsx');
  assert.match(source, /title=\{onSecureLogout/);
  assert.ok(source.includes('Ayuda del CRM · sesión autenticada'));
});

test('la demo sigue avisando del almacenamiento local', () => {
  const ui = file('src/ui.tsx');
  const sales = file('src/pages/Sales.tsx');
  assert.ok(ui.includes('Solo almacenamiento local, sin acceso de usuarios ni sincronización.'));
  assert.ok(sales.includes('Se guarda en este navegador; no introduzcas información sensible'));
});
