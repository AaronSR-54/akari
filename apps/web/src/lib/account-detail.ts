import { endOfMonth, format, subMonths } from 'date-fns';
import {
  accountBalanceAdjustments,
  calculateAccountBalance,
  currentMonthMovements,
  formatMinor,
  monthOverMonthExpenses,
  type Account,
  type Movement,
} from '@akari/domain';
import { formatFullDayLabel, formatWeekdayFullDate } from './format';

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function buildAccountMonthView({
  account,
  movements,
  now,
  today,
}: {
  account: Account;
  movements: Movement[];
  now: Date;
  today: string;
}) {
  const balance = calculateAccountBalance(account, movements, today);
  const previousMonthEnd = format(endOfMonth(subMonths(now, 1)), 'yyyy-MM-dd');
  const openingBalanceMinor = calculateAccountBalance(
    account,
    movements,
    previousMonthEnd,
  ).minor;
  const monthData = currentMonthMovements(
    movements,
    account.currency,
    now,
    openingBalanceMinor,
    accountBalanceAdjustments([account], movements),
  );
  const monthDays = monthData.days.map((day) => ({
    id: day.date,
    label: formatFullDayLabel(day.date),
    balanceMinor: day.balanceMinor,
    total: formatMinor(day.balanceMinor, account.currency),
    items: day.movements.map((movement) => ({
      id: movement.id,
      label: movement.concept,
      value: formatMinor(
        movement.type === 'income' ? movement.amountMinor : -movement.amountMinor,
        account.currency,
        { signed: true },
      ),
    })),
    ariaLabel: `${formatWeekdayFullDate(day.date)}: saldo ${formatMinor(day.balanceMinor, account.currency)} con ${plural(day.count, 'movimiento', 'movimientos')}`,
  }));
  const openingTotal = formatMinor(openingBalanceMinor, account.currency);
  const balanceTone =
    monthData.netMinor > 0
      ? 'text-status-positive-text'
      : monthData.netMinor < 0
        ? 'text-status-danger-text'
        : 'text-text-primary';
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const monthMovements = movements.filter((movement) => movement.date.startsWith(monthKey));
  const comparison = monthOverMonthExpenses(movements, now, account.currency);
  const comparisonLabel =
    comparison.changePct === null
      ? 'sin comparación'
      : `${comparison.changePct >= 0 ? '+' : ''}${comparison.changePct} % frente al anterior`;

  return {
    balance,
    openingBalanceMinor,
    monthData,
    monthDays,
    openingTotal,
    balanceTone,
    monthKey,
    monthMovements,
    comparison,
    comparisonLabel,
  };
}
