import { expect, test } from '@playwright/test';
import { seedDemo } from './helpers';

function monthLabel(offset = 0): string {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  const label = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function monthKey(offset = 0): string {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

test.describe('planificador', () => {
  test('revisa la previsión, navega de mes y marca un pago vinculado', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/pagos');
    await page.getByRole('link', { name: 'Planificador' }).first().click();

    await expect(page).toHaveURL(/\/planificador/);
    await expect(
      page.getByRole('heading', { name: 'Planificador', exact: true }).first(),
    ).toBeVisible();

    const toolbar = page.locator('[data-planner-toolbar]');
    await expect(toolbar.getByRole('heading', { name: monthLabel(0) })).toBeVisible();
    await expect(page.locator('[data-planner-next-month]')).toContainText(
      'Previsión del mes siguiente',
    );

    await page.getByRole('button', { name: 'Mes siguiente' }).click();
    await expect(page).toHaveURL(new RegExp(`mes=${monthKey(1)}`));
    await expect(toolbar.getByRole('heading', { name: monthLabel(1) })).toBeVisible();

    const payButton = page
      .getByRole('button', { name: /^Marcar (pagado|cobrado):/ })
      .first();
    await expect(payButton).toBeVisible();
    const label = (await payButton.getAttribute('aria-label')) ?? '';
    const concept = label.replace(/^Marcar (pagado|cobrado): /, '');
    await payButton.click();
    await expect(page.getByText(/Pago registrado|Cobro registrado/).first()).toBeVisible();

    const paidRow = page
      .locator('[data-planner-entry]')
      .filter({ hasText: concept })
      .filter({ has: page.locator('a[href*="/movimientos?movimiento="]') })
      .first();
    await expect(paidRow).toBeVisible();

    const movementLink = paidRow.getByRole('link', {
      name: new RegExp(`Ver movimiento de ${concept}`),
    });
    await expect(movementLink).toHaveAttribute('href', /\/movimientos\?movimiento=/);
    await movementLink.click();

    await expect(page).toHaveURL(/\/movimientos\?movimiento=/);
    await expect(page.getByRole('dialog', { name: concept })).toBeVisible();
  });
});
