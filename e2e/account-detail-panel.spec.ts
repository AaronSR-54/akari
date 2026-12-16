import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { openIndividualMovement, openNewAccount, seedDemo, startEmpty } from './helpers';

async function openFirstAccount(page: Page) {
  await page.locator('a[data-account]').first().click();
  await expect(page).toHaveURL(/\/cuentas\//);
}

function accountTrigger(page: Page) {
  return page
    .getByRole('button', { name: 'Cuenta diaria', exact: true })
    .filter({ visible: true })
    .first();
}

test.describe('panel de cuenta', () => {
  test('cambia de cuenta desde el selector en escritorio', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    await expect(
      page.getByRole('heading', { name: 'Cuenta diaria', exact: true }).first(),
    ).toBeVisible();
    await expect(page.locator('[data-breadcrumb]')).toHaveCount(0);
    await expect(page.getByText(/^Actualizada/)).toHaveCount(0);
    await expect(page.getByText('Saldo actual', { exact: true })).toBeVisible();

    await accountTrigger(page).click();
    const listbox = page.getByRole('listbox', { name: 'Cuentas' });
    await expect(listbox).toBeVisible();
    await expect(listbox.locator('[data-account]')).toHaveCount(3);
    await expect(listbox.getByText('Saldo disponible')).toHaveCount(0);
    await expect(listbox.getByText('Al día')).toHaveCount(0);
    await expect(listbox.getByText(/^Actualizada/)).toHaveCount(0);
    const cardX = await listbox.locator('[data-account]').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().x),
    );
    expect(new Set(cardX).size).toBe(1);
    await listbox.getByRole('option', { name: /Cuenta conjunta/ }).click();
    await expect(page.getByRole('heading', { name: 'Cuenta conjunta', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('listbox', { name: 'Cuentas' })).toHaveCount(0);
  });

  test('abre el selector al pulsar sobre toda la cuenta y responde al hover', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    const trigger = () =>
      page.getByRole('button', { name: 'Cuenta diaria', exact: true }).filter({ visible: true }).first();
    const fondo = () => trigger().evaluate((el) => getComputedStyle(el).backgroundColor);
    const fondoInicial = await fondo();
    await trigger().hover();
    await expect.poll(fondo).not.toBe(fondoInicial);
    await trigger().click();
    await expect(page.getByRole('listbox', { name: 'Cuentas' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox', { name: 'Cuentas' })).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await trigger().click();
    await expect(page.getByRole('dialog', { name: 'Cambiar de cuenta' })).toBeVisible();
  });

  test('muestra el nombre completo aunque sea largo', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    const nombre = 'Cuenta diaria de gastos compartidos y suscripciones';
    await page.goto('/cuentas/demo-acc-day');
    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await editDialog.getByLabel('Nombre de la cuenta').fill(nombre);
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(/\/cuentas\/demo-acc-day$/);

    const trigger = page
      .getByRole('button', { name: nombre, exact: true })
      .filter({ visible: true })
      .first();
    await expect(trigger).toBeVisible();
    const etiqueta = trigger.getByText(nombre, { exact: true });
    expect(
      await etiqueta.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  });

  test('muestra el banco junto al nombre y no en cada movimiento', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    const heading = () =>
      page.getByRole('heading', { name: 'Cuenta diaria', exact: true }).filter({ visible: true }).first();
    await expect(heading().locator('..').locator('[data-bank="bbva"]')).toBeVisible();

    const row = page.getByRole('button', { name: /Cena con amigos/ }).first();
    await expect(row).toBeVisible();
    await expect(row.locator('[data-bank]')).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(heading().locator('..').locator('[data-bank="bbva"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /Cena con amigos/ }).first().locator('[data-bank]')).toHaveCount(0);
  });

  test('cambia de cuenta desde el modal en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    await openFirstAccount(page);

    await accountTrigger(page).click();
    const dialog = page.getByRole('dialog', { name: 'Cambiar de cuenta' });
    await expect(dialog).toBeVisible();
    const sheet = await dialog.boundingBox();
    expect(sheet).not.toBeNull();
    expect(Math.round(sheet!.y + sheet!.height)).toBe(844);
    expect(sheet!.height).toBeLessThanOrEqual(844 * 0.9 + 2);
    await dialog.getByRole('option', { name: /Cuenta conjunta/ }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Cuenta conjunta', exact: true }).first()).toBeVisible();
  });

  test('muestra solo el saldo actual y el balance del mes', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    await expect(page.getByText('Saldo actual', { exact: true })).toBeVisible();
    const amount = page.locator('[data-hero="balance"]').locator('span').first();
    const label = page.locator('[data-hero="balance"] p').first();
    const amountBox = await amount.boundingBox();
    const labelBox = await label.boundingBox();
    expect(amountBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(labelBox!.y).toBeGreaterThan(amountBox!.y);
    await expect(page.getByText('Saldo estimado a fin de mes', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Movimientos del mes', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Evolución del mes')).toHaveCount(0);
    const balanceCard = page.locator('[data-hero="month-summary"]');
    await expect(balanceCard.getByRole('heading', { name: 'Balance del mes' })).toBeVisible();
    await expect(balanceCard.getByText(/Saldo real estimado a fin de mes/)).toBeVisible();
    await expect(
      page.getByRole('group', { name: /Saldo de Cuenta diaria por día/ }),
    ).toBeVisible();
  });

  test('fija la columna izquierda y desplaza solo la derecha', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    await expect(page.locator('[data-hero="month"]')).toHaveAttribute('style', /height: \d+px/);

    const boxOf = async (selector: string) => {
      const box = await page.locator(selector).first().boundingBox();
      expect(box).not.toBeNull();
      return box!;
    };
    const chart = await boxOf('[data-hero="month"]');
    const chartSvg = await boxOf('[data-hero="month"] svg');
    const summary = await boxOf('[data-hero="month-summary"]');
    const details = await boxOf('section[aria-labelledby="detalles-cuenta"]');
    const movements = await boxOf('[data-hero="recent"]');
    const plans = await boxOf('[data-panel="installments"]');
    const recurrences = await boxOf('section[aria-labelledby="recurrentes"]');

    expect(chart.x).toBeLessThan(movements.x);
    expect(Math.abs(chartSvg.x + chartSvg.width - movements.x)).toBeLessThan(2);
    expect(details.x).toBeLessThan(movements.x);
    expect(details.y).toBeGreaterThanOrEqual(summary.y + summary.height);
    expect(plans.y).toBeLessThan(recurrences.y);
    await expect(page.getByRole('button', { name: 'Registrar cuota' })).toHaveCount(0);

    const main = page.locator('[data-shell-scroll]');
    const right = page.locator('[data-account-column="right"]');
    const left = page.locator('[data-account-column="left"]');
    await expect(main).toHaveCSS('overflow-y', 'auto');
    await expect(main).toHaveCSS('padding-top', '72px');
    await expect(right).toHaveCSS('overflow-y', 'visible');

    const leftBefore = await left.boundingBox();
    await main.evaluate((node) => {
      node.scrollTop = Math.round((node.scrollHeight - node.clientHeight) / 2);
    });
    await page.waitForTimeout(150);
    const maskMid = await right.evaluate((node) => getComputedStyle(node).maskImage);
    expect(maskMid).toContain('gradient');
    await main.evaluate((node) => {
      node.scrollTop = node.scrollHeight;
    });
    await page.waitForTimeout(150);
    const leftAfter = await left.boundingBox();
    const chartAfter = await page.locator('[data-hero="month"]').boundingBox();
    const movementsAfter = await page.locator('[data-hero="recent"]').boundingBox();
    expect(leftBefore).not.toBeNull();
    expect(leftAfter).not.toBeNull();
    expect(chartAfter).not.toBeNull();
    expect(movementsAfter).not.toBeNull();
    expect(Math.abs(leftAfter!.y - leftBefore!.y)).toBeLessThan(1);
    expect(Math.abs(chartAfter!.height - chart.height)).toBeLessThan(1);
    expect(movementsAfter!.y).toBeLessThan(movements.y);

    const maskAtEnd = await right.evaluate((node) => getComputedStyle(node).maskImage);
    expect(maskAtEnd).toBe('none');

    const detailsEnd = await page
      .locator('section[aria-labelledby="detalles-cuenta"]')
      .boundingBox();
    const recurrencesEnd = await page
      .locator('section[aria-labelledby="recurrentes"]')
      .boundingBox();
    expect(detailsEnd).not.toBeNull();
    expect(recurrencesEnd).not.toBeNull();
    expect(
      Math.abs(
        detailsEnd!.y + detailsEnd!.height - (recurrencesEnd!.y + recurrencesEnd!.height),
      ),
    ).toBeLessThanOrEqual(1);
  });

  test('añade movimiento, plazo y recurrencia desde el detalle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openFirstAccount(page);

    const movementDialog = await openIndividualMovement(page);
    await movementDialog.getByLabel('Importe').fill('25');
    await movementDialog.getByLabel('Concepto').fill('Café de prueba');
    await movementDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(page.getByText('Movimiento guardado').first()).toBeVisible();
    await expect(movementDialog).toHaveCount(0);

    await page.getByRole('button', { name: 'Añadir plazo' }).click();
    const planDialog = page.getByRole('dialog', { name: 'Nuevo plan de plazos' });
    await expect(planDialog).toBeVisible();
    await planDialog.getByLabel('Concepto').fill('Portátil de prueba');
    await planDialog.getByLabel('Importe total').fill('300');
    await planDialog.getByLabel('Número de cuotas').fill('3');
    await planDialog.getByRole('button', { name: 'Crear plan' }).click();
    await expect(page.getByText('Plan de plazos creado')).toBeVisible();
    await expect(
      page.getByRole('progressbar', { name: 'Portátil de prueba: 0 de 3' }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Añadir recurrente' }).click();
    const recurrenceDialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await expect(recurrenceDialog).toBeVisible();
    await recurrenceDialog.getByLabel('Importe').fill('12,99');
    await recurrenceDialog.getByLabel('Concepto').fill('Suscripción de prueba');
    await recurrenceDialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(page.getByText('Recurrencia creada')).toBeVisible();
    await expect(page.getByText('Suscripción de prueba')).toBeVisible();
  });

  test('en móvil el alta de movimiento vive en el pie del panel', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    await openFirstAccount(page);

    const addButtons = page
      .locator('[data-hero="recent"]')
      .getByRole('button', { name: 'Añadir movimiento' })
      .filter({ visible: true });
    await expect(addButtons).toHaveCount(1);
    await openIndividualMovement(page, addButtons.first());
  });

  test('edita y elimina una cuenta desde el detalle con modales', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await openNewAccount(page);

    await page.getByLabel('Nombre de la cuenta').fill('Temporal');
    await page.getByLabel('Saldo inicial').fill('100');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await expect(page.getByText('Detalles de la cuenta')).toBeVisible();

    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await editDialog.getByRole('button', { name: 'Eliminar cuenta' }).click();
    const confirm = page.getByRole('dialog', { name: 'Eliminar cuenta' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Eliminar cuenta' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: /Temporal/ })).toHaveCount(0);
  });


  test('actualiza el saldo actual sin que los movimientos anteriores lo alteren', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startEmpty(page);
    await openNewAccount(page);

    await page.getByLabel('Nombre de la cuenta').fill('Temporal');
    await page.getByLabel('Saldo inicial').fill('100');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    const accountUrl = page.url();
    const balance = () => page.locator('[data-hero="balance"]');
    const openEdit = async () => {
      await page.getByRole('button', { name: 'Editar' }).click();
      const dialog = page.getByRole('dialog', { name: 'Editar cuenta' });
      await expect(dialog).toBeVisible();
      return dialog;
    };

    const dialog = await openIndividualMovement(page);
    await dialog.getByLabel('Importe').fill('20');
    await dialog.getByLabel('Concepto').fill('Café');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Movimiento guardado').first()).toBeVisible();
    await expect(balance()).toContainText('80,00');

    let editDialog = await openEdit();
    await expect(editDialog.getByLabel('Saldo actual')).toHaveValue('80,00');
    await editDialog.getByLabel('Saldo actual').fill('500');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(accountUrl);
    await expect(balance()).toContainText('500,00');

    const nextDialog = await openIndividualMovement(page);
    await nextDialog.getByLabel('Importe').fill('10');
    await nextDialog.getByLabel('Concepto').fill('Bus');
    await nextDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(nextDialog).toBeHidden();
    await expect(page.getByText('Movimiento guardado').first()).toBeVisible();
    await expect(balance()).toContainText('490,00');

    editDialog = await openEdit();
    await editDialog.getByLabel('Nombre de la cuenta').fill('Temporal renombrada');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(accountUrl);
    await expect(balance()).toContainText('490,00');

    editDialog = await openEdit();
    await editDialog.getByLabel('Saldo actual').fill('-50');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(balance()).toContainText('−50,00');

    editDialog = await openEdit();
    await expect(editDialog.getByLabel('Saldo actual')).toHaveValue('-50,00');
    await editDialog.getByLabel('Nombre de la cuenta').fill('Temporal con negativo');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(balance()).toContainText('−50,00');
  });
});
