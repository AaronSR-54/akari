import { expect as baseExpect, test as base } from '@playwright/test';
import { unlockIfLocked } from './helpers';

export const expect = baseExpect;

/**
 * Fixture común: tras cada navegación completa, desbloquea el espacio local si
 * la contraseña ya está creada. La clave vive en memoria, así que un `goto` o
 * una recarga bloquean por diseño.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const originalGoto = page.goto.bind(page);
    page.goto = (async (url, options) => {
      const response = await originalGoto(url, options);
      await page.waitForLoadState('domcontentloaded').catch(() => undefined);
      await unlockIfLocked(page);
      return response;
    }) as typeof page.goto;

    const originalReload = page.reload.bind(page);
    page.reload = (async (options) => {
      const response = await originalReload(options);
      await page.waitForLoadState('domcontentloaded').catch(() => undefined);
      await unlockIfLocked(page);
      return response;
    }) as typeof page.reload;

    await use(page);
  },
});
