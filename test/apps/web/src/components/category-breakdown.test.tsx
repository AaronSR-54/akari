import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  totals: undefined as
    | {
        totalMinor: number;
        items: Array<{ category: string; amountMinor: number; percent: number; count: number }>;
      }
    | undefined,
  categories: [
    { id: 'cat-food', name: 'Alimentación', color: 'clay' },
    { id: 'cat-leisure', name: 'Ocio', color: 'plum' },
  ],
}));

vi.mock('@web/components/hooks', () => ({
  useCategoryTotals: () => state.totals,
  useCategoryColors: () =>
    Object.fromEntries(state.categories.map((category) => [category.name, category.color])),
}));

vi.mock('@web/components/category-settings-dialog', () => ({
  CategorySettingsDialog: () => null,
}));
vi.mock('@web/components/movement-composer', () => ({
  useMovementComposer: () => () => {},
}));

import { CategoryBreakdown } from '@web/components/category-breakdown';

beforeEach(() => {
  state.totals = {
    totalMinor: 50000,
    items: [
      { category: 'Alimentación', amountMinor: 30000, percent: 60, count: 3 },
      { category: 'Ocio', amountMinor: 20000, percent: 40, count: 2 },
    ],
  };
});

describe('desglose por categoría', () => {
  it('muestra el total del anillo y la leyenda con importes', () => {
    const { container } = render(<CategoryBreakdown currency="EUR" period="month" />);
    expect(screen.getByText('Gasto por categoría')).toBeInTheDocument();
    expect(screen.getByText(/500,00/)).toBeInTheDocument();
    expect(screen.getByText('Alimentación')).toBeInTheDocument();
    expect(screen.getByText('Ocio')).toBeInTheDocument();
    expect(screen.getByText('60 %')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-category-arc]')).toHaveLength(2);
  });

  it('pinta cada arco con el color de su categoría y ofrece configurarlas', () => {
    const { container } = render(<CategoryBreakdown currency="EUR" period="month" />);
    const arc = container.querySelector<HTMLElement>('[data-category-arc="Alimentación"]');
    expect(arc?.style.stroke).toBe('var(--color-chart-2)');
    expect(screen.getByRole('button', { name: 'Configurar' })).toBeInTheDocument();
  });

  it('mantiene la configuración cuando no hay gasto', () => {
    state.totals = { totalMinor: 0, items: [] };
    const { container } = render(<CategoryBreakdown currency="EUR" period="month" />);
    expect(container.querySelectorAll('[data-category-arc]')).toHaveLength(0);
    expect(screen.getByText(/Aún no hay gastos/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir movimiento' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Configurar' })).toBeInTheDocument();
  });
});
