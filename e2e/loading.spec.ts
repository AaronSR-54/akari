import { expect, test } from '@playwright/test';
import { seedDemo } from './helpers';

test.describe('pantalla de carga', () => {
  test('muestra el logo animado y da paso al contenido', async ({ page }) => {
    await seedDemo(page);

    await page.reload({ waitUntil: 'domcontentloaded' });

    const splash = page.locator('.akari-loading--fullscreen');
    await expect(splash).toBeVisible();
    await expect(splash).toHaveAttribute('role', 'status');
    await expect(splash).toHaveAttribute('aria-label', 'Cargando contenido');
    await expect(splash.locator('.akari-loading__stage')).toContainText('akarı');
    await expect(splash.locator('.akari-loading__mark')).toHaveAttribute('aria-hidden', 'true');

    await expect(splash).toHaveCount(0, { timeout: 5000 });
    await expect(page.locator('[data-hero="balance"]')).toBeVisible();
  });

  test('respeta el movimiento reducido', async ({ page }) => {
    await seedDemo(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.reload({ waitUntil: 'domcontentloaded' });
    const splash = page.locator('.akari-loading--fullscreen');
    await expect(splash).toBeVisible();

    const state = await splash.evaluate((node) => {
      const stage = node.querySelector('.akari-loading__stage');
      const word = node.querySelector('.akari-loading__word');
      const dot = node.querySelector('.akari-loading__dot');
      if (!stage || !word || !dot) return null;
      return {
        stageAnimation: getComputedStyle(stage).animationName,
        stageTransform: getComputedStyle(stage).transform,
        wordClip: getComputedStyle(word).clipPath,
        dotTransform: getComputedStyle(dot).transform,
      };
    });

    expect(state).toEqual({
      stageAnimation: 'none',
      stageTransform: 'none',
      wordClip: 'none',
      dotTransform: 'none',
    });
  });
});
