'use client';

import { useMemo } from 'react';
import {
  categoryBudgetStatus,
  categoryTotals,
  defaultCategories,
  periodRange,
  topExpenses,
  type CategoryBudgetStatus,
  type PeriodRange,
  type StatsPeriod,
} from '@akari/domain';
import { appTodayKey } from '../../lib/clock';
import { parseDateOnly } from '../../lib/format';
import { useData } from '../../components/providers';
import { useLiveQuery } from './live-query';

export function useCategoryBudgets(period: StatsPeriod = 'month') {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const today = parseDateOnly(key);
    const [budgets, movements, accounts] = await Promise.all([
      repositories.categoryBudgets.list(),
      repositories.movements.list(),
      repositories.accounts.list(),
    ]);
    const statuses: CategoryBudgetStatus[] = budgets.map((budget) =>
      categoryBudgetStatus(budget, movements, today, period),
    );
    return { budgets, statuses, accounts };
  }, [repositories, ready, key, period]);
}

export function useCategoryTotals(currency: string, period: StatsPeriod = 'month') {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const movements = await repositories.movements.list();
    return categoryTotals(movements, currency, periodRange(period, parseDateOnly(key)));
  }, [repositories, ready, key, currency, period]);
}

export function useTopExpenses(currency: string, period: StatsPeriod = 'month') {
  const { repositories, ready } = useData();
  const key = appTodayKey();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const movements = await repositories.movements.list();
    const range: PeriodRange = periodRange(period, parseDateOnly(key));
    return topExpenses(movements, currency, range);
  }, [repositories, ready, key, currency, period]);
}

export function useCategoryColors(): Record<string, string> {
  const categories = useCategories();
  return useMemo(
    () => Object.fromEntries((categories ?? []).map((category) => [category.name, category.color])),
    [categories],
  );
}

export function useCategories() {
  const { repositories, ready } = useData();
  return useLiveQuery(async () => {
    if (!ready) return undefined;
    const categories = await repositories.categories.list();
    return categories.length > 0 ? categories : defaultCategories;
  }, [repositories, ready]);
}
