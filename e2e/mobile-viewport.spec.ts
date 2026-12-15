import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { openIndividualMovement, seedDemo } from './helpers';

type FakeViewport = {
  height: number;
  offsetTop: number;
  dispatchEvent: (event: Event) => boolean;
};

async function installFakeViewport(page: Page) {
  await page.addInitScript(() => {
    const viewport = Object.assign(new EventTarget(), {
      width: window.innerWidth,
      height: window.innerHeight,
      offsetTop: 0,
      offsetLeft: 0,
      scale: 1,
      pageTop: 0,
      pageLeft: 0,
    });
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      get: () => viewport,
    });
    (window as unknown as { __akariFakeViewport: FakeViewport }).__akariFakeViewport =
      viewport as unknown as FakeViewport;
  });
}

async function setKeyboardHeight(page: Page, height: number) {
  await page.evaluate((nextHeight) => {
    const viewport = (window as unknown as { __akariFakeViewport: FakeViewport }).__akariFakeViewport;
    viewport.height = nextHeight;
    viewport.offsetTop = 0;
    viewport.dispatchEvent(new Event('resize'));
  }, height);
}

test.describe('viewport móvil', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'mobile-web', 'Cobertura de móvil');
  });

  test('los campos no provocan zoom al enfocar y el zoom de accesibilidad sigue disponible', async ({
    page,
  }) => {
    await seedDemo(page);
    const dialog = await openIndividualMovement(page);
    const concept = dialog.getByLabel('Concepto');
    await expect(concept).toBeVisible();

    const fontSize = await concept.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);

    const amountFontSize = await dialog
      .getByLabel('Importe')
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(amountFontSize).toBeGreaterThanOrEqual(20);

    const viewportContent = await page
      .locator('meta[name="viewport"]')
      .getAttribute('content');
    expect(viewportContent).toContain('interactive-widget=resizes-content');
    expect(viewportContent).not.toContain('maximum-scale=1');
    expect(viewportContent).not.toContain('user-scalable=no');
  });

  test('el shell y las hojas se adaptan al abrir el teclado virtual', async ({ page }) => {
    await installFakeViewport(page);
    await seedDemo(page);

    await setKeyboardHeight(page, 400);
    await expect(page.locator('html')).toHaveAttribute('data-keyboard-open', '');

    const frame = await page
      .locator('[data-shell-frame]')
      .evaluate((element) => element.getBoundingClientRect().height);
    expect(Math.round(frame)).toBe(400);

    const dialog = await openIndividualMovement(page);
    await dialog.getByLabel('Concepto').focus();
    await expect(dialog).toBeVisible();

    const overlayHeight = await dialog
      .locator('..')
      .evaluate((element) => (element as HTMLElement).style.height);
    expect(overlayHeight).toBe('400px');
  });
});
