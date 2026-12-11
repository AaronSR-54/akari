import { expect, test } from './base';
import { createVaultIfNeeded, startSignedOut } from './helpers';

test.describe('cifrado local', () => {
  test('abre el espacio sin pedir contraseña y sobrevive a la recarga', async ({ page }) => {
    await startSignedOut(page, '/onboarding');
    await createVaultIfNeeded(page);
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await page.waitForURL(/\/$/);

    await page.goto('/ajustes');
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();

    await page.evaluate(() => window.location.reload());

    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Desbloquea tus datos|Última vez/ })).toHaveCount(
      0,
    );
    await expect(page.locator('[data-vault-state]').first()).toHaveAttribute(
      'data-vault-state',
      'unlocked',
    );
  });

  test('mantiene el cifrado sin ofrecer contraseña, recuperación ni bloqueo', async ({ page }) => {
    await startSignedOut(page, '/onboarding');
    await createVaultIfNeeded(page);
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await page.waitForURL(/\/$/);

    await page.goto('/ajustes');
    await expect(page.getByRole('heading', { name: 'Privacidad' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cambiar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Bloquear ahora' })).toHaveCount(0);
    await expect(page.getByText(/clave de recuperación/i)).toHaveCount(0);
  });
});
