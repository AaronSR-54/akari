import { expect, test } from './base';
import {
  E2E_PASSCODE,
  chooseOption,
  createVaultIfNeeded,
  expectGreetingForViewport,
  seedDemo,
} from './helpers';

test.describe('ajustes', () => {
  test('el perfil aparece al entrar desde el avatar', async ({ page }) => {
    await seedDemo(page);
    await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
    await expect(page).toHaveURL(/\/ajustes$/);

    const perfil = page.locator('[data-profile="panel"]');
    await expect(perfil.getByRole('heading', { name: 'Perfil', level: 2 })).toBeVisible();
    await expect(perfil).toContainText('Marta');
    await expect(perfil).toContainText('Cuenta local');
  });

  test('edita el nombre del perfil y lo refleja el shell tras recargar', async ({ page }) => {
    await seedDemo(page);
    await page.getByRole('link', { name: 'Ajustes', exact: true }).click();

    const perfil = page.locator('[data-profile="panel"]');
    await perfil.getByRole('button', { name: 'Editar' }).click();
    const modal = page.getByRole('dialog', { name: 'Editar perfil' });
    await modal.getByLabel('Nombre').fill('   ');
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(modal.getByText(/obligatorio/)).toBeVisible();

    await modal.getByLabel('Nombre').fill('Ana Ruiz');
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Perfil actualizado')).toBeVisible();
    await expect(perfil).toContainText('Ana Ruiz');

    const enlacePerfil = page.getByRole('link', { name: 'Ajustes', exact: true });
    await expect(enlacePerfil).toHaveAttribute('title', 'Ajustes');
    await expect(enlacePerfil.getByRole('img', { name: 'Ana Ruiz' })).toBeVisible();

    await page.reload();
    await expect(page.locator('[data-profile="panel"]')).toContainText('Ana Ruiz');
    await expect(
      page.getByRole('link', { name: 'Ajustes', exact: true }).getByRole('img', { name: 'Ana Ruiz' }),
    ).toBeVisible();

    await page.goto('/');
    await expectGreetingForViewport(page);
  });

  test('cambia tema y shell y persiste el tema', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/ajustes');
    await chooseOption(page, 'Tema', 'Oscuro');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await chooseOption(page, 'Navegación de escritorio', 'Header');
    await expect(page.locator('aside')).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: 'Navegación principal' }).first()).toBeVisible();
  });

  test('exporta e importa una copia y reinicia los datos', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/ajustes');
    await page.getByRole('button', { name: 'Exportar copia' }).click();
    const exportDialog = page.getByRole('dialog', { name: 'Cifrar la copia' });
    await exportDialog.getByLabel(/Contraseña de la copia/).fill(E2E_PASSCODE);
    const downloadPromise = page.waitForEvent('download');
    await exportDialog.getByRole('button', { name: 'Exportar' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^akari-copia-\d{4}-\d{2}-\d{2}\.json$/);
    const backupPath = await download.path();
    expect(backupPath).toBeTruthy();

    await page.getByLabel('Archivo de copia de seguridad').setInputFiles(backupPath!);
    const importDialog = page.getByRole('dialog', { name: 'Descifrar la copia' });
    await importDialog.getByLabel(/Contraseña de la copia/).fill(E2E_PASSCODE);
    await importDialog.getByRole('button', { name: 'Importar' }).click();
    await expect(page.getByText('Copia importada')).toBeVisible();

    await page.getByRole('button', { name: 'Borrar', exact: true }).click();
    await page.getByRole('dialog', { name: 'Borrar base local' }).getByRole('button', { name: 'Borrar datos' }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    await createVaultIfNeeded(page);
    await expect(page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible();
  });
});
