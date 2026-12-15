import { expect, test } from './base';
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

  test('no genera scroll vertical ni horizontal mientras está visible', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-web', 'Cobertura de móvil');

    await seedDemo(page);
    await page.reload({ waitUntil: 'domcontentloaded' });

    const splash = page.locator('.akari-loading--fullscreen');
    await expect(splash).toBeVisible();

    const metrics = await page.evaluate(() => {
      const root = document.documentElement;
      const body = document.body;
      return {
        scrollHeight: Math.max(root.scrollHeight, body.scrollHeight),
        clientHeight: root.clientHeight,
        scrollWidth: Math.max(root.scrollWidth, body.scrollWidth),
        clientWidth: root.clientWidth,
        loadingLock: root.dataset.loadingLock,
      };
    });

    expect(metrics.loadingLock).toBe('true');
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.clientHeight);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
  });

  test('repite la secuencia mientras la carga sigue', async ({ page }) => {
    await seedDemo(page);

    await page.reload({ waitUntil: 'domcontentloaded' });

    const splash = page.locator('.akari-loading--fullscreen');
    await expect(splash).toBeVisible();

    const loop = await splash.evaluate((node) => {
      const dot = node.querySelector('.akari-loading__dot');
      const word = node.querySelector('.akari-loading__word');
      const dotAnimation = dot?.getAnimations()[0];
      const timing = dotAnimation?.effect?.getTiming();
      if (!dot || !word) return null;

      const sample = (time: number) => {
        for (const animation of node.getAnimations({ subtree: true })) {
          animation.pause();
          animation.currentTime = time;
        }
        return {
          wordClip: getComputedStyle(word).clipPath,
          dotTransform: getComputedStyle(dot).transform,
        };
      };

      return {
        iterations: timing?.iterations,
        duration: timing?.duration,
        first: sample(3000),
        looped: sample(3000 + 3400),
      };
    });

    expect(loop?.iterations).toBe(Number.POSITIVE_INFINITY);
    expect(loop?.duration).toBe(3400);
    expect(loop?.first.wordClip).toContain('100%');
    expect(loop?.first.dotTransform).not.toBe('none');
    expect(loop?.first.dotTransform).toBe(loop?.looped.dotTransform);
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
        animations: node.getAnimations({ subtree: true }).length,
        stageAnimation: getComputedStyle(stage).animationName,
        stageTransform: getComputedStyle(stage).transform,
        wordClip: getComputedStyle(word).clipPath,
        dotTransform: getComputedStyle(dot).transform,
      };
    });

    // Sin animaciones, pero con el fotograma compacto que empareja con el
    // splash nativo: la marca no salta al logo expandido.
    expect(state?.animations).toBe(0);
    expect(state?.stageAnimation).toBe('none');
    expect(state?.stageTransform).not.toBe('none');
    expect(state?.wordClip).toContain('100%');
    expect(state?.dotTransform).not.toBe('none');
  });
});
