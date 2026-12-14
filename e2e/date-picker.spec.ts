import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { openIndividualMovement, seedDemo } from './helpers';

function visible(page: Page, text: string | RegExp) {
  return page.getByText(text).filter({ visible: true }).first();
}

/** Acepta la fecha completa de escritorio o la compacta de móvil. */
function dayYearPattern(date: string) {
  const parts = date.split(' ');
  return new RegExp(`${parts[0]} .* ${parts.at(-1)}`);
}

function mobileOnly() {
  test.skip(
    test.info().project.name !== 'mobile-web',
    'Cobertura específica de la hoja inferior móvil',
  );
}

async function pickDay(
  page: import('@playwright/test').Page,
  day: number,
  { inModal = false }: { inModal?: boolean } = {},
) {
  const trigger = page.getByRole('button', { name: 'Fecha' });
  await trigger.click();
  const sheet = page.getByRole('dialog', { name: 'Fecha' });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute('aria-modal', inModal ? 'false' : 'true');
  if (inModal) {
    await expect(page.getByRole('dialog', { name: 'Fecha' }).getByRole('button', { name: 'Cerrar' })).toHaveCount(0);
  }
  await sheet
    .getByRole('button', { name: new RegExp(`^${String(day).padStart(2, '0')} `) })
    .click();
  await expect(sheet).toHaveCount(0);
  return { trigger, pickedDate: ((await trigger.textContent()) ?? '').trim() };
}

test.describe('calendario de fecha en móvil', () => {
  test('elige la fecha con el panel anclado en el alta de movimiento', async ({ page }) => {
    mobileOnly();
    await seedDemo(page);
    await page.goto('/movimientos');
    const dialog = await openIndividualMovement(page);
    await dialog.getByLabel('Importe').fill('25');
    await dialog.getByLabel('Concepto').fill('Cena móvil');

    const { pickedDate } = await pickDay(page, 10, { inModal: true });
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/movimientos$/);
    await expect(visible(page, 'Cena móvil')).toBeVisible();

    await visible(page, 'Cena móvil').click();
    await expect(page.getByRole('heading', { name: 'Cena móvil' })).toBeVisible();
    await expect(visible(page, dayYearPattern(pickedDate))).toBeVisible();
  });

  test('el panel de fecha dentro del diálogo de edición se cierra solo con Escape', async ({ page }) => {
    mobileOnly();
    await seedDemo(page);
    await page.goto('/movimientos');
    await visible(page, 'Cena con amigos').click();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await page.getByRole('button', { name: 'Editar' }).click();
    const dialog = page.getByRole('dialog', { name: 'Editar movimiento' });
    await expect(dialog).toBeVisible();

    const { pickedDate } = await pickDay(page, 21, { inModal: true });
    await dialog.getByRole('button', { name: 'Guardar' }).click();
    await expect(visible(page, dayYearPattern(pickedDate))).toBeVisible();

    await page.getByRole('button', { name: 'Editar' }).click();
    await dialog.getByRole('button', { name: 'Fecha' }).click();
    await expect(page.getByRole('dialog', { name: 'Fecha' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Fecha' })).toHaveCount(0);
    await expect(dialog).toBeVisible();
  });

  test('elige la fecha con la hoja inferior en el gasto grupal', async ({ page }) => {
    mobileOnly();
    await seedDemo(page);
    await page.goto('/grupos/demo-grp-flat');
    await page.getByRole('button', { name: 'Registrar gasto' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo gasto grupal' });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Concepto').fill('Tarta');
    await dialog.getByLabel('Importe').fill('18');

    const { pickedDate } = await pickDay(page, 12, { inModal: true });
    await dialog.getByRole('button', { name: 'Guardar y repartir' }).click();
    const row = page.getByRole('button', { name: 'Ver detalle de Tarta' });
    await expect(row).toBeVisible();
    await expect(row.getByText(new RegExp(`^${pickedDate.split(' ')[0]} `))).toBeVisible();
    await expect(row.getByText(/· \d+ participantes/)).toBeVisible();
  });
});
