import { expect, test } from './base';
import {
  chooseOption,
  expectGreetingForViewport,
  openIndividualMovement,
  openNewAccount,
  seedDemo,
  startEmpty,
} from './helpers';

const toNumber = (text: string | null) => {
  const value = Number((text ?? '0').replace(/[^\d,]/g, '').replace(',', '.'));
  return text?.includes('−') || text?.includes('-') ? -value : value;
};

const widthOf = (page: { viewportSize: () => { width: number } | null }) =>
  page.viewportSize()?.width ?? 1440;

test.describe('dashboard hero', () => {
  test('abre la importación CSV desde el resumen', async ({ page }) => {
    await seedDemo(page);
    const trigger = page
      .getByRole('button', { name: 'Importar movimientos' })
      .filter({ visible: true })
      .first();
    await expect(trigger).toBeVisible();
    if ((page.viewportSize()?.width ?? 0) < 768) {
      await expect(
        page.locator('header').getByRole('button', { name: 'Importar movimientos' }),
      ).toHaveCount(0);
      await expect(
        page
          .locator('[data-hero="quick"]')
          .getByRole('button', { name: 'Importar movimientos' }),
      ).toBeVisible();
    }
    await trigger.click();
    await expect(page.getByRole('dialog', { name: 'Importar movimientos' })).toBeVisible();
  });

  test('el saludo del resumen se adapta al breakpoint', async ({ page }) => {
    await seedDemo(page);
    await expectGreetingForViewport(page);

    const width = widthOf(page);
    if (width >= 1024) {
      const header = page.locator('header.h-header');
      await expect(header.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(header).not.toContainText('domingo, 29 de noviembre');
    }
    if (width < 768) {
      const greeting = page.getByRole('heading', { name: /Buen[oa]s/ });
      const greetingBox = await greeting.boundingBox();
      const amountBox = await page
        .locator('[data-hero="balance"] [data-amount]')
        .first()
        .boundingBox();
      expect(greetingBox?.height).toBe(40);
      const gap =
        (amountBox?.y ?? 0) - ((greetingBox?.y ?? 0) + (greetingBox?.height ?? 0));
      expect(Math.round(gap)).toBe(0);
    }
    await expect(page.locator('[data-hero="balance"]')).toContainText(
      'Saldo actual · domingo, 29 de noviembre',
    );
    await expect(page.locator('section[aria-labelledby="cuentas"]')).toContainText(
      'Cuentas · 3 cuentas en este dispositivo',
    );
  });

  test('el saldo replica la composición del detalle de cuenta', async ({ page }) => {
    await seedDemo(page);

    const balance = page.locator('[data-hero="balance"]');
    await expect(balance.locator('[data-amount]').first()).toBeVisible();
    await expect(balance.locator('p').first()).toHaveText(/Saldo actual · /);

    const geometry = await balance.evaluate((el) => {
      const amount = el.querySelector('[data-amount]');
      const label = el.querySelector('p');
      if (!amount || !label) return null;
      const hero = el.getBoundingClientRect();
      return {
        amountBeforeLabel: amount.getBoundingClientRect().top < label.getBoundingClientRect().top,
        top: hero.top,
        height: hero.height,
      };
    });
    expect(geometry?.amountBeforeLabel).toBe(true);

    if (widthOf(page) >= 1024) {
      expect(Math.round(geometry?.top ?? 0)).toBe(88);
      expect(Math.round(geometry?.height ?? 0)).toBe(107);

      const header = page.locator('header.h-header');
      const chart = page.locator('[data-hero="month"] > div').first();
      const [headerBox, chartBox] = await Promise.all([header.boundingBox(), chart.boundingBox()]);
      expect(chartBox?.y ?? 0).toBeGreaterThanOrEqual(
        (headerBox?.y ?? 0) + (headerBox?.height ?? 0),
      );
    }
  });

  test('compone próximas cuotas, gráfico y balance/movimientos en columnas equilibradas', async ({
    page,
  }) => {
    await seedDemo(page);
    const upcoming = page.locator('[data-hero="upcoming-slot"]');
    const chart = page.locator('[data-hero="month"]');
    const widget = page.locator('[data-panel="balance-movements"]');
    const quick = page.locator('[data-hero="quick"]');
    const accounts = page.locator('section[aria-labelledby="cuentas"]');
    const stats = page.locator('section[aria-labelledby="estadisticas"]');

    await expect(upcoming).toBeVisible();
    await expect(chart).toBeVisible();
    await expect(widget).toBeVisible();
    await expect(widget).toContainText('Últimos movimientos');
    await expect(widget.getByRole('link', { name: 'Ver todos' })).toHaveAttribute(
      'href',
      '/movimientos',
    );
    await expect(widget.getByText(/Brunch de domingo/).first()).toBeVisible();

    if (widthOf(page) >= 1024) {
      const [upcomingBox, chartBox, widgetBox, quickBox] = await Promise.all([
        upcoming.boundingBox(),
        chart.boundingBox(),
        widget.boundingBox(),
        quick.boundingBox(),
      ]);
      expect(upcomingBox).not.toBeNull();
      expect(chartBox).not.toBeNull();
      expect(widgetBox).not.toBeNull();
      expect(quickBox).not.toBeNull();
      if (upcomingBox && chartBox && widgetBox && quickBox) {
        expect(Math.abs(upcomingBox.y - chartBox.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(upcomingBox.x - 140)).toBeLessThanOrEqual(1);
        expect(Math.abs(upcomingBox.width - chartBox.width)).toBeLessThanOrEqual(1);
        expect(
          Math.abs(upcomingBox.y + upcomingBox.height - (quickBox.y + quickBox.height)),
        ).toBeLessThanOrEqual(1);
        expect(Math.abs(chartBox.y + chartBox.height - 8 - widgetBox.y)).toBeLessThanOrEqual(1);
        expect(Math.abs(widgetBox.y + widgetBox.height + 8 - quickBox.y)).toBeLessThanOrEqual(1);
      }
    } else {
      const order = [balanceOf(page), chart, widget, quick, accounts, upcoming, stats];
      let previousBottom = 0;
      for (const block of order) {
        await expect(block).toBeVisible();
        const box = await block.boundingBox();
        expect(box).not.toBeNull();
        if (box) {
          // La gráfica y el widget se solapan 8 px a propósito para quedar unidos.
          expect(box.y).toBeGreaterThanOrEqual(previousBottom - 12);
          previousBottom = box.y + box.height;
        }
      }

      // El aire entre el widget y los accesos es el mismo que entre los
      // accesos y cuentas, para que el bloque no quede pegado al widget.
      const [widgetBox, quickBox, accountsBox] = await Promise.all([
        widget.boundingBox(),
        quick.boundingBox(),
        accounts.boundingBox(),
      ]);
      expect(widgetBox).not.toBeNull();
      expect(quickBox).not.toBeNull();
      expect(accountsBox).not.toBeNull();
      if (widgetBox && quickBox && accountsBox) {
        const afterWidget = quickBox.y - (widgetBox.y + widgetBox.height);
        const afterQuick = accountsBox.y - (quickBox.y + quickBox.height);
        expect(Math.abs(afterWidget - afterQuick)).toBeLessThanOrEqual(1);
        expect(afterWidget).toBeGreaterThanOrEqual(20);
      }
    }

    const movementsHeight = (await widget.boundingBox())?.height ?? 0;
    await widget.getByRole('button', { name: 'Ir a 2 de 2' }).click();
    await expect(widget.getByRole('button', { name: 'Ir a 2 de 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(widget).toContainText('Balance del mes');
    await expect(widget).toContainText('Ingresos del mes');
    await expect(widget).toContainText('Gastos del mes');
    await expect(widget).toContainText('Neto del mes');
    const balanceHeight = (await widget.boundingBox())?.height ?? 0;
    expect(Math.abs(balanceHeight - movementsHeight)).toBeLessThanOrEqual(1);
  });

  test('los accesos rápidos quedan fuera del hero y no incluyen preguntas', async ({ page }) => {
    await seedDemo(page);
    const quick = page.locator('[data-hero="quick"]');
    await expect(quick).toHaveAttribute('aria-label', 'Accesos rápidos');
    const width = widthOf(page);
    const nuevo = quick.getByRole('button', { name: 'Nuevo movimiento' });
    if (width >= 768) {
      await expect(nuevo).toBeVisible();
    } else {
      await expect(nuevo).toBeHidden();
    }
    const pills = [
      ...(width >= 768 ? [nuevo] : []),
      quick.getByRole('button', { name: 'Nueva cuenta' }),
      quick.getByRole('button', { name: 'Importar movimientos' }),
    ];
    for (const pill of pills) await expect(pill).toBeVisible();
    const tops = await Promise.all(pills.map(async (pill) => (await pill.boundingBox())?.y ?? 0));
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);
    await expect(quick.getByRole('link', { name: /Preguntas/ })).toHaveCount(0);

    const hero = page.locator('[data-hero="upcoming-slot"]');
    const widget = page.locator('[data-panel="balance-movements"]');
    const quickBox = await quick.boundingBox();
    const heroBox = await hero.boundingBox();
    const widgetBox = await widget.boundingBox();
    expect(quickBox).not.toBeNull();
    expect(heroBox).not.toBeNull();
    expect(widgetBox).not.toBeNull();
    if (quickBox && heroBox && widgetBox) {
      if (width >= 1024) {
        expect(quickBox.x).toBeGreaterThan(heroBox.x + heroBox.width);
      }
      expect(quickBox.y).toBeGreaterThanOrEqual(widgetBox.y + widgetBox.height);
    }
  });

  test('el gráfico deja espacio lateral y el detalle iguala el fondo de las cuentas', async ({
    page,
  }) => {
    await seedDemo(page);
    const month = page.locator('[data-hero="month"]');
    const monthBox = await month.boundingBox();
    const svgBox = await month.locator('svg').first().boundingBox();
    expect(monthBox).not.toBeNull();
    expect(svgBox).not.toBeNull();
    if (monthBox && svgBox) {
      expect(svgBox.x - monthBox.x).toBeCloseTo(8, 0);
      expect(monthBox.x + monthBox.width - (svgBox.x + svgBox.width)).toBeCloseTo(8, 0);
    }

    const bar = month.getByRole('group', { name: /Saldo del mes por día/ });
    await bar.focus();
    const detail = month.getByTestId('month-balance-detail');
    await expect(detail).toBeVisible();
    const detailBackground = await detail.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(detailBackground).not.toBe('rgba(0, 0, 0, 0)');
    if (widthOf(page) >= 1024) {
      // En escritorio las cuentas siguen sobre superficie hundida, como el detalle.
      const accountBackground = await page
        .locator('a[data-account]')
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor);
      expect(detailBackground).toBe(accountBackground);
    }
  });

  test('la gráfica dibuja su trazado en la caja real del bloque', async ({ page }) => {
    await seedDemo(page);
    const svg = page.locator('[data-hero="month"] svg');
    const box = await svg.boundingBox();
    const viewBox = ((await svg.getAttribute('viewBox')) ?? '').split(' ').map(Number);
    // Sin `preserveAspectRatio="none"`: el dibujo no se estira y las esquinas
    // conservan el mismo radio en ambos ejes a cualquier ancho.
    await expect(svg).not.toHaveAttribute('preserveAspectRatio', /.*/);
    expect(Math.abs((viewBox[2] ?? 0) - (box?.width ?? 0))).toBeLessThan(1.5);
    expect(Math.abs((viewBox[3] ?? 0) - (box?.height ?? 0))).toBeLessThan(1.5);
  });

  test('la línea de la gráfica usa el acento mostaza en ambos temas', async ({ page }) => {
    await seedDemo(page);
    const line = page.locator('[data-hero="month"] svg path[fill="none"]');
    const expectAcento = async () => {
      const expected = await page.evaluate(() => {
        const hex = getComputedStyle(document.documentElement)
          .getPropertyValue('--color-accent-default')
          .trim()
          .replace('#', '');
        return `rgb(${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)})`;
      });
      const actual = await line.evaluate((element) => getComputedStyle(element).stroke);
      expect(actual).toBe(expected);
    };

    await expectAcento();
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await expectAcento();
  });

  test('recorre los días con el teclado y muestra movimientos y saldo', async ({ page }) => {
    await seedDemo(page);

    const month = page.locator('[data-hero="month"]');
    const bar = month.getByRole('group', { name: /Saldo del mes por día/ });
    await expect(month.getByText(/31 oct/)).toHaveCount(0);
    await bar.focus();

    await expect(month.getByText('Domingo, 29 de noviembre de 2026')).toBeVisible();
    await expect(month.getByText('Brunch de domingo')).toBeVisible();

    await page.keyboard.press('ArrowLeft');
    await expect(month.getByText('Sábado, 28 de noviembre de 2026')).toBeVisible();
    await expect(month.getByText('Suscripción vídeo')).toBeVisible();
    await expect(month.getByText('Saldo tras el día')).toBeVisible();

    await page.keyboard.press('Home');
    await expect(month.getByText('Sábado, 31 de octubre de 2026')).toBeVisible();
    await expect(month.getByText('Cierre del mes anterior')).toBeVisible();
    await expect(month.getByText('Saldo al cierre')).toBeVisible();
    await expect(month.getByText('13.726,00 €', { exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(month.getByText('Saldo tras el día')).toBeHidden();
    await expect(month.getByText('Cierre del mes anterior')).toBeHidden();
  });

  test('registrar un movimiento actualiza el balance del widget y el detalle del día', async ({
    page,
  }) => {
    await seedDemo(page);
    const widget = page.locator('[data-panel="balance-movements"]');
    const total = widget.locator('p.font-tabular').first();
    const before = await total.textContent();

    const addNavButton = page.locator(
      'nav[aria-label="Navegación principal"] button[aria-label="Añadir movimiento"]',
    );
    const trigger = (await addNavButton.isVisible())
      ? addNavButton
      : page.getByRole('button', { name: 'Nuevo movimiento' }).first();
    const dialog = await openIndividualMovement(page, trigger);
    await expect(page).toHaveURL(/\/$/);
    await dialog.getByLabel('Importe').fill('25');
    await dialog.getByLabel('Concepto').fill('Entradas');
    await chooseOption(page, 'Categoría', 'Ocio');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/$/);

    await expect(total).toBeVisible();
    await expect
      .poll(async () => toNumber(await total.textContent()))
      .toBeCloseTo(toNumber(before) - 25, 2);

    const month = page.locator('[data-hero="month"]');
    const bar = month.getByRole('group', { name: /Saldo del mes por día/ });
    const box = await bar.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
    await expect(month.getByText('Entradas')).toBeVisible();
    await expect(month.getByText('Saldo tras el día')).toBeVisible();
  });

  test('en móvil el detalle del día se queda fijo al tocar y va por encima del widget', async ({
    page,
  }) => {
    test.skip(widthOf(page) >= 768, 'Solo móvil');

    await seedDemo(page);
    const month = page.locator('[data-hero="month"]');
    const chart = month.getByRole('group', { name: /Saldo del mes por día/ });
    const box = await chart.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    const x = box.x + box.width * 0.4;
    const y = box.y + box.height * 0.55;
    await page.evaluate(
      ({ x, y }) => {
        const target = document.elementFromPoint(x, y);
        if (!target) return;
        for (const type of ['pointerdown', 'pointerup', 'pointerleave']) {
          target.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              cancelable: true,
              pointerType: 'touch',
              clientX: x,
              clientY: y,
              buttons: type === 'pointerdown' ? 1 : 0,
            }),
          );
        }
      },
      { x, y },
    );

    const detail = month.getByTestId('month-balance-detail');
    await expect(detail).toBeVisible();
    await expect(chart).toHaveAttribute('data-chart-pinned', 'true');

    // Sigue visible tras soltar el dedo, sin mantener la pulsación.
    await page.waitForTimeout(400);
    await expect(detail).toBeVisible();

    // La gráfica no crea un contexto z-0: su detalle z-30 supera al widget z-10.
    expect(await month.evaluate((element) => getComputedStyle(element).zIndex)).toBe('auto');
    expect(await detail.evaluate((element) => getComputedStyle(element).zIndex)).toBe('30');

    // Tocar fuera lo cierra.
    await page.evaluate(() => {
      document.body.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }),
      );
    });
    await expect(detail).toBeHidden();
  });

  test('en móvil el último widget del resumen queda sin degradado al final', async ({ page }) => {
    test.skip(widthOf(page) >= 768, 'Solo móvil');

    await seedDemo(page);
    const main = page.locator('main[data-shell-scroll]');
    await expect(main).toBeVisible();

    // Arriba del todo, el desvanecido inferior sigue avisando de más contenido.
    await main.evaluate((element) => element.scrollTo({ top: 0, behavior: 'instant' }));
    const initialMask = await main.evaluate((element) => getComputedStyle(element).maskImage);
    expect(initialMask).toContain('calc(100% - 200px)');

    // Al llegar al final solo queda el desvanecido superior.
    await main.evaluate((element) =>
      element.scrollTo({ top: element.scrollHeight, behavior: 'instant' }),
    );
    await expect(main).toHaveClass(/content-fade-mask-end/);
    const endMask = await main.evaluate((element) => getComputedStyle(element).maskImage);
    expect(endMask).not.toContain('calc(100% - 200px)');
    expect(endMask).toContain('56px');
  });

  test('responsive sin desbordamiento y avance visible con movimiento reducido', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await seedDemo(page);

    const monthBlock = page.locator('[data-hero="month"]');
    await expect(monthBlock).toBeVisible();
    expect(await monthBlock.evaluate((element) => getComputedStyle(element).animationName)).toBe(
      'none',
    );
    expect(await monthBlock.evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
    await expect(monthBlock.getByRole('group', { name: /Saldo del mes por día/ })).toBeVisible();

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `desbordamiento a ${width}px`).toBeLessThanOrEqual(1);
    }
  });

  test('las cuentas son un único panel con carrusel responsive', async ({ page }) => {
    await seedDemo(page);

    const accounts = page.locator('section[aria-labelledby="cuentas"]');
    await expect(accounts).toBeVisible();
    const panel = accounts.locator('[data-panel="accounts"]');
    await expect(panel).toHaveCount(1);
    const width = widthOf(page);
    const heading = panel.getByRole('heading', { name: 'Cuentas · 3 cuentas en este dispositivo' });
    if (width >= 1024) {
      await expect(heading).toBeVisible();
    } else {
      await expect(heading).toHaveCount(0);
    }
    await expect(panel.getByRole('link', { name: 'Gestionar cuentas' })).toHaveCount(0);

    const list = accounts.getByRole('list', { name: 'Cuentas del dispositivo' });
    await expect(list).toBeVisible();
    const blocks = list.locator('[data-account]');
    await expect(blocks).toHaveCount(3);

    const panelBackground = await panel.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    const blockBackground = await blocks.first().evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    expect(blockBackground).not.toBe(panelBackground);

    for (const name of ['Cuenta diaria', 'Depósito a plazo', 'Cuenta conjunta']) {
      await expect(accounts.getByText(name)).toBeVisible();
    }
    for (const bank of ['bbva', 'caixabank', 'santander']) {
      await expect(list.locator(`[data-account] [data-bank="${bank}"]`)).toHaveCount(1);
    }

    const tops: number[] = [];
    for (const block of await blocks.all()) {
      const box = await block.boundingBox();
      expect(box).not.toBeNull();
      if (box) tops.push(box.y);
    }
    expect(tops).toHaveLength(3);
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(1);

    if (width < 1024) {
      // En móvil y tablet el carrusel llega al borde del viewport, pero las
      // tarjetas arrancan en el relleno del contenido, no pegadas al borde.
      const listBox = await list.boundingBox();
      const firstBox = await blocks.first().boundingBox();
      expect(listBox).not.toBeNull();
      expect(firstBox).not.toBeNull();
      if (listBox && firstBox) {
        expect(Math.abs(listBox.x)).toBeLessThanOrEqual(1);
        expect(Math.abs(listBox.width - width)).toBeLessThanOrEqual(1);
        expect(firstBox.x).toBeGreaterThanOrEqual(16);
        expect(firstBox.x).toBeLessThanOrEqual(24);
      }
    }

    const metrics = await list.evaluate((element) => ({
      client: element.clientWidth,
      scroll: element.scrollWidth,
      snap: getComputedStyle(element).scrollSnapType,
      first: (element.firstElementChild as HTMLElement | null)?.getBoundingClientRect().width ?? 0,
    }));
    expect(metrics.snap).toContain('x');
    const ratio = metrics.first / metrics.client;
    if (width < 640) {
      expect(ratio).toBeGreaterThan(0.65);
      expect(ratio).toBeLessThanOrEqual(0.85);
    } else if (width < 1024) {
      expect(ratio).toBeGreaterThan(0.42);
      expect(ratio).toBeLessThan(0.58);
    } else {
      // En escritorio el carrusel pagina: el primer hijo es una página con
      // rejilla de tres cuentas, no una tarjeta suelta.
      const page = list.locator(':scope > [role="presentation"]').first();
      const pageBox = await page.boundingBox();
      const cardBox = await blocks.first().boundingBox();
      expect(pageBox).not.toBeNull();
      expect(cardBox).not.toBeNull();
      if (pageBox && cardBox) {
        expect(Math.abs(pageBox.width - metrics.client)).toBeLessThanOrEqual(1);
        const contentWidth = metrics.client - 48;
        expect(cardBox.width / contentWidth).toBeGreaterThan(0.28);
        expect(cardBox.width / contentWidth).toBeLessThan(0.38);
      }
      // Con tres cuentas cabe una sola página y los puntos no aparecen.
      await expect(panel.getByRole('group', { name: 'Páginas de cuentas' })).toHaveCount(0);
    }
    if (width < 1024) {
      expect(metrics.scroll).toBeGreaterThan(metrics.client + 1);
    }

    const listBox = await list.boundingBox();
    const panelBox = await panel.boundingBox();
    expect(listBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    if (listBox && panelBox && width < 1024) {
      // Sin contenedor en móvil: el carrusel sangra hasta el borde del contenido.
      expect(listBox.x).toBeLessThanOrEqual(panelBox.x + 1);
      expect(listBox.x + listBox.width).toBeGreaterThanOrEqual(panelBox.x + panelBox.width - 1);
    }
    if (width < 1024) {
      const panelPadding = await panel.evaluate((element) => getComputedStyle(element).paddingLeft);
      expect(panelPadding).toBe('0px');
    }
    await expect(accounts.getByRole('group', { name: 'Cuentas en carrusel' })).toHaveCount(0);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('muestra los próximos pagos en el hero con páginas de cuatro', async ({ page }) => {
    await seedDemo(page);

    const panel = page.locator('[data-panel="installments"]');
    await expect(panel.getByRole('heading', { name: 'Pagos', exact: true })).toBeVisible();
    await expect(panel.getByText('20 pagos activos')).toHaveCount(0);
    await expect(panel.getByRole('link', { name: 'Ver todos los pagos' })).toHaveAttribute(
      'href',
      '/pagos',
    );
    await expect(
      panel.getByRole('group', { name: 'Próximos pagos en carrusel' }),
    ).toBeVisible();

    const entries = panel.locator('a[data-recurrence], a[data-installment-plan]');
    await expect(entries).toHaveCount(20);
    await expect(entries.nth(0)).toContainText('Alquiler');
    await expect(entries.nth(1)).toContainText('Suscripción vídeo');
    await expect(entries.nth(2)).toContainText('Viaje');
    await expect(entries.nth(3)).toContainText('Clases de piano');
    await expect(entries.nth(0).locator('..').getByRole('progressbar')).toHaveCount(0);
    await expect(entries.nth(1).locator('..').getByRole('progressbar')).toHaveCount(0);

    const trip = panel.locator('[data-installment-plan="demo-plan-trip"]');
    const tripRow = trip.locator('..');
    await expect(tripRow).toContainText('0 de 3');
    await expect(tripRow).toContainText('500,00 €');
    await expect(tripRow.locator('time')).toHaveAttribute('aria-label', '11 de diciembre de 2026');
    await expect(tripRow.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
    await expect(trip).toHaveAttribute('href', '/cuotas/demo-plan-trip');
    await expect(trip).toHaveAttribute('aria-label', 'Ver detalle de Viaje');

    const progress = panel.getByRole('button', { name: /Progreso de Viaje: 0 de 3/ });
    await progress.click();
    await expect(
      panel.getByRole('button', { name: /Progreso de Viaje: Quedan 3 cuotas/ }),
    ).toBeVisible();
    await panel.getByRole('button', { name: /Progreso de Viaje: Quedan 3 cuotas/ }).click();
    await expect(
      panel.getByRole('button', { name: /Progreso de Viaje: 0,00\s*€ de 1\.500,00\s*€/ }),
    ).toBeVisible();
    await panel
      .getByRole('button', { name: /Progreso de Viaje: 0,00\s*€ de 1\.500,00\s*€/ })
      .click();

    const row = trip.locator('..');
    await page.mouse.move(0, 0);
    const backgroundBefore = await row.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    await trip.hover();
    await expect
      .poll(() => row.evaluate((element) => getComputedStyle(element).backgroundColor))
      .not.toBe(backgroundBefore);

    const width = widthOf(page);
    const accounts = page.locator('section[aria-labelledby="cuentas"]');
    const upcomingSlot = page.locator('[data-hero="upcoming-slot"]');
    const accountsBox = await accounts.boundingBox();
    const slotBox = await upcomingSlot.boundingBox();
    expect(accountsBox).not.toBeNull();
    expect(slotBox).not.toBeNull();
    if (accountsBox && slotBox) {
      if (width >= 1024) {
        expect(slotBox.y + slotBox.height).toBeLessThanOrEqual(accountsBox.y);
      } else {
        expect(slotBox.y).toBeGreaterThan(accountsBox.y + accountsBox.height);
      }
    }

    await expect(page.getByText('El próximo pago vence pronto')).toHaveCount(0);
    await expect(panel.getByRole('button', { name: 'Registrar cuota' })).toHaveCount(0);

    const boxes = (
      await Promise.all((await entries.all()).map((entry) => entry.boundingBox()))
    ).filter((box): box is NonNullable<typeof box> => box !== null);
    // Cada página apila sus filas (misma x, y creciente) y la siguiente página
    // empieza a la derecha, con cuatro pagos en escritorio y dos en móvil.
    const pages = new Map<number, number[]>();
    for (const box of boxes) {
      const key = Math.round(box.x);
      pages.set(key, [...(pages.get(key) ?? []), box.y]);
    }
    const columnXs = [...pages.keys()].sort((a, b) => a - b);
    const firstPage = pages.get(columnXs[0]!)!;
    expect(firstPage.length).toBe(Math.min(width >= 1024 ? 4 : 2, boxes.length));
    for (const x of columnXs) {
      const ys = pages.get(x)!;
      for (let index = 1; index < ys.length; index += 1) {
        expect(ys[index]!).toBeGreaterThan(ys[index - 1]!);
      }
    }
    for (let index = 1; index < columnXs.length; index += 1) {
      expect(columnXs[index]!).toBeGreaterThan(columnXs[index - 1]!);
    }
  });

  test('alterna Próximos pagos entre lista y calendario con detalle lateral', async ({
    page,
  }) => {
    await seedDemo(page);

    const panel = page.locator('[data-panel="installments"]');
    await panel.getByRole('button', { name: 'Ver calendario de próximos pagos' }).click();

    await expect(panel.getByText('Próximo pago')).toBeVisible();
    await panel.getByRole('button', { name: 'Mes siguiente' }).click();

    const tripDay = panel.getByRole('button', { name: /11 dic 2026/ });
    await expect(tripDay).toBeVisible();
    await tripDay.click();

    const rail = panel.getByText('Viaje');
    await expect(rail.first()).toBeVisible();
    await expect(panel.getByText('500,00 €').last()).toBeVisible();

    await panel.getByRole('button', { name: 'Ver próximo pago' }).click();
    await expect(panel.getByText('Próximo pago')).toBeVisible();

    await panel.getByRole('button', { name: 'Ver lista de próximos pagos' }).click();
    await expect(
      panel.getByRole('group', { name: 'Próximos pagos en carrusel' }),
    ).toBeVisible();
  });

  test('compacta el importe en el calendario del resumen y conserva el exacto en el detalle', async ({
    page,
  }) => {
    await seedDemo(page);
    await page.goto('/pagos');

    await page.getByRole('button', { name: /recurrente/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nueva recurrencia' });
    await dialog.getByLabel('Importe').fill('1234,56');
    await dialog.getByLabel('Concepto').fill('Hipoteca grande');
    await dialog.getByRole('button', { name: /^Próxima fecha/ }).click();
    const dateDialog = page.getByRole('dialog', { name: 'Próxima fecha' });
    await dateDialog.getByRole('button', { name: 'Mes siguiente' }).click();
    await dateDialog.getByRole('button', { name: /^15 / }).first().click();
    await dialog.getByRole('button', { name: 'Crear recurrencia' }).click();
    await expect(dialog).toBeHidden();

    await page.goto('/');
    const panel = page.locator('[data-panel="installments"]');
    await panel.getByRole('button', { name: 'Ver calendario de próximos pagos' }).click();
    await panel.getByRole('button', { name: 'Mes siguiente' }).click();

    const day = panel.locator('[data-day][aria-label*="1.234,56"]').first();
    await expect(day).toBeVisible();
    await expect(day).toContainText('1,2k');
    await day.click();
    const rail = panel.locator('aside');
    await expect(rail).toContainText('Hipoteca grande');
    await expect(rail).toContainText(/1\.234,56/);
  });

  test('mantiene Pagos con estado vacío y enlace a Pagos', async ({ page }) => {
    test.skip(widthOf(page) < 768, 'En móvil el bloque no se renderiza sin pagos');

    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Solo cuenta');
    await page.getByLabel('Saldo inicial').fill('1000');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await page.goto('/');

    const panel = page.locator('[data-panel="installments"]');
    await expect(panel.getByRole('heading', { name: 'Pagos', exact: true })).toBeVisible();
    await expect(panel).toContainText('No tienes pagos activos');
    await expect(panel.getByRole('link', { name: 'Ver todos los pagos' })).toHaveAttribute(
      'href',
      '/pagos',
    );
    await expect(panel.locator('[data-installment-plan]')).toHaveCount(0);
  });

  test('una variación pequeña se lee con proporción y no se sale de la base', async ({ page }) => {
    await startEmpty(page);
    await openNewAccount(page);
    await page.getByLabel('Nombre de la cuenta').fill('Cuenta grande');
    await page.getByLabel('Saldo inicial').fill('1000');
    await page.getByRole('button', { name: 'Guardar cuenta' }).click();
    await expect(page).toHaveURL(/\/cuentas\/acc_/);
    await page.goto('/');

    const addNavButton = page.locator(
      'nav[aria-label="Navegación principal"] button[aria-label="Añadir movimiento"]',
    );
    const trigger = (await addNavButton.isVisible())
      ? addNavButton
      : page.getByRole('button', { name: 'Nuevo movimiento' }).first();
    const dialog = await openIndividualMovement(page, trigger);
    await dialog.getByLabel('Importe').fill('5');
    await dialog.getByLabel('Concepto').fill('Café');
    await chooseOption(page, 'Categoría', 'Ocio');
    await dialog.getByRole('button', { name: 'Guardar movimiento' }).click();
    await expect(dialog).toBeHidden();

    const chart = page.locator('[data-hero="month"] svg');
    const height = await chart.evaluate((element) => element.getBoundingClientRect().height);
    const line = chart.locator('path[fill="none"]');
    const lastY = await line.evaluate((element) => {
      const path = element as SVGPathElement;
      return path.getPointAtLength(path.getTotalLength()).y;
    });
    // El gasto de 5 € es toda la variación del mes: la línea baja con
    // proporción hasta cerca de la base, sin salirse por debajo.
    expect(lastY).toBeGreaterThan(height * 0.8);
    expect(lastY).toBeLessThan(height);
  });

  test('abre el detalle del plan desde el resumen', async ({ page }) => {
    await seedDemo(page);

    await page.locator('[data-installment-plan="demo-plan-trip"]').click();
    await expect(page).toHaveURL(/\/cuotas\/demo-plan-trip$/);
    await expect(page.getByRole('heading', { name: 'Viaje', exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole('progressbar', { name: 'Cuotas pagadas: 0 de 3' }),
    ).toHaveAttribute('aria-valuenow', '0');
    await expect(page.getByText('Próxima cuota')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Calendario de pagos' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Cuenta conjunta' })).toHaveAttribute(
      'href',
      '/cuentas/demo-acc-joint',
    );

    await page.getByRole('button', { name: 'Editar' }).click();
    await expect(page.getByRole('dialog', { name: 'Editar plan de plazos' })).toBeVisible();
  });

  test('el panel de cuentas escala de ninguna a muchas cuentas', async ({ page }) => {
    await startEmpty(page);
    await expect(page.locator('section[aria-labelledby="cuentas"]')).toHaveCount(0);
    await expect(page.locator('[data-panel="installments"]')).toHaveCount(0);

    const addAccount = async (name: string) => {
      await openNewAccount(page);
      await page.getByLabel('Nombre de la cuenta').fill(name);
      await page.getByLabel('Saldo inicial').fill('100');
      await page.getByRole('button', { name: 'Guardar cuenta' }).click();
      await expect(page).toHaveURL(/\/cuentas\/acc_/);
    };

    await addAccount('Única');
    await page.goto('/');
    const accounts = page.locator('section[aria-labelledby="cuentas"]');
    await expect(accounts.locator('a[href="/cuentas/nueva"]')).toHaveCount(0);
    await expect(accounts.locator('a[data-account]')).toHaveCount(1);
    await expect(accounts.getByText('Única')).toBeVisible();

    for (const name of ['Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta']) await addAccount(name);
    await page.goto('/');
    await expect(accounts.locator('a[data-account]')).toHaveCount(6);

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `desbordamiento a ${width}px`).toBeLessThanOrEqual(1);
    }

    const pages = page.getByRole('group', { name: 'Páginas de cuentas' });
    await expect(pages).toBeVisible();
    await expect(pages.getByRole('button')).toHaveCount(2);
    await pages.getByRole('button', { name: 'Ir a 2 de 2' }).click();
    await expect(pages.getByRole('button', { name: 'Ir a 2 de 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
});

test.describe('panel de estadísticas', () => {
  test('cambia de periodo y recorre categorías, límites y mayores gastos', async ({ page }) => {
    await seedDemo(page);
    const stats = page.locator('[data-panel="stats"]');
    await expect(stats).toBeVisible();
    const carousel = stats.locator('[data-stats-carousel]');
    await expect(carousel).toBeVisible();

    // «Configurar» abre la leyenda dentro del mismo bloque que el reparto,
    // sin una fila propia que alargue el panel.
    const categoriesView = stats.locator('[data-stats-view="categories"]');
    const chart = categoriesView.locator('[data-category-donut]');
    const chartBox = await chart.boundingBox();
    const listBox = await chart.locator('ul').first().boundingBox();
    const configureBox = await categoriesView
      .getByRole('button', { name: 'Configurar' })
      .boundingBox();
    expect(chartBox).not.toBeNull();
    expect(listBox).not.toBeNull();
    expect(configureBox).not.toBeNull();
    if (chartBox && listBox && configureBox) {
      expect(configureBox.y).toBeGreaterThanOrEqual(chartBox.y - 1);
      expect(configureBox.y + configureBox.height).toBeLessThanOrEqual(listBox.y + 1);
    }

    await expect(stats.getByText('Este mes').first()).toBeVisible();
    await stats.getByRole('tab', { name: 'Semana', exact: true }).click();
    await expect(stats.getByText('Esta semana').first()).toBeVisible();
    await stats.getByRole('tab', { name: 'Año', exact: true }).click();
    await expect(stats.getByText('Este año').first()).toBeVisible();

    await carousel.evaluate((element) => element.scrollTo({ left: element.scrollWidth, behavior: 'instant' }));
    await expect(stats.getByRole('heading', { name: 'Mayores gastos' })).toBeVisible();
    const ranking = stats.locator('[data-panel="top-expenses"]');
    const rows = ranking.locator('[data-top-expense-item]');
    await expect(rows.first()).toContainText('Alquiler');
    await expect(rows.first()).toContainText('850,00 €');
    await expect(rows.first().locator('[data-top-expense-percent]')).toHaveClass(/italic/);

    // El número de filas sale del alto disponible: caben filas completas, con
    // un mínimo de tres, no un top fijo.
    const rankingListBox = await ranking.locator('[data-top-expenses-list]').boundingBox();
    const rowCount = await rows.count();
    expect(rankingListBox).not.toBeNull();
    expect(rowCount).toBeGreaterThanOrEqual(3);
    if (rankingListBox) {
      expect(Math.abs(rowCount - Math.floor(rankingListBox.height / 54))).toBeLessThanOrEqual(1);
    }

    // Pulsar una fila abre la página de detalle del movimiento.
    await ranking.getByRole('button', { name: /^Puesto 1: Alquiler/ }).click();
    await expect(page).toHaveURL(/\/movimientos\/[^/]+$/);
    await expect(page.getByRole('heading', { name: 'Alquiler' }).first()).toBeVisible();
  });

  test('en móvil el anillo manda y la leyenda ocupa su lado', async ({ page }) => {
    test.skip(widthOf(page) >= 640, 'Composición móvil');

    await seedDemo(page);
    const stats = page.locator('[data-panel="stats"]');
    const chart = stats.locator('[data-stats-view="categories"] [data-category-donut]');
    await chart.scrollIntoViewIfNeeded();
    await expect(chart).toBeVisible();

    const ring = chart.locator('[role="group"]').first();
    await expect(ring).toBeVisible();
    const ringBox = await ring.boundingBox();
    const listBox = await chart.locator('ul').boundingBox();
    expect(ringBox).not.toBeNull();
    expect(listBox).not.toBeNull();
    if (ringBox && listBox) {
      // El anillo queda a la izquierda y la leyenda a su lado, no debajo.
      expect(ringBox.width).toBeGreaterThanOrEqual(188);
      expect(ringBox.x + ringBox.width).toBeLessThanOrEqual(listBox.x + 1);
      expect(listBox.y).toBeGreaterThanOrEqual(ringBox.y - 1);
      expect(listBox.y).toBeLessThan(ringBox.y + ringBox.height);
    }

    // El porcentaje no se pinta en la leyenda móvil: vive en el detalle.
    await expect(chart.getByText('93 %')).toBeHidden();

    // Por debajo de 360 px se apila para no truncar los nombres.
    await page.setViewportSize({ width: 320, height: 844 });
    await page.waitForTimeout(300);
    const narrowRingBox = await ring.boundingBox();
    const narrowListBox = await chart.locator('ul').boundingBox();
    expect(narrowRingBox).not.toBeNull();
    expect(narrowListBox).not.toBeNull();
    if (narrowRingBox && narrowListBox) {
      expect(narrowRingBox.width).toBeGreaterThanOrEqual(188);
      expect(narrowListBox.y).toBeGreaterThanOrEqual(
        narrowRingBox.y + narrowRingBox.height - 1,
      );
    }
  });

  test('normaliza los límites al periodo global y no ofrece selector propio', async ({ page }) => {
    await seedDemo(page);
    const stats = page.locator('[data-panel="stats"]');
    const carousel = stats.locator('[data-stats-carousel]');
    await carousel.evaluate((element) =>
      element.scrollTo({ left: element.clientWidth, behavior: 'instant' }),
    );

    const budgets = stats.locator('[data-panel="budgets"]');
    await expect(stats.getByRole('heading', { name: 'Límites de gasto' })).toBeVisible();
    await expect(budgets.getByRole('button', { name: 'Mensual' })).toHaveCount(0);
    await expect(budgets.getByRole('button', { name: 'Semanal' })).toHaveCount(0);

    await budgets.getByRole('button', { name: 'Añadir límite' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nuevo límite' });
    await dialog.getByLabel(/Importe del límite/).fill('400');
    await dialog.getByRole('button', { name: 'Crear límite' }).click();
    await expect(dialog).toBeHidden();

    // El resumen global abre la vista; debajo va el card de la categoría
    // enfocada con su barra y después los chips.
    const summary = budgets.locator('[data-budget-summary]');
    const focus = budgets.locator('[data-budget-focus]');
    const bar = budgets.locator('[data-budget-category-bar]');
    await expect(summary).toContainText('Te quedan');
    await expect(summary.locator('[data-budget-summary-line]')).toContainText('%');
    await expect(focus).toBeVisible();
    await expect(focus).toContainText('Alimentación');
    await expect(focus).toContainText(/de .* %/);
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute('data-budget-category-bar', 'Alimentación');
    const addLimit = budgets.getByRole('button', { name: 'Añadir límite' });
    const viewBox = await stats.locator('[data-stats-view="budgets"]').boundingBox();
    const summaryBox = await summary.boundingBox();
    const focusBox = await focus.boundingBox();
    const barBox = await bar.boundingBox();
    const addLimitBox = await addLimit.boundingBox();
    expect(viewBox).not.toBeNull();
    expect(summaryBox).not.toBeNull();
    expect(focusBox).not.toBeNull();
    expect(barBox).not.toBeNull();
    expect(addLimitBox).not.toBeNull();
    if (viewBox && summaryBox && focusBox && barBox && addLimitBox) {
      expect(summaryBox.y - viewBox.y).toBeLessThanOrEqual(1);
      expect(focusBox.y).toBeGreaterThanOrEqual(summaryBox.y + summaryBox.height - 1);
      expect(barBox.y).toBeGreaterThan(focusBox.y);
      expect(barBox.y + barBox.height).toBeLessThanOrEqual(focusBox.y + focusBox.height);
      expect(addLimitBox.y).toBeGreaterThanOrEqual(summaryBox.y);
      expect(addLimitBox.y + addLimitBox.height).toBeLessThanOrEqual(
        summaryBox.y + summaryBox.height + 1,
      );
    }

    await stats.getByRole('tab', { name: 'Año', exact: true }).click();
    await expect(budgets).toContainText('4.800,00 €');
    await stats.getByRole('tab', { name: 'Semana', exact: true }).click();
    await expect(budgets).toContainText('92,31 €');
  });
});

test.describe('navegación de carruseles', () => {
  test('pasa de panel con la rueda y el teclado en escritorio', async ({ page }) => {
    test.skip(widthOf(page) < 1024, 'Gestos de ratón de escritorio');
    await seedDemo(page);

    const stats = page.locator('[data-panel="stats"]');
    const statsCarousel = stats.locator('[data-stats-carousel]');
    await statsCarousel.scrollIntoViewIfNeeded();
    await statsCarousel.hover();
    await page.mouse.wheel(160, 0);
    await expect(stats.getByRole('heading', { name: 'Límites de gasto' })).toBeVisible();
    await expect(stats.getByRole('button', { name: 'Ir a 2 de 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    // La rueda vertical no pagina: la página se desplaza con normalidad.
    await page.mouse.wheel(0, 160);
    await expect(stats.getByRole('button', { name: 'Ir a 2 de 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    const widget = page.locator('[data-panel="balance-movements"]');
    const balanceCarousel = widget.getByRole('group', {
      name: 'Últimos movimientos y balance',
    });
    await balanceCarousel.focus();
    await page.keyboard.press('ArrowRight');
    await expect(widget.getByRole('button', { name: 'Ir a 2 de 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await page.keyboard.press('ArrowLeft');
    await expect(widget.getByRole('button', { name: 'Ir a 1 de 2' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  test('arrastra los paneles con el ratón y hace snap', async ({ page }) => {
    test.skip(widthOf(page) < 1024, 'Gestos de ratón de escritorio');
    await seedDemo(page);

    const panel = page.locator('[data-panel="installments"]');
    const carousel = panel.getByRole('group', { name: 'Próximos pagos en carrusel' });
    await carousel.scrollIntoViewIfNeeded();
    const box = await carousel.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    await page.mouse.move(box.x + box.width - 30, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 12 });
    await page.mouse.up();

    // El arrastre no debe activar el enlace de la tarjeta que queda debajo.
    await expect(page).toHaveURL(/\/$/);
    await expect(panel.getByRole('button', { name: /^Ir a 2 de \d+$/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
});

function balanceOf(page: import('@playwright/test').Page) {
  return page.locator('[data-hero="balance"]');
}
