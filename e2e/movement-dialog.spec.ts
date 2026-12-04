import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { seedDemo } from './helpers';

function visible(page: Page, text: string | RegExp) {
  return page.getByText(text).filter({ visible: true }).first();
}

test.describe('modal de movimiento', () => {
  test('muestra el detalle en página y permite editarlo', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('Cena con amigos');
    await page.getByRole('button', { name: /Cena con amigos/ }).first().click();

    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await expect(page.getByRole('heading', { name: 'Cena con amigos' })).toBeVisible();
    await expect(page.getByText('Saldo después')).toBeVisible();
    await expect(page.getByText('Ocio').first()).toBeVisible();

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar movimiento' });
    await expect(edit).toBeVisible();
    await expect(edit.getByLabel('Concepto')).toBeEnabled();
    await expect(edit.getByLabel('Categoría')).toBeEnabled();
  });

  test('crea un movimiento sin salir del listado', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'En móvil el alta se hace desde el botón flotante');
    await seedDemo(page);
    await page.goto('/movimientos');

    await page.getByRole('button', { name: 'Añadir movimiento' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo movimiento' });
    await expect(dialog).toBeVisible();
    await expect(page).toHaveURL(/\/movimientos$/);

    await dialog.getByLabel('Importe').fill('42,50');
    await dialog.getByLabel('Concepto').fill('Cena en modal');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();

    await expect(dialog).toBeHidden();
    await expect(visible(page, 'Cena en modal')).toBeVisible();
    await expect(page).toHaveURL(/\/movimientos$/);
  });

  test('edita tipo, importe, concepto y nota en el modal', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('Cena con amigos');

    await page.getByRole('button', { name: /Cena con amigos/ }).first().click();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await page.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar movimiento' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Cuenta')).toBeVisible();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);

    await dialog
      .getByRole('tablist', { name: 'Tipo de movimiento' })
      .getByRole('tab', { name: 'Ingreso' })
      .click();
    await dialog.getByLabel('Importe').fill('52,00');
    await dialog.getByLabel('Concepto').fill('Cena reembolsada');
    await dialog.getByLabel('Nota').fill('La pagó Luis');
    await dialog.getByRole('button', { name: 'Guardar' }).click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await expect(page.getByRole('heading', { name: 'Cena reembolsada' })).toBeVisible();

    await page.goto('/movimientos');
    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('Cena reembolsada');
    await expect(visible(page, 'Cena reembolsada')).toBeVisible();
    await expect(visible(page, /\+52,00/)).toBeVisible();
  });
});
