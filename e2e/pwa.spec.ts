import { expect, test } from './base';
import { seedDemo } from './helpers';

test.describe('pwa', () => {
  test('expone manifest y metadatos de instalación', async ({ page }) => {
    await page.goto('/');

    const manifestLink = page.locator('link[rel="manifest"]');
    await expect(manifestLink).toHaveAttribute('href', '/manifest.webmanifest');

    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /viewport-fit=cover/,
    );
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(2);
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
      'content',
      'akari',
    );

    const response = await page.request.get('/manifest.webmanifest');
    expect(response.ok()).toBe(true);
    expect(response.headers()['cache-control']).toBe('no-cache');

    const manifest = (await response.json()) as {
      name?: string;
      short_name?: string;
      start_url?: string;
      scope?: string;
      display?: string;
      lang?: string;
      background_color?: string;
      theme_color?: string;
      icons?: Array<{ src: string; sizes: string; purpose?: string }>;
    };

    expect(manifest.name).toBe('akari · finanzas tranquilas');
    expect(manifest.short_name).toBe('akari');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('es');
    expect(manifest.background_color).toBe('#F7F2E9');
    expect(manifest.theme_color).toBe('#F7F2E9');
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/icons/icon-192.png', sizes: '192x192', purpose: 'any' }),
        expect.objectContaining({ src: '/icons/icon-512.png', sizes: '512x512', purpose: 'any' }),
        expect.objectContaining({
          src: '/icons/icon-maskable-512.png',
          sizes: '512x512',
          purpose: 'maskable',
        }),
      ]),
    );
  });

  test('registra el service worker y mantiene el shell sin conexión', async ({
    page,
    context,
  }) => {    await seedDemo(page);

    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const registration = await navigator.serviceWorker.getRegistration();
      return Boolean(registration?.active && navigator.serviceWorker.controller);
    });

    const scriptUrl = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      return registration?.active?.scriptURL ?? null;
    });
    expect(scriptUrl).toContain('/sw.js');

    await page.goto('/movimientos');
    await page.locator('[data-movements-list]:visible').first().waitFor();

    await context.setOffline(true);
    try {
      await page.goto('/');
      await expect(page.locator('[data-hero="balance"]')).toBeVisible({ timeout: 15_000 });

      await page.goto('/movimientos');
      await page.locator('[data-movements-list]:visible').first().waitFor({ timeout: 15_000 });
    } finally {
      await context.setOffline(false);
    }
  });

  test('Ajustes explica la instalación y reacciona al prompt del navegador', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/ajustes');

    await expect(page.getByRole('heading', { name: 'Aplicación' })).toBeVisible();
    await expect(page.getByText(/Abre su menú/i)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Instalar app' })).toHaveCount(0);

    await page.evaluate(() => {
      const event = new Event('beforeinstallprompt');
      Object.defineProperty(event, 'prompt', {
        value: async () => undefined,
      });
      Object.defineProperty(event, 'userChoice', {
        value: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
      });
      window.dispatchEvent(event);
    });

    const installButton = page.getByRole('button', { name: 'Instalar app' });
    await expect(installButton).toBeVisible();
    await installButton.click();

    await expect(page.getByText('Instalada', { exact: true })).toBeVisible();
    await expect(page.getByText(/ya está instalada/i)).toBeVisible();
  });
});
