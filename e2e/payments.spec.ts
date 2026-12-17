import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { E2E_NOW } from './clock';
import { seedDemo } from './helpers';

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
  return ((await trigger.textContent()) ?? '').trim();
}

async function pickPastMonthDay(
  page: Page,
  field: string,
  monthsBack: number,
  day: number,
) {
  const trigger = page.getByRole('button', { name: new RegExp(`^${field}`) });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: new RegExp(`^${field}`) });
  await expect(dialog).toBeVisible();
  for (let index = 0; index < monthsBack; index += 1) {
    await dialog.getByRole('button', { name: 'Mes anterior' }).click();
  }
  await dialog
    .getByRole('button', { name: new RegExp(`^${String(day).padStart(2, '0')} `) })
    .first()
    .click();
  await expect(dialog).toHaveCount(0);
}

async function openCompactPaymentsCalendar(page: Page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedDemo(page);
  await page.goto('/pagos');
  await expect(page.locator('[data-payments-calendar]')).toBeVisible();
  // Bajo carga, el listado puede montarse antes de que IndexedDB emita todos
  // los meses; se espera a que la altura del scroll deje de cambiar.
  await page.waitForFunction(async () => {
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    if (!scroller?.querySelector('[data-payment-month] [data-payment-date]')) return false;
    const height = scroller.scrollHeight;
    await new Promise((resolve) => setTimeout(resolve, 300));
    return scroller.scrollHeight === height;
  });
  await page.evaluate(() => {
    const calendar = document.querySelector<HTMLElement>('[data-payments-calendar]');
    const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
    if (!calendar || !scroller) return;
    // Scroll instantáneo: la prueba mide el día visible, no la animación suave.
    scroller.scrollTo({ top: calendar.getBoundingClientRect().bottom - 24, behavior: 'instant' });
  });
  const compact = page.locator('[data-payments-compact]');
  await expect(compact).toBeVisible();
  // La entrada de la cabecera mueve su borde inferior; esperamos a que se
  // asiente para medir la fila activa con la línea definitiva.
  await compact.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  );
  return compact;
}

test.describe('pagos periódicos', () => {
  test('mantiene fijo el calendario y desplaza solo la lista', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/pagos');

    const aside = page.locator('[data-payments-aside]');
    const calendar = page.locator('[data-payments-calendar]');
    await expect(aside).toBeVisible();
    const before = await aside.boundingBox();
    const calendarBefore = await calendar.boundingBox();

    await page.evaluate(() => {
      (document.querySelector('[data-shell-scroll]') as HTMLElement | null)?.scrollTo(0, 800);
    });
    await expect
      .poll(async () => (await aside.boundingBox())?.y)
      .toBeCloseTo(before?.y ?? 0, 0);
    const calendarAfter = await calendar.boundingBox();
    expect(Math.abs((calendarAfter?.y ?? 0) - (calendarBefore?.y ?? 0))).toBeLessThan(1);
    expect(await page.evaluate(() => document.scrollingElement?.scrollTop ?? 0)).toBe(0);
  });

  test('en escritorio el selector de cuenta vive en el hero fuera del panel de filtros', async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'desktop', 'Cobertura específica de escritorio');
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/pagos');

    const hero = page.locator('[data-hero="payments"]');
    const trigger = hero.getByLabel('Cuenta');
    await expect(trigger).toBeVisible();
    await expect(page.locator('[data-filters-panel]').getByLabel('Cuenta')).toHaveCount(0);

    await trigger.click();
    const panel = page.getByRole('listbox', { name: 'Cuenta' });
    await expect(panel).toBeVisible();
    await panel.getByRole('option', { name: 'Cuenta conjunta' }).click();
    await expect(trigger).toHaveAttribute('data-value', 'demo-acc-joint');
    await expect(hero).toContainText('Compromiso mensual');
    await expect(
      page.locator('[data-payment-month]').getByText('Sofá', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-payment-month]').getByText('Alquiler', { exact: true }),
    ).toHaveCount(0);
  });

  const calendarMetrics = (page: Page, selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((panel) => {
        const grid = panel.querySelector<HTMLElement>('[role="grid"]');
        const cell = panel.querySelector<HTMLElement>('[data-day]');
        if (!grid || !cell) throw new Error('Calendario sin rejilla de días');
        const panelBox = panel.getBoundingClientRect();
        const gridBox = grid.getBoundingClientRect();
        const cellBox = cell.getBoundingClientRect();
        const style = window.getComputedStyle(panel);
        const contentWidth =
          panelBox.width -
          Number.parseFloat(style.paddingLeft) -
          Number.parseFloat(style.paddingRight);
        return {
          contentWidth: Math.round(contentWidth),
          gridWidth: Math.round(gridBox.width),
          cellWidth: Math.round(cellBox.width),
          cellHeight: Math.round(cellBox.height),
          leftGap: Math.round(gridBox.left - panelBox.left),
          rightGap: Math.round(panelBox.right - gridBox.right),
        };
      });

  test('comparte superficie, padding y densidad con el calendario de movimientos', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);

    const calendarStyle = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((node) => {
          const style = window.getComputedStyle(node);
          return {
            background: style.backgroundColor,
            borderWidth: style.borderTopWidth,
            radius: style.borderTopLeftRadius,
            padding: style.paddingTop,
          };
        });

    await page.goto('/pagos');
    await expect(page.locator('[data-payments-calendar]')).toBeVisible();
    const pagos = await calendarStyle('[data-payments-calendar]');
    const pagosMetrics = await calendarMetrics(page, '[data-payments-calendar]');
    await expect(page.getByRole('heading', { name: 'Calendario', exact: true })).toHaveCount(0);

    await page.goto('/movimientos');
    await expect(page.locator('[data-calendar-filter]')).toBeVisible();
    const movimientos = await calendarStyle('[data-calendar-filter]');
    const movimientosMetrics = await calendarMetrics(page, '[data-calendar-filter]');

    expect(pagos).toEqual(movimientos);
    expect(pagos.borderWidth).toBe('0px');
    expect(pagos.padding).toBe('16px');
    // Las tarjetas de Pagos y Movimientos difieren 4 px de padding interior por
    // lado, así que el ancho de celda puede redondear 1–2 px distinto aunque
    // compartan densidad.
    expect(Math.abs(pagosMetrics.cellWidth - movimientosMetrics.cellWidth)).toBeLessThanOrEqual(2);
    expect(Math.abs(pagosMetrics.cellHeight - movimientosMetrics.cellHeight)).toBeLessThanOrEqual(2);
    expect(Math.abs(pagosMetrics.cellWidth - pagosMetrics.cellHeight)).toBeLessThanOrEqual(1);
  });

  test('ocupa el ancho de su panel manteniendo celdas cuadradas en ventanas grandes', async ({ page }) => {
    await seedDemo(page);

    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/pagos');
    await expect(page.locator('[data-payments-calendar]')).toBeVisible();
    const singleColumn = await calendarMetrics(page, '[data-payments-calendar]');

    expect(Math.abs(singleColumn.gridWidth - singleColumn.contentWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(singleColumn.cellWidth - singleColumn.cellHeight)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1440, height: 900 });
    const medium = await calendarMetrics(page, '[data-payments-calendar]');
    expect(Math.abs(medium.gridWidth - medium.contentWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(medium.cellWidth - medium.cellHeight)).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect
      .poll(async () => (await calendarMetrics(page, '[data-payments-calendar]')).gridWidth)
      .toBeGreaterThan(medium.gridWidth);
    const wide = await calendarMetrics(page, '[data-payments-calendar]');

    expect(wide.gridWidth).toBeGreaterThan(384);
    expect(Math.abs(wide.gridWidth - wide.contentWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(wide.cellWidth - wide.cellHeight)).toBeLessThanOrEqual(1);
    expect(Math.abs(wide.leftGap - 16)).toBeLessThanOrEqual(1);
    expect(Math.abs(wide.rightGap - 16)).toBeLessThanOrEqual(1);
  });

  test('reúne recurrentes y pagos a plazos y filtra por tipo', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await expect(page.getByRole('heading', { name: 'Pagos', exact: true }).first()).toBeVisible();
    await expect(page.getByText('Suscripción vídeo').first()).toBeVisible();
    await expect(page.getByText('Portátil').first()).toBeVisible();
    await expect(page.locator('[data-payments-calendar]')).toBeVisible();
    await expect(
      page.locator('[data-payments-calendar] [data-day][aria-label*="€"]').first(),
    ).toBeVisible();

    const recurrence = page.getByRole('link', { name: /Ver detalle de Suscripción vídeo/ }).first();
    await expect(recurrence).toHaveAttribute('href', /\/recurrentes\//);
    await expect(recurrence).toContainText('Mensual');
    await expect(recurrence).toContainText('Suscripciones');
    await expect(recurrence.getByRole('progressbar')).toHaveCount(0);
    await expect(recurrence.locator('time')).toHaveAttribute(
      'datetime',
      /^\d{4}-\d{2}-\d{2}$/,
    );

    const income = page.locator('a[data-recurrence]').filter({ hasText: 'Nómina' }).first();
    await expect(income).toContainText('Ingreso');

    await page.getByRole('tab', { name: 'A plazos' }).click();

    await expect(page.getByText('Portátil').first()).toBeVisible();
    await expect(page.getByText('Suscripción vídeo')).toHaveCount(0);
    const plan = page.getByRole('link', { name: /Ver detalle de Portátil/ }).first();
    await expect(plan).toHaveAttribute('href', /\/cuotas\//);
    await expect(plan).toContainText('3 de 6');
    await expect(plan.getByRole('progressbar')).toBeVisible();
  });

  test('crea una recurrencia, abre su detalle y la pausa', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Importe').fill('9,99');
    await dialog.getByLabel('Concepto').fill('Revista cultural');
    await dialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('link', { name: /Ver detalle de Revista cultural/ }).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page).toHaveURL(/\/recurrentes\//);

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar recurrencia' });
    await edit.getByRole('button', { name: 'Pausar' }).click();
    await expect(page.getByText('Pausada').first()).toBeVisible();
    await expect(page.getByText('Recurrencia pausada').first()).toBeVisible();
    await page.getByRole('link', { name: 'Pagos' }).first().click();
    await expect(
      page
        .locator('[data-recurrence]')
        .filter({ hasText: 'Revista cultural' })
        .getByText('Pausada'),
    ).toBeVisible();
  });

  test('crea un plan largo desde la cuota y la fecha de fin', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /plazos/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo plan de plazos' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Concepto').fill('Hipoteca');
    await dialog.getByLabel('Importe de cada cuota').fill('800,00');
    await pickNextMonthDay(page, 'Fecha de la última cuota', 29);
    await dialog.getByLabel('Cuotas ya pagadas').fill('1');

    await expect(dialog.locator('[data-installment-summary]')).toContainText('2 cuotas de');
    await dialog.getByRole('button', { name: 'Crear plan' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('link', { name: /Ver detalle de Hipoteca/ }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('2 de 2');
    await row.click();
    await expect(page).toHaveURL(/\/cuotas\//);
  });

  test('un plan con cuotas anteriores al alta no las convierte en movimientos', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /plazos/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo plan de plazos' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Concepto').fill('Coche');
    await dialog.getByLabel('Importe total').fill('6000');
    await dialog.getByLabel('Cuotas ya pagadas').fill('0');
    await pickPastMonthDay(page, 'Primera cuota', 24, 10);
    // Al mover la primera cuota, el formulario recalcula el número de cuotas
    // desde la fecha de fin; se vuelve a fijar en 60 para el escenario.
    await dialog.getByLabel('Número de cuotas').fill('60');
    await dialog.getByRole('button', { name: 'Crear plan' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('link', { name: /Ver detalle de Coche/ }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('26 de 60');
    await row.click();
    await expect(page).toHaveURL(/\/cuotas\//);
    await expect(page.getByText(/25 de 60/).first()).toBeVisible();

    await page.goto('/movimientos');
    await expect(page.getByText(/Coche · cuota/)).toHaveCount(0);
  });

  test('una recurrencia con fecha pasada empieza en la próxima ocurrencia', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Importe').fill('9,99');
    await dialog.getByLabel('Concepto').fill('Revista cultural');
    await pickPastMonthDay(page, 'Próxima fecha', 2, 15);
    await dialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('link', { name: /Ver detalle de Revista cultural/ }).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page).toHaveURL(/\/recurrentes\//);
    await expect(page.getByText(/15 dic/).first()).toBeVisible();

    await page.goto('/movimientos');
    await expect(page.getByText('Revista cultural')).toHaveCount(0);
  });

  test('crea un plan con entrada y pago final', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /plazos/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo plan de plazos' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Concepto').fill('Cocina');
    await dialog.getByLabel('Importe total').fill('1200');
    await dialog.getByLabel('Número de cuotas').fill('6');
    await dialog.getByRole('tab', { name: 'Personalizado' }).click();
    await dialog.getByLabel('Entrada').fill('300');
    await dialog.getByLabel('Pago final').fill('400');
    await dialog.getByLabel('Capital financiado').fill('1100');

    const summary = dialog.locator('[data-installment-summary]');
    await expect(summary).toContainText('Entrada 300,00');
    await expect(summary).toContainText('cuota habitual 125,00');
    await expect(summary).toContainText('pago final 400,00');
    await expect(summary).toContainText('intereses 100,00');
    await expect(summary).toContainText('6 cuotas');

    await dialog.getByRole('button', { name: 'Crear plan' }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole('link', { name: /Ver detalle de Cocina/ }).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page).toHaveURL(/\/cuotas\//);
    await expect(page.getByRole('heading', { name: 'Cocina' })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: /Cuotas pagadas/ })).toBeVisible();

    const panel = page.locator('[data-panel="payment-calendar"]');
    await panel.getByRole('tab', { name: 'Lista' }).click();
    await expect(panel.locator('[data-payment-entry]').filter({ hasText: 'Cuota 1' })).toContainText(
      '300,00',
    );
    await expect(panel.locator('[data-payment-entry]').filter({ hasText: 'Cuota 2' })).toContainText(
      '125,00',
    );
    await panel.getByRole('button', { name: 'Siguiente' }).click();
    await expect(panel.locator('[data-payment-entry]').filter({ hasText: 'Cuota 6' })).toContainText(
      '400,00',
    );
  });

  test('registra la siguiente cuota desde el detalle del plan', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuotas/demo-plan-laptop');

    const progress = page.getByRole('progressbar', { name: /Cuotas pagadas/ });
    const before = Number(await progress.getAttribute('aria-valuenow'));
    await page.getByRole('button', { name: 'Registrar cuota' }).click();
    const confirm = page.getByRole('dialog', { name: 'Registrar cuota' });
    await expect(confirm).toContainText('¿Seguro que quieres registrar la cuota');
    await expect(confirm.getByRole('tab', { name: /^Hoy/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(confirm.getByRole('tab', { name: /Fecha cuota/ })).toBeVisible();
    await confirm.getByRole('button', { name: 'Registrar cuota' }).click();
    await expect(page.getByText('Cuota registrada')).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuenow', String(before + 1));
  });

  test('edita los datos del plan desde la modal', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuotas/demo-plan-laptop');

    await page.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar plan de plazos' });
    await dialog.getByLabel(/Concepto/).fill('Portátil Pro');
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Portátil Pro' })).toBeVisible();
    await page.goto('/pagos');
    await expect(page.getByRole('link', { name: /Ver detalle de Portátil Pro/ }).first()).toBeVisible();
  });

  test('finaliza un plan sin borrar su historial y lo reactiva', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuotas/demo-plan-laptop');

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar plan de plazos' });
    await edit.getByRole('button', { name: 'Finalizar plan' }).click();
    const dialog = page.getByRole('dialog', { name: 'Marcar plan como finalizado' });
    await dialog.getByRole('button', { name: 'Marcar como finalizado' }).click();
    await expect(page.getByText('Plan finalizado').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reactivar' })).toBeVisible();

    await page.goto('/pagos');
    const row = page.getByRole('link', { name: /Ver detalle de Portátil/ }).first();
    await expect(row).toBeVisible();
    await expect(row.getByText('Finalizado')).toBeVisible();
    await row.click();

    await page.getByRole('button', { name: 'Reactivar' }).click();
    await expect(page.getByText('Próxima cuota')).toBeVisible();
  });

  test('elimina un plan solo tras escribir eliminar', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuotas/demo-plan-laptop');

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar plan de plazos' });
    await edit.getByRole('button', { name: 'Eliminar plan' }).click();
    const dialog = page.getByRole('dialog', { name: 'Eliminar plan' });
    const confirm = dialog.getByRole('button', { name: 'Eliminar plan' });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel('Escribe «eliminar» para confirmar').fill('eliminar');
    await confirm.click();

    await expect(page).toHaveURL(/\/pagos$/);
    await expect(page.getByRole('link', { name: /Ver detalle de Portátil/ })).toHaveCount(0);
  });

  test('registra solo el pago vencido al abrir la app', async ({ page }) => {
    // El alta de la recurrencia usa el reloj real; se fija también en el
    // navegador para que coincida con NEXT_PUBLIC_AKARI_NOW del E2E.
    await page.clock.install({ time: E2E_NOW });
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Importe').fill('7,50');
    await dialog.getByLabel('Concepto').fill('Cuota automática');
    await dialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);

    await page.goto('/movimientos');
    await expect(
      page.getByText('Cuota automática').filter({ visible: true }).first(),
    ).toBeVisible();
  });

  test('el calendario de pagos alterna lista y calendario y la fecha se edita en la modal', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/recurrentes/demo-rec-netflix');

    const panel = page.locator('[data-panel="payment-calendar"]');
    await expect(panel.getByRole('heading', { name: 'Calendario de pagos' })).toBeVisible();
    await expect(panel.getByRole('grid')).toBeVisible();
    await expect(panel.getByText(/Suscripción vídeo/).first()).toBeVisible();
    await expect(panel.getByRole('button', { name: /12,99/ }).first()).toBeVisible();

    const dayWithPayments = panel.locator('[data-day][aria-label*="€"]').first().locator('..');
    await dayWithPayments.hover();
    await expect(dayWithPayments.getByRole('tooltip')).toHaveCSS('opacity', '1');

    await panel.getByRole('tab', { name: 'Lista' }).click();
    await expect(panel.getByText(/Pagos \d+–\d+ de \d+/)).toBeVisible();

    await panel.getByRole('tab', { name: 'Calendario' }).click();
    await expect(panel.getByRole('grid')).toBeVisible();

    await panel.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar recurrencia' });
    await expect(dialog).toBeVisible();
    const nextDateLabel = await pickNextMonthDay(page, 'Próxima fecha', 15);
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(nextDateLabel).first()).toBeVisible();
  });

  test('compacta el importe en la celda del calendario y conserva el exacto en el resumen', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await dialog.getByLabel('Importe').fill('1234,56');
    await dialog.getByLabel('Concepto').fill('Hipoteca grande');
    await dialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('link', { name: /Ver detalle de Hipoteca grande/ }).first().click();
    const panel = page.locator('[data-panel="payment-calendar"]');
    const day = panel.locator('[data-day][aria-label*="1.234,56"]').first();
    await expect(day).toBeVisible();
    await expect(day).toContainText('1,2k');
    const labelFits = await day.locator('span span').last().evaluate((element) => {
      return element.scrollWidth <= element.clientWidth + 1;
    });
    expect(labelFits).toBe(true);
    await expect(panel.locator('[data-day-summary]')).toContainText(/1\.234,56/);
  });

  test('el detalle de recurrencia reparte resumen e historial en pestañas', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/recurrentes/demo-rec-netflix');

    await expect(page.locator('[aria-label="Próximo pago"]')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByText('En cifras')).toBeVisible();
    await expect(page.getByText('Coste anual')).toBeVisible();

    await page.getByRole('tab', { name: 'Historial' }).click();
    await expect(page.getByText('Todavía no hay pagos registrados.')).toBeVisible();

    await expect(page.getByText('Calendario de pagos')).toBeVisible();
  });

  test('finaliza una recurrencia desde la modal de edición', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/recurrentes/demo-rec-netflix');

    await page.getByRole('button', { name: 'Editar' }).click();
    const edit = page.getByRole('dialog', { name: 'Editar recurrencia' });
    await edit.getByRole('button', { name: 'Finalizar recurrencia' }).click();

    const confirm = page.getByRole('dialog', { name: 'Finalizar recurrencia' });
    await confirm.getByRole('button', { name: 'Finalizar' }).click();

    await expect(page).toHaveURL(/\/pagos$/);
    await expect(page.getByText('Suscripción vídeo')).toHaveCount(0);
  });

  test('el calendario semanal compacto sigue al primer pago visible', async ({ page }) => {
    const compact = await openCompactPaymentsCalendar(page);
    const strip = compact.locator('[data-payments-week-strip]');
    await expect(strip).toBeVisible();

    const active = strip.locator('[aria-current="date"]');
    await expect(active).toHaveCount(1);
    const activeDate = await active.getAttribute('data-week-day');
    expect(activeDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const expected = await page.evaluate(() => {
      const header = document.querySelector<HTMLElement>('[data-payments-compact]');
      // Mismo margen de lectura que `PAYMENTS_READING_GAP` en el hook.
      const line = (header?.getBoundingClientRect().bottom ?? 0) + 8;
      const rows = Array.from(
        document.querySelectorAll<HTMLElement>('[data-payment-month] [data-payment-date]'),
      ).filter((row) => row.getBoundingClientRect().width > 0);
      return (
        rows.find((row) => row.getBoundingClientRect().bottom > line)?.dataset.paymentDate ??
        null
      );
    });
    expect(expected).toBe(activeDate);

    // Se baja en pasos, como un scroll real: un único salto puede quedarse sin
    // evento nuevo cuando los meses perezosos terminan de montarse.
    for (let step = 0; step < 14; step += 1) {
      await page.evaluate(() => {
        document.querySelector<HTMLElement>('[data-shell-scroll]')?.scrollBy({ top: 1500 });
      });
      await page.waitForTimeout(50);
    }
    await expect
      .poll(async () => strip.locator('[aria-current="date"]').getAttribute('data-week-day'))
      .not.toBe(activeDate);
  });

  test('los días con pagos del carril saltan al primer pago de ese día', async ({ page }) => {
    const compact = await openCompactPaymentsCalendar(page);
    const strip = compact.locator('[data-payments-week-strip]');
    await expect(strip).toBeVisible();

    const targetDate = await page.evaluate(() => {
      const active = document
        .querySelector<HTMLElement>('[data-payments-week-strip] [aria-current="date"]')
        ?.getAttribute('data-week-day');
      const buttons = Array.from(
        document.querySelectorAll<HTMLElement>('[data-payments-week-strip] button[data-week-day]'),
      );
      const rows = Array.from(
        document.querySelectorAll<HTMLElement>('[data-payment-month] [data-payment-date]'),
      );
      for (const button of buttons) {
        const date = button.dataset.weekDay;
        // Preferimos un día posterior al visible para que el salto baje y la
        // cabecera compacta se mantenga.
        if (!date || (active && date <= active)) continue;
        if (rows.some((row) => row.dataset.paymentDate === date)) return date;
      }
      return active ?? null;
    });
    expect(targetDate).not.toBeNull();

    await strip.locator(`button[data-week-day="${targetDate}"]`).click();
    await expect
      .poll(async () =>
        page.evaluate((date) => {
          const header = document.querySelector<HTMLElement>('[data-payments-compact]');
          const row = Array.from(
            document.querySelectorAll<HTMLElement>('[data-payment-month] [data-payment-date]'),
          ).find(
            (element) =>
              element.dataset.paymentDate === date &&
              element.getBoundingClientRect().width > 0,
          );
          if (!row) return false;
          const rect = row.getBoundingClientRect();
          if (!header) return rect.top >= 0 && rect.bottom <= window.innerHeight;
          const line = header.getBoundingClientRect().bottom;
          if (rect.top >= line) return rect.top <= line + 80;
          return rect.bottom - line >= 48;
        }, targetDate),
      )
      .toBe(true);
    if (await compact.isVisible()) {
      await expect(
        strip.locator(`[data-week-day="${targetDate}"][aria-current="date"]`),
      ).toBeVisible();
    }
  });

  test('la cabecera compacta no hereda la máscara y el buscador vive en filtros', async ({
    page,
  }) => {
    const compact = await openCompactPaymentsCalendar(page);
    const strip = compact.locator('[data-payments-week-strip]');
    const filtersButton = compact.getByRole('button', { name: 'Filtros', exact: true });

    await expect(filtersButton).toBeVisible();
    await expect(strip).toBeVisible();
    const compactTitle = compact.getByRole('heading', { name: 'Pagos', level: 1 });
    await expect(compactTitle).toBeVisible();
    await expect(compact.getByLabel('Cuenta')).toHaveCount(0);
    await expect(compact.getByRole('searchbox')).toHaveCount(0);
    const compactDate = compact.locator('[data-payments-compact-date]');
    await expect(compactDate).toHaveText(
      /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo), \d{1,2} de \w+ de \d{4}$/,
    );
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

    const expectClearOfActions = async () => {
      const actions = await page.locator('[data-mobile-actions]').boundingBox();
      const actionsBottom = (actions?.y ?? 0) + (actions?.height ?? 0);
      for (const field of [
        compact.locator('[data-payments-compact-date]'),
        filtersButton,
        strip,
      ]) {
        const box = await field.boundingBox();
        expect(box?.y ?? 0).toBeGreaterThanOrEqual(actionsBottom);
      }
    };
    await expectClearOfActions();

    // El título vive en la franja de la píldora, centrado con ella.
    const titleBox = await compactTitle.boundingBox();
    const actionsBox = await page.locator('[data-mobile-actions]').boundingBox();
    expect(
      Math.abs(
        (titleBox?.y ?? 0) +
          (titleBox?.height ?? 0) / 2 -
          ((actionsBox?.y ?? 0) + (actionsBox?.height ?? 0) / 2),
      ),
    ).toBeLessThanOrEqual(2);

    // El botón de filtros comparte el centro vertical del importe.
    const expectFiltersAlignedWithTotal = async () => {
      const total = await compact.locator('[data-payments-compact-total]').boundingBox();
      const button = await filtersButton.boundingBox();
      const totalCenter = (total?.y ?? 0) + (total?.height ?? 0) / 2;
      const buttonCenter = (button?.y ?? 0) + (button?.height ?? 0) / 2;
      expect(Math.abs(totalCenter - buttonCenter)).toBeLessThanOrEqual(2);
    };
    await expectFiltersAlignedWithTotal();

    const expectHeaderOrder = async () => {
      const total = await compact.locator('[data-payments-compact-total]').boundingBox();
      const stripBox = await strip.boundingBox();
      expect(stripBox?.y ?? 0).toBeGreaterThan((total?.y ?? 0) + (total?.height ?? 0));
    };
    await expectHeaderOrder();

    const dialog = page.getByRole('dialog', { name: 'Filtros' });
    await filtersButton.click();
    await expect(dialog).toBeVisible();
    const search = dialog.getByRole('searchbox', { name: 'Buscar pagos' });
    await expect(search).toBeVisible();
    await expect(dialog.getByLabel('Cuenta')).toBeVisible();
    await expect(dialog.getByRole('tab', { name: 'Recurrentes' })).toBeVisible();

    await search.fill('vídeo');
    await expect
      .poll(async () => {
        const rows = page.locator('[data-payment-month] [data-payment-date]');
        const count = await rows.count();
        if (count === 0) return null;
        const texts = await rows.allTextContents();
        return texts.every((text) => text.includes('Suscripción vídeo'));
      })
      .toBe(true);
    await expect(
      page.locator('[data-payment-month]').getByText('Alquiler', { exact: true }),
    ).toHaveCount(0);

    await search.fill('zzzz');
    await expect(page.getByText('No hay pagos que coincidan')).toBeVisible();
    await dialog.getByRole('button', { name: 'Ver pagos' }).click();
    await expect(dialog).toHaveCount(0);

    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await expect(page.getByText('No hay pagos que coincidan')).toHaveCount(0);
    await expect(page.locator('[data-payment-month] [data-payment-date]').first()).toBeVisible();

    await page.setViewportSize({ width: 320, height: 720 });
    await page.evaluate(() => {
      const scroller = document.querySelector<HTMLElement>('[data-shell-scroll]');
      scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' });
    });
    await expect(compact).toBeVisible();
    await expect
      .poll(() =>
        page
          .locator('[data-shell-scroll]')
          .evaluate((element) => getComputedStyle(element).maskImage),
      )
      .toBe('none');
    await expectFiltersAlignedWithTotal();
    await expectHeaderOrder();
    await expectClearOfActions();
  });

  test('filtra los pagos por cuenta desde la hoja Filtros', async ({ page }) => {
    const compact = await openCompactPaymentsCalendar(page);
    await compact.getByRole('button', { name: 'Filtros', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Filtros' });
    const trigger = dialog.getByLabel('Cuenta');
    await expect(trigger).toBeVisible();

    await trigger.click();
    const panel = page.getByRole('listbox', { name: 'Cuenta' });
    await expect(panel).toBeVisible();
    await panel.getByRole('option', { name: 'Cuenta conjunta' }).click();
    await expect(trigger).toHaveAttribute('data-value', 'demo-acc-joint');
    await dialog.getByRole('button', { name: 'Ver pagos' }).click();
    await expect(dialog).toHaveCount(0);

    await expect(page.locator('[data-hero="payments"]')).toContainText(
      'Compromiso mensual de Cuenta conjunta',
    );
    await expect(
      page.locator('[data-payment-month]').getByText('Sofá', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-payment-month]').getByText('Alquiler', { exact: true }),
    ).toHaveCount(0);
  });
});
