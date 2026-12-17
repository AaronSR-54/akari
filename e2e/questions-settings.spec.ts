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
    await expect(perfil.getByText('Divisa principal')).toBeVisible();
    await expect(perfil.getByText('EUR')).toBeVisible();
    await expect(perfil.getByText('Ingreso principal')).toBeVisible();
    await expect(perfil.getByText('Solo este dispositivo')).toBeVisible();
    await expect(
      perfil.getByRole('button', { name: 'Ver detalle del QR de contacto de Marta' }),
    ).toBeVisible();
  });

  test('edita el nombre del perfil y lo refleja el shell y el QR sin cambiar el código', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.getByRole('link', { name: 'Ajustes', exact: true }).click();

    const perfil = page.locator('[data-profile="panel"]');
    await perfil
      .getByRole('button', { name: 'Ver detalle del QR de contacto de Marta' })
      .click();
    const invitationBefore = page.getByRole('dialog', { name: 'Tu invitación' });
    const code = ((await invitationBefore.getByText(/^\d{4}-\d{4}$/).textContent()) ?? '').trim();
    await page.keyboard.press('Escape');
    await expect(invitationBefore).toBeHidden();

    await perfil.getByRole('button', { name: 'Editar' }).click();
    const modal = page.getByRole('dialog', { name: 'Editar perfil' });
    await modal.getByLabel('Nombre').fill('   ');
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(modal.getByText(/obligatorio/)).toBeVisible();

    await modal.getByLabel('Nombre').fill('Ana Ruiz');
    await modal.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByText('Perfil actualizado')).toBeVisible();
    await expect(perfil).toContainText('Ana Ruiz');

    await perfil
      .getByRole('button', { name: 'Ver detalle del QR de contacto de Ana Ruiz' })
      .click();
    const invitationAfter = page.getByRole('dialog', { name: 'Tu invitación' });
    await expect(
      invitationAfter.getByRole('img', { name: 'QR de invitación de Ana Ruiz' }),
    ).toBeVisible();
    await expect(invitationAfter.getByText(code, { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(invitationAfter).toBeHidden();

    const enlacePerfil = page.getByRole('link', { name: 'Ajustes', exact: true });
    await expect(enlacePerfil).toHaveAttribute('title', 'Ajustes');
    await expect(enlacePerfil.getByRole('img', { name: 'Ana Ruiz' })).toBeVisible();

    await page.reload();
    await expect(page.locator('[data-profile="panel"]')).toContainText('Ana Ruiz');
    await expect(
      page
        .locator('[data-profile="panel"]')
        .getByRole('button', { name: 'Ver detalle del QR de contacto de Ana Ruiz' }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Ajustes', exact: true }).getByRole('img', { name: 'Ana Ruiz' }),
    ).toBeVisible();

    await page.goto('/');
    await expectGreetingForViewport(page);
  });

  test('mantiene la tarjeta de perfil fija mientras scrollea la columna de apartados', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await seedDemo(page);
    await page.goto('/ajustes');

    const profile = page.locator('[data-profile="panel"]');
    const sections = page.locator('[data-settings-sections]');
    await expect(profile).toBeVisible();
    await expect(sections).toBeVisible();

    const before = {
      profile: await profile.boundingBox(),
      sections: await sections.boundingBox(),
    };
    expect(before.profile?.x ?? 0).toBeLessThan(before.sections?.x ?? 0);

    const column = sections.locator('..');
    expect(await column.evaluate((element) => getComputedStyle(element).overflowY)).toBe('auto');
    await column.evaluate((element) => element.scrollTo(0, 320));
    await expect
      .poll(() => column.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(150);

    const after = {
      profile: await profile.boundingBox(),
      sections: await sections.boundingBox(),
    };
    expect(Math.round(after.profile?.y ?? 0)).toBe(Math.round(before.profile?.y ?? 0));
    expect(after.sections?.y ?? 0).toBeLessThan((before.sections?.y ?? 0) - 100);
  });

  test('cambia el tema y lo persiste', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/ajustes');
    await chooseOption(page, 'Tema', 'Oscuro');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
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
