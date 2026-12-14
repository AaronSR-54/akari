import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CategoryBudget, CategoryBudgetStatus } from '@akari/domain';

const mocks = vi.hoisted(() => ({
  data: undefined as
    | {
        budgets: CategoryBudget[];
        statuses: CategoryBudgetStatus[];
        accounts: Array<{ currency: string }>;
      }
    | undefined,
}));

vi.mock('@web/hooks/data/categories', () => ({
  useCategoryBudgets: () => mocks.data,
  useCategoryColors: () => ({}),
}));

import { useCategoryBudgetsPanel } from '@web/hooks/screens/use-category-budgets-panel';

function budget(id: string, category: string, currency: string, amountMinor: number): CategoryBudget {
  return {
    id,
    category,
    amountMinor,
    currency,
    period: 'monthly',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function status(
  item: CategoryBudget,
  percent: number,
  state: CategoryBudgetStatus['state'] = 'ok',
): CategoryBudgetStatus {
  const spentMinor = Math.round((item.amountMinor * percent) / 100);
  return {
    budget: item,
    limitMinor: item.amountMinor,
    spentMinor,
    remainingMinor: item.amountMinor - spentMinor,
    percent,
    state,
  };
}

const food = budget('budget-food', 'Alimentación', 'EUR', 50000);
const leisure = budget('budget-leisure', 'Ocio', 'EUR', 20000);
const travel = budget('budget-travel', 'Viajes', 'USD', 100000);

beforeEach(() => {
  mocks.data = {
    budgets: [food, leisure, travel],
    statuses: [
      status(food, 80, 'risk'),
      status(leisure, 120, 'over'),
      status(travel, 40),
    ],
    accounts: [{ currency: 'EUR' }],
  };
});

describe('useCategoryBudgetsPanel', () => {
  it('carga los límites de la divisa activa y enfoca el peor', async () => {
    const { result } = renderHook(() => useCategoryBudgetsPanel('month', 'EUR'));

    expect(result.current.loading).toBe(false);
    expect(result.current.periodLabel).toBe('Este mes');
    expect(result.current.defaultPeriod).toBe('monthly');
    expect(result.current.currencies).toEqual(['EUR', 'USD']);
    expect(result.current.activeCurrency).toBe('EUR');
    expect(result.current.statuses.map((item) => item.budget.category)).toEqual([
      'Ocio',
      'Alimentación',
    ]);

    await waitFor(() =>
      expect(result.current.focusedStatus?.budget.id).toBe('budget-leisure'),
    );
  });

  it('cambia de divisa y filtra sus límites', () => {
    const { result } = renderHook(() => useCategoryBudgetsPanel('year', 'EUR'));

    act(() => result.current.setSelectedCurrency('USD'));

    expect(result.current.activeCurrency).toBe('USD');
    expect(result.current.statuses.map((item) => item.budget.category)).toEqual(['Viajes']);
  });

  it('abre el diálogo para crear y para editar un límite', () => {
    const { result } = renderHook(() => useCategoryBudgetsPanel('month', 'EUR'));

    act(() => result.current.openCreate());
    expect(result.current.dialogOpen).toBe(true);
    expect(result.current.editing).toBeNull();

    act(() => result.current.setDialogOpen(false));
    act(() => result.current.openEdit(leisure));
    expect(result.current.dialogOpen).toBe(true);
    expect(result.current.editing).toEqual(leisure);
  });

  it('expone todos los límites ordenados para que la fila decida cuántos caben', async () => {
    const extra = Array.from({ length: 4 }, (_, index) =>
      budget(`budget-${index}`, `Categoría ${index}`, 'EUR', 10000 + index),
    );
    mocks.data = {
      budgets: [food, leisure, ...extra],
      statuses: [status(food, 90), status(leisure, 10), ...extra.map((item, index) => status(item, index))],
      accounts: [{ currency: 'EUR' }],
    };

    const { result } = renderHook(() => useCategoryBudgetsPanel('month', 'EUR'));
    await waitFor(() => expect(result.current.focusedStatus).toBeDefined());

    expect(result.current.statuses).toHaveLength(6);
    const categories = result.current.statuses.map((item) => item.budget.category);
    expect(categories).toContain('Ocio');
    expect(categories).toContain('Categoría 3');
  });

  it('queda cargando mientras no hay datos', () => {
    mocks.data = undefined;
    const { result } = renderHook(() => useCategoryBudgetsPanel('week', 'EUR'));

    expect(result.current.loading).toBe(true);
    expect(result.current.statuses).toEqual([]);
    expect(result.current.periodLabel).toBe('Esta semana');
  });
});
