import { describe, expect, it } from 'vitest';
import type {
  Account,
  CategoryBudget,
  CategoryBudgetStatus,
  TopExpensesResult,
} from '@akari/domain';
import {
  BUDGET_VISIBLE_CHIPS,
  balanceToneClass,
  budgetAccountCurrencies,
  budgetCurrencies,
  buildTopExpenseRows,
  focusedBudgetStatus,
  nextBudgetFocus,
  resolveBudgetCurrency,
  sortBudgetStatuses,
  statsBudgetPeriod,
  statsPeriodLabel,
  statsViewTitle,
  visibleBudgetStatuses,
  visibleTopExpenseCount,
} from '@web/lib/stats';

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    name: 'Cuenta',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 0,
    includeInTotal: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  };
}

function status(
  overrides: Partial<CategoryBudgetStatus['budget']> & {
    spentMinor?: number;
    limitMinor?: number;
    remainingMinor?: number;
    percent?: number;
  } = {},
): CategoryBudgetStatus {
  const budget: CategoryBudget = {
    id: `budget-${overrides.category ?? 'x'}`,
    category: overrides.category ?? 'Ocio',
    amountMinor: overrides.amountMinor ?? 40000,
    currency: overrides.currency ?? 'EUR',
    period: overrides.period ?? 'monthly',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  };
  return {
    budget,
    spentMinor: overrides.spentMinor ?? 10000,
    limitMinor: overrides.limitMinor ?? budget.amountMinor,
    remainingMinor: overrides.remainingMinor ?? 30000,
    percent: overrides.percent ?? 25,
    state: 'ok',
  };
}

describe('estadísticas', () => {
  it('expone las vistas y los periodos con sus etiquetas', () => {
    expect(statsViewTitle(0)).toBe('Gasto por categoría');
    expect(statsViewTitle(99)).toBe('Mayores gastos');
    expect(statsViewTitle(-1)).toBe('Gasto por categoría');
    expect(statsPeriodLabel('week')).toBe('Esta semana');
    expect(statsBudgetPeriod('year')).toBe('yearly');
  });

  it('reúne las divisas de límites y cuentas', () => {
    expect(
      budgetCurrencies([
        status({ category: 'A', currency: 'USD' }),
        status({ category: 'B', currency: 'EUR' }),
        status({ category: 'C', currency: 'USD' }),
      ].map((item) => item.budget)),
    ).toEqual(['EUR', 'USD']);
    expect(budgetAccountCurrencies([account(), account({ id: 'b', currency: 'USD' })], 'GBP')).toEqual([
      'EUR',
      'GBP',
      'USD',
    ]);
  });

  it('elige la divisa activa y cae en la primera disponible', () => {
    expect(
      resolveBudgetCurrency({ currencies: ['EUR', 'USD'], selectedCurrency: 'USD', accounts: [] }),
    ).toBe('USD');
    expect(
      resolveBudgetCurrency({ currencies: ['EUR'], selectedCurrency: 'JPY', accounts: [] }),
    ).toBe('EUR');
    expect(
      resolveBudgetCurrency({ currencies: [], selectedCurrency: null, accounts: [account()] }),
    ).toBe('EUR');
  });

  it('filtra por divisa y ordena de peor a mejor', () => {
    const sorted = sortBudgetStatuses(
      [
        status({ category: 'Ocio', percent: 20 }),
        status({ category: 'Comida', percent: 80 }),
        status({ category: 'Transporte', percent: 80 }),
        status({ category: 'Otra', currency: 'USD', percent: 99 }),
      ],
      'EUR',
    );
    expect(sorted.map((item) => item.budget.category)).toEqual([
      'Comida',
      'Transporte',
      'Ocio',
    ]);
  });

  it('mantiene el foco y los chips visibles', () => {
    const statuses = Array.from({ length: 8 }, (_, index) =>
      status({ category: `Cat ${index}`, percent: 100 - index }),
    );
    expect(focusedBudgetStatus(statuses, null)?.budget.category).toBe('Cat 0');
    expect(focusedBudgetStatus(statuses, statuses[3]!.budget.id)?.budget.category).toBe('Cat 3');
    expect(focusedBudgetStatus(statuses, 'missing')?.budget.category).toBe('Cat 0');

    const visible = visibleBudgetStatuses(statuses, statuses[6]!.budget.id);
    expect(visible).toHaveLength(BUDGET_VISIBLE_CHIPS + 1);
    expect(visible.map((item) => item.budget.category)).toContain('Cat 6');
  });

  it('decide el siguiente foco al crear, borrar o mantener', () => {
    const statuses = [status({ category: 'A' }), status({ category: 'B' })];
    const known = new Set(statuses.map((item) => item.budget.id));

    expect(nextBudgetFocus([], known, 'x').focusId).toBeNull();

    const created = status({ category: 'C' });
    expect(nextBudgetFocus([created, ...statuses], known, null).focusId).toBe(created.budget.id);

    expect(nextBudgetFocus(statuses, known, 'missing').focusId).toBe(statuses[0]!.budget.id);
    expect(nextBudgetFocus(statuses, known, statuses[1]!.budget.id).focusId).toBeUndefined();
  });

  it('prepara las filas del ranking y limita por alto', () => {
    const result: TopExpensesResult = {
      hasData: true,
      currency: 'EUR',
      period: 'month',
      totalMinor: 3000,
      count: 2,
      items: [
        {
          id: 'm1',
          concept: 'Cena',
          category: 'Ocio',
          date: '2026-11-20',
          amountMinor: 2000,
          percent: 67,
        },
      ],
    };
    const rows = buildTopExpenseRows(result);
    expect(rows[0]).toMatchObject({ id: 'm1', concept: 'Cena', amountMinor: 2000, percent: 67 });
    expect(rows[0]?.dateLabel).toMatch(/20 nov/);

    expect(visibleTopExpenseCount(10, 5)).toBe(5);
    expect(visibleTopExpenseCount(10, 1)).toBe(3);
    expect(visibleTopExpenseCount(2, 8)).toBe(2);
  });

  it('elige el tono del balance mensual', () => {
    expect(balanceToneClass(1)).toBe('text-status-positive-text');
    expect(balanceToneClass(-1)).toBe('text-status-danger-text');
    expect(balanceToneClass(0)).toBe('text-text-primary');
  });
});
