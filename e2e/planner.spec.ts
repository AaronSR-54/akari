import { expect, test } from '@playwright/test';
import { E2E_NOW } from './clock';
import { seedDemo } from './helpers';

function monthLabel(offset = 0): string {
  const date = new Date(E2E_NOW);
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  const label = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function monthKey(offset = 0): string {
  const date = new Date(E2E_NOW);
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

test.describe('planificador', () => {
  test('revisa la previsión, navega de mes y marca un pago vinculado', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');
    await page.getByRole('tab', { name: 'Planificación' }).first().click();

    await expect(page).toHaveURL(/\/pagos\/planificacion/);
    await expect(page.getByRole('heading', { name: 'Pagos', exact: true }).first()).toBeVisible();

    const toolbar = page.locator('[data-planner-toolbar]');
    await expect(toolbar.getByRole('heading', { name: monthLabel(0) })).toBeVisible();
    await expect(page.getByRole('link', { name: /Ver mes/ })).toBeVisible();

    await page.getByRole('button', { name: 'Mes siguiente' }).first().click();
    await expect(page).toHaveURL(new RegExp(`mes=${monthKey(1)}`));
    await expect(toolbar.getByRole('heading', { name: monthLabel(1) })).toBeVisible();

    const payCheckbox = page
      .getByRole('checkbox', { name: /^Marcar (pagado|cobrado):/ })
      .first();
    await expect(payCheckbox).toBeVisible();
    const label = (await payCheckbox.getAttribute('aria-label')) ?? '';
    const concept = label.replace(/^Marcar (pagado|cobrado): /, '');
    await payCheckbox.click();
    await expect(page.getByText(/Pago registrado|Cobro registrado/).first()).toBeVisible();

    const paidRow = page
      .locator('[data-planner-entry]')
      .filter({ hasText: concept })
      .filter({ has: page.locator('a[href^="/movimientos/"]') })
      .first();
    await expect(paidRow).toBeVisible();

    const movementLink = paidRow.getByRole('link', {
      name: new RegExp(`Ver movimiento de ${concept}`),
    });
    await expect(movementLink).toHaveAttribute('href', /\/movimientos\/[^?]+/);
    await movementLink.click();

    await expect(page).toHaveURL(/\/movimientos\/[^?]+/);
    await expect(page.getByRole('heading', { name: concept })).toBeVisible();
  });

  test('añade una partida, la marca, abre su movimiento y la desmarca', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos/planificacion');
    await expect(page.locator('[data-planner-cash]').first()).toBeVisible();

    await page.getByRole('button', { name: 'Añadir partida' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva partida' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Importe/).fill('25,00');
    await dialog.getByLabel(/Concepto/).fill('Regalo');
    await dialog.getByRole('button', { name: 'Añadir partida' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('Partida creada').first()).toBeVisible();

    const row = page
      .locator('[data-planner-entry]')
      .filter({ hasText: 'Regalo' })
      .first();
    await expect(row).toContainText('Partida');

    await row.getByRole('checkbox', { name: 'Marcar pagado: Regalo' }).click();
    await expect(page.getByText('Pago registrado').first()).toBeVisible();
    await expect(row.getByRole('checkbox', { name: 'Desmarcar partida: Regalo' })).toBeChecked();
    await expect(row).toContainText('Regalo');

    const movementLink = row.getByRole('link', { name: /Ver movimiento de Regalo/ });
    await expect(movementLink).toHaveAttribute('href', /\/movimientos\/[^?]+/);
    await movementLink.click();
    await expect(page).toHaveURL(/\/movimientos\/[^?]+/);
    await expect(page.getByRole('heading', { name: 'Regalo' })).toBeVisible();

    await page.goBack();
    await expect(page.locator('[data-planner-toolbar]')).toBeVisible();
    const paidRow = page
      .locator('[data-planner-entry]')
      .filter({ hasText: 'Regalo' })
      .first();
    await paidRow.getByRole('checkbox', { name: 'Desmarcar partida: Regalo' }).click();
    await expect(page.getByText('Partida desmarcada').first()).toBeVisible();
    await expect(
      paidRow.getByRole('link', { name: /Ver movimiento de Regalo/ }),
    ).toHaveCount(0);
  });
});
