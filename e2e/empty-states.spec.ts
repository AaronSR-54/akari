import { expect, test } from '@playwright/test';
import { startEmpty } from './helpers';

test.describe('estados vacíos', () => {
  test('los paneles de dos columnas igualan la altura de la columna izquierda', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startEmpty(page);

    for (const { path, aside } of [
      { path: '/movimientos', aside: '[data-side-panel]' },
      { path: '/pagos', aside: '[data-payments-aside]' },
    ]) {
      await page.goto(path);
      await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);

      const panel = page.locator('[data-state-layout="panel"]:visible').first();
      await expect(panel).toBeVisible();

      const asideBox = await page.locator(aside).boundingBox();
      const panelBox = await panel.boundingBox();
      const mainBox = await page.locator('main').boundingBox();
      expect(asideBox).not.toBeNull();
      expect(panelBox).not.toBeNull();
      expect(mainBox).not.toBeNull();

      const asideBottom = asideBox!.y + asideBox!.height;
      const panelBottom = panelBox!.y + panelBox!.height;
      expect(Math.abs(panelBottom - asideBottom)).toBeLessThanOrEqual(2);
      expect(panelBox!.width).toBeGreaterThan(asideBox!.width * 1.5);
      expect(panelBottom).toBeLessThanOrEqual(mainBox!.y + mainBox!.height + 1);
    }
  });

  test('las pantallas de una columna usan el panel completo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startEmpty(page);

    for (const { path, text } of [
      { path: '/grupos', text: 'Todavía no hay grupos' },
      { path: '/preguntas', text: 'Aún no hay datos suficientes' },
      { path: '/', text: 'Tu resumen empieza con una cuenta' },
    ]) {
      await page.goto(path);
      await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);

      const panel = page
        .locator('[data-state-layout="panel"]:visible')
        .filter({ hasText: text })
        .first();
      await expect(panel).toBeVisible();

      const panelBox = await panel.boundingBox();
      const mainBox = await page.locator('main').boundingBox();
      expect(panelBox).not.toBeNull();
      expect(mainBox).not.toBeNull();
      expect(panelBox!.width).toBeGreaterThan(mainBox!.width * 0.8);
    }
  });

  test('el vacío de últimos movimientos del resumen sigue compacto', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startEmpty(page);
    await page.getByRole('button', { name: /^(Nueva cuenta|Añadir cuenta)$/ }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva cuenta' });
    await expect(dialog).toBeVisible();
    await page.getByLabel('Nombre de la cuenta').fill('Ahorro');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    await page.goto('/');
    await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
    const recent = page.locator('section[aria-labelledby="ultimos"]');
    const compact = recent.locator('[data-state-layout="inline"]');
    await expect(compact).toBeVisible();
    await expect(recent.locator('[data-state-layout="panel"]')).toHaveCount(0);

    const box = await compact.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(420);
  });

  test('el panel no desborda en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await startEmpty(page);
    await page.goto('/grupos');
    await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);

    const panel = page.locator('[data-state-layout="panel"]:visible').first();
    await expect(panel).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    const box = await panel.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(390);
  });
});
