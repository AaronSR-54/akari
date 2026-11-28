import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CategoryBudgetStatus } from '@akari/domain';

const state = vi.hoisted(() => ({
  data: undefined as
    | {
        budgets: unknown[];
        statuses: CategoryBudgetStatus[];
        accounts: Array<{ id: string; currency: string }>;
      }
    | undefined,
}));

vi.mock('./hooks', () => ({
  useCategoryBudgets: () => state.data,
  useCategoryColors: () => ({}),
}));
vi.mock('./providers', () => ({
  useData: () => ({ repositories: {}, ready: true }),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});
vi.mock('./category-budget-dialog', () => ({
  CategoryBudgetDialog: () => null,
}));

import { CategoryBudgetsPanel } from './category-budgets-panel';

function status(
  overrides: Partial<CategoryBudgetStatus['budget']> & {
    spentMinor?: number;
    remainingMinor?: number;
    percent?: number;
    state?: CategoryBudgetStatus['state'];
  },
): CategoryBudgetStatus {
  return {
    budget: {
      id: `budget-${overrides.category ?? 'x'}`,
      category: overrides.category ?? 'Ocio',
      amountMinor: overrides.amountMinor ?? 40000,
      currency: overrides.currency ?? 'EUR',
      period: overrides.period ?? 'monthly',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    spentMinor: overrides.spentMinor ?? 10000,
    remainingMinor: overrides.remainingMinor ?? 30000,
    percent: overrides.percent ?? 25,
    state: overrides.state ?? 'ok',
  };
}

beforeEach(() => {
  state.data = {
    budgets: [],
    statuses: [],
    accounts: [{ id: 'acc-1', currency: 'EUR' }],
  };
});

describe('panel de límites', () => {
  it('muestra el margen, la franja y las filas con estado', () => {
    state.data = {
      budgets: [],
      statuses: [
        status({ category: 'Ocio', spentMinor: 43000, remainingMinor: -3000, percent: 108, state: 'over' }),
        status({ category: 'Alimentación', spentMinor: 20000, remainingMinor: 20000, percent: 50 }),
      ],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    const { container } = render(<CategoryBudgetsPanel currency="EUR" />);
    expect(screen.getByText('Límites de gasto')).toBeInTheDocument();
    expect(screen.getByText('2 límites')).toBeInTheDocument();
    expect(screen.getByText(/Te quedan/)).toBeInTheDocument();
    expect(screen.getByText('Excedido')).toBeInTheDocument();
    expect(screen.getByText('Dentro del límite')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-budget-segment]')).toHaveLength(2);
  });

  it('expande la lista cuando hay más de cuatro límites', () => {
    state.data = {
      budgets: [],
      statuses: Array.from({ length: 6 }, (_, index) =>
        status({ category: `Cat ${index + 1}`, percent: 100 - index }),
      ),
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    render(<CategoryBudgetsPanel currency="EUR" />);
    expect(screen.getAllByRole('button', { name: /Editar límite/ })).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Ver los 6 límites' }));
    expect(screen.getAllByRole('button', { name: /Editar límite/ })).toHaveLength(6);
    expect(screen.getByRole('button', { name: 'Ver menos' })).toBeInTheDocument();
  });

  it('invita a crear el primero cuando está vacío', () => {
    render(<CategoryBudgetsPanel currency="EUR" />);
    expect(screen.getByText(/Fija un techo por categoría/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir límite' })).toBeInTheDocument();
  });

  it('separa los límites por periodo', () => {
    state.data = {
      budgets: [],
      statuses: [
        status({ category: 'Ocio', period: 'monthly' }),
        status({ category: 'Alimentación', period: 'monthly' }),
        status({ category: 'Compras', period: 'yearly', amountMinor: 200000, spentMinor: 100000, remainingMinor: 100000, percent: 50 }),
      ],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    render(<CategoryBudgetsPanel currency="EUR" />);
    expect(screen.getByRole('button', { name: 'Mensual' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('button', { name: /Editar límite/ })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Anual' }));
    expect(screen.getAllByRole('button', { name: /Editar límite/ })).toHaveLength(1);
  });

  it('la variante compacta no muestra filas ni acciones', () => {
    state.data = {
      budgets: [],
      statuses: [status({ category: 'Ocio' })],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    render(<CategoryBudgetsPanel variant="compact" currency="EUR" />);
    expect(screen.getByText(/Te quedan/)).toBeInTheDocument();
    expect(screen.queryByText('Límites de gasto')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Añadir límite' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Editar límite/ })).toBeNull();
  });
});
