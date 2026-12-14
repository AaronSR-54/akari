import { formatMinor } from '@akari/domain';
import type { CalendarDayBadge } from '@akari/ui';

export type PaymentCalendarStatus = 'paid' | 'pending' | 'overdue';

export type PaymentCalendarEntry = {
  id: string;
  date: string;
  label: string;
  /** Descripción corta para el resumen del día; si falta se usa `label`. */
  concept?: string;
  amountMinor: number;
  currency: string;
  status: PaymentCalendarStatus;
  income?: boolean;
};

/** Importe para la rejilla: conserva la divisa y omite los céntimos nulos. */
function compactAmount(amountMinor: number, currency: string) {
  return formatMinor(amountMinor, currency).replace(/,00(\u00a0?\s?[€$£¥])$/, '$1');
}

/** Solo la cifra, sin símbolo ni código de divisa, para rejillas estrechas. */
function amountOnly(amountMinor: number, currency: string) {
  return compactAmount(amountMinor, currency).replace(/[^\d.,]/g, '');
}

/** Marcadores por día para el calendario: importe y fondo según el estado. */
export function paymentDayBadges(
  entries: PaymentCalendarEntry[],
  { hideCurrency = false }: { hideCurrency?: boolean } = {},
): Record<string, CalendarDayBadge> {
  const formatAmount = hideCurrency ? amountOnly : compactAmount;
  const totals = new Map<
    string,
    {
      currencies: Map<string, number>;
      tone: CalendarDayBadge['tone'];
      items: PaymentCalendarEntry[];
    }
  >();
  for (const entry of entries) {
    let current = totals.get(entry.date);
    if (!current) {
      current = { currencies: new Map(), tone: 'positive', items: [] };
      totals.set(entry.date, current);
    }
    current.tone =
      current.tone === 'danger' || entry.status === 'overdue'
        ? 'danger'
        : current.tone === 'accent' || entry.status === 'pending'
          ? 'accent'
          : 'positive';
    current.currencies.set(
      entry.currency,
      (current.currencies.get(entry.currency) ?? 0) + entry.amountMinor,
    );
    current.items.push(entry);
  }
  const badges: Record<string, CalendarDayBadge> = {};
  for (const [date, total] of totals) {
    badges[date] = {
      label: [...total.currencies.entries()]
        .map(([currency, minor]) => formatAmount(minor, currency))
        .join(' · '),
      ariaLabel: [...total.currencies.entries()]
        .map(([currency, minor]) => formatMinor(minor, currency))
        .join(' · '),
      tone: total.tone,
      details: total.items.map((entry) => ({
        id: entry.id,
        label: entry.concept ?? entry.label,
        value: formatMinor(entry.amountMinor, entry.currency),
      })),
    };
  }
  return badges;
}

/** Fecha seleccionada al abrir: el pago más cercano del mes o el siguiente. */
export function paymentCalendarInitialDate(
  sorted: PaymentCalendarEntry[],
  today: string,
): string {
  const currentMonth = today.slice(0, 7);
  const inCurrentMonth = sorted.filter((entry) => entry.date.startsWith(currentMonth));
  if (inCurrentMonth.length > 0) {
    const todayDay = Number(today.slice(8, 10));
    return inCurrentMonth.reduce((closest, entry) => {
      const distance = Math.abs(Number(entry.date.slice(8, 10)) - todayDay);
      const closestDistance = Math.abs(Number(closest.date.slice(8, 10)) - todayDay);
      return distance < closestDistance ? entry : closest;
    }).date;
  }
  const nextPayment = sorted.find((entry) => entry.status !== 'paid');
  return nextPayment?.date ?? sorted.at(-1)?.date ?? today;
}

/** Lo que queda por pagar desde hoy; lo pasado se consulta en el calendario. */
export function paymentCalendarUpcoming(
  sorted: PaymentCalendarEntry[],
  today: string,
): PaymentCalendarEntry[] {
  return sorted.filter((entry) => entry.status !== 'paid' && entry.date >= today);
}

/** Página segura de la lista de próximos pagos. */
export function paymentCalendarPage(
  entries: PaymentCalendarEntry[],
  page: number,
  pageSize: number,
): {
  pageCount: number;
  safePage: number;
  firstIndex: number;
  entries: PaymentCalendarEntry[];
} {
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const firstIndex = safePage * pageSize;
  return {
    pageCount,
    safePage,
    firstIndex,
    entries: entries.slice(firstIndex, firstIndex + pageSize),
  };
}
