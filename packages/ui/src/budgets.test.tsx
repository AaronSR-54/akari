import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BudgetMeter, BudgetRow, BudgetStrip, CategoryDonut } from './budgets.js';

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

  it('el detalle del anillo aporta movimientos y media, no lo que ya dice la leyenda', () => {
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
    const arc = container.querySelector('[data-category-arc="Alimentación"]');
    expect(arc).not.toBeNull();
    fireEvent.mouseEnter(arc!);
    expect(screen.getByText('3 movimientos')).toBeInTheDocument();
    expect(screen.getByText(/media 100,00/)).toBeInTheDocument();
    expect(screen.queryByText(/60 % del gasto/)).not.toBeInTheDocument();
  });

  it('no dibuja el anillo sin gasto', () => {
    const { container } = render(
      <CategoryDonut items={[]} totalMinor={0} currency="EUR" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
