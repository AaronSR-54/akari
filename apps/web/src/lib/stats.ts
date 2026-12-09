import type {
  Account,
  BudgetPeriod,
  CategoryBudget,
  CategoryBudgetStatus,
  StatsPeriod,
  TopExpensesResult,
} from '@akari/domain';
import { formatShortDate } from './format';

export const STATS_PERIOD_OPTIONS: Array<{ value: StatsPeriod; label: string }> = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'year', label: 'Año' },
];

export const STATS_VIEW_TITLES = [
  'Gasto por categoría',
  'Límites de gasto',
  'Mayores gastos',
] as const;

export const STATS_VIEW_COUNT = STATS_VIEW_TITLES.length;

export function statsViewTitle(index: number): string {
  return STATS_VIEW_TITLES[Math.min(Math.max(index, 0), STATS_VIEW_COUNT - 1)] ?? STATS_VIEW_TITLES[0]!;
}

export const STATS_PERIOD_LABEL: Record<StatsPeriod, string> = {
  week: 'Esta semana',
  month: 'Este mes',
  year: 'Este año',
};

export function statsPeriodLabel(period: StatsPeriod): string {
  return STATS_PERIOD_LABEL[period];
}

export const STATS_BUDGET_PERIOD: Record<StatsPeriod, BudgetPeriod> = {
  week: 'weekly',
  month: 'monthly',
  year: 'yearly',
};

export function statsBudgetPeriod(period: StatsPeriod): BudgetPeriod {
  return STATS_BUDGET_PERIOD[period];
}

/** Chips visibles antes de resumir el resto en «+N». */
export const BUDGET_VISIBLE_CHIPS = 5;

/** Divisas presentes en los límites, ordenadas. */
export function budgetCurrencies(budgets: CategoryBudget[]): string[] {
  return [...new Set(budgets.map((budget) => budget.currency))].sort();
}

/** Divisas que puede usar el alta: la principal y las de las cuentas. */
export function budgetAccountCurrencies(accounts: Account[], currency?: string): string[] {
  return [
    ...new Set([...(currency ? [currency] : []), ...accounts.map((account) => account.currency)]),
  ].sort();
}

export function resolveBudgetCurrency({
  currencies,
  selectedCurrency,
  currency,
  accounts,
}: {
  currencies: string[];
  selectedCurrency: string | null;
  currency?: string;
  accounts: Account[];
}): string {
  const preferred =
    selectedCurrency ?? currency ?? accounts[0]?.currency ?? currencies[0] ?? 'EUR';
  return currencies.includes(preferred) ? preferred : (currencies[0] ?? preferred);
}

/** Límites de la divisa activa, de peor a mejor. */
export function sortBudgetStatuses(
  statuses: CategoryBudgetStatus[],
  currency: string,
): CategoryBudgetStatus[] {
  return statuses
    .filter((status) => status.budget.currency === currency)
    .sort(
      (a, b) => b.percent - a.percent || a.budget.category.localeCompare(b.budget.category, 'es'),
    );
}

export function focusedBudgetStatus(
  statuses: CategoryBudgetStatus[],
  focusedId: string | null,
): CategoryBudgetStatus | undefined {
  return (focusedId ? statuses.find((status) => status.budget.id === focusedId) : undefined) ??
    statuses[0];
}

export function visibleBudgetStatuses(
  statuses: CategoryBudgetStatus[],
  focusedId: string | null,
): CategoryBudgetStatus[] {
  if (statuses.length === 0) return [];
  return statuses.filter(
    (status, index) =>
      index < BUDGET_VISIBLE_CHIPS || status.budget.id === focusedId,
  );
}

/**
 * Siguiente foco del panel: la categoría recién creada, la peor restante al
 * borrar la enfocada, o `undefined` cuando no hay que cambiar nada.
 */
export function nextBudgetFocus(
  statuses: CategoryBudgetStatus[],
  knownIds: ReadonlySet<string>,
  focusedId: string | null,
): { focusId: string | null | undefined; knownIds: Set<string> } {
  const ids = new Set(statuses.map((status) => status.budget.id));
  if (statuses.length === 0) return { focusId: null, knownIds: ids };

  const added = statuses.find((status) => !knownIds.has(status.budget.id));
  const valid = focusedId !== null && ids.has(focusedId);
  if (added) return { focusId: added.budget.id, knownIds: ids };
  if (!valid) return { focusId: statuses[0]!.budget.id, knownIds: ids };
  return { focusId: undefined, knownIds: ids };
}

export type TopExpenseRow = {
  id: string;
  concept: string;
  category: string;
  dateLabel: string;
  amountMinor: number;
  percent: number;
};

export function buildTopExpenseRows(result: TopExpensesResult): TopExpenseRow[] {
  return result.items.map((item) => ({
    id: item.id,
    concept: item.concept,
    category: item.category,
    dateLabel: formatShortDate(item.date),
    amountMinor: item.amountMinor,
    percent: item.percent,
  }));
}

/** Filas que caben en el alto disponible, con un mínimo legible. */
export function visibleTopExpenseCount(total: number, fitted: number, minimum = 3): number {
  return Math.min(total, Math.max(minimum, fitted));
}

export function balanceToneClass(netMinor: number): string {
  if (netMinor > 0) return 'text-status-positive-text';
  if (netMinor < 0) return 'text-status-danger-text';
  return 'text-text-primary';
}

export const ADD_LIMIT_CLASS =
  'text-ui-11-strong text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring';

export const BALANCE_WIDGET_SLIDES = ['movements', 'balance'] as const;
export const BALANCE_MOVEMENT_LIMIT = 3;
