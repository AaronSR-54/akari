import { expect, test } from '@playwright/test';
import { seedDemo } from './helpers';

test.describe('límites de gasto por categoría', () => {
  test('crea un límite desde el dashboard y lo conserva al recargar', async ({ page }) => {
    await seedDemo(page);

    const stats = page.locator('[data-panel="stats"]');
    await expect(stats.getByRole('heading', { name: 'Gasto por categoría' })).toBeVisible();
    const breakdown = page.locator('[data-panel="category-breakdown"]');
    await expect(breakdown).toBeVisible();

    const panel = page.locator('[data-panel="budgets"]');
    await panel.getByRole('button', { name: 'Añadir límite' }).click();

    const dialog = page.getByRole('dialog', { name: 'Nuevo límite' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Importe del límite/).fill('400');
    await dialog.getByRole('button', { name: 'Crear límite' }).click();

    await expect(dialog).toBeHidden();
    await expect(panel).toContainText('Alimentación');
    await expect(panel).toContainText('Te quedan');

    await page.reload();
    await expect(page.locator('[data-panel="budgets"]')).toContainText('Alimentación');
  });

  test('enfoca la peor categoría y cambia el detalle al pulsar un chip', async ({ page }) => {
    await seedDemo(page);
    const panel = page.locator('[data-panel="budgets"]');

    const addLimit = async (category: string, amount: string) => {
      await panel.getByRole('button', { name: 'Añadir límite' }).click();
      const dialog = page.getByRole('dialog', { name: 'Nuevo límite' });
      await dialog.getByRole('combobox', { name: 'Categoría' }).click();
      await page.getByRole('option', { name: category, exact: true }).click();
      await dialog.getByLabel(/Importe del límite/).fill(amount);
      await dialog.getByRole('button', { name: 'Crear límite' }).click();
      await expect(dialog).toBeHidden();
    };

    await addLimit('Alimentación', '400');
    await addLimit('Ocio', '10');

    const focus = panel.locator('[data-budget-focus]');
    const bar = panel.locator('[data-budget-category-bar]');
    await expect(focus).toContainText('Ocio');
    await expect(focus).toContainText(/de .* %/);
    await expect(bar).toHaveAttribute('data-budget-category-bar', 'Ocio');
    await expect(bar).toHaveAttribute('aria-label', /Ocio: .*superado un/);

    await panel.getByRole('button', { name: /^Alimentación, dentro del límite/ }).click();
    await expect(focus).toContainText('Alimentación');
    await expect(focus).toContainText(/de .* %/);
    await expect(panel.locator('[data-budget-category-bar]')).toHaveAttribute(
      'data-budget-category-bar',
      'Alimentación',
    );
  });

  test('edita y elimina un límite desde su detalle', async ({ page }) => {    await seedDemo(page);
    const panel = page.locator('[data-panel="budgets"]');
    await panel.getByRole('button', { name: 'Añadir límite' }).click();

    const dialog = page.getByRole('dialog', { name: 'Nuevo límite' });
    await dialog.getByLabel(/Importe del límite/).fill('300');
    await dialog.getByRole('button', { name: 'Crear límite' }).click();
    await expect(panel).toContainText('Alimentación');

    await panel.getByRole('button', { name: 'Editar límite de Alimentación' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar límite' });
    await edit.getByLabel(/Importe del límite/).fill('500');
    await edit.getByRole('button', { name: 'Guardar' }).click();
    await expect(edit).toBeHidden();

    await panel.getByRole('button', { name: 'Editar límite de Alimentación' }).click();
    const remove = page.getByRole('dialog', { name: 'Editar límite' });
    await remove.getByRole('button', { name: 'Eliminar' }).click();
    await expect(remove.getByRole('alert')).toContainText('¿Eliminar el límite de Alimentación?');
    await remove.getByRole('button', { name: 'Eliminar límite' }).click();
    await expect(page.getByRole('dialog', { name: 'Editar límite' })).toBeHidden();
    await expect(panel).toContainText('Fija un techo por categoría');
  });

  test('añade una categoría con color y la usa en los límites', async ({ page }) => {
    await seedDemo(page);
    const breakdown = page.locator('[data-panel="category-breakdown"]');
    await breakdown.getByRole('button', { name: 'Configurar' }).click();

    const dialog = page.getByRole('dialog', { name: 'Categorías' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Nueva categoría/ }).click();
    await dialog.getByLabel('Nombre').fill('Mascotas');
    await dialog
      .getByRole('group', { name: 'Color de la nueva categoría' })
      .getByRole('button', { name: 'Color Oliva' })
      .click();
    await dialog.getByRole('button', { name: 'Añadir' }).click();
    await expect(dialog).toContainText('Mascotas');
    await dialog.getByRole('button', { name: 'Cerrar' }).last().click();
    await expect(dialog).toBeHidden();

    const panel = page.locator('[data-panel="budgets"]');
    await panel.getByRole('button', { name: 'Añadir límite' }).click();
    const budget = page.getByRole('dialog', { name: 'Nuevo límite' });
    await budget.getByRole('combobox', { name: 'Categoría' }).click();
    await expect(page.getByRole('option', { name: 'Mascotas' })).toBeVisible();
    await page.keyboard.press('Escape');
    await budget.getByRole('button', { name: 'Cancelar' }).click();

    await page.reload();
    await page.locator('[data-panel="category-breakdown"]').getByRole('button', { name: 'Configurar' }).click();
    const reloaded = page.getByRole('dialog', { name: 'Categorías' });
    await reloaded.getByRole('button', { name: 'Mascotas' }).click();
    await reloaded.getByRole('button', { name: 'Eliminar Mascotas' }).click();
    await reloaded.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(reloaded).not.toContainText('Mascotas');
  });
});
