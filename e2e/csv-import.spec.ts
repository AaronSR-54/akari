import type { Locator, Page } from '@playwright/test';
import { expect, test } from './base';
import { E2E_NOW } from './clock';
import {
  chooseOption,
  openIndividualMovement,
  openNewAccount,
  startEmpty,
} from './helpers';

async function chooseAccount(page: Page, dialog: Locator, name: string) {
  const trigger = dialog.getByRole('combobox', { name: /Cuenta destino/ });
  const triggerBox = await trigger.boundingBox();
  await trigger.click();
  const listbox = page
    .getByRole('listbox', { name: /Cuenta destino/ })
    .filter({ visible: true })
    .first();
  await expect(listbox).toBeVisible();
  const panelBox = await listbox.boundingBox();
  expect(Math.abs((panelBox?.width ?? 0) - (triggerBox?.width ?? 0))).toBeLessThanOrEqual(1);
  await page
    .getByRole('option', { name: new RegExp(name) })
    .filter({ visible: true })
    .first()
    .click();
}

async function pickNextMonthDay(page: Page, field: string, day: number) {
  const trigger = page.getByRole('button', { name: new RegExp(`^${field}`) });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: new RegExp(`^${field}`) });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Mes siguiente' }).click();
  await dialog
    .getByRole('button', { name: new RegExp(`^${String(day).padStart(2, '0')} `) })
    .first()
    .click();
  await expect(dialog).toHaveCount(0);
}

async function importSantanderExcel(page: Page, fixture: string, accountName: string) {
  await startEmpty(page);

  await openNewAccount(page);
  await page.getByLabel('Nombre de la cuenta').fill(accountName);
  await page.getByLabel('Saldo inicial').fill('500');
  await page.getByRole('button', { name: 'Guardar cuenta' }).click();
  await expect(page).toHaveURL(/\/cuentas\/acc_/);

  await page.goto('/movimientos');
  await page
    .getByRole('button', { name: 'Importar movimientos' })
    .filter({ visible: true })
    .first()
    .click();

  const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
  await expect(dialog).toBeVisible();
  const viewport = page.viewportSize();
  if ((viewport?.width ?? 0) < 768) {
    const box = await dialog.boundingBox();
    expect(box?.height ?? 0).toBeLessThanOrEqual(viewport!.height * 0.9 + 2);
    expect(box?.height ?? 0).toBeGreaterThan(200);
  }
  await chooseAccount(page, dialog, accountName);

  await page.getByLabel('Archivo de movimientos').setInputFiles(fixture);

  await expect(dialog.getByText('2 listos')).toBeVisible();
  await expect(dialog.getByText('Compra supermercado')).toBeVisible();
  await expect(dialog.getByText('Nómina')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Confirmar' })).toBeEnabled();

  await dialog.getByRole('button', { name: 'Confirmar' }).click();

  await expect(dialog.getByText('Importación completada')).toBeVisible();
  await expect(dialog.getByText('Importados')).toBeVisible();

  await dialog.getByRole('button', { name: 'Ver movimientos' }).click();
  await expect(page).toHaveURL(/\/movimientos/);
  await expect(
    page.getByText('Compra supermercado').filter({ visible: true }).first(),
  ).toBeVisible();
  await expect(page.getByText('Nómina').filter({ visible: true }).first()).toBeVisible();
  await expect(
    page
      .locator('[data-movements-list]:visible tr')
      .filter({ hasText: 'Nómina' })
      .first()
      .locator('[data-amount]'),
  ).toContainText('+2.000,00');
}

test.describe('importación de CSV', () => {
  test('importa los movimientos de un archivo bancario desde Movimientos', async ({ page }) => {
    await startEmpty(page);

    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta importada');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    await page.goto('/movimientos');
    await page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first()
      .click();

    const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
    await expect(dialog).toBeVisible();
    await chooseAccount(page, dialog, 'Cuenta importada');

    await page.getByLabel('Archivo de movimientos').setInputFiles('e2e/fixtures/banco-bbva.csv');

    await expect(dialog.getByText('2 listos')).toBeVisible();
    await expect(dialog.getByText('Los movimientos se guardarán en esta cuenta')).toBeVisible();
    await expect(dialog.locator('[data-day-card] [data-bank]')).toHaveCount(0);
    await expect(dialog.getByText('Compra supermercado')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Confirmar' })).toBeEnabled();

    await dialog.getByRole('button', { name: 'Confirmar' }).click();

    await expect(dialog.getByText('Importación completada')).toBeVisible();
    await expect(dialog.getByText('Importados')).toBeVisible();

    await dialog.getByRole('button', { name: 'Ver movimientos' }).click();
    await expect(page).toHaveURL(/\/movimientos/);
    await expect(
      page.getByText('Compra supermercado').filter({ visible: true }).first(),
    ).toBeVisible();
    await expect(page.getByText('Nómina').filter({ visible: true }).first()).toBeVisible();
    await expect(
      page
        .locator('[data-movements-list]:visible tr')
        .filter({ hasText: 'Nómina' })
        .first()
        .locator('[data-amount]'),
    ).toContainText('+2.000,00');
  });

  test('permite editar la categoría de una fila antes de importar', async ({ page }) => {
    await startEmpty(page);

    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta categorías');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    await page.goto('/movimientos');
    await page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first()
      .click();

    const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
    await chooseAccount(page, dialog, 'Cuenta categorías');
    await page.getByLabel('Archivo de movimientos').setInputFiles('e2e/fixtures/banco-bbva.csv');
    await expect(dialog.getByText('2 listos')).toBeVisible();

    const category = dialog.getByRole('combobox', { name: 'Categoría de Compra supermercado' });
    await expect(category).toHaveAttribute('data-value', 'Alimentación');
    const categoryBox = await category.boundingBox();
    await category.click();

    const panel = page.getByRole('listbox', { name: 'Categoría de Compra supermercado' });
    await expect(panel).toBeVisible();
    const panelMetrics = await panel.evaluate((element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      rect: element.getBoundingClientRect().toJSON(),
    }));
    const viewport = page.viewportSize();
    // Si el alto es justo se permite scroll, pero nunca más de una fila.
    expect(panelMetrics.scrollHeight - panelMetrics.clientHeight).toBeLessThanOrEqual(48);
    expect(panelMetrics.rect.left).toBeGreaterThanOrEqual(8);
    expect(panelMetrics.rect.right).toBeLessThanOrEqual((viewport?.width ?? 0) - 8);
    if ((viewport?.width ?? 0) >= 768) {
      expect(Math.abs(panelMetrics.rect.left - (categoryBox?.x ?? 0))).toBeLessThanOrEqual(1);
      expect(panelMetrics.rect.width).toBeLessThan(400);
    }

    const adjustButton = dialog.getByRole('button', { name: 'Ajustar mapeo' });
    const primaryButton = dialog.getByRole('button', { name: 'Confirmar' });
    await expect(dialog.getByRole('button', { name: 'Cancelar' })).toHaveCount(0);
    const previewScroll = dialog.locator('[data-preview-scroll]');
    const [adjustBox, primaryBox, scrollBox, dialogBox] = await Promise.all([
      adjustButton.boundingBox(),
      primaryButton.boundingBox(),
      previewScroll.boundingBox(),
      dialog.boundingBox(),
    ]);
    expect(adjustBox?.y ?? 0).toBeGreaterThanOrEqual(
      (scrollBox?.y ?? 0) + (scrollBox?.height ?? 0),
    );
    if ((viewport?.width ?? 0) < 768) {
      expect(
        Math.abs(
          (adjustBox?.x ?? 0) +
            (adjustBox?.width ?? 0) / 2 -
            ((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0) / 2),
        ),
      ).toBeLessThanOrEqual(1);
    } else {
      expect(Math.abs((adjustBox?.y ?? 0) - (primaryBox?.y ?? 0))).toBeLessThanOrEqual(1);
      expect(adjustBox?.x ?? 0).toBeLessThan(primaryBox?.x ?? 0);
    }
    expect(
      (primaryBox?.y ?? 0) - ((adjustBox?.y ?? 0) + (adjustBox?.height ?? 0)),
    ).toBeLessThanOrEqual(32);
    const footer = primaryButton.locator('..').locator('..');
    expect(await footer.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe(
      '0px',
    );

    const option = page.getByRole('option', { name: 'Ocio', exact: true });
    await expect(option.locator('[style*="--color-chart-5"]')).toHaveCount(1);
    await option.click();
    await expect(category).toHaveAttribute('data-value', 'Ocio');

    await dialog.getByRole('button', { name: 'Confirmar' }).click();
    await expect(dialog.getByText('Importación completada')).toBeVisible();
    await dialog.getByRole('button', { name: 'Ver movimientos' }).click();
    await expect(page).toHaveURL(/\/movimientos/);

    const row = page
      .locator('[data-movements-list]:visible tr')
      .filter({ hasText: 'Compra supermercado' })
      .first();
    await expect(row.getByText('Ocio')).toBeVisible();
  });

  test('asocia una fila a un gasto existente y la recuerda', async ({ page }) => {
    await startEmpty(page);

    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta asociada');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    const movementDialog = await openIndividualMovement(page);
    await movementDialog.getByLabel('Importe').fill('12,50');
    await movementDialog.getByLabel('Concepto').fill('Compra supermercado');
    await chooseOption(page, 'Categoría', 'Alimentación');
    await movementDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(movementDialog).toBeHidden();

    const csv = {
      name: 'asociacion.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Fecha;Concepto;Importe;Disponible\n01/02/2026;Compra supermercado enero;12,50;100,00',
      ),
    };

    await page.goto('/movimientos');
    await page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first()
      .click();

    const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
    await chooseAccount(page, dialog, 'Cuenta asociada');
    await page.getByLabel('Archivo de movimientos').setInputFiles(csv);
    await expect(dialog.getByText('1 listo')).toBeVisible();

    await dialog.getByRole('button', { name: 'Asociar a gasto o recurrencia' }).click();
    await expect(dialog.getByText('Asociar fila del extracto')).toBeVisible();
    const matchPopover = dialog.getByRole('group', {
      name: 'Asociar a un movimiento o recurrencia',
    });
    await expect(matchPopover).toBeVisible();
    await expect(
      page.getByRole('dialog', { name: 'Asociar a un gasto o recurrencia' }),
    ).toHaveCount(0);
    await matchPopover.getByRole('button', { name: /Compra supermercado/ }).click();

    await expect(dialog.getByText('Asociado a un gasto', { exact: true })).toBeVisible();
    await expect(dialog.getByText('0 listos')).toBeVisible();

    await dialog.getByRole('button', { name: 'Cerrar' }).click();

    await page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first()
      .click();
    const reopened = page.getByRole('dialog', { name: 'Importar movimientos' });
    await chooseAccount(page, reopened, 'Cuenta asociada');
    await page.getByLabel('Archivo de movimientos').setInputFiles(csv);
    await expect(reopened.getByText('Asociado a un gasto', { exact: true })).toBeVisible();
    await expect(reopened.getByText('0 listos')).toBeVisible();
  });

  test('asocia una fila a una recurrencia y la importa vinculada', async ({ page }) => {
    await startEmpty(page);

    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta Simyo');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    await page.goto('/pagos');
    await page
      .getByRole('button', { name: /recurrente/i })
      .first()
      .click();
    const recurrenceDialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await recurrenceDialog.getByLabel('Importe').fill('3,50');
    await recurrenceDialog.getByLabel('Concepto').fill('Simyo');
    await chooseOption(page, 'Categoría', 'Vivienda');
    await pickNextMonthDay(page, 'Próxima fecha', 15);
    await recurrenceDialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(recurrenceDialog).toBeHidden();

    const nextMonth = new Date(E2E_NOW.getFullYear(), E2E_NOW.getMonth() + 1, 15);
    const date = `${String(nextMonth.getDate()).padStart(2, '0')}/${String(nextMonth.getMonth() + 1).padStart(2, '0')}/${nextMonth.getFullYear()}`;
    const longDate = new Intl.DateTimeFormat('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(nextMonth);
    const csv = {
      name: 'simyo.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        `Fecha;Concepto;Importe;Disponible\n${date};Recibo Simyo, Concepto: Simyo;3,50;100,00`,
      ),
    };

    await page.goto('/movimientos');
    await page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first()
      .click();
    const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
    await chooseAccount(page, dialog, 'Cuenta Simyo');
    await page.getByLabel('Archivo de movimientos').setInputFiles(csv);
    await expect(dialog.getByText('1 listo')).toBeVisible();

    await expect(dialog.getByText('Parece «Simyo»')).toBeVisible();
    await dialog.getByRole('button', { name: /Cambiar asociación/ }).click();
    const matchPopover = dialog.getByRole('group', {
      name: 'Asociar a un movimiento o recurrencia',
    });
    await expect(matchPopover.getByText('Asociar fila del extracto')).toBeVisible();
    await expect(matchPopover.getByText('Recurrencias')).toBeVisible();
    await matchPopover.getByRole('button', { name: /Simyo/ }).click();

    await expect(dialog.getByText(/se importará vinculada/)).toBeVisible();
    await expect(dialog.getByText('1 listo')).toBeVisible();

    await dialog.getByRole('button', { name: 'Confirmar' }).click();
    await expect(dialog.getByText('Importación completada')).toBeVisible();
    await dialog.getByRole('button', { name: 'Ver movimientos' }).click();
    await expect(
      page.getByText('Recibo Simyo, Concepto: Simyo').filter({ visible: true }).first(),
    ).toBeVisible();

    await page.goto('/pagos');
    await page
      .getByRole('link', { name: /Ver detalle de Simyo/ })
      .first()
      .click();
    await expect(page.getByText('Pagos registrados')).toBeVisible();
    await page.getByRole('tab', { name: 'Historial' }).click();
    const history = page.getByRole('tabpanel', { name: 'Historial' });
    await expect(history.getByText(/· 1 pago/)).toBeVisible();
    await expect(history.getByText(longDate, { exact: true })).toBeVisible();
  });

  test('omite los duplicados al volver a importar el mismo archivo', async ({ page }) => {
    await startEmpty(page);

    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta duplicada');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    for (const attempt of [1, 2]) {
      await page.goto('/movimientos');
      await page
        .getByRole('button', { name: 'Importar movimientos' })
        .filter({ visible: true })
        .first()
        .click();

      const dialog = page.getByRole('dialog', { name: 'Importar movimientos' });
      await chooseAccount(page, dialog, 'Cuenta duplicada');
      await page.getByLabel('Archivo de movimientos').setInputFiles('e2e/fixtures/banco-bbva.csv');
      await expect(dialog.getByText(attempt === 1 ? '2 listos' : '0 listos')).toBeVisible();

      if (attempt === 1) {
        await dialog.getByRole('button', { name: 'Confirmar' }).click();
        await expect(dialog.getByText('Importación completada')).toBeVisible();
      } else {
        await expect(dialog.getByText('Duplicado exacto').first()).toBeVisible();
        await expect(
          dialog.getByRole('button', { name: 'Importar igualmente' }).first(),
        ).toBeVisible();
        await expect(dialog.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
      }
    }
  });

  test('importa un extracto Excel .xlsx de Santander con filas de título', async ({ page }) => {
    await importSantanderExcel(page, 'e2e/fixtures/banco-santander.xlsx', 'Cuenta Santander XLSX');
  });

  test('importa un extracto Excel .xls de Santander con filas de título', async ({ page }) => {
    await importSantanderExcel(page, 'e2e/fixtures/banco-santander.xls', 'Cuenta Santander XLS');
  });
});
