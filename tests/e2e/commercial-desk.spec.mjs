import { test, expect } from '@playwright/test';

const root = 'http://127.0.0.1:4173/depofibra-crm/';

test('Mesa comercial: datos existentes, prioridades y navegación real', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', { name: 'Mesa comercial' })).toBeVisible();
  await expect(page.locator('.commercial-summary-item')).toHaveCount(4);
  await expect(page.locator('.commercial-work-table')).toBeVisible();
  await expect(page.getByRole('button', { name: /Requieren atención/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Todas abiertas/ }).click();
  await expect(page.getByRole('button', { name: /Todas abiertas/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.commercial-work-table tbody tr').first()).toBeVisible();
  await page.getByRole('button', { name: /Por presupuestar/ }).click();
  await expect(page.getByRole('button', { name: /Por presupuestar/ })).toHaveAttribute('aria-pressed', 'true');

  const search = page.getByRole('searchbox', { name: 'Buscar registros del CRM' });
  await search.fill('Agro Sierra');
  await expect(page.locator('.commercial-search-results')).toBeVisible();
  await expect(page.locator('.commercial-search-results button').first()).toContainText('Agro Sierra');
  await page.locator('.commercial-search-results button').first().click();
  await expect(page).toHaveURL(/#\/oportunidades\//);
  expect(errors).toEqual([]);
});

test('Mesa comercial: captura escritorio y métricas sobrias sin tarjetas de color', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', { name: 'Mesa comercial' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Nueva solicitud/i }).first()).toBeVisible();
  await expect(page.locator('.commercial-summary')).toBeVisible();
  await expect(page.locator('.commercial-primary-section')).toBeVisible();
  await expect(page.locator('.commercial-side-column')).toBeVisible();
  await expect(page.locator('.sidebar-reference')).toBeVisible();
  const main = await page.evaluate(() => {
    const el = document.querySelector('.commercial-summary');
    const css = el && getComputedStyle(el);
    return { color: css?.backgroundColor, image: css?.backgroundImage };
  });
  expect(main.color).toBe('rgb(255, 255, 255)');
  expect(main.image).toBe('none');
  await page.screenshot({ path: 'test-results/mesa-comercial-escritorio.png', fullPage: true });
});

test('Mesa comercial: accesible y sin desbordamiento global en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(root + '#/');
  await expect(page.getByRole('heading', { name: 'Mesa comercial' })).toBeVisible();
  await expect(page.locator('.commercial-summary-item')).toHaveCount(4);
  await expect(page.getByRole('link', { name: /Nueva solicitud/i }).first()).toBeVisible();
  const measured = await page.evaluate(() => ({
    viewport: window.innerWidth,
    page: document.documentElement.scrollWidth,
    root: document.getElementById('root')?.scrollWidth || 0
  }));
  expect(measured.page).toBeLessThanOrEqual(measured.viewport + 3);
  expect(measured.root).toBeLessThanOrEqual(measured.viewport + 3);
  await page.screenshot({ path: 'test-results/mesa-comercial-movil.png', fullPage: true });
});
