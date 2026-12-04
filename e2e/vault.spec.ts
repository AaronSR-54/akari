import { expect, test } from './base';
import { E2E_PASSCODE, createVaultIfNeeded, startSignedOut } from './helpers';

test.describe('cifrado local', () => {
  test('crea la contraseña, sobrevive a la recarga y se bloquea a mano', async ({ page }) => {
    await startSignedOut(page, '/onboarding');
    await createVaultIfNeeded(page);
    await page.getByRole('button', { name: 'Omitir el asistente' }).click();
    await page.waitForURL(/\/$/);

    await page.goto('/ajustes');
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();

    // Recarga real sin pasar por el fixture, que desbloquearía automáticamente.
    await page.evaluate(() => window.location.reload());
    await expect(page.getByRole('heading', { name: 'Desbloquea tus datos' })).toBeVisible();
    await page.getByLabel(/Contraseña local/).fill(E2E_PASSCODE);
    await page.getByRole('button', { name: 'Desbloquear' }).click();
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();

    await page.getByRole('button', { name: 'Bloquear ahora' }).click();
    await expect(page.getByRole('heading', { name: 'Desbloquea tus datos' })).toBeVisible();
    await expect(page.getByText('Ajustes', { exact: true })).toHaveCount(0);
  });

  test('una contraseña incorrecta no revela datos', async ({ page }) => {
    await startSignedOut(page, '/onboarding');
    await createVaultIfNeeded(page);
    await page.evaluate(() => window.location.reload());

    await page.getByLabel(/Contraseña local/).fill('contraseña-que-no-es');
    await page.getByRole('button', { name: 'Desbloquear' }).click();
    await expect(page.getByText('No se ha podido desbloquear el espacio local')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Protege tus datos' })).toHaveCount(0);
  });
});
