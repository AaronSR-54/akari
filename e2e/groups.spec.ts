import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { chooseOption, seedDemo } from './helpers';

async function openNewExpense(page: Page) {
  await page
    .getByRole('button', { name: 'Registrar gasto' })
    .filter({ visible: true })
    .first()
    .click();
  return page.getByRole('dialog', { name: 'Nuevo gasto grupal' });
}

test.describe('gastos grupales', () => {
  test('liquida un grupo y conserva el historial', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos');
    await page.getByRole('link', { name: /Piso compartido/ }).click();
    await expect(page.getByRole('heading', { name: 'Piso compartido' })).toBeVisible();
    const position = page.locator('[data-panel="group-position"]');
    await expect(position).toContainText('Debes');
    await expect(position.getByText(/50,00/).first()).toBeVisible();

    await page.getByRole('button', { name: 'Gestionar miembros' }).click();
    const members = page.getByRole('dialog', { name: 'Miembros y roles' });
    await expect(members).toBeVisible();
    await chooseOption(page, 'Rol de Luis', 'Administración');
    await expect(page.getByText('Rol actualizado')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(members).toBeHidden();

    await page.getByRole('button', { name: 'Marcar saldada' }).first().click();
    await expect(page.getByText('Transferencia saldada')).toBeVisible();
    await expect(position).toContainText('Debes');
    await expect(position.getByText(/20,00/).first()).toBeVisible();
    await expect(page.getByText(/Luis → Ana/)).toBeVisible();

    const dialog = await openNewExpense(page);
    await dialog.getByLabel('Concepto').fill('Taxi');
    await dialog.getByLabel('Importe').fill('30');
    const dateTrigger = dialog.getByRole('button', { name: 'Fecha' });
    await dateTrigger.click();
    await page
      .getByRole('dialog', { name: 'Fecha' })
      .getByRole('button', { name: /^12 / })
      .click();
    const pickedDate = ((await dateTrigger.textContent()) ?? '').trim();
    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('Taxi')).toBeVisible();
    await expect(page.getByText(/30,00/).first()).toBeVisible();
    const taxiRow = page.getByRole('button', { name: 'Ver detalle de Taxi' });
    await expect(taxiRow.getByText('Pagó Ana · 3 participantes')).toBeVisible();
    const pickedDay = pickedDate.split(' ')[0];
    await expect(taxiRow.getByText(new RegExp(`^${pickedDay} `))).toBeVisible();
  });

  test('crea un grupo y valida que haya dos miembros', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos');
    await page
      .getByRole('button', { name: 'Crear grupo' })
      .filter({ visible: true })
      .first()
      .click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo grupo' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Nombre del grupo').fill('Viaje');
    await expect(dialog.getByRole('textbox', { name: 'Tú', exact: true })).toHaveValue('Marta');
    await expect(dialog.getByRole('textbox', { name: 'Tú', exact: true })).toHaveAttribute(
      'readonly',
    );
    await dialog.getByRole('textbox', { name: 'Miembro 2', exact: true }).fill('Luis');
    await dialog.getByRole('button', { name: 'Crear grupo' }).click();
    const incomeStep = page.getByRole('dialog', { name: 'Selecciona los ingresos' });
    await expect(incomeStep).toBeVisible();
    await incomeStep.getByRole('button', { name: 'Guardar y continuar' }).click();
    await expect(page).toHaveURL(/\/grupos\/grp_/);
    await expect(page.getByRole('heading', { name: 'Viaje' })).toBeVisible();
    await page.getByRole('button', { name: 'Gestionar miembros' }).click();
    const membersDialog = page.getByRole('dialog', { name: 'Miembros y roles' });
    await expect(membersDialog.getByText('Tú', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(membersDialog).toBeHidden();

    await page.getByRole('button', { name: 'Añadir miembro' }).click();
    const addMember = page.getByRole('dialog', { name: 'Añadir miembro' });
    await expect(addMember).toBeVisible();
    await expect(addMember.getByText('Tu invitación')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(addMember).toBeHidden();

    const expense = await openNewExpense(page);
    await expense.getByLabel('Concepto').fill('Taxi');
    await expense.getByLabel('Importe').fill('30');
    await expense.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.locator('[data-panel="group-position"]')).toContainText('Te deben');
    await expect(page.getByText(/15,00/).first()).toBeVisible();
  });

  test('el reparto porcentual avisa si no suma 100', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos/demo-grp-flat');
    const dialog = await openNewExpense(page);
    await dialog
      .getByRole('tablist', { name: 'Reparto' })
      .getByRole('tab', { name: 'Porcentaje' })
      .click();
    const inputs = dialog.getByLabel(/Porcentaje de /);
    await inputs.nth(0).fill('80');
    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('El concepto es obligatorio')).toBeVisible();

    await dialog.getByLabel('Concepto').fill('Prueba');
    await dialog.getByLabel('Importe').fill('30');
    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText(/Los porcentajes deben sumar 100/)).toBeVisible();
  });

  test('reparte un gasto según el ingreso mensual', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos/demo-grp-flat');
    const dialog = await openNewExpense(page);
    await dialog.getByLabel('Concepto').fill('Compra');
    await dialog.getByLabel('Importe').fill('54');
    await dialog
      .getByRole('tablist', { name: 'Reparto' })
      .getByRole('tab', { name: 'Según ingresos' })
      .click();

    await expect(dialog.getByText('19,80 €')).toBeVisible();
    await expect(dialog.getByText('12,60 €')).toBeVisible();
    await expect(dialog.getByText('21,60 €')).toBeVisible();

    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('Compra')).toBeVisible();
  });

  test('usa los ingresos propios del mes del gasto y el valor manual de un miembro sin cuenta', async ({
    page,
  }) => {
    await seedDemo(page);

    await page.goto('/pagos');
    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const recurrenceDialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await recurrenceDialog.getByRole('tab', { name: 'Ingreso' }).click();
    await recurrenceDialog.getByLabel('Importe').fill('600');
    await recurrenceDialog.getByLabel('Concepto').fill('Extra');
    await recurrenceDialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(recurrenceDialog).toBeHidden();

    await page.goto('/grupos/demo-grp-flat');
    await page.getByRole('button', { name: 'Editar ingresos' }).click();
    const incomes = page.getByRole('dialog', { name: 'Editar ingresos' });
    const martaIncome = incomes.getByRole('region', { name: 'Ingreso de Marta' });
    const extraIncome = martaIncome.getByRole('checkbox', { name: /Extra/ });
    await expect(extraIncome).not.toBeChecked();
    await extraIncome.click();
    await expect(martaIncome.getByText('3.000,00 €')).toBeVisible();
    await incomes.getByRole('button', { name: 'Guardar ingresos' }).click();
    await expect(incomes).toBeHidden();

    await page.goto('/pagos');
    await page.getByRole('link', { name: /Ver detalle de Extra/ }).first().click();
    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar recurrencia' });
    await edit.getByLabel('Importe').fill('900');
    await edit.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(edit).toBeHidden();

    await page.goto('/grupos/demo-grp-flat');
    const october = await openNewExpense(page);
    await october.getByLabel('Concepto').fill('Gasto octubre');
    await october.getByLabel('Importe').fill('54');
    await october.getByRole('button', { name: 'Fecha' }).click();
    const dateDialog = page.getByRole('dialog', { name: 'Fecha' });
    await dateDialog.getByRole('button', { name: 'Mes anterior' }).click();
    await dateDialog.getByRole('button', { name: /^10 / }).click();
    await october
      .getByRole('tablist', { name: 'Reparto' })
      .getByRole('tab', { name: 'Según ingresos' })
      .click();
    await expect(october.getByText('21,60 €')).toBeVisible();
    await expect(october.getByText('19,80 €')).toBeVisible();
    await expect(october.getByText('12,60 €')).toBeVisible();
    await october.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('Gasto octubre')).toBeVisible();

    const november = await openNewExpense(page);
    await november.getByLabel('Concepto').fill('Gasto noviembre');
    await november.getByLabel('Importe').fill('69');
    await november
      .getByRole('tablist', { name: 'Reparto' })
      .getByRole('tab', { name: 'Según ingresos' })
      .click();
    await expect(november.getByText('33,00 €')).toBeVisible();
    await expect(november.getByText('22,00 €')).toBeVisible();
    await expect(november.getByText('14,00 €')).toBeVisible();
    await november.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('Gasto noviembre')).toBeVisible();

    await page.getByRole('button', { name: 'Gestionar miembros' }).click();
    const membersAgain = page.getByRole('dialog', { name: 'Miembros y roles' });
    const anaIncome = membersAgain.getByLabel('Ingreso mensual de Ana');
    await anaIncome.fill('1000');
    await anaIncome.press('Enter');
    await expect(page.getByText('Ingreso actualizado')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(membersAgain).toBeHidden();

    const manualExpense = await openNewExpense(page);
    await manualExpense.getByLabel('Concepto').fill('Gasto manual');
    await manualExpense.getByLabel('Importe').fill('57');
    await manualExpense
      .getByRole('tablist', { name: 'Reparto' })
      .getByRole('tab', { name: 'Según ingresos' })
      .click();
    await expect(manualExpense.getByText('10,00 €')).toBeVisible();
    await expect(manualExpense.getByText('14,00 €')).toBeVisible();
    await expect(manualExpense.getByText('33,00 €')).toBeVisible();
  });

  test('edita un gasto del grupo desde su fila', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos/demo-grp-flat');

    await page.getByRole('button', { name: 'Ver detalle de Cena del piso' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar gasto' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel(/^Concepto/)).toHaveValue('Cena del piso');
    await expect(dialog.getByLabel(/^Importe/)).toHaveValue('90,00');

    await dialog.getByLabel(/^Concepto/).fill('Cena del piso (editada)');
    await dialog.getByLabel(/^Importe/).fill('60');
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Gasto actualizado')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Ver detalle de Cena del piso (editada)' }),
    ).toBeVisible();
    await expect(page.getByText(/60,00/).first()).toBeVisible();
  });

  test('convierte una divisa y conserva el importe original', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/grupos/demo-grp-flat');
    const dialog = await openNewExpense(page);
    await dialog.getByLabel('Concepto').fill('Hotel');
    await dialog.getByLabel('Importe').fill('100');
    await chooseOption(page, 'Divisa del gasto', 'Dólar (USD)');
    await dialog.getByLabel(/Tipo de cambio/).fill('0,9');
    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    await expect(page.getByText('Hotel').first()).toBeVisible();
    await expect(page.getByText(/Original: 100,00/)).toBeVisible();
    await expect(page.getByText(/tipo 0.9/)).toBeVisible();
  });
});
