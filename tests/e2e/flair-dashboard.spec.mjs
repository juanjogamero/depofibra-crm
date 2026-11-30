import { test, expect } from '@playwright/test';

const root = 'http://127.0.0.1:4173/depofibra-crm/';

test('Flair: indicadores vinculados a datos, gráfico y navegación comercial', async ({ page }) => {
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', { name: 'Visión general' })).toBeVisible();
  await expect(page.locator('.flair-metric')).toHaveCount(4);
  await expect(page.getByRole('heading', { name: 'Evolución comercial' })).toBeVisible();

  const graph = page.locator('.flair-graph');
  await expect(graph).toBeVisible();
  await page.getByRole('button', { name: 'Presupuestos', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Presupuestos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(graph).toHaveAttribute('aria-label', /presupuestos/);

  const search = page.getByRole('searchbox', { name: 'Buscar registros del CRM' });
  await search.fill('Agro Sierra');
  const results = page.locator('.flair-search-results');
  await expect(results).toBeVisible();
  await expect(results.getByRole('option').first()).toContainText('Agro Sierra');
  await results.getByRole('option').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
});

test('Flair: móvil sin desbordamiento de pantalla y controles accesibles', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', { name: 'Visión general' })).toBeVisible();
  await expect(page.locator('.flair-metric')).toHaveCount(4);
  await expect(page.getByRole('link', { name: /Nueva solicitud/i }).first()).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    screen: window.innerWidth,
    document: document.documentElement.scrollWidth,
    root: document.getElementById('root')?.scrollWidth || 0
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.screen + 3);
  expect(dimensions.root).toBeLessThanOrEqual(dimensions.screen + 3);
  await page.screenshot({ path: 'test-results/flair-mobile.png', fullPage: true });
});
