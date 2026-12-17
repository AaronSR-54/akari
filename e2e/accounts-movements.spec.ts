import type { Page } from '@playwright/test';
import { expect, test } from './base';
import {
  chooseOption,
  openIndividualMovement,
  openNewAccount,
  seedDemo,
  startEmpty,
} from './helpers';

function visible(page: Page, text: string | RegExp) {
  return page.getByText(text).filter({ visible: true }).first();
}

/** Acepta la fecha completa de escritorio o la compacta de móvil. */
function dayYearPattern(date: string) {
  const parts = date.split(' ');
  return new RegExp(`${parts[0]} .* ${parts.at(-1)}`);
}

async function openFilters(page: Page) {
  if ((page.viewportSize()?.width ?? 0) >= 768) return;
  const sheet = page.getByRole('dialog', { name: 'Filtros' });
  if (!(await sheet.isVisible().catch(() => false))) {
    await page.getByRole('button', { name: 'Filtros', exact: true }).click();
    await expect(sheet).toBeVisible();
  }
}

async function closeFilters(page: Page) {
  if ((page.viewportSize()?.width ?? 0) >= 768) return;
  const sheet = page.getByRole('dialog', { name: 'Filtros' });
  if (await sheet.isVisible().catch(() => false)) {
    await sheet.getByRole('button', { name: 'Ver movimientos' }).click();
  }
}

async function clearAllFilters(page: Page) {
  await openFilters(page);
  const clear = page.getByRole('button', { name: 'Limpiar filtros' });
  if ((page.viewportSize()?.width ?? 0) < 768) {
    await page
      .getByRole('dialog', { name: 'Filtros' })
      .getByRole('button', { name: 'Limpiar filtros' })
      .click();
  } else {
    await clear.first().click();
  }
  await closeFilters(page);
}

test.describe('cuentas y movimientos', () => {
  test('crea una cuenta, la edita y registra un movimiento', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await expect(page.getByRole('dialog', { name: 'Nueva cuenta' })).toBeVisible();

    await page.getByLabel('Nombre de la cuenta').fill('Ahorro');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await expect(page.getByRole('heading', { name: 'Ahorro' })).toBeVisible();
    await expect(page.getByText(/500,00/).first()).toBeVisible();

    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await editDialog.getByLabel('Saldo actual').fill('600');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await expect(page.getByText(/600,00/).first()).toBeVisible();

    const accountUrl = page.url();
    const dialog = await openIndividualMovement(page);
    await expect(page).toHaveURL(accountUrl);
    await expect(dialog.getByLabel('Cuenta')).toContainText('Ahorro');
    await dialog.getByLabel('Importe').fill('50');
    await dialog.getByLabel('Concepto').fill('Cine');
    await chooseOption(page, 'Categoría', 'Ocio');
    const dateTrigger = dialog.getByRole('button', { name: 'Fecha' });
    await dateTrigger.click();
    await page.getByRole('dialog', { name: 'Fecha' }).getByRole('button', { name: /^15 / }).click();
    const pickedDate = ((await dateTrigger.textContent()) ?? '').trim();
    await expect(dateTrigger).toHaveAttribute('aria-expanded', 'false');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(accountUrl);
    await expect(page.getByText('Movimiento guardado')).toBeVisible();
    await page.getByRole('link', { name: 'Ver todos' }).click();
    await expect(page).toHaveURL(/\/movimientos\?cuenta=/);
    await expect(visible(page, 'Cine')).toBeVisible();
    await visible(page, 'Cine').click();
    await expect(visible(page, dayYearPattern(pickedDate))).toBeVisible();

    await page.goto('/');
    await page.getByText('Ahorro').click();
    // El movimiento con fecha anterior al anclaje del saldo no altera el saldo actual.
    await expect(page.getByText(/600,00/).first()).toBeVisible();
  });

  test('asocia un banco a la cuenta y conserva la elección al editar', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta BBVA');
    await page.getByLabel('Saldo inicial').fill('500');
    const bankTrigger = page.getByLabel('Banco');
    await expect(bankTrigger.locator('[data-bank="other"]')).toBeVisible();
    await bankTrigger.click();
    await expect(
      page.getByRole('option', { name: 'BBVA' }).locator('[data-bank="bbva"]'),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await chooseOption(page, 'Banco', 'BBVA');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);

    const accountUrl = page.url();
    await page.getByRole('button', { name: 'Editar' }).click();
    let editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByLabel('Banco')).toHaveAttribute('data-value', 'bbva');
    await page.keyboard.press('Escape');
    await expect(editDialog).toBeHidden();
    await page.reload();
    await page.getByRole('button', { name: 'Editar' }).click();
    editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByLabel('Banco')).toHaveAttribute('data-value', 'bbva');

    await chooseOption(page, 'Banco', 'Santander');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(accountUrl);
    await page.getByRole('button', { name: 'Editar' }).click();
    editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByLabel('Banco')).toHaveAttribute('data-value', 'santander');
  });

  test('guarda una cuenta sin banco y mantiene el icono genérico', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta sin banco');
    await page.getByLabel('Saldo inicial').fill('500');
    await chooseOption(page, 'Banco', 'Sin banco / Otro');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_[^/]+$/);
    const accountUrl = page.url();

    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(editDialog.getByLabel('Banco')).toHaveAttribute('data-value', 'other');
    await page.keyboard.press('Escape');
    await expect(editDialog).toBeHidden();

    await page.goto(accountUrl);
    const dialog = await openIndividualMovement(page);
    await dialog.getByLabel('Importe').fill('20');
    await dialog.getByLabel('Concepto').fill('Café');
    await chooseOption(page, 'Categoría', 'Alimentación');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Movimiento guardado')).toBeVisible();
    const row = page.getByRole('button', { name: /Café/ }).first();
    await expect(row.locator('[data-bank]')).toHaveCount(0);
  });

  test('valida el saldo inicial obligatorio', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Sin saldo');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page.getByRole('dialog', { name: 'Nueva cuenta' })).toBeVisible();
    await expect(
      page.getByText('El saldo inicial es obligatorio', { exact: true }).first(),
    ).toBeVisible();
  });

  test('filtra, ordena y edita movimientos', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    await expect(page.getByRole('heading', { name: 'Movimientos', exact: true })).toBeVisible();

    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('Cena');
    await expect(visible(page, 'Cena con amigos')).toBeVisible();
    await expect(page.getByText('Alquiler')).toHaveCount(0);

    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('zzz');
    await expect(visible(page, 'Ningún movimiento coincide')).toBeVisible();
    await clearAllFilters(page);
    await expect(visible(page, 'Cena con amigos')).toBeVisible();

    await openFilters(page);
    const tipoTrigger = page
      .getByRole('combobox', { name: 'Tipo' })
      .filter({ visible: true })
      .first();
    await expect(tipoTrigger).toHaveText('Tipo');
    await expect(
      page.getByRole('combobox', { name: 'Categoría' }).filter({ visible: true }).first(),
    ).toHaveText('Categorías');
    await chooseOption(page, 'Tipo', 'Ingresos');
    await expect(tipoTrigger).toHaveText('Ingresos');
    await closeFilters(page);
    await expect(visible(page, 'Nómina')).toBeVisible();
    await expect(page.getByText('Alquiler')).toHaveCount(0);

    await openFilters(page);
    await chooseOption(page, 'Tipo', 'Todos');
    await expect(tipoTrigger).toHaveText('Tipo');
    await closeFilters(page);
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await visible(page, 'Cena con amigos').click();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await page.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar movimiento' });
    await dialog.getByLabel('Concepto').fill('Suscripción música');
    const editDateTrigger = dialog.getByRole('button', { name: 'Fecha' });
    await editDateTrigger.click();
    await page.getByRole('dialog', { name: 'Fecha' }).getByRole('button', { name: /^20 / }).click();
    const editedDate = ((await editDateTrigger.textContent()) ?? '').trim();
    await dialog.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('heading', { name: 'Suscripción música' })).toBeVisible();
    await expect(visible(page, dayYearPattern(editedDate))).toBeVisible();
    await page.goto('/movimientos');
    await expect(visible(page, 'Suscripción música')).toBeVisible();
  });

  test('mantiene la tabla de movimientos legible en escritorio', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    const row = page.getByRole('row').filter({ hasText: 'Cena con amigos' }).first();
    await expect(page.locator('thead')).toHaveCount(0);
    await expect(row.getByRole('cell').first()).toBeVisible();
    expect(await row.getByRole('cell').count()).toBe(2);
    await expect(row.getByRole('cell').first().locator('div').first()).toHaveCSS(
      'font-size',
      '14px',
    );
    const icon = row.getByRole('cell').first().locator('[data-bank="bbva"]');
    await expect(icon).toBeVisible();
    await expect(icon).toHaveCSS('width', '32px');
    const conceptBox = await row.locator('[data-concept]').boundingBox();
    const categoryBox = await row.getByText('Ocio', { exact: true }).boundingBox();
    expect(
      (categoryBox?.y ?? 0) - ((conceptBox?.y ?? 0) + (conceptBox?.height ?? 0)),
    ).toBeGreaterThanOrEqual(0);
    // 1 logo a la izquierda y 2 frases apiladas a la derecha: concepto y categoría comparten x.
    expect(Math.abs((categoryBox?.x ?? 0) - (conceptBox?.x ?? 0))).toBeLessThan(4);
    await expect.poll(async () => Math.round((await row.boundingBox())?.height ?? 0)).toBe(72);

    await expect(page.getByRole('button', { name: 'Siguiente', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Cargar más' })).toHaveCount(0);
  });

  test('alinea el saldo con el listado y mantiene fijo el panel en escritorio', async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, 'Solo con el layout de dos columnas');
    await page.setViewportSize({ width: 1100, height: 900 });
    await seedDemo(page);
    await page.goto('/movimientos');

    const balanceCard = page.locator('[data-balance]');
    const firstDayCard = page.locator('[data-day-card]').first();
    const mainColumn = page.locator('[data-movements-main]');
    const balanceBox = await balanceCard.boundingBox();
    const mainBox = await mainColumn.boundingBox();
    const dayCardBox = await firstDayCard.boundingBox();
    expect(Math.abs((balanceBox?.y ?? 0) - (mainBox?.y ?? 0))).toBeLessThan(4);
    expect(dayCardBox?.y ?? 0).toBeGreaterThan(mainBox?.y ?? 0);

    const panel = page.locator('[data-side-panel]');
    const list = page.locator('[data-movements-list]:visible');
    const beforePanel = await panel.boundingBox();
    const beforeList = await list.boundingBox();
    expect(beforeList?.y ?? 0).toBeGreaterThan(beforePanel?.y ?? 0);

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 700);
    });
    await page.waitForTimeout(200);

    const afterPanel = await panel.boundingBox();
    const afterList = await list.boundingBox();
    const scrollTop = await page.evaluate(
      () => (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTop ?? 0,
    );
    expect(scrollTop).toBeGreaterThan(100);
    expect(Math.abs((afterPanel?.y ?? 0) - (beforePanel?.y ?? 0))).toBeLessThan(8);
    expect(afterList?.y ?? 0).toBeLessThan((beforeList?.y ?? 0) - 100);
  });

  test('alinea el estado vacío con la tarjeta de filtros y la columna izquierda en escritorio', async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 1024, 'Solo con el layout de dos columnas');
    await seedDemo(page);
    await page.goto('/movimientos');
    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('zzz');

    const filterBox = await page.locator('[data-filters-panel]').boundingBox();
    const asideBox = await page.locator('[data-side-panel]').boundingBox();
    const card = page.getByRole('heading', { name: 'Ningún movimiento coincide' }).locator('xpath=../..');
    const cardBox = await card.boundingBox();
    expect(filterBox && asideBox && cardBox).toBeTruthy();
    expect(cardBox?.x ?? 0).toBeGreaterThan((filterBox?.x ?? 0) + (filterBox?.width ?? 0));
    expect(cardBox?.y ?? 0).toBeGreaterThanOrEqual(asideBox?.y ?? 0);
    expect((cardBox?.height ?? 0)).toBeGreaterThan(400);
    expect(
      Math.abs(
        (cardBox?.y ?? 0) +
          (cardBox?.height ?? 0) -
          ((asideBox?.y ?? 0) + (asideBox?.height ?? 0)),
      ),
    ).toBeLessThan(4);
  });

  test('usa una card por día con el encabezado fuera en desktop y franjas en móvil', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    const cards = page.locator('[data-day-card]:visible');
    await expect(cards.first()).toHaveCSS('border-top-width', '1px');
    await expect(cards.first()).toHaveCSS('border-radius', '20px');
    await expect(cards.first()).toHaveCSS('overflow', 'hidden');
    await expect(cards.first()).toHaveCSS('background-color', 'rgb(255, 253, 248)');
    expect(await cards.count()).toBeGreaterThan(1);
    const day = page.locator('[data-day-group]:visible').first();
    await expect(day).toHaveCSS('padding-top', '12px');
    await expect(day).toHaveCSS('padding-bottom', '4px');
    await expect(day).toHaveCSS('position', 'static');
    await expect(day).toHaveCSS('padding-left', '16px');
    const row = page.locator('[data-movements-list]:visible tbody tr:nth-child(2)').first();
    await expect(row).toHaveCSS('border-bottom-width', '0px');
    await expect(row.getByRole('cell').first()).toHaveCSS('padding', '16px');
    await row.hover();
    await expect(row).toHaveCSS('background-color', 'rgb(239, 231, 216)');
  });

  test('permite limpiar los filtros aunque haya resultados', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    const clear = page.getByRole('button', { name: 'Limpiar filtros' });
    await expect(clear).toHaveCount(0);

    await page.getByRole('searchbox', { name: 'Buscar movimientos' }).fill('Cena');
    if ((page.viewportSize()?.width ?? 0) < 768) {
      await openFilters(page);
      const clearInSheet = page
        .getByRole('dialog', { name: 'Filtros' })
        .getByRole('button', { name: 'Limpiar filtros' });
      await expect(clearInSheet).toBeVisible();
      await clearInSheet.click();
      await closeFilters(page);
    } else {
      await expect(clear).toBeVisible();
      await clear.click();
    }

    await expect(page.getByRole('searchbox', { name: 'Buscar movimientos' })).toHaveValue('');
    await expect(clear).toHaveCount(0);
    await expect(visible(page, 'Venta de bici')).toBeVisible();
  });

  test('no fija la etiqueta del día en móvil mientras suben sus movimientos', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, 'La etiqueta no fija es solo móvil');
    await seedDemo(page);
    await page.goto('/movimientos');

    const day = page.locator('[data-movements-list]:visible [data-day-group]').first();
    await expect(day).toHaveCSS('position', 'static');
    const before = await day.boundingBox();

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 400);
    });
    await page.waitForTimeout(200);

    const after = await day.boundingBox();
    expect((before?.y ?? 0) - (after?.y ?? 0)).toBeGreaterThan(380);
  });

  test('oculta la cabecera y fija dinero y filtros en una card ancha al hacer scroll', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'mobile-web', 'Cobertura específica del saldo compacto');
    await seedDemo(page);
    await page.goto('/movimientos');

    const compact = page.locator('[data-balance-compact]');
    const logo = page.getByRole('link', { name: 'akari, ir al resumen' });
    const searchButton = page.getByRole('button', { name: 'Buscar' });
    const profileLink = page.getByRole('link', { name: 'Ajustes' });
    await expect(compact).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Movimientos', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeVisible();
    await expect(logo).toBeVisible();
    await expect(searchButton).toBeVisible();
    await expect(profileLink).toBeVisible();
    const total = await page.locator('[data-balance]:visible [data-amount]').first().textContent();

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 900);
    });
    await expect(compact).toBeVisible();
    await compact.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );
    await expect(logo).not.toBeVisible();
    await expect(searchButton).toBeVisible();
    await expect(profileLink).toBeVisible();
    const box = await compact.boundingBox();
    expect(box?.x ?? 0).toBeLessThan(2);
    expect(box?.y ?? 0).toBeLessThan(2);
    expect(box?.width ?? 0).toBeGreaterThanOrEqual((page.viewportSize()?.width ?? 0) - 2);
    const card = compact.locator(':scope > div').first();
    await expect(card).toHaveCSS('border-top-left-radius', '0px');
    const bottomRadius = await card.evaluate((el) => getComputedStyle(el).borderBottomLeftRadius);
    expect(bottomRadius).not.toBe('0px');
    expect((await card.boundingBox())?.height ?? 0).toBeGreaterThan(80);
    await expect(compact).toHaveClass(/compact-balance-in/);
    await compact.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );

    const compactTitle = compact.getByRole('heading', { name: 'Movimientos', level: 1 });
    await expect(compactTitle).toBeVisible();
    const compactTitleBox = await compactTitle.boundingBox();
    const mobileActionsBox = await page.locator('[data-mobile-actions]').boundingBox();
    expect(
      Math.abs(
        (compactTitleBox?.y ?? 0) +
          (compactTitleBox?.height ?? 0) / 2 -
          ((mobileActionsBox?.y ?? 0) + (mobileActionsBox?.height ?? 0) / 2),
      ),
    ).toBeLessThanOrEqual(2);

    const expectCompactClearOfActions = async () => {
      const actions = await page.locator('[data-mobile-actions]').boundingBox();
      const actionsBottom = (actions?.y ?? 0) + (actions?.height ?? 0);
      const filtersButton = compact.getByRole('button', { name: 'Filtros', exact: true });
      const weekStrip = compact.locator('[data-payments-week-strip]');
      for (const field of [
        compact.locator('p').first(),
        compact.locator('[data-amount]').first(),
        filtersButton,
        weekStrip,
      ]) {
        const fieldBox = await field.boundingBox();
        expect(fieldBox?.y ?? 0).toBeGreaterThanOrEqual(actionsBottom);
      }
      await expect(compact.getByRole('searchbox')).toHaveCount(0);
    };

    await expect(compact.locator('p')).not.toContainText('Saldo Actual');
    const firstLabel = await compact.locator('p').textContent();
    expect(firstLabel).toMatch(
      /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo), \d{1,2} de \w+ de \d{4}$/,
    );
    const historical = await compact.locator('[data-amount]').first().textContent();
    expect(historical).not.toBe(total);
    const amountBox = await compact.locator('[data-amount]').first().boundingBox();
    const labelBox = await compact.locator('p').boundingBox();
    expect(labelBox?.y ?? 0).toBeLessThan(amountBox?.y ?? 0);
    await expect(compact.getByLabel('Cuenta')).toHaveCount(0);

    const compactFilters = compact.getByRole('button', { name: 'Filtros', exact: true });
    const compactFiltersBox = await compactFilters.boundingBox();
    const amountCenter = (amountBox?.y ?? 0) + (amountBox?.height ?? 0) / 2;
    const compactFiltersCenter =
      (compactFiltersBox?.y ?? 0) + (compactFiltersBox?.height ?? 0) / 2;
    expect(Math.abs(amountCenter - compactFiltersCenter)).toBeLessThanOrEqual(2);

    const compactWeekStrip = compact.locator('[data-payments-week-strip]');
    await expect(compactWeekStrip).toBeVisible();
    const weekStripBox = await compactWeekStrip.boundingBox();
    expect(weekStripBox?.y ?? 0).toBeGreaterThan((amountBox?.y ?? 0) + (amountBox?.height ?? 0));

    await expect
      .poll(() =>
        page
          .locator('[data-shell-scroll]')
          .evaluate((element) => getComputedStyle(element).maskImage),
      )
      .toBe('none');
    await expectCompactClearOfActions();
    await expect(compactFilters).toBeVisible();

    await compactFilters.click();
    const filtersSheet = page.getByRole('dialog', { name: 'Filtros' });
    await expect(filtersSheet).toBeVisible();
    await expect(filtersSheet.getByLabel('Cuenta')).toBeVisible();
    await filtersSheet.getByRole('button', { name: 'Ver movimientos' }).click();
    await expect(filtersSheet).toBeHidden();

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 1500);
    });
    await page.waitForTimeout(200);
    expect(await compact.locator('p').textContent()).not.toBe(firstLabel);

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 0);
    });
    await expect(compact).toHaveCount(0);
    await expect(logo).toBeVisible();
    await expect(page.locator('[data-balance]:visible').getByLabel('Cuenta')).toHaveCount(0);
    await expect(page.locator('[data-balance]:visible')).toContainText('Saldo Actual');
    await expect(page.locator('[data-balance]:visible')).toContainText(/\d{4}/);
    await expect
      .poll(() =>
        page
          .locator('[data-shell-scroll]')
          .evaluate((element) => getComputedStyle(element).maskImage),
      )
      .not.toBe('none');

    await page.setViewportSize({ width: 320, height: 720 });
    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 900);
    });
    await expect(compact).toBeVisible();
    await compact.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );
    await expect
      .poll(() =>
        page
          .locator('[data-shell-scroll]')
          .evaluate((element) => getComputedStyle(element).maskImage),
      )
      .toBe('none');
    await expectCompactClearOfActions();
  });

  test('filtra por periodo desde el calendario sin encabezados ni ordenación', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-29T12:00:00'));
    await seedDemo(page);
    await page.goto('/movimientos');
    await openFilters(page);
    await expect(page.getByRole('button', { name: 'Periodo' })).toHaveCount(0);
    await expect(page.locator('thead')).toHaveCount(0);

    const categoria = page.getByRole('combobox', { name: 'Categoría' });
    const chevronGap = await categoria.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const svg = el.querySelector('svg')?.getBoundingClientRect();
      return svg ? box.right - svg.right : -1;
    });
    expect(chevronGap).toBeLessThan(18);

    await expect(page.getByRole('combobox', { name: 'Orden' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Aplicar' })).toHaveCount(0);

    // El calendario de rango se aplica directamente, sin presets ni botón «Aplicar».
    const calendar = page.getByTestId('calendar-body').filter({ visible: true }).first();
    await expect(calendar).toBeVisible();

    const readFilterStyle = (locator: typeof calendar) =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          backgroundColor: style.backgroundColor,
          borderWidth: style.borderTopWidth,
        };
      });
    const calendarBox = page.locator('[data-calendar-filter]:visible').first();
    await expect(calendarBox).toBeVisible();
    const typePill = page.getByRole('combobox', { name: 'Tipo' });
    const calendarStyle = await readFilterStyle(calendarBox);
    const typeStyle = await readFilterStyle(typePill);
    expect(calendarStyle.backgroundColor).toBe(typeStyle.backgroundColor);
    expect(calendarStyle.borderWidth).toBe('0px');
    expect(typeStyle.borderWidth).toBe('1px');

    await calendar.getByRole('button', { name: '01 nov 2026' }).click();
    await calendar.getByRole('button', { name: '02 nov 2026' }).click();
    await expect(visible(page, 'Nómina')).toBeVisible();
    await expect(page.getByText('Cena con amigos')).toHaveCount(0);

    await calendar.getByRole('button', { name: '10 nov 2026' }).click();
    await calendar.getByRole('button', { name: '12 nov 2026' }).click();
    await expect(visible(page, 'Ningún movimiento coincide')).toBeVisible();

    await clearAllFilters(page);
    await expect(visible(page, 'Cena con amigos')).toBeVisible();
  });

  test('un usuario nuevo ve su saldo total a cero en lugar de un guion', async ({ page }) => {
    await startEmpty(page);
    await page.goto('/movimientos');

    const balance = page.locator('[data-balance]').first();
    await expect(balance).toContainText(/0,00/);
    await expect(balance).not.toContainText('—');
  });

  test('muestra el saldo dinámico, agrupa por día y deja exportar CSV sobre la lista', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    const balance = page.locator('[data-balance]');
    const mobile = (page.viewportSize()?.width ?? 0) < 768;
    await expect(balance).toBeVisible();
    if (mobile) {
      await expect(balance.getByLabel('Cuenta')).toHaveCount(0);
      await expect(balance).toContainText('Saldo Actual');
      await expect(balance).toContainText(/\d{4}/);
    } else {
      await expect(balance.getByLabel('Cuenta')).toHaveText('Todas las cuentas');
    }
    await expect(balance.locator('[data-amount]').first()).not.toHaveText(/^\+/);
    await expect(balance.getByRole('button', { name: 'Añadir movimiento' })).toHaveCount(0);
    await expect(balance.getByRole('button', { name: 'Exportar CSV' })).toHaveCount(0);

    const exportButton = page.getByRole('button', { name: 'Exportar CSV' });
    const importButton = page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({
        visible: true,
      })
      .first();
    const addButton = page.getByRole('button', { name: 'Añadir movimiento' });
    await expect(exportButton).toBeVisible();
    await expect(importButton).toBeVisible();
    if (mobile) {
      await expect(exportButton).toHaveText('');
      await expect(importButton).toHaveText('');
      for (const button of [exportButton, importButton]) {
        const box = await button.boundingBox();
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(40);
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
      }
    } else {
      await expect(exportButton).toHaveText('Exportar');
      await expect(importButton).toHaveText('Importar');
    }
    // El alta siempre está disponible: en escritorio sobre la lista y en móvil en el botón flotante.
    await expect(addButton).toBeVisible();
    const firstGroup = await page.locator('[data-day-group]:visible').first().boundingBox();
    const exportBox = await exportButton.boundingBox();
    expect(firstGroup && exportBox).toBeTruthy();
    expect(exportBox?.y ?? 0).toBeLessThan((firstGroup?.y ?? 0) - 10);
    if (!mobile) {
      const addBox = await addButton.boundingBox();
      expect(addBox?.y ?? 0).toBeLessThan((firstGroup?.y ?? 0) - 10);
    }

    const grupos = page.locator('[data-day-group]:visible');
    expect(await grupos.count()).toBeGreaterThan(0);
    await expect(grupos.first()).toHaveText(/Hoy|Ayer|\d/);
    const categoria = page.getByText('Ocio', { exact: true }).filter({ visible: true }).first();
    await expect(categoria).not.toHaveClass(/rounded-full/);
    await expect(categoria).toHaveClass(/text-text-secondary/);

    if (mobile) {
      await openFilters(page);
      await chooseOption(page, 'Cuenta', 'Cuenta diaria');
      await expect(
        page.getByRole('dialog', { name: 'Filtros' }).getByLabel('Cuenta'),
      ).toHaveText('Cuenta diaria');
      await closeFilters(page);
      await expect(balance).toContainText('Saldo Actual de Cuenta diaria');
    } else {
      await chooseOption(page, 'Cuenta', 'Cuenta diaria');
      await expect(balance.getByLabel('Cuenta')).toHaveText('Cuenta diaria');
    }
    await expect(balance.locator('[data-amount]').first()).not.toHaveText(/^\+/);
    await expect(balance.locator('[data-balance-icon]')).toHaveCount(0);
    await expect(balance).toHaveCSS('border-top-width', '0px');
    await expect(balance).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const labelBox = mobile
      ? await balance.locator('p').first().boundingBox()
      : await balance.getByLabel('Cuenta').boundingBox();
    const amountBox = await balance.locator('[data-amount]').first().boundingBox();
    expect(labelBox && amountBox).toBeTruthy();
    expect(labelBox?.y ?? 0).toBeGreaterThan((amountBox?.y ?? 0) + (amountBox?.height ?? 0));
  });

  test('sitúa el saldo y los filtros en un panel lateral en escritorio y apilados en móvil', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/movimientos');

    const balance = await page.locator('[data-balance]').boundingBox();
    const search = await page.getByRole('searchbox', { name: 'Buscar movimientos' }).boundingBox();
    const list = await page.locator('[data-day-group]:visible').first().boundingBox();
    expect(balance && search && list).toBeTruthy();

    const searchInCard = await page
      .locator('[data-balance]')
      .getByRole('searchbox', { name: 'Buscar movimientos' })
      .count();
    expect(searchInCard).toBe(0);

    if ((page.viewportSize()?.width ?? 0) < 768) {
      const toolbar = page.locator('[data-mobile-toolbar]');
      await expect(toolbar).not.toHaveClass(/rounded-xl/);
      await expect(toolbar).not.toHaveClass(/bg-surface-default/);
      await expect(toolbar.getByRole('searchbox', { name: 'Buscar movimientos' })).toBeVisible();
      await expect(toolbar.getByRole('button', { name: 'Exportar CSV' })).toHaveCount(0);
      await expect(toolbar.getByRole('button', { name: 'Añadir movimiento' })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: 'Movimientos', level: 1 })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Exportar CSV' })).toBeVisible();
    }

    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      expect((balance?.x ?? 0) + (balance?.width ?? 0)).toBeLessThan(list?.x ?? 0);
      expect(search?.y ?? 0).toBeGreaterThan(balance?.y ?? 0);
    } else {
      expect(list?.y ?? 0).toBeGreaterThan(balance?.y ?? 0);
      expect(Math.abs((search?.x ?? 0) - (balance?.x ?? 0))).toBeLessThan(24);
    }
  });

  test('en móvil los selectores dentro de la hoja abren un panel anclado', async ({ page }) => {
    test.skip(
      test.info().project.name !== 'mobile-web',
      'Cobertura específica de la hoja inferior móvil',
    );
    await seedDemo(page);
    await page.goto('/movimientos');
    await openFilters(page);
    const filtersSheet = page.getByRole('dialog', { name: 'Filtros' });
    await expect(
      filtersSheet.getByRole('searchbox', { name: 'Buscar movimientos' }),
    ).toBeVisible();
    const sheetBox = await filtersSheet.boundingBox();
    const viewport = page.viewportSize();
    expect((sheetBox?.y ?? 0) + (sheetBox?.height ?? 0)).toBeGreaterThanOrEqual(
      (viewport?.height ?? 844) - 1,
    );
    expect(sheetBox?.height ?? 0).toBeLessThanOrEqual((viewport?.height ?? 844) * 0.9 + 2);
    const accountBox = await filtersSheet.getByLabel('Cuenta').boundingBox();

    const typeBox = await filtersSheet.getByRole('combobox', { name: 'Tipo' }).boundingBox();
    const categoryBox = await filtersSheet.getByRole('combobox', { name: 'Categoría' }).boundingBox();
    const calendarBox = await filtersSheet.locator('[data-calendar-filter]').boundingBox();
    expect(typeBox?.width ?? 0).toBeCloseTo(categoryBox?.width ?? 0, 0);
    expect(typeBox?.width ?? 0).toBeCloseTo(calendarBox?.width ?? 0, 0);
    expect(accountBox?.width ?? 0).toBeCloseTo(calendarBox?.width ?? 0, 0);
    expect(categoryBox?.y ?? 0).toBeGreaterThan(typeBox?.y ?? 0);

    await filtersSheet.getByLabel('Cuenta').click();
    const accountPanel = page.getByRole('listbox', { name: 'Cuenta' });
    await expect(accountPanel).toBeVisible();
    await expect(filtersSheet).toBeVisible();
    await accountPanel.getByRole('option', { name: 'Cuenta diaria' }).click();
    await expect(filtersSheet.getByLabel('Cuenta')).toHaveAttribute('data-value', 'demo-acc-day');
    await expect(page.getByRole('listbox', { name: 'Cuenta' })).toHaveCount(0);

    await page.getByRole('combobox', { name: 'Categoría' }).click();
    const sheet = page.getByRole('listbox', { name: 'Categoría' });
    await expect(sheet).toBeVisible();
    await expect(filtersSheet).toBeVisible();
    await sheet.getByRole('option', { name: 'Ocio' }).click();
    await expect(page.getByRole('combobox', { name: 'Categoría' })).toHaveText(/Ocio/);
    await expect(page.getByRole('listbox', { name: 'Categoría' })).toHaveCount(0);
  });

  test('en móvil los diálogos ocupan todo el ancho y crecen hasta el 90 % del alto', async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== 'mobile-web',
      'Cobertura específica de la hoja inferior móvil',
    );
    await seedDemo(page);
    await page.goto('/movimientos');
    const dialog = await openIndividualMovement(page);
    const box = await dialog.boundingBox();
    const viewport = page.viewportSize();
    expect(box && viewport).toBeTruthy();
    expect(box!.x).toBeLessThanOrEqual(1);
    expect(box!.width).toBeGreaterThanOrEqual(viewport!.width - 1);
    expect(box!.y).toBeGreaterThanOrEqual(40);
    expect(box!.height).toBeLessThanOrEqual(viewport!.height * 0.9 + 2);
    expect(box!.y + box!.height).toBeGreaterThanOrEqual(viewport!.height - 1);
    const topRadius = await dialog.evaluate(
      (element) => getComputedStyle(element).borderTopLeftRadius,
    );
    const bottomRadius = await dialog.evaluate(
      (element) => getComputedStyle(element).borderBottomLeftRadius,
    );
    expect(parseFloat(topRadius)).toBeGreaterThan(0);
    expect(parseFloat(bottomRadius)).toBe(0);
  });

  test('el desplegable permanece anclado a su disparador al hacer scroll', async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 768, 'Cobertura de escritorio');
    await seedDemo(page);
    await page.goto('/movimientos');

    const trigger = page.getByRole('combobox', { name: 'Tipo' });
    await trigger.click();
    const listbox = page.getByRole('listbox', { name: 'Tipo' });
    await expect(listbox).toBeVisible();
    const panelBox = await listbox.boundingBox();
    const triggerBox = await trigger.boundingBox();
    const gap = (panelBox?.y ?? 0) - ((triggerBox?.y ?? 0) + (triggerBox?.height ?? 0));

    const readScroll = () =>
      page.evaluate(
        () => (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTop ?? 0,
      );
    const beforeScroll = await readScroll();
    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollBy(0, 120);
    });
    const afterScroll = await readScroll();
    test.skip(afterScroll === beforeScroll, 'La página no tiene scroll suficiente');

    await expect
      .poll(async () => {
        const nextPanel = await listbox.boundingBox();
        const nextTrigger = await trigger.boundingBox();
        return Math.abs(
          (nextPanel?.y ?? 0) - ((nextTrigger?.y ?? 0) + (nextTrigger?.height ?? 0)) - gap,
        );
      })
      .toBeLessThan(2);
  });

  test('muestra saldo estimado negativo y registra una recurrencia', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Alquiler');
    await page.getByLabel('Saldo inicial').fill('500');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    const accountUrl = page.url();

    const dialog = await openIndividualMovement(page);
    await dialog.getByLabel('Importe').fill('700');
    await dialog.getByLabel('Concepto').fill('Alquiler extra');
    await dialog.getByRole('switch', { name: 'Repetir este movimiento' }).click();
    await chooseOption(page, 'Frecuencia', 'Mensual');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(accountUrl);
    await expect(page.getByText('Movimiento guardado')).toBeVisible();

    await page.goto(accountUrl);
    await expect(page.getByText('El saldo estimado a fin de mes es negativo')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recurrentes' })).toBeVisible();
    await expect(page.getByText('Alquiler extra').first()).toBeVisible();
  });

  test('muestra el banco junto al concepto y lo actualiza al cambiarlo', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    const cena = () => page.getByRole('row').filter({ hasText: 'Cena con amigos' }).first();
    await expect(cena().locator('[data-bank="bbva"]')).toBeVisible();

    await page.goto('/cuentas/demo-acc-day');
    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await chooseOption(page, 'Banco', 'Revolut');
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(editDialog).toBeHidden();
    await expect(page).toHaveURL(/\/cuentas\/demo-acc-day$/);

    await page.goto('/movimientos');
    await expect(cena().locator('[data-bank="revolut"]')).toBeVisible();
  });

  test('el filtro de cuentas muestra logos y oculta el logo al filtrar', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/movimientos');
    const mobile = (page.viewportSize()?.width ?? 0) < 768;
    if (mobile) await openFilters(page);

    const scope = mobile ? page.getByRole('dialog', { name: 'Filtros' }) : page;
    const trigger = scope.getByLabel('Cuenta').filter({ visible: true }).first();
    await trigger.click();
    const option = page.getByRole('option', { name: 'Cuenta diaria' });
    await expect(option.locator('[data-bank="bbva"]')).toBeVisible();
    await option.click();
    await expect(trigger).toHaveAttribute('data-value', 'demo-acc-day');
    if (mobile) await closeFilters(page);

    await expect(page.locator('[data-bank]:visible')).toHaveCount(mobile ? 0 : 1);
    await expect(page.locator('[data-balance] [data-balance-icon]')).toHaveCount(0);
    if (!mobile) {
      await expect(page.locator('[data-bank="bbva"]:visible')).toHaveCount(1);
    }
    const cena = page.getByRole('button', { name: /Cena con amigos/ }).first();
    await expect(cena.locator('[data-bank]')).toHaveCount(0);
  });

  test('muestra las próximas cuotas y abre el detalle del plan', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuentas/demo-acc-day');
    await expect(page.getByText('Próximas cuotas').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Registrar cuota' })).toHaveCount(0);
    await page.locator('[data-installment-plan="demo-plan-laptop"]').click();
    await expect(page).toHaveURL(/\/cuotas\/demo-plan-laptop$/);
    await expect(
      page.getByRole('heading', { name: 'Portátil', exact: true }).first(),
    ).toBeVisible();
  });
});
