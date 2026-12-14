import { format, parseISO, subMonths } from 'date-fns';
import {
  calculateAccountBalanceAfterMovement,
  calculateAccountBalanceBeforeMovement,
  formatMinor,
  installmentAmounts,
  installmentDueDate,
  type Account,
  type InstallmentPlan,
  type Movement,
} from '@akari/domain';
import type { CalendarDayBadge } from '@akari/ui';

/** Importe compacto para la rejilla: conserva la divisa y omite los céntimos nulos. */
export function compactAmount(amountMinor: number, currency: string): string {
  return formatMinor(amountMinor, currency).replace(/,00(\u00a0?\s?[€$£¥])$/, '$1');
}

/** Marcadores del calendario con el neto del día y el detalle de sus movimientos. */
export function movementDayBadges(
  accountId: string,
  movements: Movement[],
): Record<string, CalendarDayBadge> {
  const grouped = new Map<string, Movement[]>();
  for (const item of movements) {
    if (item.accountId !== accountId) continue;
    grouped.set(item.date, [...(grouped.get(item.date) ?? []), item]);
  }

  const badges: Record<string, CalendarDayBadge> = {};
  for (const [date, items] of grouped) {
    const totals = new Map<string, number>();
    for (const item of items) {
      const signed = item.type === 'income' ? item.amountMinor : -item.amountMinor;
      totals.set(item.currency, (totals.get(item.currency) ?? 0) + signed);
    }
    const label = [...totals.entries()]
      .map(([currency, minor]) => compactAmount(minor, currency))
      .join(' · ');
    const net = [...totals.values()].reduce((sum, minor) => sum + minor, 0);
    badges[date] = {
      label,
      tone: net >= 0 ? 'positive' : 'accent',
      details: items.map((item) => ({
        id: item.id,
        label: item.concept,
        value: formatMinor(
          item.type === 'income' ? item.amountMinor : -item.amountMinor,
          item.currency,
        ),
      })),
    };
  }
  return badges;
}

/** Entrada del historial de un movimiento enlazado a una recurrencia o a un plan. */
export type MovementHistoryEntry = {
  id: string;
  date: string;
  concept: string;
  amountMinor: number;
  currency: string;
  type: Movement['type'];
  current: boolean;
};

/** Últimos pagos de la recurrencia o cuotas pagadas del plan al que pertenece el movimiento. */
export function buildMovementHistory({
  movement,
  movements,
  plan,
}: {
  movement: Movement;
  movements: Movement[];
  plan?: InstallmentPlan | null;
}): MovementHistoryEntry[] {
  if (movement.recurrenceId) {
    return movements
      .filter((item) => item.recurrenceId === movement.recurrenceId)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({
        id: item.id,
        date: item.date,
        concept: item.concept,
        amountMinor: item.amountMinor,
        currency: item.currency,
        type: item.type,
        current: item.id === movement.id,
      }));
  }

  if (plan && movement.installmentPlanId === plan.id) {
    return installmentAmounts(plan)
      .flatMap((amount, index) => {
        if (index >= plan.paidInstallments) return [];
        const date = installmentDueDate(plan, index);
        return [
          {
            id: `${plan.id}-installment-${index + 1}`,
            date,
            concept: `${plan.concept} · Cuota ${index + 1}`,
            amountMinor: amount,
            currency: plan.currency,
            type: 'expense' as const,
            current: date === movement.date && amount === movement.amountMinor,
          },
        ];
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  return [];
}

/** Categoría del mes: importe, número de movimientos y peso sobre el total. */
export type MonthCategorySlice = {
  category: string;
  amountMinor: number;
  count: number;
  percent: number;
};

/** Reparto por categoría de los movimientos de un mes, con el resto agrupado. */
export function buildMonthCategorySlices({
  movements,
  totalMinor,
  limit = 4,
}: {
  movements: Movement[];
  totalMinor: number;
  limit?: number;
}): MonthCategorySlice[] {
  const grouped = new Map<string, { amountMinor: number; count: number }>();
  for (const item of movements) {
    const entry = grouped.get(item.category) ?? { amountMinor: 0, count: 0 };
    entry.amountMinor += item.amountMinor;
    entry.count += 1;
    grouped.set(item.category, entry);
  }

  const sorted = [...grouped.entries()]
    .map(([category, entry]) => ({ category, ...entry }))
    .sort((a, b) => b.amountMinor - a.amountMinor || a.category.localeCompare(b.category, 'es'));

  const percentOf = (amountMinor: number) =>
    totalMinor > 0 ? Math.round((amountMinor / totalMinor) * 100) : 0;
  const slices: MonthCategorySlice[] = sorted.slice(0, limit).map((entry) => ({
    ...entry,
    percent: percentOf(entry.amountMinor),
  }));

  const rest = sorted.slice(limit);
  if (rest.length > 0) {
    const amountMinor = rest.reduce((sum, entry) => sum + entry.amountMinor, 0);
    slices.push({
      category: 'Otras categorías',
      amountMinor,
      count: rest.reduce((sum, entry) => sum + entry.count, 0),
      percent: percentOf(amountMinor),
    });
  }

  return slices;
}

/** Saldos, actividad del día y peso del mes que rodean a un movimiento. */
export function buildMovementDetailStats({
  account,
  movements,
  movement,
  today,
}: {
  account: Account | null | undefined;
  movements: Movement[] | undefined;
  movement: Movement;
  today: string;
}) {
  const balanceAfter =
    account && movements
      ? calculateAccountBalanceAfterMovement(account, movements, movement)
      : null;
  const balanceBefore =
    account && movements
      ? calculateAccountBalanceBeforeMovement(account, movements, movement)
      : null;
  const sameAccount =
    account && movements
      ? movements.filter(
          (item) => item.accountId === account.id && item.currency === movement.currency,
        )
      : [];
  const dayMovements = sameAccount
    .filter((item) => item.date === movement.date)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const dayNetMinor = dayMovements.reduce(
    (sum, item) => sum + (item.type === 'income' ? item.amountMinor : -item.amountMinor),
    0,
  );
  const monthKey = movement.date.slice(0, 7);
  const previousMonthKey = format(subMonths(parseISO(`${monthKey}-01`), 1), 'yyyy-MM');
  const monthMovements = sameAccount.filter(
    (item) => item.type === 'expense' && item.date.slice(0, 7) === monthKey,
  );
  const monthCategoryMovements = monthMovements.filter(
    (item) => item.category === movement.category,
  );
  const monthCategoryMinor = monthCategoryMovements.reduce(
    (sum, item) => sum + item.amountMinor,
    0,
  );
  const monthExpenseMinor = monthMovements.reduce((sum, item) => sum + item.amountMinor, 0);
  const previousCategoryMinor = sameAccount
    .filter(
      (item) =>
        item.type === 'expense' &&
        item.category === movement.category &&
        item.date.slice(0, 7) === previousMonthKey,
    )
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const monthPercent =
    monthExpenseMinor > 0 ? Math.round((monthCategoryMinor / monthExpenseMinor) * 100) : null;
  const monthIncomeMovements = sameAccount.filter(
    (item) => item.type === 'income' && item.date.slice(0, 7) === monthKey,
  );
  const monthIncomeMinor = monthIncomeMovements.reduce(
    (sum, item) => sum + item.amountMinor,
    0,
  );
  const previousIncomeMinor = sameAccount
    .filter((item) => item.type === 'income' && item.date.slice(0, 7) === previousMonthKey)
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const monthIncomeCount = monthIncomeMovements.length;
  const monthCategoryCount = monthCategoryMovements.length;
  const monthExpenseCount = monthMovements.length;
  const monthIncomePercent =
    movement.type === 'income' && monthIncomeMinor > 0
      ? Math.round((movement.amountMinor / monthIncomeMinor) * 100)
      : null;

  return {
    balanceAfter,
    balanceBefore,
    sameAccount,
    dayMovements,
    dayNetMinor,
    monthKey,
    previousMonthKey,
    monthMovements,
    monthCategoryMinor,
    monthCategoryCount,
    monthExpenseMinor,
    monthExpenseCount,
    previousCategoryMinor,
    monthPercent,
    monthIncomeMinor,
    monthIncomeCount,
    previousIncomeMinor,
    monthIncomePercent,
    categorySlices: buildMonthCategorySlices({
      movements: movement.type === 'income' ? monthIncomeMovements : monthMovements,
      totalMinor: movement.type === 'income' ? monthIncomeMinor : monthExpenseMinor,
    }),
    isCurrentMonth: today.slice(0, 7) === monthKey,
  };
}
