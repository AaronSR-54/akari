import { fireEvent, render, screen, within } from '@testing-library/react';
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

vi.mock('@web/hooks/data/categories', () => ({
  useCategoryBudgets: () => state.data,
  useCategoryColors: () => ({}),
}));
vi.mock('@web/components/providers', () => ({
  useData: () => ({ repositories: {}, ready: true }),
}));
vi.mock('@akari/ui', async () => {
  const actual = await vi.importActual<typeof import('@akari/ui')>('@akari/ui');
  return { ...actual, useToast: () => ({ toast: vi.fn() }) };
});
vi.mock('@web/components/category-budget-dialog', () => ({
  CategoryBudgetDialog: () => null,
}));

import { CategoryBudgetsPanel } from '@web/components/category-budgets-panel';

function status(
  overrides: Partial<CategoryBudgetStatus['budget']> & {
    spentMinor?: number;
    limitMinor?: number;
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
    limitMinor: overrides.limitMinor ?? overrides.amountMinor ?? 40000,
    remainingMinor: overrides.remainingMinor ?? 30000,
    percent: overrides.percent ?? 25,
    state: overrides.state ?? 'ok',
  };
}

function overStatus(category: string, percent = 120): CategoryBudgetStatus {
  return status({
    category,
    spentMinor: 12000,
    limitMinor: 10000,
    remainingMinor: -2000,
    percent,
    state: 'over',
  });
}

beforeEach(() => {
  state.data = {
    budgets: [],
    statuses: [],
    accounts: [{ id: 'acc-1', currency: 'EUR' }],
  };
});

describe('panel de límites', () => {
  it('enfoca la peor categoría y resume el resto en chips de estado', () => {
    state.data = {
      budgets: [],
      statuses: [
        status({ category: 'Alimentación', spentMinor: 20000, remainingMinor: 20000, percent: 50 }),
        overStatus('Ocio', 108),
      ],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    const { container } = render(<CategoryBudgetsPanel currency="EUR" period="month" />);

    expect(screen.getByText('Límites de gasto')).toBeInTheDocument();
    expect(screen.getByText('Te quedan')).toBeInTheDocument();
    const summaryLine = container.querySelector('[data-budget-summary-line]');
    expect(summaryLine).toHaveTextContent(/180,00.*500,00.*64 %/);
    const focus = container.querySelector('[data-budget-focus]');
    expect(focus).toHaveTextContent('Ocio');
    expect(focus).toHaveTextContent(/20,00.*100,00.*108 %/);
    expect(container.querySelectorAll('[data-budget-chip-dot]')).toHaveLength(2);

    const bar = container.querySelector('[data-budget-category-bar]');
    expect(bar).not.toBeNull();
    expect(bar).toHaveAttribute('data-budget-category-bar', 'Ocio');
    expect(bar).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/Ocio: 120,00.*100,00.*108 %.*superado un 8 %/),
    );

    expect(screen.getByRole('button', { name: 'Ocio, excedida, 108 %' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('button', { name: 'Alimentación, dentro del límite, 50 %' }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('[data-budget-segment]')).toHaveLength(0);
  });

  it('cambia el detalle al pulsar otro chip', () => {
    state.data = {
      budgets: [],
      statuses: [
        status({ category: 'Alimentación', spentMinor: 20000, remainingMinor: 20000, percent: 50 }),
        overStatus('Ocio', 108),
      ],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    const { container } = render(
      <CategoryBudgetsPanel embedded headerless currency="EUR" period="month" />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Alimentación, dentro del límite, 50 %' }),
    );

    const focus = container.querySelector('[data-budget-focus]');
    expect(focus).toHaveTextContent('Alimentación');
    expect(focus).toHaveTextContent(/200,00.*400,00.*50 %/);
    const bar = container.querySelector('[data-budget-category-bar]');
    expect(bar).toHaveAttribute('data-budget-category-bar', 'Alimentación');
    expect(bar).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/Alimentación: 200,00.*400,00.*50 %/),
    );
    expect(
      screen.getByRole('button', { name: 'Alimentación, dentro del límite, 50 %' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Ocio, excedida, 108 %' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('pasa todos los límites a los chips y abre la hoja con todos', () => {
    state.data = {
      budgets: [],
      statuses: Array.from({ length: 7 }, (_, index) =>
        status({
          category: `Cat ${index + 1}`,
          percent: 130 - index * 10,
          state: index === 0 ? 'over' : index === 1 ? 'risk' : 'ok',
        }),
      ),
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    const { container } = render(
      <CategoryBudgetsPanel embedded headerless currency="EUR" period="month" />,
    );

    // Sin layout (jsdom), la fila cae al número conservador de reserva.
    expect(container.querySelectorAll('[data-budget-chip]')).toHaveLength(2);
    expect(container.querySelector('[data-budget-chips]')).toHaveClass('flex-nowrap');
    fireEvent.click(screen.getByRole('button', { name: 'Ver los 5 límites restantes' }));

    const dialog = screen.getByRole('dialog', { name: 'Todos los límites' });
    expect(within(dialog).getAllByRole('button', { name: /Editar límite/ })).toHaveLength(7);
  });

  it('invita a crear el primero cuando está vacío', () => {
    render(<CategoryBudgetsPanel currency="EUR" period="month" />);
    expect(screen.getByText(/Fija un techo por categoría/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir límite' })).toBeInTheDocument();
  });

  it('muestra todos los límites normalizados al periodo global, sin selector propio', () => {
    state.data = {
      budgets: [],
      statuses: [
        status({ category: 'Ocio', period: 'monthly', limitMinor: 40000 }),
        status({
          category: 'Compras',
          period: 'yearly',
          amountMinor: 200000,
          limitMinor: 20000,
          spentMinor: 10000,
          remainingMinor: 10000,
          percent: 50,
        }),
      ],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    render(<CategoryBudgetsPanel currency="EUR" period="year" />);
    expect(screen.getByRole('button', { name: 'Ocio, dentro del límite, 25 %' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Compras, dentro del límite, 50 %' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mensual' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Anual' })).toBeNull();
  });

  it('la variante integrada arranca en el resumen, sin cabecera ni aire extra', () => {
    state.data = {
      budgets: [],
      statuses: [overStatus('Alimentación', 120)],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    const { container } = render(
      <CategoryBudgetsPanel embedded headerless currency="EUR" period="month" />,
    );
    expect(screen.queryByText('Límites de gasto')).toBeNull();
    const summary = container.querySelector('[data-budget-summary]');
    const action = screen.getByRole('button', { name: 'Añadir límite' });
    expect(summary).not.toBeNull();
    expect(summary?.contains(action)).toBe(true);
    expect(summary?.parentElement?.className).not.toContain('pt-4');
    expect(container.querySelector('[data-budget-summary-line]')).not.toBeNull();
    expect(container.querySelector('[data-budget-focus]')).not.toBeNull();
    expect(container.querySelector('[data-budget-category-bar]')).not.toBeNull();
  });

  it('la variante compacta no muestra chips ni acciones', () => {
    state.data = {
      budgets: [],
      statuses: [status({ category: 'Ocio' })],
      accounts: [{ id: 'acc-1', currency: 'EUR' }],
    };
    render(<CategoryBudgetsPanel variant="compact" currency="EUR" period="month" />);
    expect(screen.getByText(/Te quedan/)).toBeInTheDocument();
    expect(screen.queryByText('Límites de gasto')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Añadir límite' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Editar límite/ })).toBeNull();
  });
});
