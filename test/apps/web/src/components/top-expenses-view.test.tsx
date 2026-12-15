import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TopExpensesResult } from '@akari/domain';

const state = vi.hoisted(() => ({
  data: undefined as TopExpensesResult | undefined,
  fit: 3,
  open: vi.fn(),
  select: vi.fn(),
}));

vi.mock('@web/hooks', () => ({
  useTopExpenses: () => state.data,
  useCategoryColors: () => ({ Vivienda: 'plum', Alimentación: 'amber' }),
}));
vi.mock('@web/hooks/screens/use-movement-composer', () => ({ useMovementComposer: () => state.open }));
vi.mock('@web/hooks/layout/use-fit-count', () => ({ useFitCount: () => state.fit }));

import { TopExpensesView } from '@web/components/top-expenses-view';

const items = [
  {
    id: 'mov-1',
    concept: 'Alquiler',
    category: 'Vivienda',
    date: '2026-11-10',
    amountMinor: 85000,
    percent: 68,
  },
  {
    id: 'mov-2',
    concept: 'Compra semanal',
    category: 'Alimentación',
    date: '2026-11-23',
    amountMinor: 21000,
    percent: 17,
  },
  {
    id: 'mov-3',
    concept: 'Cena',
    category: 'Ocio',
    date: '2026-11-18',
    amountMinor: 9000,
    percent: 7,
  },
  {
    id: 'mov-4',
    concept: 'Gasolina',
    category: 'Transporte',
    date: '2026-11-12',
    amountMinor: 6000,
    percent: 5,
  },
];

beforeEach(() => {
  state.data = {
    hasData: true,
    currency: 'EUR',
    period: 'Este mes',
    totalMinor: 125000,
    count: 12,
    items,
  };
  state.fit = 3;
  state.open.mockReset();
  state.select.mockReset();
});

describe('vista de mayores gastos', () => {
  it('pinta el ranking con puesto, importe y porcentaje del periodo', () => {
    render(
      <TopExpensesView
        currency="EUR"
        period="month"
        headerless
        onSelectMovement={state.select}
      />,
    );
    expect(screen.getByRole('list', { name: 'Mayores gastos del periodo' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('Alquiler')).toBeInTheDocument();
    expect(screen.getByText(/850,00/)).toBeInTheDocument();
    expect(screen.getByText(/68 %/).className).toContain('italic');
    expect(screen.getByText(/Vivienda · 10 nov/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Puesto 1: Alquiler/ }));
    expect(state.select).toHaveBeenCalledWith('mov-1');
  });

  it('muestra al menos tres filas aunque el alto solo deje sitio para dos', () => {
    state.fit = 2;
    const { container } = render(
      <TopExpensesView
        currency="EUR"
        period="month"
        headerless
        onSelectMovement={state.select}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.queryByText('Gasolina')).toBeNull();
    expect(container.querySelector('[data-top-expenses-list]')?.className).toContain(
      'min-h-top-expense-min',
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('crece con el alto disponible sin pasar del total', () => {
    state.fit = 10;
    render(
      <TopExpensesView
        currency="EUR"
        period="month"
        headerless
        onSelectMovement={state.select}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  it('no inventa cifras y ofrece registrar un movimiento sin gastos', () => {
    state.data = {
      hasData: false,
      currency: 'EUR',
      period: 'Esta semana',
      totalMinor: 0,
      count: 0,
      items: [],
    };
    render(<TopExpensesView currency="EUR" period="week" />);
    expect(screen.queryByText(/68 %/)).toBeNull();
    expect(screen.getByText(/Aún no hay gastos en este periodo/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Añadir movimiento' }));
    expect(state.open).toHaveBeenCalledTimes(1);
  });
});
