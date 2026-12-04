'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { budgetSummary, type CategoryBudget, type StatsPeriod } from '@akari/domain';
import {
  budgetAccountCurrencies,
  budgetCurrencies,
  focusedBudgetStatus,
  nextBudgetFocus,
  resolveBudgetCurrency,
  sortBudgetStatuses,
  statsBudgetPeriod,
  statsPeriodLabel,
  visibleBudgetStatuses,
} from '../../lib/stats';
import { useCategoryBudgets } from '../data/categories';
import { useCategoryColors } from '../data/categories';

/** Estado y derivados del panel de límites de gasto. */
export function useCategoryBudgetsPanel(period: StatsPeriod, currency?: string) {
  const data = useCategoryBudgets(period);
  const categoryColors = useCategoryColors();
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryBudget | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const knownIds = useRef<Set<string>>(new Set());

  const currencies = useMemo(() => budgetCurrencies(data?.budgets ?? []), [data]);
  const accountCurrencies = useMemo(
    () => budgetAccountCurrencies(data?.accounts ?? [], currency),
    [data, currency],
  );
  const activeCurrency = resolveBudgetCurrency({
    currencies,
    selectedCurrency,
    currency,
    accounts: data?.accounts ?? [],
  });
  const statuses = useMemo(
    () => sortBudgetStatuses(data?.statuses ?? [], activeCurrency),
    [data, activeCurrency],
  );

  // Mantiene el foco en la peor categoría al abrir, en la recién creada al
  // añadir un límite y en la peor restante al borrar la enfocada.
  useEffect(() => {
    const next = nextBudgetFocus(statuses, knownIds.current, focusedId);
    knownIds.current = next.knownIds;
    if (next.focusId !== undefined) setFocusedId(next.focusId);
  }, [statuses, focusedId]);

  const summary = budgetSummary(statuses);
  const focusedStatus = focusedBudgetStatus(statuses, focusedId);
  const visibleStatuses = visibleBudgetStatuses(statuses, focusedStatus?.budget.id ?? null);
  const hiddenCount = statuses.length - visibleStatuses.length;

  const openCreate = useCallback(() => {
    setEditing(null);
    setDialogOpen(true);
  }, []);

  const openEdit = useCallback((budget: CategoryBudget) => {
    setEditing(budget);
    setDialogOpen(true);
  }, []);

  return {
    loading: !data,
    data,
    categoryColors,
    currencies,
    accountCurrencies,
    activeCurrency,
    statuses,
    summary,
    periodLabel: statsPeriodLabel(period),
    defaultPeriod: statsBudgetPeriod(period),
    focusedStatus,
    visibleStatuses,
    hiddenCount,
    selectedCurrency,
    setSelectedCurrency,
    focusedId,
    setFocusedId,
    allOpen,
    setAllOpen,
    editing,
    dialogOpen,
    setDialogOpen,
    openCreate,
    openEdit,
  };
}
