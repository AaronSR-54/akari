import { expect, test } from '@playwright/test';

const TEMPORARY_SESSION_KEY = 'akari:temporary-session';

test.describe('política de privacidad', () => {
  test('es pública y no exige iniciar sesión ni completar el onboarding', async ({ page }) => {
    await page.goto('/privacidad');

    await expect(page).toHaveURL(/\/privacidad$/);
    await expect(
      page.getByRole('heading', { name: 'Política de privacidad', level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: '1. Responsable del tratamiento' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'aaronsanzroca@gmail.com' }).first()).toHaveAttribute(
      'href',
      'mailto:aaronsanzroca@gmail.com',
    );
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

    await expect(page).toHaveURL(/\/privacidad$/);
    await expect(
      page.getByRole('heading', { name: 'Política de privacidad', level: 1 }),
    ).toBeVisible();
  });
});
