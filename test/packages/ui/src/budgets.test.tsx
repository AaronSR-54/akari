import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  BudgetCategoryBar,
  BudgetFocusCard,
  BudgetMeter,
  BudgetRow,
  BudgetStateChips,
  BudgetStrip,
  BudgetSummary,
  CategoryDonut,
  fitBudgetChips,
} from '@ui/budgets.js';

const segments = [
  { label: 'Alimentación', limitMinor: 40000, spentMinor: 32000, percent: 80, state: 'risk' as const },
  { label: 'Ocio', limitMinor: 20000, spentMinor: 24000, percent: 120, state: 'over' as const },
];

describe('presupuesto por categoría', () => {
  it('reparte la franja según el límite y marca el estado', () => {
    const { container } = render(
      <BudgetStrip segments={segments} currency="EUR" ariaLabel="Presupuesto usado al 93 %" />,
    );
    const strip = screen.getByRole('group', { name: /presupuesto usado/i });
    expect(strip).toBeInTheDocument();
    const bars = container.querySelectorAll('[data-budget-segment]');
    expect(bars).toHaveLength(2);
    expect(bars[0]?.getAttribute('data-state')).toBe('risk');
    const tracks = container.querySelectorAll('[data-budget-track]');
    expect(tracks[0]).toHaveClass('bg-surface-sunken');
    expect(tracks[1]).toHaveClass('bg-surface-sunken');
    expect((bars[0] as HTMLElement).style.flex).toBe('1 1 0%');
    const fills = container.querySelectorAll('[data-budget-fill]');
    expect(fills[0]).toHaveClass('bg-status-warning');
    expect(fills[1]).toHaveClass('bg-status-danger');
    expect((fills[0] as HTMLElement).style.width).toBe('80%');
    expect((fills[1] as HTMLElement).style.width).toBe('100%');
    const excess = container.querySelector<HTMLElement>('[data-budget-excess]');
    expect(excess?.style.width).toBe('20%');
    expect(excess).toHaveClass('bg-status-danger');
  });

  it('la franja tiñe el pendiente con el color de la categoría', () => {
    const { container } = render(
      <BudgetStrip
        currency="EUR"
        ariaLabel="Presupuesto usado al 25 %"
        segments={[
          {
            label: 'Alimentación',
            limitMinor: 40000,
            spentMinor: 10000,
            percent: 25,
            state: 'ok',
            color: 'amber',
          },
        ]}
      />,
    );
    const slot = container.querySelector<HTMLElement>('[data-budget-track]');
    expect(slot?.style.backgroundColor).toContain('color-mix');
    expect(slot?.style.backgroundColor).toContain('--color-chart-1');
    const fill = container.querySelector<HTMLElement>('[data-budget-fill]');
    expect(fill?.style.width).toBe('25%');
    expect(fill?.style.backgroundColor).toBe('var(--color-chart-1)');
  });

  it('la franja pinta cada segmento con el color de su categoría', () => {
    const { container } = render(
      <BudgetStrip
        currency="EUR"
        ariaLabel="Presupuesto usado al 93 %"
        segments={[
          {
            label: 'Alimentación',
            limitMinor: 30000,
            spentMinor: 18000,
            percent: 60,
            state: 'ok',
            color: 'amber',
          },
          {
            label: 'Ocio',
            limitMinor: 20000,
            spentMinor: 18000,
            percent: 90,
            state: 'risk',
            color: 'plum',
          },
        ]}
      />,
    );
    const fills = [...container.querySelectorAll<HTMLElement>('[data-budget-fill]')];
    expect(fills[0]?.style.backgroundColor).toBe('var(--color-chart-1)');
    expect(fills[1]?.style.backgroundColor).toBe('var(--color-chart-5)');
    const slots = [...container.querySelectorAll<HTMLElement>('[data-budget-track]')];
    expect(slots[0]?.style.backgroundColor).toContain('--color-chart-1');
    expect(slots[1]?.style.backgroundColor).toContain('--color-chart-5');
  });

  it('muestra el detalle de cada tramo al pasar el ratón', () => {
    const { container } = render(
      <BudgetStrip segments={segments} currency="EUR" ariaLabel="Presupuesto usado al 93 %" />,
    );
    const food = container.querySelector<HTMLElement>('[data-budget-segment="Alimentación"]')!;
    fireEvent.mouseEnter(food);
    expect(screen.getByText(/320,00/)).toBeInTheDocument();
    expect(screen.getByText(/80 % del límite/)).toBeInTheDocument();
    fireEvent.mouseLeave(food);
    expect(screen.queryByText(/80 % del límite/)).not.toBeInTheDocument();

    const leisure = container.querySelector<HTMLElement>('[data-budget-segment="Ocio"]')!;
    fireEvent.mouseEnter(leisure);
    expect(screen.getByText(/superado un 20 %/)).toBeInTheDocument();
  });

  it('la fila comunica estado con texto y margen negativo', () => {
    render(
      <BudgetRow
        category="Ocio"
        spentMinor={43000}
        limitMinor={40000}
        remainingMinor={-3000}
        percent={108}
        state="over"
        currency="EUR"
      />,
    );
    expect(screen.getByText('Ocio')).toBeInTheDocument();
    expect(screen.getByText('Excedido')).toBeInTheDocument();
    expect(screen.getAllByText(/430,00/).length).toBeGreaterThan(0);
    expect(screen.getByText('superado un 8 %')).toBeInTheDocument();
    expect(screen.getByText(/−30,00/)).toBeInTheDocument();
  });

  it('el medidor muestra el margen o el exceso', () => {
    const { rerender } = render(
      <BudgetMeter
        limitMinor={80000}
        remainingMinor={27000}
        percent={66}
        state="ok"
        currency="EUR"
        periodLabel="Este mes"
        segments={segments}
      />,
    );
    expect(screen.getByText(/Te quedan/)).toBeInTheDocument();
    expect(screen.getByText(/270,00/)).toBeInTheDocument();
    expect(screen.getByText(/66 % usado/)).toBeInTheDocument();

    rerender(
      <BudgetMeter
        limitMinor={80000}
        remainingMinor={-1500}
        percent={102}
        state="over"
        currency="EUR"
        periodLabel="Este mes"
        segments={segments}
      />,
    );
    expect(screen.getByText(/Te has pasado/)).toBeInTheDocument();
    expect(screen.getByText(/has superado tu límite un 2 %/)).toBeInTheDocument();
    expect(screen.getByText(/15,00/)).toBeInTheDocument();
  });

  it('el medidor coloca la acción junto a la etiqueta, dentro del bloque', () => {
    const { container } = render(
      <BudgetMeter
        limitMinor={80000}
        remainingMinor={27000}
        percent={66}
        state="ok"
        currency="EUR"
        periodLabel="Este mes"
        segments={segments}
        action={<button type="button">Añadir límite</button>}
      />,
    );
    const meter = container.querySelector('[data-budget-meter]');
    const action = screen.getByRole('button', { name: 'Añadir límite' });
    expect(meter).not.toBeNull();
    expect(meter?.contains(action)).toBe(true);
    expect(screen.getByText('Añadir límite')).toBeInTheDocument();
    // La acción comparte fila con la etiqueta del periodo, no ocupa una fila propia.
    expect(action.closest('div.flex-wrap')).toBe(screen.getByText(/Te quedan/).closest('div'));
  });

  it('el anillo dibuja un arco por categoría y una leyenda con porcentajes', () => {
    const { container } = render(
      <CategoryDonut
        items={[
          { category: 'Alimentación', amountMinor: 30000, percent: 60, count: 3 },
          { category: 'Ocio', amountMinor: 20000, percent: 40, count: 2 },
        ]}
        totalMinor={50000}
        currency="EUR"
      />,
    );
    expect(container.querySelectorAll('[data-category-arc]')).toHaveLength(2);
    expect(screen.getByText('Alimentación')).toBeInTheDocument();
    expect(screen.getByText('Ocio')).toBeInTheDocument();
    expect(screen.getByText('60 %')).toBeInTheDocument();
    expect(screen.getByText(/500,00/)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Este mes: .*500,00/ })).toBeInTheDocument();
  });

  it('deja el importe al hover y la leyenda solo con categoría y porcentaje', () => {
    const { container } = render(
      <CategoryDonut
        items={[
          { category: 'Alimentación', amountMinor: 30000, percent: 60, count: 3 },
          { category: 'Ocio', amountMinor: 20000, percent: 40, count: 2 },
        ]}
        totalMinor={50000}
        currency="EUR"
      />,
    );
    expect(screen.queryByText(/300,00/)).not.toBeInTheDocument();
    const arc = container.querySelector('[data-category-arc="Alimentación"]');
    expect(arc).not.toBeNull();
    fireEvent.mouseEnter(arc!);
    expect(screen.getByText(/300,00/)).toBeInTheDocument();
    expect(screen.getByText('60 % · 3 movimientos')).toBeInTheDocument();
    expect(screen.getByText(/media 100,00/)).toBeInTheDocument();
  });

  it('no dibuja el anillo sin gasto', () => {
    const { container } = render(
      <CategoryDonut items={[]} totalMinor={0} currency="EUR" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('pone el anillo y la leyenda en dos columnas desde móvil ancho', () => {
    const { container } = render(
      <CategoryDonut
        items={[
          { category: 'Alimentación', amountMinor: 30000, percent: 60, count: 3 },
          { category: 'Ocio', amountMinor: 20000, percent: 40, count: 2 },
        ]}
        totalMinor={50000}
        currency="EUR"
        action={<button type="button">Configurar</button>}
      />,
    );
    const layout = container.querySelector('[data-category-donut]');
    expect(layout?.className).toContain('flex-col');
    expect(layout?.className).toContain('xs:flex-row');
    expect(layout?.className).toContain('xs:items-stretch');

    const ring = container.querySelector('[role="group"][aria-label*="Este mes"]');
    expect(ring?.className).toContain('h-48');
    expect(ring?.className).toContain('w-48');
    expect(ring?.className).toContain('xs:h-40');
    expect(ring?.className).toContain('xxs:h-48');
    expect(ring?.className).toContain('sm:h-48');

    expect(container.querySelector('ul')?.className).toContain('xs:my-auto');

    // El porcentaje se oculta en móvil para dejar sitio al anillo.
    const percent = container.querySelector('ul li span:last-child');
    expect(percent?.className).toContain('hidden');
    expect(percent?.className).toContain('sm:inline');
  });

  it('el resumen global muestra la etiqueta y la línea en cursiva', () => {
    const { container } = render(
      <BudgetSummary
        limitMinor={1300}
        remainingMinor={-3700}
        percent={285}
        currency="EUR"
        action={<button type="button">Añadir límite</button>}
      />,
    );
    expect(screen.getByText('Te has pasado')).toBeInTheDocument();
    const line = container.querySelector('[data-budget-summary-line]');
    expect(line).toHaveTextContent(/37,00.*13,00.*285 %/);
    expect(line?.querySelector('.italic')).toHaveTextContent('285 %');
    expect(screen.getByRole('button', { name: 'Añadir límite' })).toBeInTheDocument();
  });

  it('la barra de la categoría enfocada usa su color y marca el exceso', () => {
    const { container, rerender } = render(
      <BudgetCategoryBar
        currency="EUR"
        segment={{
          label: 'Alimentación',
          color: 'amber',
          spentMinor: 5000,
          limitMinor: 10000,
          percent: 50,
          state: 'ok',
        }}
      />,
    );
    const bar = screen.getByRole('img', {
      name: /Alimentación: 50,00.*100,00.*50 %/,
    });
    expect(bar).toHaveAttribute('data-budget-category-bar', 'Alimentación');
    expect(bar.style.backgroundColor).toContain('--color-chart-1');
    const fill = container.querySelector<HTMLElement>('[data-budget-category-fill]');
    expect(fill?.style.width).toBe('50%');
    expect(fill?.style.backgroundColor).toBe('var(--color-chart-1)');
    expect(container.querySelector('[data-budget-category-excess]')).toBeNull();

    rerender(
      <BudgetCategoryBar
        currency="EUR"
        segment={{
          label: 'Alimentación',
          color: 'amber',
          spentMinor: 12000,
          limitMinor: 10000,
          percent: 120,
          state: 'over',
        }}
      />,
    );
    expect(
      screen.getByRole('img', {
        name: /Alimentación: 120,00.*100,00.*120 %.*superado un 20 %/,
      }),
    ).toBeInTheDocument();
    expect(container.querySelector<HTMLElement>('[data-budget-category-fill]')?.style.width).toBe(
      '100%',
    );
    expect(
      container.querySelector<HTMLElement>('[data-budget-category-excess]')?.style.width,
    ).toBe('20%');
  });

  it('el card en foco mantiene el punto y la barra bajo la línea', () => {
    const onEdit = vi.fn();
    const { container } = render(
      <BudgetFocusCard
        category="Alimentación"
        color="amber"
        spentMinor={50000}
        limitMinor={10000}
        remainingMinor={-40000}
        percent={500}
        state="over"
        currency="EUR"
        onEdit={onEdit}
      />,
    );
    expect(
      screen.getByRole('region', { name: 'Detalle de Alimentación, excedida' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Alimentación' })).toBeInTheDocument();
    expect(container.querySelector('[data-budget-focus-dot]')).not.toBeNull();
    const detail = container.querySelector('[data-budget-focus-detail]');
    expect(detail).toHaveTextContent(/400,00.*100,00.*500 %/);
    expect(detail?.querySelector('.italic')).toHaveTextContent('500 %');
    const bar = container.querySelector('[data-budget-category-bar]');
    expect(bar).not.toBeNull();
    expect(
      detail!.compareDocumentPosition(bar!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Editar límite de Alimentación' }));
    expect(onEdit).toHaveBeenCalled();
  });

  it('el card en foco anuncia el límite agotado', () => {
    const { container } = render(
      <BudgetFocusCard
        category="Ocio"
        color="plum"
        spentMinor={10000}
        limitMinor={10000}
        remainingMinor={0}
        percent={100}
        state="over"
        currency="EUR"
        onEdit={() => undefined}
      />,
    );
    expect(
      screen.getByRole('region', { name: 'Detalle de Ocio, límite agotado' }),
    ).toBeInTheDocument();
    expect(container.querySelector('[data-budget-focus-detail]')).toHaveTextContent(
      /0,00.*100,00.*100 %/,
    );
  });

  it('los chips enfocan una categoría y resumen el resto en +N', () => {
    const onFocus = vi.fn();
    const onShowAll = vi.fn();
    const { container } = render(
      <BudgetStateChips
        items={[
          { id: 'a', category: 'Alimentación', color: 'amber', percent: 500, state: 'over' },
          { id: 'b', category: 'Ocio', color: 'plum', percent: 20, state: 'ok' },
          { id: 'c', category: 'Compras', color: 'plum', percent: 10, state: 'ok' },
          { id: 'd', category: 'Transporte', color: 'plum', percent: 5, state: 'ok' },
        ]}
        focusedId="a"
        onFocus={onFocus}
        onShowAll={onShowAll}
      />,
    );
    // Sin layout medible (jsdom) muestra el número conservador de reserva.
    expect(container.querySelectorAll('[data-budget-chip-dot]')).toHaveLength(2);
    const row = container.querySelector('[data-budget-chips]');
    expect(row).toHaveClass('flex-nowrap');
    expect(row).not.toHaveClass('flex-wrap');
    expect(
      (container.querySelector('[data-budget-chip-dot] span') as HTMLElement).style
        .backgroundColor,
    ).toBe('var(--color-chart-1)');
    expect(screen.getByRole('button', { name: 'Alimentación, excedida, 500 %' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ocio, dentro del límite, 20 %' }));
    expect(onFocus).toHaveBeenCalledWith('b');
    const more = screen.getByRole('button', { name: 'Ver los 2 límites restantes' });
    expect(more).toHaveTextContent('+2');
    expect(more).toHaveClass('shrink-0');
    fireEvent.click(more);
    expect(onShowAll).toHaveBeenCalled();
  });

  it('reparte los chips según el ancho real de la fila', () => {
    const items = [
      { id: 'a', category: 'Alimentación' },
      { id: 'b', category: 'Ocio' },
      { id: 'c', category: 'Compras' },
      { id: 'd', category: 'Transporte' },
    ];
    const widths = [80, 70, 60, 50];

    expect(
      fitBudgetChips({
        items,
        focusedId: 'a',
        availableWidth: 300,
        chipWidths: widths,
        moreWidth: 32,
        gap: 6,
      }),
    ).toEqual({ visible: items, hiddenCount: 0 });

    const narrow = fitBudgetChips({
      items,
      focusedId: 'a',
      availableWidth: 220,
      chipWidths: widths,
      moreWidth: 32,
      gap: 6,
    });
    expect(narrow.visible).toEqual(items.slice(0, 2));
    expect(narrow.hiddenCount).toBe(2);

    // La categoría enfocada siempre entra, aunque quede fuera del prefijo.
    const focusedOutside = fitBudgetChips({
      items,
      focusedId: 'd',
      availableWidth: 230,
      chipWidths: widths,
      moreWidth: 32,
      gap: 6,
    });
    expect(focusedOutside.visible.map((item) => item.id)).toEqual(['a', 'd']);
    expect(focusedOutside.hiddenCount).toBe(2);
  });
});
