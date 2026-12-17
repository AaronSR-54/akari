import { expect, test } from './base';
import {
  openIndividualMovement,
  seedDemo,
  setShellMode,
  startEmpty,
} from './helpers';

test.describe('shell web', () => {
  test('sidebar, tablet y móvil sin desbordamiento', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await expect(page.locator('aside')).toBeVisible();

    await page.setViewportSize({ width: 900, height: 900 });
    await expect(page.locator('aside')).toBeHidden();
    await expect(page.locator('[data-header-nav]')).toBeVisible();
    await expect(
      page.locator('[data-header-nav]').getByRole('navigation', { name: 'Navegación principal' }),
    ).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('navigation', { name: 'Navegación principal' }).last()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('el overscroll se contiene en escritorio y no en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await seedDemo(page);
    const overscrollY = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).overscrollBehaviorY);
    await expect.poll(overscrollY).toBe('none');

    await page.setViewportSize({ width: 390, height: 600 });
    await expect.poll(overscrollY).toBe('auto');
  });

  test('la barra de desplazamiento usa los tokens y se adapta al tema', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await seedDemo(page);
    await page.goto('/movimientos');
    await page.locator('[data-movements-list]:visible').first().waitFor();
    await page.mouse.move(10, 10);

    const readScrollbar = () =>
      page.evaluate(() => {
        const main = document.querySelector('main');
        if (!main) throw new Error('Falta main');
        const style = getComputedStyle(main);
        const root = getComputedStyle(document.documentElement);
        return {
          scrollbarWidth: style.getPropertyValue('scrollbar-width'),
          scrollbarColor: style.getPropertyValue('scrollbar-color'),
          overflowY: style.overflowY,
          accent: root.getPropertyValue('--color-accent-default').trim(),
          accentRgb: root.getPropertyValue('--color-accent-default-rgb').trim(),
          scrolls: main.scrollHeight > main.clientHeight,
          documentScrolls:
            document.documentElement.scrollHeight > document.documentElement.clientHeight,
          right: main.getBoundingClientRect().right,
          viewport: window.innerWidth,
        };
      });

    await expect.poll(async () => (await readScrollbar()).scrolls).toBe(true);
    const light = await readScrollbar();
    expect(light.scrollbarWidth).toBe('thin');
    expect(light.scrollbarColor).toContain('232, 163, 61');
    expect(light.scrollbarColor).toContain('0.55');
    expect(light.scrollbarColor).toContain('rgba(0, 0, 0, 0)');
    expect(light.overflowY).toBe('auto');
    expect(light.scrolls).toBe(true);
    expect(light.documentScrolls).toBe(false);
    expect(Math.round(light.right)).toBe(light.viewport);

    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    const dark = await readScrollbar();
    expect(dark.accent).not.toBe(light.accent);
    expect(dark.scrollbarColor).not.toBe(light.scrollbarColor);

    await page.setViewportSize({ width: 900, height: 900 });
    const tabletWidth = await page.evaluate(() =>
      getComputedStyle(document.querySelector('main')!).getPropertyValue('scrollbar-width'),
    );
    expect(tabletWidth).toBe('auto');

    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 900, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(1);
    }

    await page.goto('/');
    const noScrollbar = page.locator('.no-scrollbar').first();
    await expect(noScrollbar).toBeVisible();
    const hidden = await noScrollbar.evaluate((element) => ({
      scrollable: element.scrollWidth > element.clientWidth,
      width: getComputedStyle(element).getPropertyValue('scrollbar-width'),
      display: getComputedStyle(element, '::-webkit-scrollbar').display,
    }));
    expect(hidden.scrollable).toBe(true);
    expect(hidden.width).toBe('none');
    expect(hidden.display).toBe('none');
  });

  test('la sidebar y la cabecera permanecen fijas al hacer scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await seedDemo(page);
    await page.goto('/ajustes');
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();

    const aside = page.locator('aside');
    const header = page.locator('header.h-header');
    await expect(header).toBeVisible();
    await expect(header).toContainText('Ajustes');
    await expect(header).not.toContainText('Perfil, preferencias y datos');
    await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toHaveCount(1);
    await expect(header.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
    await expect(page).toHaveTitle('Ajustes · akari', { timeout: 30_000 });
    await expect(
      page.locator('main').getByText('Perfil, preferencias y datos', {
        exact: false,
      }),
    ).toBeVisible();
    const before = { aside: await aside.boundingBox(), header: await header.boundingBox() };
    expect(before.header?.y).toBe(0);
    const contentHeader = page.locator('main header').first();
    const contentBox = await contentHeader.boundingBox();
    const gap = (contentBox?.y ?? 0) - ((before.header?.y ?? 0) + (before.header?.height ?? 0));
    expect(Math.round(gap)).toBe(16);
    const mainPadding = await page.locator('main').evaluate((element) => {
      const style = getComputedStyle(element);
      return { top: style.paddingTop, bottom: style.paddingBottom };
    });
    expect(mainPadding.bottom).toBe('32px');

    const scroller = page.locator('main');
    await scroller.evaluate((element) => element.scrollTo(0, 220));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(150);

    const after = { aside: await aside.boundingBox(), header: await header.boundingBox() };
    expect(after.aside?.y).toBe(before.aside?.y);
    expect(after.header?.y).toBe(0);
    await expect(header).toBeVisible();
  });

  test('la cabecera de escritorio es transparente y el contenido se desvanece bajo ella', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/movimientos');

    const header = page.locator('header.h-header');
    const title = header.getByRole('heading', { level: 1 });
    const scroller = page.locator('main');
    const maskImage = () =>
      scroller.evaluate((element) => {
        const styles = getComputedStyle(element);
        return styles.maskImage || styles.webkitMaskImage;
      });
    const firstBlockTop = () =>
      scroller
        .locator(':scope > div')
        .first()
        .evaluate((element) => Math.round(element.getBoundingClientRect().top));

    await expect(header).toBeVisible();
    await expect(title).toBeVisible();
    await expect(page.locator('[data-header-surface]')).toHaveCount(0);
    await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(header).toHaveCSS('box-shadow', 'none');
    // El degradado oculta el contenido bajo la cabecera y lo revela 16 px más abajo.
    const mask = await maskImage();
    expect(mask).toContain('56px');
    expect(mask).toContain('72px');

    const before = await header.boundingBox();
    const titleBefore = await title.boundingBox();
    expect(Math.round(before?.height ?? 0)).toBe(72);
    expect(await firstBlockTop()).toBe(88);

    await scroller.evaluate((element) => element.scrollTo(0, 260));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
    await expect(page.locator('[data-header-surface]')).toHaveCount(0);
    await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(header).toHaveCSS('box-shadow', 'none');
    expect(await maskImage()).toBe(mask);
    expect((await title.boundingBox())?.x).toBe(titleBefore?.x);
    expect((await title.boundingBox())?.y).toBe(titleBefore?.y);

    // El título sigue al sangrado del contenido con la sidebar fijada.
    await page.locator('aside').hover();
    await page.locator('aside').getByRole('button', { name: 'Expandir navegación' }).click();
    expect((await title.boundingBox())?.x).toBe((titleBefore?.x ?? 0) + 164);
    expect((await title.boundingBox())?.y).toBe(titleBefore?.y);

    await scroller.evaluate((element) => element.scrollTo(0, 0));
    expect(await firstBlockTop()).toBe(88);
    const after = await header.boundingBox();
    expect(after?.y).toBe(before?.y);
    expect(after?.height).toBe(before?.height);
  });

  test('en tablet la navegación usa la barra superior del escritorio', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    await seedDemo(page);
    await page.goto('/movimientos');

    const headerNav = page.locator('[data-header-nav]');
    const scroller = page.locator('main');
    await expect(headerNav).toBeVisible();
    await expect(page.locator('aside')).toBeHidden();
    await expect(page.locator('header.h-header')).toBeHidden();
    await expect(headerNav).toHaveCSS('background-color', 'rgb(247, 242, 233)');
    // La barra es la del header de escritorio: marca, destinos, buscador, avisos y avatar.
    await expect(headerNav.getByRole('link')).toHaveCount(6);
    await expect(headerNav.getByRole('button', { name: 'Buscar' })).toBeVisible();
    await expect(headerNav.getByRole('button', { name: /Avisos/ })).toBeVisible();
    await expect(headerNav.locator('[role="img"][aria-label="Marta"]')).toBeVisible();
    // El logotipo comparte el centro vertical de la barra.
    const centers = await headerNav.evaluate((nav) => {
      const center = (element: Element) => {
        const rect = element.getBoundingClientRect();
        return rect.top + rect.height / 2;
      };
      const logo = nav.querySelector('a[aria-label="akari, ir al resumen"] [role="img"]');
      return { bar: center(nav), logo: logo ? center(logo) : null };
    });
    expect(centers.logo).not.toBeNull();
    expect(Math.abs((centers.logo ?? 0) - centers.bar)).toBeLessThanOrEqual(1);
    // El título vive en el contenido y la barra no aplica la máscara del escritorio.
    await expect(scroller.getByRole('heading', { name: 'Movimientos', level: 1 })).toBeVisible();
    const maskImage = await scroller.evaluate((element) => {
      const styles = getComputedStyle(element);
      return styles.maskImage || styles.webkitMaskImage;
    });
    expect(maskImage).toBe('none');

    // El contenido arranca 24 px por debajo de la barra.
    const headerBox = await headerNav.boundingBox();
    const firstBlock = await scroller
      .locator(':scope > div')
      .first()
      .evaluate((element) => element.getBoundingClientRect().top);
    expect(Math.round(firstBlock - ((headerBox?.y ?? 0) + (headerBox?.height ?? 0)))).toBe(24);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('la cabecera de pagos muestra solo el título', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/pagos');

    const header = page.locator('header.h-header');
    await expect(header.getByRole('heading', { name: 'Pagos', level: 1 })).toBeVisible();
    await expect(header).not.toContainText('Tus suscripciones, facturas y compras a plazos');
    await expect(page.getByText('Tus suscripciones, facturas y compras a plazos')).toHaveCount(0);
    await expect(page.locator('main [data-hero="payments"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pagos', level: 1 })).toHaveCount(1);
  });

  test('el resumen lleva el saludo sin subtítulo en la cabecera', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);

    const header = page.locator('header.h-header');
    await expect(header.getByRole('heading', { name: /Buen[oa]s/ })).toBeVisible();
    await expect(header).not.toContainText('domingo, 29 de noviembre');
    await expect(page.locator('[data-hero="balance"]')).toContainText(
      'Saldo actual · domingo, 29 de noviembre',
    );
    const mainBox = await page.locator('main').boundingBox();
    const headerBox = await header.boundingBox();
    const balanceBox = await page.locator('[data-hero="balance"]').boundingBox();
    expect(
      Math.round((balanceBox?.y ?? 0) - ((headerBox?.y ?? 0) + (headerBox?.height ?? 0))),
    ).toBe(16);
    expect(Math.round((mainBox?.y ?? 0) + (mainBox?.height ?? 0))).toBe(
      page.viewportSize()?.height,
    );
    const mainPaddingBottom = await page
      .locator('main')
      .evaluate((element) => getComputedStyle(element).paddingBottom);
    expect(mainPaddingBottom).toBe('32px');
    const frameOverflow = await page
      .locator('[data-shell-frame]')
      .evaluate((element) => getComputedStyle(element).overflow);
    expect(frameOverflow).toBe('visible');
    await expect(page).toHaveTitle('Resumen · akari', { timeout: 30_000 });
  });

  test('el título queda justo bajo la barra en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    await page.goto('/ajustes');

    const bar = page.locator('header.sticky.top-0:visible');
    const title = page.getByRole('heading', { name: 'Ajustes', level: 1 });
    await expect(bar).toBeVisible();
    const barBox = await bar.boundingBox();
    const titleBox = await title.boundingBox();
    const gap = (titleBox?.y ?? 0) - ((barBox?.y ?? 0) + (barBox?.height ?? 0));
    expect(gap).toBeGreaterThanOrEqual(0);
  });

  test('el modo header deja solo la navegación superior', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await seedDemo(page);
    await page.goto('/ajustes');
    await setShellMode(page, 'header');

    const nav = page.locator('header.sticky.top-0:visible');
    await expect(nav).toBeVisible();
    await expect(page.locator('header.h-header')).toHaveCount(0);
    expect((await nav.boundingBox())?.y).toBe(0);

    const scroller = page.locator('main');
    await scroller.evaluate((element) => element.scrollTo(0, 220));
    await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(150);

    const navBox = await nav.boundingBox();
    expect(navBox?.y).toBe(0);
    await expect(page.getByRole('button', { name: 'Buscar' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Avisos' })).toHaveCount(1);
  });

  test('la identidad aparece una sola vez en cada variante', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await seedDemo(page);
    await page.goto('/ajustes');

    await expect(page.locator('aside').getByRole('img', { name: 'Marta' })).toHaveCount(1);
    await expect(page.locator('[data-profile="panel"]').getByRole('img', { name: 'Marta' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Buscar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Avisos' })).toBeVisible();

    await setShellMode(page, 'header');
    await expect(page.locator('aside')).toHaveCount(0);
    await expect(
      page.locator('header.sticky.top-0:visible').getByRole('img', { name: 'Marta' }),
    ).toHaveCount(1);
  });

  test('el avatar abre ajustes en todas las variantes del shell', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);

    const accederAjustes = async () => {
      await page.getByRole('link', { name: 'Ajustes', exact: true }).click();
      await expect(page).toHaveURL(/\/ajustes$/);
    };

    await accederAjustes();

    await setShellMode(page, 'header');
    await page.goto('/');
    await accederAjustes();

    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/');
    await accederAjustes();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await accederAjustes();
  });

  test('la vuelta de subpáginas lleva a su sección y las principales conservan el logo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);

    const volver = (name: string) => page.getByRole('link', { name, exact: true }).first();
    const logo = page.locator('a[data-header-logo]');

    await page.goto('/movimientos/demo-mov-dinner');
    await expect(page.getByRole('heading', { name: 'Cena con amigos', exact: true })).toBeVisible();
    const volverMovimiento = volver('Volver a Movimientos');
    await expect(volverMovimiento).toBeVisible();
    await expect(volverMovimiento).toHaveAttribute('href', '/movimientos');
    await expect(logo).toHaveCount(0);
    await page.locator('main').evaluate((element) => element.scrollTo(0, 240));
    await expect(volverMovimiento).toBeVisible();
    await volverMovimiento.click();
    await expect(page).toHaveURL(/\/movimientos$/);
    await expect(logo).toHaveCount(1);

    await page.goto('/cuentas/demo-acc-day');
    await expect(volver('Volver al resumen')).toHaveAttribute('href', '/');
    await volver('Volver al resumen').click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/grupos/demo-grp-flat');
    await expect(volver('Volver a Grupos')).toHaveAttribute('href', '/grupos');

    await page.goto('/cuotas/demo-plan-trip');
    await expect(volver('Volver a Pagos')).toHaveAttribute('href', '/pagos');

    await page.goto('/recurrentes/demo-rec-netflix');
    await expect(volver('Volver a Pagos')).toHaveAttribute('href', '/pagos');

    await page.goto('/pagos/planificacion');
    await expect(page.getByRole('link', { name: /^Volver a / })).toHaveCount(0);
    await expect(logo).toHaveCount(1);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/movimientos/demo-mov-dinner');
    const header = page.locator('header.h-header');
    const volverEscritorio = header.getByRole('link', { name: 'Volver a Movimientos' });
    await expect(volverEscritorio).toBeVisible();
    await expect(volverEscritorio).toHaveAttribute('href', '/movimientos');
    await expect(page.getByRole('heading', { name: 'Cena con amigos', level: 1 })).toHaveCount(1);
    await volverEscritorio.click();
    await expect(page).toHaveURL(/\/movimientos$/);
  });

  test('deep links y atajo de búsqueda', async ({ page }) => {
    await seedDemo(page);
    await page.goto('/cuentas/demo-acc-day');
    await expect(page.getByRole('heading', { name: 'Cuenta diaria' })).toBeVisible();
    await expect(page).toHaveTitle('Cuenta diaria · akari', { timeout: 30_000 });
    await expect(page.locator('[data-hero="balance"]')).toBeVisible();
    await expect(page).toHaveTitle('Cuenta diaria · akari');

    await page.goto('/movimientos?cuenta=demo-acc-day');
    const mobile = (page.viewportSize()?.width ?? 0) < 768;
    if (mobile) await page.getByRole('button', { name: 'Filtros', exact: true }).click();
    await expect(page.getByLabel('Cuenta', { exact: true }).filter({ visible: true }).first()).toHaveAttribute('data-value', 'demo-acc-day');
    if (mobile) await page.keyboard.press('Escape');

    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Buscar en akari' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('searchbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('un movimiento buscado abre su detalle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Buscar en akari' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('searchbox').fill('Cena');
    const result = dialog.getByRole('link', { name: /Cena con amigos/ });
    await expect(result).toHaveAttribute('href', '/movimientos/demo-mov-dinner');
    await result.click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/movimientos\/demo-mov-dinner$/);
    await expect(page.getByRole('heading', { name: 'Cena con amigos', level: 1 })).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Buscar movimientos' })).toHaveCount(0);
  });

  test('ninguna navegación ofrece el destino Cuentas y las rutas de cuenta marcan Resumen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const primera = page.locator('[data-panel="accounts"] a[data-account]').first();
    await expect(primera).toBeVisible();
    const accountId = await primera.getAttribute('data-account');
    expect(accountId).toBeTruthy();

    const nav = page.locator('aside[aria-label="Navegación principal"]:visible');
    await expect(nav.locator('ul a')).toHaveCount(4);
    await expect(nav.getByRole('link', { name: 'Cuentas' })).toHaveCount(0);
    await expect(nav.getByRole('link', { name: 'Resumen', exact: true })).toHaveAttribute('aria-current', 'page');

    await page.goto(`/cuentas/${accountId}`);
    await expect(nav.getByRole('link', { name: 'Resumen', exact: true })).toHaveAttribute('aria-current', 'page');

    await page.getByRole('button', { name: 'Editar' }).click();
    const editDialog = page.getByRole('dialog', { name: 'Editar cuenta' });
    await expect(editDialog).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/cuentas/${accountId}$`));
    await expect(nav.getByRole('link', { name: 'Resumen', exact: true })).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await expect(editDialog).toBeHidden();

    await page.goto('/movimientos');
    await expect(nav.getByRole('link', { name: 'Movimientos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(nav.getByRole('link', { name: 'Resumen', exact: true })).not.toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('el desplegable muestra una lista única por fecha y limpia el indicador al abrir', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);

    const bell = page.getByRole('button', { name: 'Avisos, 6 pendientes' });
    await expect(bell).toBeVisible();
    await bell.click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(360);
    expect(box?.width ?? 0).toBeLessThan(520);
    const bellBox = await page.getByRole('button', { name: /^Avisos/ }).boundingBox();
    expect(Math.abs((box?.x ?? 0) + (box?.width ?? 0) - ((bellBox?.x ?? 0) + (bellBox?.width ?? 0)))).toBeLessThan(8);
    await expect(
      dialog.getByRole('heading', { name: /Pagos próximos|Cuentas compartidas|Liquidaciones/ }),
    ).toHaveCount(0);
    const items = dialog.getByRole('listitem');
    await expect(items).toHaveCount(6);
    await expect(items.nth(0)).toContainText('Ana gastó dinero');
    await expect(items.nth(1)).toContainText('Debes 20,00');
    await expect(items.nth(2)).toContainText('Debes 30,00');
    await expect(items.nth(3)).toContainText('Alquiler');
    await expect(items.nth(4)).toContainText('Suscripción vídeo');
    await expect(items.nth(5)).toContainText('Viaje · cuota');
    await expect(items.last()).toBeInViewport();
    const payment = dialog.getByRole('link', { name: /Viaje · cuota/ });
    await expect(payment).toHaveAttribute('data-tone', 'danger');
    await expect(payment).toHaveClass(/bg-status-danger-soft/);
    await expect(payment).toHaveAttribute('href', '/cuotas/demo-plan-trip');
    await expect(payment).toContainText('Próxima');
    await expect(items.nth(3).getByRole('link')).toHaveClass(/bg-status-info-soft/);
    await expect(items.nth(4).getByRole('link')).toHaveClass(/bg-status-info-soft/);
    await expect(payment).toContainText('Saldo');
    await expect(payment).toContainText('Cuenta conjunta');
    await expect(dialog.getByText('Pagar')).toHaveCount(0);
    await expect(dialog.getByRole('link', { name: 'Ver todos los pagos' })).toHaveCount(0);

    const clearedBell = page.getByRole('button', { name: 'Avisos' });
    await expect(clearedBell).toBeVisible();
    await expect(clearedBell.locator('[data-notification-count]')).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(clearedBell).toBeFocused();
  });

  test('abre la suscripción desde su aviso y registra el pago en el detalle', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.getByRole('button', { name: 'Avisos, 6 pendientes' }).click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    const row = dialog.getByRole('link', { name: /Suscripción vídeo/ });
    await expect(row).toBeVisible();
    await row.click();

    await expect(page).toHaveURL(/\/recurrentes\/demo-rec-netflix$/);
    await expect(page.getByRole('heading', { name: 'Suscripción vídeo' }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Registrar pago' }).click();
    const confirm = page.getByRole('dialog', { name: 'Registrar pago' });
    await expect(confirm).toContainText('¿Seguro que quieres registrar el pago');
    await expect(confirm.getByRole('tab', { name: /Fecha prevista/ })).toBeVisible();
    await confirm.getByRole('button', { name: 'Registrar pago' }).click();
    await expect(page.getByText('Pago registrado')).toBeVisible();

    await page.goto('/movimientos');
    await expect(page.getByText('Suscripción vídeo').first()).toBeVisible();
  });

  test('abre el plan desde un aviso de cuota', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.getByRole('button', { name: 'Avisos, 6 pendientes' }).click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    const row = dialog.getByRole('link', { name: /Viaje · cuota/ });
    await expect(row).toHaveAttribute('href', '/cuotas/demo-plan-trip');
    await row.click();

    await expect(page).toHaveURL(/\/cuotas\/demo-plan-trip$/);
    await expect(page.getByRole('heading', { name: 'Viaje' }).first()).toBeVisible();
  });

  test('la actividad conjunta muestra al autor y abre la cuenta', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.getByRole('button', { name: 'Avisos, 6 pendientes' }).click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    const activity = dialog.getByRole('link', { name: /Ana gastó dinero/ });
    await expect(activity).toContainText('Compra del piso');
    await expect(activity).toContainText('Cuenta conjunta');
    await activity.click();

    await expect(page).toHaveURL(/\/cuentas\/demo-acc-joint/);
    await expect(page.getByRole('heading', { name: 'Cuenta conjunta' })).toBeVisible();
    await expect(page.getByText('Compra del piso').first()).toBeVisible();
  });

  test('las liquidaciones pendientes abren el grupo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.getByRole('button', { name: 'Avisos, 6 pendientes' }).click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible();
    const settlement = dialog.getByRole('link', { name: /Debes 30,00.* a Ana/ });
    await expect(settlement).toBeVisible();
    await expect(dialog.getByRole('link', { name: /Debes 20,00.* a Luis/ })).toBeVisible();
    await settlement.click();

    await expect(page).toHaveURL(/\/grupos\/demo-grp-flat/);
    await expect(page.getByRole('heading', { name: 'Piso compartido' })).toBeVisible();
  });

  test('vuelve a avisar cuando aparece actividad nueva', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.getByRole('button', { name: 'Avisos, 6 pendientes' }).click();
    await expect(page.getByRole('button', { name: 'Avisos', exact: true })).toBeVisible();
    await expect(page.locator('[data-notification-kind]:visible').first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Avisos' })).toBeHidden();

    await page.goto('/cuentas/demo-acc-joint');
    const movementDialog = await openIndividualMovement(page);
    await expect(movementDialog.getByText('Registrado por')).toBeVisible();
    await movementDialog.getByLabel('Importe').fill('10');
    await movementDialog.getByLabel('Concepto').fill('Cena nueva');
    await movementDialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(movementDialog).toBeHidden();

    await expect(page.getByRole('button', { name: 'Avisos, 1 pendiente' })).toBeVisible();
  });

  test('el panel de avisos se abre desde la cabecera superior', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    await page.goto('/ajustes');
    await setShellMode(page, 'header');

    const bells = page.getByRole('button', { name: /^Avisos/ });
    await expect(bells).toHaveCount(1);
    await bells.click();
    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('listitem')).toHaveCount(6);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Avisos' })).toBeFocused();
  });

  test('el panel de avisos muestra su estado vacío sin indicador', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await startEmpty(page);

    const bell = page.getByRole('button', { name: 'Avisos' });
    await expect(bell).toBeVisible();
    await expect(bell.locator('[data-notification-count]')).toHaveCount(0);
    await bell.click();

    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('No hay avisos')).toBeVisible();
    await expect(dialog.getByRole('listitem')).toHaveCount(0);
  });

  test('la sidebar se expande con hover y foco', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const aside = page.locator('aside');
    await expect(aside).toHaveAttribute('data-expanded', 'false');
    await aside.hover();
    await expect(aside).toHaveAttribute('data-expanded', 'true');
    await page.mouse.move(600, 400);
    await expect(aside).toHaveAttribute('data-expanded', 'false');

    await aside.getByRole('link', { name: 'Movimientos' }).focus();
    await expect(aside).toHaveAttribute('data-expanded', 'true');
    await page.locator('header.h-header').getByRole('heading', { level: 1 }).click();
    await expect(aside).toHaveAttribute('data-expanded', 'false');
  });

  test('ítems de 44 px y avatar de 40 px sin desbordamiento', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await seedDemo(page);
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const navHeight = (selector: string) =>
      page.locator(selector).first().evaluate((el) => Math.round(el.getBoundingClientRect().height));

    await expect.poll(() => navHeight('aside ul li a:visible')).toBe(44);
    const asideAvatar = page.locator('aside [role="img"][aria-label="Marta"]');
    expect(Math.round((await asideAvatar.boundingBox())?.width ?? 0)).toBe(40);
    expect(await overflow()).toBeLessThanOrEqual(1);

    await page.goto('/ajustes');
    await setShellMode(page, 'header');
    await expect.poll(() => navHeight('header nav a:visible')).toBe(44);
    const headerAvatar = page.locator('header.sticky.top-0:visible [role="img"][aria-label="Marta"]');
    expect(Math.round((await headerAvatar.boundingBox())?.width ?? 0)).toBe(40);
    expect(await overflow()).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 900, height: 900 });
    await expect.poll(() => navHeight('[data-header-nav] nav a:visible')).toBe(44);
    const tabletAvatar = page.locator('[data-header-nav] [role="img"][aria-label="Marta"]');
    expect(Math.round((await tabletAvatar.boundingBox())?.width ?? 0)).toBe(40);
    expect(await overflow()).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileAvatar = page.locator('[role="img"][aria-label="Marta"]:visible').last();
    expect(Math.round((await mobileAvatar.boundingBox())?.width ?? 0)).toBe(40);
    const tabHeight = await page
      .locator('nav.fixed a')
      .first()
      .evaluate((el) => Math.round(el.getBoundingClientRect().height));
    expect(tabHeight).toBeGreaterThanOrEqual(44);
  });

  test('el logotipo mide 32 px en sidebar y en header', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const logoHeight = async () =>
      Math.round(
        (await page.locator('[role="img"][aria-label="akari"]:visible').first().boundingBox())?.height ?? 0,
      );

    await expect.poll(logoHeight).toBe(32);

    await page.goto('/ajustes');
    await setShellMode(page, 'header');
    await expect(page.locator('header.sticky.top-0:visible')).toBeVisible();
    await expect.poll(logoHeight).toBe(32);
  });

  test('el punto del logotipo compacto hace de punto final en la línea base', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const logo = page.locator('aside [role="img"][aria-label="akari"]:visible').first();
    await expect
      .poll(async () => Math.round((await logo.boundingBox())?.height ?? 0))
      .toBe(32);

    const glyph = logo.locator('span[aria-hidden="true"]').first();
    const dot = logo.locator('span[aria-hidden="true"]').last();
    await expect
      .poll(async () => {
        const glyphBox = await glyph.boundingBox();
        const dotBox = await dot.boundingBox();
        if (!glyphBox || !dotBox) return false;
        const dotCenterY = dotBox.y + dotBox.height / 2;
        const glyphCenterY = glyphBox.y + glyphBox.height / 2;
        const baselineGap = glyphBox.y + glyphBox.height - (dotBox.y + dotBox.height);
        return (
          dotCenterY > glyphCenterY &&
          dotBox.x > glyphBox.x + glyphBox.width &&
          baselineGap >= 1 &&
          baselineGap <= 12
        );
      })
      .toBe(true);
  });

  test('la sidebar se expande sobre el contenido sin redimensionarlo', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const aside = page.locator('aside');
    const main = page.locator('main');

    await expect(aside).toHaveAttribute('data-expanded', 'false');
    await expect.poll(async () => Math.round((await aside.boundingBox())?.width ?? 0)).toBe(76);
    const mainCompact = await main.boundingBox();

    await aside.hover();
    await expect(aside).toHaveAttribute('data-expanded', 'true');
    await expect.poll(async () => Math.round((await aside.boundingBox())?.width ?? 0)).toBe(240);
    const mainExpanded = await main.boundingBox();
    expect(mainExpanded?.x).toBe(mainCompact?.x);
    expect(mainExpanded?.width).toBe(mainCompact?.width);

    const asideBox = await aside.boundingBox();
    expect((asideBox?.x ?? 0) + (asideBox?.width ?? 0)).toBeGreaterThan(mainExpanded?.x ?? 0);

    await page.mouse.move(600, 400);
    await expect(aside).toHaveAttribute('data-expanded', 'false');
    await expect.poll(async () => Math.round((await aside.boundingBox())?.width ?? 0)).toBe(76);
    const mainCollapsed = await main.boundingBox();
    expect(mainCollapsed?.x).toBe(mainCompact?.x);
    expect(mainCollapsed?.width).toBe(mainCompact?.width);
  });

  test('el panel flotante se atenúa y al fijarlo se redimensiona el contenido', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedDemo(page);
    const aside = page.locator('aside');
    const main = page.locator('main');
    const scrim = page.locator('[data-sidebar-scrim]');

    await aside.hover();
    await expect(aside).toHaveAttribute('data-expanded', 'true');
    await expect(scrim).toHaveCount(1);
    expect(await aside.getAttribute('class')).toContain('elevation-3');
    const compactMain = await main.boundingBox();

    await aside.getByRole('button', { name: 'Expandir navegación' }).click();
    await expect(scrim).toHaveCount(0);
    await page.mouse.move(700, 500);
    await expect(aside).toHaveAttribute('data-expanded', 'true');
    await expect.poll(async () => Math.round((await main.boundingBox())?.x ?? 0)).toBe(
      Math.round((compactMain?.x ?? 0) + 164),
    );
    expect(Math.round((await main.boundingBox())?.width ?? 0)).toBe(Math.round((compactMain?.width ?? 0) - 164));
    expect(await aside.getAttribute('class')).toContain('elevation-1');

    await aside.hover();
    await aside.getByRole('button', { name: 'Colapsar navegación' }).click();
    await page.locator('header.h-header').getByRole('heading', { level: 1 }).click();
    await page.mouse.move(700, 500);
    await expect(aside).toHaveAttribute('data-expanded', 'false');
    await expect.poll(async () => Math.round((await main.boundingBox())?.x ?? 0)).toBe(Math.round(compactMain?.x ?? 0));
  });

  test('el error de almacenamiento conserva la navegación', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true });
    });
    await page.goto('/');
    await expect(page.getByText('No se puede abrir el almacenamiento local')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Navegación principal' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ajustes', exact: true }).first()).toBeVisible();
  });

  test('la navegación inferior flota separada de los bordes en móvil', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    const nav = page.locator('nav.fixed[aria-label="Navegación principal"]:visible');
    const box = await nav.boundingBox();
    const content = await page.locator('main').evaluate((el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        left: rect.left + parseFloat(style.paddingLeft),
        right: rect.right - parseFloat(style.paddingRight),
      };
    });
    expect(Math.round(box?.x ?? 0)).toBe(Math.round(content.left));
    expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(Math.round(content.right));
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(832);

    const surface = await nav.locator('ul').evaluate((el) => ({
      radius: getComputedStyle(el).borderRadius,
      shadow: getComputedStyle(el).boxShadow,
      blur: getComputedStyle(el).backdropFilter,
    }));
    expect(surface.radius).toBe('999px');
    expect(surface.shadow).not.toBe('none');
    expect(surface.blur).toContain('blur');

    const heights = await nav
      .locator('a, button')
      .evaluateAll((elements) => elements.map((el) => Math.round(el.getBoundingClientRect().height)));
    expect(heights).toHaveLength(5);
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);

    const active = nav.locator('a[aria-current="page"]');
    expect(await active.evaluate((el) => getComputedStyle(el).transitionDuration)).toContain('0.18s');
    const elevacionIcono = await active.evaluate((el) => {
      const icono = el.querySelector('svg').getBoundingClientRect();
      const enlace = el.getBoundingClientRect();
      return enlace.top + enlace.height / 2 - (icono.top + icono.height / 2);
    });
    expect(elevacionIcono).toBeGreaterThanOrEqual(4);
    expect(elevacionIcono).toBeLessThanOrEqual(8);
    const textoArriba = await active.evaluate((el) => {
      const etiqueta = [...el.querySelectorAll('span')].at(-1).getBoundingClientRect();
      return etiqueta.top - el.getBoundingClientRect().top;
    });
    expect(textoArriba).toBeLessThanOrEqual(40);
    expect(
      await active.locator('span').first().evaluate((el) => getComputedStyle(el).transitionDuration),
    ).toContain('0.18s');

    const indicador = nav.locator('[data-active-indicator]');
    expect(await indicador.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
      'rgba(0, 0, 0, 0)',
    );
    expect(await indicador.evaluate((el) => getComputedStyle(el).borderRadius)).toBe('999px');
    const [indicadorBox, activoBox] = await Promise.all([
      indicador.boundingBox(),
      active.boundingBox(),
    ]);
    // El activo occupa dos tercios de su columna, mucho más que un hueco fijo.
    expect(indicadorBox?.width ?? 0).toBeGreaterThanOrEqual(80);
    expect(Math.abs((indicadorBox?.width ?? 0) - (activoBox?.width ?? 0))).toBeLessThanOrEqual(1);
    const leftInicial = await indicador.evaluate((el) => getComputedStyle(el).left);
    expect(await indicador.evaluate((el) => getComputedStyle(el).transitionDuration)).toContain(
      '0.18s',
    );
    expect(
      await indicador.evaluate((el) => getComputedStyle(el).transitionTimingFunction),
    ).toBe('cubic-bezier(0.77, 0, 0.175, 1)');
    await nav.getByRole('link', { name: 'Movimientos' }).click();
    await expect(nav.getByRole('link', { name: 'Movimientos' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect
      .poll(() => indicador.evaluate((el) => getComputedStyle(el).left))
      .not.toBe(leftInicial);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    const yBefore = (await nav.boundingBox())?.y;
    await page.locator('main').evaluate((el) => el.scrollTo(0, 240));
    await expect.poll(() => page.locator('main').evaluate((el) => el.scrollTop)).toBeGreaterThan(150);
    expect((await nav.boundingBox())?.y).toBe(yBefore);
  });

  test('la barra móvil reparte cuatro destinos a 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await seedDemo(page);
    const nav = page.locator('nav.fixed[aria-label="Navegación principal"]:visible');

    await expect(nav.getByRole('link')).toHaveCount(4);
    await expect(nav.getByRole('link', { name: 'Cuentas' })).toHaveCount(0);
    await expect(nav.getByRole('button', { name: 'Añadir movimiento' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Grupos' })).toHaveAttribute('href', '/grupos');
    await expect(nav.getByRole('link', { name: 'Pagos' })).toHaveAttribute('href', '/pagos');

    const etiquetas = await nav.locator('a').evaluateAll((links) =>
      links.map((link) => {
        const spans = link.querySelectorAll('span');
        const label = spans[spans.length - 1];
        return {
          activo: link.getAttribute('aria-current') === 'page',
          opacidad: label ? getComputedStyle(label).opacity : null,
        };
      }),
    );
    expect(etiquetas.filter((etiqueta) => etiqueta.opacidad === '1')).toHaveLength(1);
    expect(etiquetas.find((etiqueta) => etiqueta.activo)?.opacidad).toBe('1');

    const pagos = nav.getByRole('link', { name: 'Pagos' });
    await pagos.click();
    await expect(page).toHaveURL(/\/pagos/);
    await expect(pagos).toHaveAttribute('aria-current', 'page');

    await expect
      .poll(async () => {
        const indicador = await nav.locator('[data-active-indicator]').boundingBox();
        const activo = await pagos.boundingBox();
        if (!indicador || !activo) return Number.POSITIVE_INFINITY;
        return Math.abs(
          indicador.x + indicador.width / 2 - (activo.x + activo.width / 2),
        );
      })
      .toBeLessThan(2);

    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });

  test('solo la pestaña activa muestra su etiqueta y se expande en su columna', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    const nav = page.locator('nav.fixed[aria-label="Navegación principal"]:visible');

    const leer = () =>
      page.evaluate(() => {
        const barra = document.querySelector('nav[data-floating-nav]');
        return [...barra.querySelectorAll('a, button')].map((a) => {
          const icono = a.querySelector('svg')?.getBoundingClientRect();
          const etiquetas = a.querySelectorAll('span');
          const etiqueta = etiquetas[etiquetas.length - 1];
          return {
            iconoX: icono ? Math.round(icono.left + icono.width / 2) : null,
            opacidad: etiqueta ? getComputedStyle(etiqueta).opacity : null,
            activo: a.getAttribute('aria-current') === 'page',
          };
        });
      });

    const inicio = await leer();
    expect(inicio).toHaveLength(5);
    expect(inicio.filter((p) => p.opacidad === '1')).toHaveLength(1);
    expect(inicio.find((p) => p.activo)?.opacidad).toBe('1');

    await nav.getByRole('link', { name: 'Movimientos' }).click();
    await expect(nav.getByRole('link', { name: 'Movimientos' })).toHaveAttribute('aria-current', 'page');
    await expect.poll(async () => (await leer()).find((p) => p.activo)?.opacidad).toBe('1');
    await expect.poll(async () => (await leer()).filter((p) => p.opacidad === '0').length).toBe(3);
    const despues = await leer();
    // El botón central y la columna derecha no se mueven; en la izquierda, el activo
    // crece y desplaza a su hermano dentro de la columna.
    for (const indice of [2, 3, 4]) expect(despues[indice].iconoX).toBe(inicio[indice].iconoX);
    expect(despues[0].iconoX).not.toBe(inicio[0].iconoX);
    expect(despues.find((p) => p.activo)?.opacidad).toBe('1');

    const indicador = nav.locator('[data-active-indicator]');
    const [indicadorBox, activoBox] = await Promise.all([
      indicador.boundingBox(),
      nav.locator('a[aria-current="page"]').boundingBox(),
    ]);
    expect(Math.abs((indicadorBox?.x ?? 0) - (activoBox?.x ?? 0))).toBeLessThanOrEqual(2);

    await page.setViewportSize({ width: 320, height: 720 });
    const desbordes = await nav
      .locator('a, button')
      .evaluateAll((elements) =>
        elements
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.getAttribute('href') ?? el.getAttribute('aria-label')),
      );
    expect(desbordes).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1);
  });

  test('la cabecera móvil es transparente y reacciona al scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    const header = page.locator('header.sticky.top-0:visible');
    const styles = await header.evaluate((el) => ({
      background: getComputedStyle(el).backgroundColor,
      border: getComputedStyle(el).borderBottomWidth,
    }));
    expect(styles.background).toBe('rgba(0, 0, 0, 0)');
    expect(styles.border).toBe('0px');

    const logo = header.locator('a[aria-label="akari, ir al resumen"]');
    const actions = page.locator('[data-mobile-actions]');
    const pill = page.locator('[data-mobile-actions-pill]');
    const headerHeight = (await header.boundingBox())?.height;
    await expect(actions).toHaveCSS('position', 'fixed');
    await expect(actions).toHaveCSS('height', '72px');
    const separaciones = await pill.evaluate((el) => {
      const icono = (selector: string) => el.querySelector(selector)!.getBoundingClientRect();
      const buscar = icono('button[aria-label="Buscar"] svg');
      const avisos = icono('button[aria-label^="Avisos"] svg');
      const perfil = icono('a[aria-label="Ajustes"] [role="img"]');
      return { iconos: avisos.left - buscar.right, perfil: perfil.left - avisos.right };
    });
    expect(separaciones.iconos).toBeGreaterThanOrEqual(22);
    expect(separaciones.iconos).toBeLessThanOrEqual(26);
    expect(separaciones.perfil).toBeGreaterThanOrEqual(separaciones.iconos);
    expect(separaciones.perfil).toBeLessThanOrEqual(separaciones.iconos + 2);
    const pillBefore = await pill.boundingBox();
    await expect(logo).toHaveCSS('opacity', '1');
    await expect(pill).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const mask = await page.locator('main').evaluate((el) => getComputedStyle(el).maskImage);
    expect(mask).toContain('linear-gradient');
    expect(mask).toContain('56px');
    expect(mask).toContain('200px');
    expect(Math.round((await page.locator('main').boundingBox())?.y ?? 0)).toBe(0);

    await page.locator('main').evaluate((el) => el.scrollTo(0, 240));
    await expect(logo).toHaveCSS('opacity', '0');
    await expect(pill).toHaveCSS('background-color', 'rgba(255, 253, 248, 0.9)');
    expect((await header.boundingBox())?.height).toBe(headerHeight);
    const pillAfter = await pill.boundingBox();
    expect(pillAfter?.x).toBe(pillBefore?.x);
    expect(pillAfter?.y).toBe(pillBefore?.y);

    await page.locator('main').evaluate((el) => el.scrollTo(0, 0));
    await expect(logo).toHaveCSS('opacity', '1');

    await pill.getByRole('button', { name: /Avisos/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Avisos' });
    await expect(dialog).toBeVisible();
    const dialogStyle = await dialog.evaluate((el) => ({
      position: getComputedStyle(el).position,
      radius: getComputedStyle(el).borderRadius,
      box: el.getBoundingClientRect().toJSON(),
    }));
    expect(dialogStyle.position).toBe('fixed');
    expect(dialogStyle.box.left).toBe(0);
    expect(Math.round(dialogStyle.box.bottom)).toBe(844);
    expect(dialogStyle.radius).toBe('20px 20px 0px 0px');
    for (const name of ['Buscar', /Avisos/]) {
      const button = pill.getByRole('button', { name });
      expect(Math.round((await button.boundingBox())?.height ?? 0)).toBe(48);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('la cabecera móvil comparte el centro vertical de la barra', async ({ page }) => {
    const medir = () =>
      page.evaluate(() => {
        const barra = document.querySelector<HTMLElement>('[data-mobile-top-bar]');
        const marca = document.querySelector<HTMLElement>(
          '[data-mobile-top-bar] [role="img"], [data-mobile-top-bar] [data-back-link]',
        );
        const acciones = document.querySelector<HTMLElement>('[data-mobile-actions-pill]');
        if (!barra || !marca || !acciones) return null;
        const centro = (element: HTMLElement) => {
          const rect = element.getBoundingClientRect();
          return { y: rect.top + rect.height / 2, height: rect.height };
        };
        return {
          barra: centro(barra),
          marca: centro(marca),
          acciones: centro(acciones),
          overflow:
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });

    await page.setViewportSize({ width: 390, height: 844 });
    await seedDemo(page);
    const inicio = await medir();
    expect(inicio).not.toBeNull();
    expect(inicio?.barra.height).toBe(72);
    expect(Math.abs((inicio?.marca.y ?? 0) - (inicio?.barra.y ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((inicio?.acciones.y ?? 0) - (inicio?.barra.y ?? 0))).toBeLessThanOrEqual(1);
    expect(inicio?.overflow).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 320, height: 720 });
    await expect
      .poll(async () => (await medir())?.overflow ?? Number.POSITIVE_INFINITY)
      .toBeLessThanOrEqual(1);
    const estrecho = await medir();
    expect(Math.abs((estrecho?.marca.y ?? 0) - (estrecho?.barra.y ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((estrecho?.acciones.y ?? 0) - (estrecho?.barra.y ?? 0))).toBeLessThanOrEqual(1);

    await page.locator('main').evaluate((element) => element.scrollTo(0, 260));
    await expect
      .poll(() => page.locator('[data-mobile-actions-pill]').evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgba(255, 253, 248, 0.9)');
    const desplazado = await medir();
    expect(Math.abs((desplazado?.acciones.y ?? 0) - (estrecho?.acciones.y ?? 0))).toBeLessThanOrEqual(1);
    expect(desplazado?.overflow).toBeLessThanOrEqual(1);

    // La vuelta de una subpágina mantiene el centro de la barra.
    await page.goto('/movimientos/demo-mov-dinner');
    await expect(page.getByRole('link', { name: 'Volver a Movimientos' })).toBeVisible();
    const conVuelta = await medir();
    expect(Math.abs((conVuelta?.marca.y ?? 0) - (conVuelta?.barra.y ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((conVuelta?.acciones.y ?? 0) - (conVuelta?.barra.y ?? 0))).toBeLessThanOrEqual(1);
  });
});
