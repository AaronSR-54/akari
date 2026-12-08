import { expect, type Page } from '@playwright/test';

export const TEMPORARY_SESSION_KEY = 'akari:temporary-session';
export const E2E_PASSCODE = 'contraseña-e2e-larga';

/** Estado de la bóveda una vez que la app ha terminado de hidratar. */
export async function vaultState(page: Page): Promise<string | null> {
  await page.waitForFunction(
    () => {
      const marker = document.querySelector('[data-vault-state]');
      const state = marker?.getAttribute('data-vault-state');
      return Boolean(state && state !== 'loading');
    },
    undefined,
    { timeout: 15_000 },
  );
  return page.locator('[data-vault-state]').first().getAttribute('data-vault-state');
}

/** El vault se crea y abre solo; solo espera a que la app termine de hidratar. */
export async function createVaultIfNeeded(page: Page) {
  await vaultState(page);
  await expect(page.locator('[data-vault-state]').first()).toHaveAttribute(
    'data-vault-state',
    'unlocked',
  );
}

/** Compatibilidad: ya no hay pantalla de desbloqueo que atender. */
export async function unlockIfLocked(page: Page) {
  return createVaultIfNeeded(page);
}

export async function unlockVault(page: Page) {
  return unlockIfLocked(page);
}

/**
 * Deja el navegador como un dispositivo nuevo: borra la sesión temporal y
 * abre la ruta indicada para que la compuerta de acceso decida.
 */
export async function startSignedOut(page: Page, path = '/') {
  await page.goto('/entrar');
  await page.evaluate((key) => window.localStorage.removeItem(key), TEMPORARY_SESSION_KEY);
  if (path !== '/entrar') await page.goto(path);
}

export async function seedDemo(page: Page) {
  await page.goto('/onboarding');
  await createVaultIfNeeded(page);
  await unlockVault(page);
  await page.getByRole('button', { name: 'Ver con datos de ejemplo' }).click();
  await page.waitForURL(/\/$/);
  await expect(page.locator('[data-hero="balance"]')).toBeVisible();
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}

export async function expectGreetingForViewport(page: Page) {
  await expect(page.getByRole('heading', { name: /Buen[oa]s/ })).toBeVisible();
}

export async function expectHeadingForViewport(page: Page, name: string) {
  const heading = page.getByRole('heading', { name, exact: true });
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await expect(heading).toBeVisible();
  } else {
    await expect(heading).toHaveCount(0);
  }
}

export async function startEmpty(page: Page) {
  await page.goto('/onboarding');
  await createVaultIfNeeded(page);
  await unlockVault(page);
  await page.getByRole('button', { name: 'Omitir el asistente' }).click();
  await page.waitForURL(/\/$/);
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}

export async function openNewAccount(page: Page) {
  await page.goto('/');
  // En el resumen con cuentas el alta es la píldora «Nueva cuenta»; sin
  // cuentas, el estado vacío ofrece «Añadir cuenta». Esperamos a que aparezca
  // cualquiera de las dos en vez de comprobar el DOM antes de que cargue.
  const trigger = page.getByRole('button', { name: /^(Nueva cuenta|Añadir cuenta)$/ }).first();
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Nueva cuenta' })).toBeVisible();
}

export async function openNav(page: Page, name: string) {
  await page.getByRole('link', { name, exact: true }).first().click();
  await expect(page.getByRole('heading', { name, exact: true }).first()).toBeVisible();
}

export async function chooseOption(page: Page, label: string, option: string) {
  const dialogs = page.getByRole('dialog').filter({ visible: true });
  const root = (await dialogs.count()) > 0 ? dialogs.first() : page;
  const trigger = root.getByLabel(label, { exact: true }).filter({ visible: true }).first();
  await trigger.click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
}

/**
 * Fija la variante de escritorio directamente en IndexedDB. La cabecera
 * superior ya no se elige desde Ajustes, pero el shell sigue cubriéndola.
 */
export async function setShellMode(page: Page, mode: 'sidebar' | 'header') {
  await page.evaluate(async (next) => {
    const factory = indexedDB as IDBFactory & {
      databases?: () => Promise<{ name?: string | null }[]>;
    };
    const databases = (await factory.databases?.().catch(() => [])) ?? [];
    const names = databases
      .map((database) => database.name ?? '')
      .filter((name) => name === 'akari' || name === 'akari-demo');
    for (const name of names.length > 0 ? names : ['akari']) {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains('settings')) {
            db.close();
            resolve();
            return;
          }
          const transaction = db.transaction('settings', 'readwrite');
          const store = transaction.objectStore('settings');
          const get = store.get('app');
          get.onsuccess = () => {
            if (get.result) store.put({ ...get.result, shellMode: next });
          };
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onerror = () => {
            db.close();
            reject(transaction.error);
          };
        };
      });
    }
  }, mode);
  await page.reload();
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}
