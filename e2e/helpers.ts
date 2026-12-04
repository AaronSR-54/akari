import { expect, type Page } from '@playwright/test';

export const TEMPORARY_SESSION_KEY = 'akari:temporary-session';
export const E2E_PASSCODE = 'contraseña-e2e-larga';

/** Crea la contraseña local si el espacio todavía no está protegido. */
export async function createVaultIfNeeded(page: Page) {
  const heading = page.getByRole('heading', { name: 'Protege tus datos' });
  if (!(await heading.isVisible().catch(() => false))) return;
  await page.getByLabel(/^Contraseña/).fill(E2E_PASSCODE);
  await page.getByLabel(/Repite la contraseña/).fill(E2E_PASSCODE);
  await page.getByRole('button', { name: 'Crear contraseña' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Protege tus datos' })).toHaveCount(0);
}

/** Desbloquea el espacio tras una recarga o una pestaña nueva. */
export async function unlockVault(page: Page) {
  const heading = page.getByRole('heading', { name: 'Desbloquea tus datos' });
  if (!(await heading.isVisible().catch(() => false))) return;
  await page.getByLabel(/Contraseña local/).fill(E2E_PASSCODE);
  await page.getByRole('button', { name: 'Desbloquear' }).click();
  await expect(heading).toHaveCount(0);
}

/**
 * Deja el navegador como un dispositivo nuevo: borra la sesión temporal y
 * abre la ruta indicada para que la compuerta de acceso decida.
 */
export async function startSignedOut(page: Page, path = '/') {
  await page.goto('/entrar');
  await page.evaluate((key) => window.localStorage.removeItem(key), TEMPORARY_SESSION_KEY);
  if (path !== '/entrar') await page.goto(path);
}

export async function seedDemo(page: Page) {
  await page.goto('/onboarding');
  await createVaultIfNeeded(page);
  await unlockVault(page);
  await page.getByRole('button', { name: 'Ver con datos de ejemplo' }).click();
  await page.waitForURL(/\/$/);
  await expect(page.locator('[data-hero="balance"]')).toBeVisible();
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}

export async function expectGreetingForViewport(page: Page) {
  await expect(page.getByRole('heading', { name: /Buen[oa]s/ })).toBeVisible();
}

export async function expectHeadingForViewport(page: Page, name: string) {
  const heading = page.getByRole('heading', { name, exact: true });
  if ((page.viewportSize()?.width ?? 0) >= 768) {
    await expect(heading).toBeVisible();
  } else {
    await expect(heading).toHaveCount(0);
  }
}

export async function startEmpty(page: Page) {
  await page.goto('/onboarding');
  await createVaultIfNeeded(page);
  await unlockVault(page);
  await page.getByRole('button', { name: 'Omitir el asistente' }).click();
  await page.waitForURL(/\/$/);
  await expect(page.locator('.akari-loading--fullscreen')).toHaveCount(0);
}

export async function openNewAccount(page: Page) {
  await page.goto('/');
  // En el resumen con cuentas el alta es la píldora «Nueva cuenta»; sin
  // cuentas, el estado vacío ofrece «Añadir cuenta». Esperamos a que aparezca
  // cualquiera de las dos en vez de comprobar el DOM antes de que cargue.
  const trigger = page.getByRole('button', { name: /^(Nueva cuenta|Añadir cuenta)$/ }).first();
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Nueva cuenta' })).toBeVisible();
}

export async function openNav(page: Page, name: string) {
  await page.getByRole('link', { name, exact: true }).first().click();
  await expect(page.getByRole('heading', { name, exact: true }).first()).toBeVisible();
}

export async function chooseOption(page: Page, label: string, option: string) {
  const dialogs = page.getByRole('dialog').filter({ visible: true });
  const root = (await dialogs.count()) > 0 ? dialogs.first() : page;
  const trigger = root.getByLabel(label, { exact: true }).filter({ visible: true }).first();
  await trigger.click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
}
