import { formatMinor, type Movement } from '@akari/domain';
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
