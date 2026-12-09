import { expect, type Locator, type Page } from '@playwright/test';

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
  const state = await vaultState(page);
  // Sin almacenamiento la bóveda queda desactivada a propósito: no hay nada
  // que desbloquear y la app muestra su estado de error.
  if (state === 'unlocked' || state === 'disabled') return;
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
  const heading = page.getByRole('heading', { name, exact: true }).filter({ visible: true }).first();
  await expect(heading).toBeVisible();
}

export async function startEmpty(page: Page) {
  await page.goto('/onboarding');
  await createVaultIfNeeded(page);
  await unlockVault(page);
  await page.getByRole('button', { name: 'Omitir el asistente' }).click();
  await page.waitForURL(/\/$/);
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}

/**
 * Abre el alta individual atravesando el modal de elección «Añadir movimiento».
 * Acepta el disparador concreto (barra móvil, acceso rápido o pie del panel).
 */
export async function openIndividualMovement(page: Page, trigger?: Locator) {
  const button =
    trigger ?? page.getByRole('button', { name: 'Añadir movimiento' }).filter({ visible: true }).first();
  await button.click();

  const chooser = page.getByRole('dialog', { name: 'Añadir movimiento' });
  await expect(chooser).toBeVisible();
  await chooser.getByRole('button', { name: 'Movimiento individual' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nuevo movimiento' });
  await expect(dialog).toBeVisible();
  return dialog;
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
 * Con el cifrado local los ajustes se guardan en una fila sellada: se abre con
 * la clave de dispositivo, se cambia `shellMode` y se vuelve a sellar.
 */
export async function setShellMode(page: Page, mode: 'sidebar' | 'header') {
  await page.evaluate(async (next) => {
    const SEALED_VERSION = 1;
    const IV_BYTES = 12;
    const SEALED_PREFIX = 'v1';
    const DEVICE_AAD = 'akari:vault:device:v1';
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
    const fromBase64 = (value: string) =>
      Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
    const open = (name: string) =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const read = (db: IDBDatabase, store: string, key: IDBValidKey) =>
      new Promise<unknown>((resolve) => {
        const transaction = db.transaction(store);
        const get = transaction.objectStore(store).get(key);
        get.onsuccess = () => resolve(get.result);
        get.onerror = () => resolve(undefined);
      });
    const write = (db: IDBDatabase, store: string, value: unknown) =>
      new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(store, 'readwrite');
        transaction.objectStore(store).put(value);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });

    const factory = indexedDB as IDBFactory & {
      databases?: () => Promise<{ name?: string | null }[]>;
    };
    const databases = (await factory.databases?.().catch(() => [])) ?? [];
    const names = databases
      .map((database) => database.name ?? '')
      .filter((name) => name === 'akari' || name === 'akari-demo');

    for (const name of names.length > 0 ? names : ['akari']) {
      const db = await open(name);
      try {
        if (!db.objectStoreNames.contains('settings')) continue;
        const row = (await read(db, 'settings', 'app')) as
          | { id: string; __v?: number; __enc?: string }
          | undefined;
        if (!row) continue;
        if (row.__v !== SEALED_VERSION || typeof row.__enc !== 'string') {
          await write(db, 'settings', { ...row, shellMode: next });
          continue;
        }
        if (!db.objectStoreNames.contains('vault')) continue;
        const vault = (await read(db, 'vault', 'vault')) as
          | { device?: { iv?: string; ciphertext?: string }; deviceKey?: CryptoKey }
          | undefined;
        const wrapped = vault?.device;
        if (!vault?.deviceKey || !wrapped?.iv || !wrapped.ciphertext) continue;
        const rawDek = await crypto.subtle.decrypt(
          {
            name: 'AES-GCM',
            iv: fromBase64(wrapped.iv),
            additionalData: encoder.encode(DEVICE_AAD),
          },
          vault.deviceKey,
          fromBase64(wrapped.ciphertext),
        );
        const dek = await crypto.subtle.importKey('raw', rawDek, { name: 'AES-GCM' }, false, [
          'encrypt',
          'decrypt',
        ]);
        const parts = row.__enc.split('.');
        if (parts.length !== 3 || parts[0] !== SEALED_PREFIX) continue;
        const additionalData = encoder.encode(`akari:row:v1:settings:${row.id}`);
        const plaintext = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: fromBase64(parts[1]!), additionalData },
          dek,
          fromBase64(parts[2]!),
        );
        const entity = JSON.parse(decoder.decode(new Uint8Array(plaintext))) as Record<
          string,
          unknown
        >;
        entity.shellMode = next;
        const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
        const sealed = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv, additionalData },
          dek,
          encoder.encode(JSON.stringify(entity)),
        );
        await write(db, 'settings', {
          id: row.id,
          __v: SEALED_VERSION,
          __enc: `${SEALED_PREFIX}.${toBase64(iv)}.${toBase64(new Uint8Array(sealed))}`,
        });
      } finally {
        db.close();
      }
    }
  }, mode);
  await page.reload();
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}
