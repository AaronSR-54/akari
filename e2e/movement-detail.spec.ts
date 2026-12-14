import { expect, test } from './base';
import { seedDemo } from './helpers';

test.describe('detalle de movimiento', () => {
  test('abre la página desde el listado, muestra los datos y edita en modal', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    await page.getByRole('button', { name: /Cena con amigos/ }).click();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await expect(page.getByRole('heading', { name: 'Cena con amigos' })).toBeVisible();
    await expect(page.locator('[aria-label="Impacto en la cuenta"]')).toBeVisible();
    await expect(page.getByText('Saldo después')).toBeVisible();
    await expect(page.getByText(/45,00/).first()).toBeVisible();
    await expect(page.getByText('Ocio').first()).toBeVisible();
    await expect(
      page.getByText(/^\d{1,2} .* \d{4}$/).filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('tab', { name: 'Historial' })).toBeVisible();
    await expect(page.locator('[data-calendar-filter]')).toBeVisible();
    await expect(page.getByText('% del gasto del mes')).toBeVisible();

    await page.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar movimiento' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Concepto').fill('Cena de equipo');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByRole('heading', { name: 'Cena de equipo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar' })).toBeVisible();
  });

  test('muestra el banco y enlaza con la cuenta', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos/demo-mov-dinner');
    await expect(page.locator('[data-bank="bbva"]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cuenta diaria' })).toHaveAttribute(
      'href',
      '/cuentas/demo-acc-day',
    );
  });

  test('la fila completa abre la página', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    await page.getByRole('row', { name: /Cena con amigos/ }).getByText('Ocio').click();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await expect(page.getByRole('heading', { name: 'Cena con amigos' })).toBeVisible();
  });

  test('elimina desde la edición y deshace', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos/demo-mov-dinner');

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar movimiento' });
    await edit.getByRole('button', { name: 'Eliminar' }).click();

    await expect(page).toHaveURL(/\/movimientos$/);
    await expect(page.getByText('Movimiento eliminado')).toBeVisible();
    await expect(page.getByRole('button', { name: /Cena con amigos/ })).toHaveCount(0);

    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.getByRole('button', { name: /Cena con amigos/ })).toBeVisible();
  });

  test('muestra un estado de no encontrado con un id desconocido', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos/no-existe');
    await expect(page.getByText('El movimiento no existe')).toBeVisible();
    await page
      .getByRole('main')
      .getByRole('link', { name: 'Volver a movimientos', exact: true })
      .click();
    await expect(page).toHaveURL(/\/movimientos$/);
  });
});
