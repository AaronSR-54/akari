import { expect, test } from './base';
import {
  createVaultIfNeeded,
  expectGreetingForViewport,
  expectHeadingForViewport,
  seedDemo,
  startEmpty,
  startSignedOut,
} from './helpers';

test.describe('onboarding', () => {
  test('primera apertura pasa por el acceso y empezar vacío no se repite', async ({ page }) => {
    await startSignedOut(page, '/');
    await expect(page).toHaveURL(/\/entrar$/);
    await page.getByRole('button', { name: 'Continuar sin registrarte' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await createVaultIfNeeded(page);
    await expect(page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible();
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expectGreetingForViewport(page);
    await expect(page.getByText('Tu resumen empieza con una cuenta')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Añadir movimiento' }).first()).toBeVisible();
    await expect(page.getByText('Primeros pasos')).toHaveCount(0);

    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await expectGreetingForViewport(page);
  });

  test('los datos de ejemplo crean cuentas y grupos', async ({ page }) => {
    await seedDemo(page);
    await expect(page.getByText('Cuenta diaria')).toBeVisible();
    await expect(page.getByText('Cuenta conjunta')).toBeVisible();
    await expect(page.getByText('Depósito a plazo')).toBeVisible();
    await page.getByRole('link', { name: 'Grupos', exact: true }).first().click();
    await expectHeadingForViewport(page, 'Grupos');
    await expect(page.getByText('Piso compartido')).toBeVisible();
  });

  test.skip('refresca un demo antiguo sin rebotar al onboarding', async ({ page }) => {
    await seedDemo(page);

    // Simula una demo guardada por una versión anterior: sin versión de seed
    // y con un único movimiento, que producía una línea plana.
    await page.evaluate(async () => {
      const openDatabase = () =>
        new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('akari');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const database = await openDatabase();
      const transaction = database.transaction(['settings', 'movements'], 'readwrite');
      const settingsStore = transaction.objectStore('settings');
      const movementsStore = transaction.objectStore('movements');
      const settings = await new Promise<Record<string, unknown>>((resolve) => {
        const request = settingsStore.get('app');
        request.onsuccess = () => resolve(request.result);
      });
      delete settings.demoSeedVersion;
      settingsStore.put(settings);
      const movements = await new Promise<Array<{ id: string }>>((resolve) => {
        const request = movementsStore.getAll();
        request.onsuccess = () => resolve(request.result);
      });
      for (const movement of movements.slice(1)) movementsStore.delete(movement.id);
      await new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
      database.close();
    });

    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await expectGreetingForViewport(page);
    await expect(page.locator('[data-panel="balance-movements"]')).toContainText(
      'Balance del mes',
    );
  });

  test('el nombre del onboarding se guarda en el perfil', async ({ page }) => {
    await page.goto('/onboarding');
    await createVaultIfNeeded(page);
    await page.getByLabel('Tu nombre').fill('Lucía');
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await page.waitForURL(/\/$/);
    await page.getByRole('link', { name: 'Ajustes', exact: true }).first().click();
    await expect(
      page.locator('[data-profile="panel"]').getByText('Lucía', { exact: true }),
    ).toBeVisible();
  });

  test('la nube aparece como opción no configurada', async ({ page }) => {
    await page.goto('/onboarding');
    await createVaultIfNeeded(page);
    await expect(page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('heading', { name: 'Tu divisa favorita' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('heading', { name: 'Tu ingreso mensual' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('heading', { name: 'Tu banco' })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('heading', { name: 'Guarda tus datos', level: 1 })).toBeVisible();
    await expect(page.getByText('La nube no está configurada en esta instalación.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crear cuenta o iniciar sesión' })).toHaveCount(0);
  });

  test('el aviso de cifrado local y nube en claro es visible', async ({ page }) => {
    await startEmpty(page);
    await page.getByRole('link', { name: 'Ajustes', exact: true }).first().click();
    await expect(page.getByText('Privacidad', { exact: true })).toBeVisible();
    await expect(page.getByText('Nube en claro', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Cómo funciona el cifrado/ })).toHaveAttribute(
      'href',
      /cifrado-local\.md/,
    );
  });
});
