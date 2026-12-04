import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TopExpenseList, type TopExpenseListItem } from '@ui/top-expenses.js';

const items: TopExpenseListItem[] = [
  {
    id: 'mov-1',
    concept: 'Alquiler',
    category: 'Vivienda',
    dateLabel: '10 nov',
    amountMinor: 100000,
    percent: 50,
  },
  {
    id: 'mov-2',
    concept: 'Compra semanal',
    category: 'Alimentación',
    dateLabel: '23 nov',
    amountMinor: 40000,
    percent: 20,
  },
  {
    id: 'mov-3',
    concept: 'Cena',
    category: 'Ocio',
    dateLabel: '18 nov',
    amountMinor: 20000,
    percent: 10,
  },
];

const colors = { Vivienda: 'plum', Alimentación: 'amber', Ocio: 'coral' };

describe('ranking de mayores gastos', () => {
  it('numera las filas y mide cada barra contra el primer gasto', () => {
    const { container } = render(
      <TopExpenseList
        items={items}
        colors={colors}
        currency="EUR"
        visibleCount={3}
        onSelect={() => undefined}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Alquiler')).toBeInTheDocument();
    expect(screen.getByText(/1.000,00/)).toBeInTheDocument();
    expect(screen.getByText(/50 %/).className).toContain('italic');
    expect(screen.queryByText('Cena')).toBeInTheDocument();

    const bars = container.querySelectorAll<HTMLElement>('[data-top-expense-bar]');
    expect(bars[0]?.style.width).toBe('100%');
    expect(bars[1]?.style.width).toBe('40%');
    expect(bars[2]?.style.width).toBe('20%');
  });

  it('reparte las filas en el alto disponible sin cambiar su tamaño', () => {
    const { container } = render(
      <TopExpenseList
        items={items}
        colors={colors}
        currency="EUR"
        visibleCount={5}
        onSelect={() => undefined}
      />,
    );
    const list = screen.getByRole('list', { name: 'Mayores gastos del periodo' });
    expect(list.className).toContain('justify-between');
    const rows = container.querySelectorAll('[data-top-expense-item]');
    expect(rows).toHaveLength(3);
    expect(rows[0]?.className).toContain('h-row-relaxed');
  });

  it('abre el movimiento de la fila pulsada', () => {
    const onSelect = vi.fn();
    render(
      <TopExpenseList
        items={items}
        colors={colors}
        currency="EUR"
        visibleCount={3}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Puesto 2: Compra semanal/ }));
    expect(onSelect).toHaveBeenCalledWith('mov-2');
  });

  it('recorta a las filas que caben y no crea botones sin acción', () => {
    const { container } = render(
      <TopExpenseList items={items} colors={colors} currency="EUR" visibleCount={2} />,
    );
    expect(container.querySelectorAll('[data-top-expense-item]')).toHaveLength(2);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
