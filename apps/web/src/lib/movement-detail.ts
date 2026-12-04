import {
  calculateAccountBalanceAfterMovement,
  calculateAccountBalanceBeforeMovement,
  formatMinor,
  type Account,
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
  const monthMovements = sameAccount.filter(
    (item) => item.type === 'expense' && item.date.slice(0, 7) === monthKey,
  );
  const monthCategoryMinor = monthMovements
    .filter((item) => item.category === movement.category)
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const monthExpenseMinor = monthMovements.reduce((sum, item) => sum + item.amountMinor, 0);
  const monthPercent =
    monthExpenseMinor > 0 ? Math.round((monthCategoryMinor / monthExpenseMinor) * 100) : null;

  return {
    balanceAfter,
    balanceBefore,
    sameAccount,
    dayMovements,
    dayNetMinor,
    monthKey,
    monthMovements,
    monthCategoryMinor,
    monthExpenseMinor,
    monthPercent,
    isCurrentMonth: today.slice(0, 7) === monthKey,
  };
}
