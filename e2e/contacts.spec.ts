import { expect, test } from './base';
import { seedDemo } from './helpers';

// Invitación de ejemplo: Ana · 1234-5678.
const ANA_INVITE = 'AK1-eyJuIjoiQW5hIiwiYyI6IjEyMzQtNTY3OCJ9';

test.describe('contactos', () => {
  test('añade por código numérico y deja el nombre pendiente de sincronizar', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos');
    await page.getByRole('button', { name: 'Contactos' }).first().click();

    const dialog = page.getByRole('dialog', { name: 'Contactos' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Tu invitación' })).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Añadir contacto' })).toBeVisible();
    await expect(dialog.getByText(/\d{4}-\d{4}/)).toBeVisible();

    await dialog.getByRole('tab', { name: 'Añadir contacto' }).click();
    await dialog.getByLabel('Código de invitación').fill('9876-5432');
    await dialog.getByRole('button', { name: 'Añadir contacto' }).click();

    await expect(page.getByText('9876-5432 añadido')).toBeVisible();
    await expect(dialog.getByText('9876-5432', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Nombre pendiente de sincronización')).toBeVisible();

    await dialog.getByRole('button', { name: 'Eliminar a 9876-5432' }).click();
    await expect(dialog.getByText(/Todavía no has añadido a nadie/)).toBeVisible();
  });

  test('toma el nombre del QR o del token', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos');
    await page.getByRole('button', { name: 'Contactos' }).first().click();

    const dialog = page.getByRole('dialog', { name: 'Contactos' });
    await dialog.getByRole('tab', { name: 'Añadir contacto' }).click();
    await dialog.getByLabel('Código de invitación').fill(ANA_INVITE);
    await dialog.getByRole('button', { name: 'Añadir contacto' }).click();

    await expect(dialog.getByText('Ana', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Añadido por código · 1234-5678')).toBeVisible();
  });

  test('abre el detalle del QR desde el perfil y comparte la invitación con el modal', async ({
    page,
  }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await seedDemo(page);
    await page.goto('/ajustes');

    const profile = page.locator('[data-profile="panel"]');
    await profile
      .getByRole('button', { name: 'Ver detalle del QR de contacto de Marta' })
      .click();
    const inviteDialog = page.getByRole('dialog', { name: 'Tu invitación' });
    await expect(inviteDialog).toBeVisible();
    const code = ((await inviteDialog.getByText(/^\d{4}-\d{4}$/).textContent()) ?? '').trim();
    await inviteDialog.getByRole('button', { name: 'Copiar código' }).click();
    await expect(page.getByText('Código copiado')).toBeVisible();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    await page.keyboard.press('Escape');
    await expect(inviteDialog).toBeHidden();

    await page.getByRole('button', { name: 'Gestionar contactos' }).click();

    const dialog = page.getByRole('dialog', { name: 'Contactos' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Tu invitación' })).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Añadir contacto' })).toBeVisible();
    await expect(dialog.getByRole('img', { name: 'QR de invitación de Marta' })).toBeVisible();
    await expect(dialog.getByText(code, { exact: true })).toBeVisible();
  });
});
