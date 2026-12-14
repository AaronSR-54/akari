import { expect, test } from './base';
import { openIndividualMovement, seedDemo } from './helpers';

test.describe('overlays', () => {
  test('atenúa y difumina el fondo y bloquea el scroll de la página', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 420 });
    await seedDemo(page);
    const scroller = page.locator('main');
    await scroller.evaluate((element) => element.scrollTo(0, 240));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    const scrollBefore = await scroller.evaluate((element) => element.scrollTop);

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Buscar en akari' });
    await expect(dialog).toBeVisible();

    const scrim = await dialog.evaluate((element) => {
      const style = getComputedStyle(element.parentElement!);
      return {
        background: style.backgroundColor,
        backdrop: style.backdropFilter || style.webkitBackdropFilter,
      };
    });
    expect(scrim.background).toMatch(/rgba\(31, 27, 22, 0\.5\)/);
    expect(scrim.backdrop).toContain('blur');

    await page.mouse.move(700, 350);
    await page.mouse.wheel(0, 600);
    await page.mouse.wheel(0, -600);
    await page.waitForTimeout(200);
    expect(await scroller.evaluate((element) => element.scrollTop)).toBe(scrollBefore);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.dataset.scrollLocked)).toBe('true');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(await scroller.evaluate((element) => element.scrollTop)).toBe(scrollBefore);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    expect(
      await page.evaluate(() => document.documentElement.dataset.scrollLocked),
    ).toBeUndefined();

    await scroller.evaluate((element) => element.scrollTo(0, 0));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBe(0);
  });

  test('el panel de avisos también bloquea el scroll de la página', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 420 });
    await seedDemo(page);
    const scroller = page.locator('main');
    await scroller.evaluate((element) => element.scrollTo(0, 240));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    const scrollBefore = await scroller.evaluate((element) => element.scrollTop);

    await page.getByRole('button', { name: /^Avisos/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog).toBeVisible();

    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
    expect(await page.evaluate(() => document.documentElement.dataset.scrollLocked)).toBe('true');

    await page.mouse.move(700, 350);
    await page.mouse.wheel(0, 600);
    await page.mouse.wheel(0, -600);
    await page.waitForTimeout(200);
    expect(await scroller.evaluate((element) => element.scrollTop)).toBe(scrollBefore);

    const list = page.locator('[data-notifications-scroll]');
    await expect(list).toHaveAttribute('data-notifications-fade', 'bottom');
    await list.evaluate((element) => element.scrollTo(0, 240));
    await expect(list).toHaveAttribute('data-notifications-fade', 'both');
    expect(await list.evaluate((element) => getComputedStyle(element).maskImage)).toContain(
      'linear-gradient',
    );

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    expect(
      await page.evaluate(() => document.documentElement.dataset.scrollLocked),
    ).toBeUndefined();
  });

  test('limpia la bandeja de avisos y la mantiene vacía al reabrir', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);

    await page.getByRole('button', { name: /^Avisos/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog.getByRole('listitem')).toHaveCount(6);
    await expect(dialog.getByRole('link', { name: 'Ver todos los pagos' })).toHaveCount(0);

    await dialog.getByRole('button', { name: 'Limpiar notificaciones' }).click();
    await expect(dialog.getByText('No hay avisos')).toBeVisible();
    await expect(dialog.getByRole('listitem')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Limpiar notificaciones' })).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    const bell = page.getByRole('button', { name: 'Avisos', exact: true });
    await expect(bell.locator('[data-notification-count]')).toHaveCount(0);

    await bell.click();
    const reopened = page.getByRole('dialog', { name: 'Avisos' });
    await expect(reopened.getByText('No hay avisos')).toBeVisible();
    await expect(reopened.getByRole('listitem')).toHaveCount(0);
  });

  test('el pie del modal queda fijado al fondo sin dejar ver el contenido', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-web', 'Cobertura de la modal en viewport móvil');
    await page.setViewportSize({ width: 390, height: 600 });
    await seedDemo(page);
    await page.goto('/movimientos');
    const dialog = await openIndividualMovement(page);

    const metrics = await dialog.evaluate((element) => {
      const scroll = element.querySelector<HTMLElement>('[data-modal-scroll]');
      const body = element.querySelector<HTMLElement>('[data-modal-body]');
      const footer = element.querySelector<HTMLElement>('[data-modal-footer]');
      if (!scroll || !body || !footer) return null;
      scroll.scrollTop = scroll.scrollHeight;
      const panelRect = element.getBoundingClientRect();
      const bodyRect = body.getBoundingClientRect();
      const footerRect = footer.getBoundingClientRect();
      const footerStyle = getComputedStyle(footer);
      return {
        footerInsideBody: body.contains(footer),
        scrollable: scroll.scrollHeight > scroll.clientHeight,
        bodyBottom: bodyRect.bottom,
        footerTop: footerRect.top,
        footerBottom: footerRect.bottom,
        panelBottom: panelRect.bottom,
        backdrop: footerStyle.backdropFilter || footerStyle.webkitBackdropFilter,
        background: footerStyle.backgroundColor,
      };
    });

    expect(metrics).not.toBeNull();
    if (!metrics) return;
    expect(metrics.footerInsideBody).toBe(false);
    expect(metrics.scrollable).toBe(true);
    expect(metrics.backdrop).toContain('blur');
    expect(metrics.background).toMatch(/rgba\(/);
    expect(Math.abs(metrics.footerTop - metrics.bodyBottom)).toBeLessThanOrEqual(1);
    expect(Math.abs(metrics.footerBottom - metrics.panelBottom)).toBeLessThanOrEqual(1);
  });

  test('la hoja se cierra al arrastrar la cabecera hacia abajo en móvil', async ({ page }) => {
    test.skip(test.info().project.name !== 'mobile-web', 'Cobertura del gesto en viewport móvil');
    await page.setViewportSize({ width: 390, height: 700 });
    await seedDemo(page);
    await page.goto('/movimientos');
    const dialog = await openIndividualMovement(page);

    const header = dialog.getByRole('heading', { name: 'Nuevo movimiento' }).locator('..');
    const box = await header.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const panelBox = await dialog.boundingBox();
    const distance = Math.round((panelBox?.height ?? 200) * 0.6);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + distance / 2, { steps: 8 });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + distance, { steps: 8 });
    await page.mouse.up();

    await expect(dialog).toBeHidden();
  });

  test('la ayuda de un campo de modal se muestra como tooltip en la etiqueta', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    const dialog = await openIndividualMovement(page);

    const help = dialog.locator('[data-field-help="Importe"]');
    const tooltip = dialog.getByRole('tooltip', { name: 'Se restará del saldo de la cuenta.' });
    await expect(help).toBeVisible();
    await expect(tooltip).toHaveCSS('opacity', '0');

    await help.hover();
    await expect(tooltip).toHaveCSS('opacity', '1');
  });
});
