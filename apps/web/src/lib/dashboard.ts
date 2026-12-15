import { formatMinor, type Overview } from '@akari/domain';
import { formatFullDayLabel, formatWeekdayFullDate } from './format';

export function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function buildDashboardMonthView({
  overview,
  currency,
}: {
  overview: Overview;
  currency: string;
}) {
  const month = overview.month;
  const projected = overview.projections.find((entry) => entry.currency === currency);
  const monthDays = month.days.map((day) => ({
    id: day.date,
    label: formatFullDayLabel(day.date),
    balanceMinor: day.balanceMinor,
    total: formatMinor(day.balanceMinor, currency),
    items: day.movements.map((movement) => ({
      id: movement.id,
      label: movement.concept,
      value: formatMinor(
        movement.type === 'income' ? movement.amountMinor : -movement.amountMinor,
        currency,
        { signed: true },
      ),
    })),
    ariaLabel: `${formatWeekdayFullDate(day.date)}: saldo ${formatMinor(day.balanceMinor, currency)} con ${plural(day.count, 'movimiento', 'movimientos')}`,
  }));
  const estimatedTotalMinor = projected?.minor;
  const currentTotalMinor = overview.totalBalances.find(
    (entry) => entry.currency === currency,
  )?.minor;
  const openingTotal = formatMinor(month.openingBalanceMinor, currency);
  const openingLabel = formatFullDayLabel(month.openingDate);
  const openingAriaLabel = `${formatWeekdayFullDate(month.openingDate)}: saldo de cierre ${openingTotal}`;

  return {
    monthDays,
    estimatedTotalMinor,
    currentTotalMinor,
    openingTotal,
    openingLabel,
    openingAriaLabel,
  };
}
