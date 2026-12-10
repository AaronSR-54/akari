import { expect, test } from '@playwright/test';

const TEMPORARY_SESSION_KEY = 'akari:temporary-session';

test.describe('páginas legales', () => {
  test('la política de privacidad es pública y no exige iniciar sesión', async ({ page }) => {
    await page.goto('/privacy');

    await expect(page).toHaveURL(/\/privacy$/);
    await expect(
      page.getByRole('heading', { name: 'Política de privacidad', level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: '1. Responsable del tratamiento' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'aaronsanzroca@gmail.com' }).first()).toHaveAttribute(
      'href',
      'mailto:aaronsanzroca@gmail.com',
    );
  });

  test('la eliminación de cuenta es pública y explica pasos y plazos', async ({ page }) => {
    await page.goto('/delete-account');

    await expect(page).toHaveURL(/\/delete-account$/);
    await expect(
      page.getByRole('heading', { name: 'Eliminación de cuenta y datos', level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: '4. Eliminar la cuenta y los datos en la nube' }),
    ).toBeVisible();
    await expect(page.getByText(/30 días/).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'aaronsanzroca@gmail.com' }).first()).toHaveAttribute(
      'href',
      /mailto:aaronsanzroca@gmail.com/,
    );
  });

  test('la política enlaza a la página de eliminación de cuenta', async ({ page }) => {
    await page.goto('/privacy');
    await page.getByRole('link', { name: 'eliminación de cuenta' }).click();

    await expect(page).toHaveURL(/\/delete-account$/);
    await expect(
      page.getByRole('heading', { name: 'Eliminación de cuenta y datos', level: 1 }),
    ).toBeVisible();
  });

  test('las rutas antiguas en español redirigen a las inglesas', async ({ page }) => {
    await page.goto('/privacidad');
    await expect(page).toHaveURL(/\/privacy$/);

    await page.goto('/eliminar-cuenta');
    await expect(page).toHaveURL(/\/delete-account$/);
  });

  test('la tarjeta de privacidad de Ajustes enlaza a la política', async ({ page }) => {
    await page.goto('/entrar');
    await page.evaluate((key) => window.localStorage.removeItem(key), TEMPORARY_SESSION_KEY);
    await page.getByRole('button', { name: 'Continuar sin registrarte' }).click();
    await expect(page).toHaveURL(/\/onboarding$/);
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/ajustes');
    await page.getByRole('link', { name: 'Política de privacidad' }).click();

    await expect(page).toHaveURL(/\/privacy$/);
    await expect(
      page.getByRole('heading', { name: 'Política de privacidad', level: 1 }),
    ).toBeVisible();
  });
});
