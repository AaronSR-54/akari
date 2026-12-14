import { expect, test } from './base';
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
    await budget.getByRole('button', { name: 'Cerrar' }).click();

    await page.reload();
    await page.locator('[data-panel="category-breakdown"]').getByRole('button', { name: 'Configurar' }).click();
    const reloaded = page.getByRole('dialog', { name: 'Categorías' });
    await reloaded.getByRole('button', { name: 'Mascotas' }).click();
    await reloaded.getByRole('button', { name: 'Eliminar Mascotas' }).click();
    await reloaded.getByRole('button', { name: 'Eliminar', exact: true }).click();
    await expect(reloaded).not.toContainText('Mascotas');
  });

  test('en viewport estrecho los chips caben en una línea y dejan el +N visible', async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 640, 'Solo viewport estrecho');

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
    await addLimit('Compras', '200');
    await addLimit('Transporte', '80');

    const row = panel.locator('[data-budget-chips]');
    await expect(row).toBeVisible();
    const more = panel.locator('[data-budget-more]');
    await expect(more).toBeVisible();

    const boxes = await panel
      .locator('[data-budget-chip], [data-budget-more]')
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const rect = node.getBoundingClientRect();
          return { x: Math.round(rect.x), y: Math.round(rect.y), height: Math.round(rect.height) };
        }),
      );
    // Todos los chips comparten fila: nada de una segunda línea.
    expect(new Set(boxes.map((box) => box.y)).size).toBe(1);
    const rowBox = await row.boundingBox();
    expect(rowBox?.height ?? 0).toBeLessThanOrEqual(Math.max(...boxes.map((box) => box.height)) + 4);
    // La fila cabe en el ancho del panel sin desbordar la vista.
    expect(rowBox?.width ?? 0).toBeLessThanOrEqual((page.viewportSize()?.width ?? 0) - 16);

    await more.click();
    const dialog = page.getByRole('dialog', { name: 'Todos los límites' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Editar límite/ })).toHaveCount(4);
  });

  test('adapta el número de chips al ancho disponible de la fila', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const panel = page.locator('[data-panel="budgets"]');
    const row = panel.locator('[data-budget-chips]');
    const chips = row.locator('[data-budget-chip]');
    const more = row.locator('[data-budget-more]');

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
    await addLimit('Compras', '200');
    await addLimit('Transporte', '80');

    // En escritorio caben las cuatro categorías sin chip de desbordamiento.
    await expect(chips).toHaveCount(4);
    await expect(more).toHaveCount(0);

    // Al estrechar la fila, solo quedan las que caben y aparece el «+N».
    await page.setViewportSize({ width: 320, height: 800 });
    await expect.poll(async () => chips.count()).toBeLessThan(4);
    await expect(more).toBeVisible();
    const boxes = await row
      .locator('[data-budget-chip], [data-budget-more]')
      .evaluateAll((nodes) =>
        nodes.map((node) => Math.round(node.getBoundingClientRect().y)),
      );
    expect(new Set(boxes).size).toBe(1);
    const rowBox = await row.boundingBox();
    expect(rowBox?.width ?? 0).toBeLessThanOrEqual(320 - 16);

    // Al volver a ensanchar, vuelven a caber todas.
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(chips).toHaveCount(4);
    await expect(more).toHaveCount(0);
  });
});
