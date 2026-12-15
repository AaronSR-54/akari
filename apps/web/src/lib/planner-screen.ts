import {
  formatMinor,
  plannerTotals,
  type PlannerCashSeries,
  type PlannerEntry,
  type PlannerMonth,
} from '@akari/domain';
import type { CalendarDayBadge } from '@akari/ui';
import { formatMonthKey, formatShortDate } from './format';

export type PlannerDayGroup = {
  date: string;
  entries: PlannerEntry[];
  totals: ReturnType<typeof plannerTotals>;
};

export type PlannerRowPresentation = {
  detailHref: string | null;
  movementHref: string | null;
  planned: boolean;
  paid: boolean;
  overdue: boolean;
  actionLabel: string;
  dateLabel: string;
  statusText: string;
  hasLink: boolean;
  canToggle: boolean;
  checkboxLabel: string;
  checkboxTitle: string | undefined;
};

export function plannerStatusLabel(entry: PlannerEntry): string {
  if (entry.status === 'paid') return entry.type === 'income' ? 'Cobrado' : 'Pagado';
  if (entry.status === 'overdue') return entry.type === 'income' ? 'Sin cobrar' : 'Vencido';
  return 'Pendiente';
}

/** Importe corto para la etiqueta del calendario: sin divisa ni decimales. */
export function compactPlannerAmount(minor: number): string {
  const formatted = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(
    Math.abs(minor) / 100,
  );
  if (minor < 0) return `−${formatted}`;
  if (minor > 0) return `+${formatted}`;
  return formatted;
}

export function plannerMonthTitle(month: string): string {
  const label = formatMonthKey(month);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function plannerShortMonth(month: string): string {
  const name = formatMonthKey(month).split(' de ')[0] ?? month;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Cabecera de un día del plan: «Hoy · 9 dic» o «10 dic». */
export function plannerDaySectionLabel(date: string, today: string): string {
  const label = formatShortDate(date);
  return date === today ? `Hoy · ${label}` : label;
}

export function groupPlannerEntriesByDay(entries: PlannerEntry[]): PlannerDayGroup[] {
  const groups = new Map<string, PlannerEntry[]>();
  for (const entry of entries) {
    const current = groups.get(entry.date);
    if (current) current.push(entry);
    else groups.set(entry.date, [entry]);
  }
  return [...groups.entries()].map(([date, dayEntries]) => ({
    date,
    entries: dayEntries,
    totals: plannerTotals(dayEntries),
  }));
}

export function plannerProgress(entries: PlannerEntry[]) {
  const paidCount = entries.filter((entry) => entry.status === 'paid').length;
  const pendingCount = entries.length - paidCount;
  const percent = entries.length === 0 ? 0 : Math.round((paidCount / entries.length) * 100);
  return { paidCount, pendingCount, percent };
}

export function resolvePlannerActiveDay({
  month,
  currentMonth,
  today,
  selectedDay,
}: {
  month: string;
  currentMonth: string;
  today: string;
  selectedDay: string | null;
}): string {
  const defaultDay = month === currentMonth ? today : `${month}-01`;
  return selectedDay && selectedDay.startsWith(month) ? selectedDay : defaultDay;
}

export function resolvePlannerCurrency({
  planner,
  calendarCurrency,
  primaryCurrency,
}: {
  planner: PlannerMonth;
  calendarCurrency: string | null;
  primaryCurrency: string | undefined;
}): string {
  const cashCurrencies = planner.cash.map((cash) => cash.currency);
  const fallback =
    cashCurrencies[0] ?? planner.totals[0]?.currency ?? primaryCurrency ?? 'EUR';
  return calendarCurrency && cashCurrencies.includes(calendarCurrency)
    ? calendarCurrency
    : fallback;
}

export function findPlannerSeries(
  series: PlannerCashSeries[],
  currency: string,
): PlannerCashSeries | undefined {
  return series.find((value) => value.currency === currency);
}

export function buildPlannerCalendarBadges({
  entries,
  series,
  month,
  currentMonth,
  today,
  currency,
}: {
  entries: PlannerEntry[];
  series: PlannerCashSeries | undefined;
  month: string;
  currentMonth: string;
  today: string;
  currency: string;
}): Record<string, CalendarDayBadge> {
  const badges: Record<string, CalendarDayBadge> = {};
  const pendingByDate = new Map<string, PlannerEntry[]>();

  for (const entry of entries) {
    if (entry.status === 'paid' || entry.currency !== currency) continue;
    const date = month === currentMonth && entry.date < today ? today : entry.date;
    pendingByDate.set(date, [...(pendingByDate.get(date) ?? []), entry]);
  }

  for (const [date, dayEntries] of pendingByDate) {
    const day = series?.days.find((value) => value.date === date);
    const incomes = dayEntries
      .filter((entry) => entry.type === 'income')
      .reduce((sum, entry) => sum + entry.amountMinor, 0);
    const expenses = dayEntries
      .filter((entry) => entry.type !== 'income')
      .reduce((sum, entry) => sum + entry.amountMinor, 0);
    const tone = day?.negative ? 'danger' : incomes > 0 ? 'positive' : 'accent';
    const label = day?.negative
      ? compactPlannerAmount(day.balanceMinor)
      : compactPlannerAmount(incomes - expenses);
    const details = dayEntries.map((entry) => ({
      id: entry.key,
      label: entry.concept,
      value: formatMinor(entry.amountMinor, entry.currency),
    }));
    if (day) {
      details.push({
        id: `${date}-balance`,
        label: 'Saldo',
        value: formatMinor(day.balanceMinor, currency),
      });
    }
    badges[date] = { label, tone, details };
  }

  for (const day of series?.days ?? []) {
    if (!day.negative || badges[day.date]) continue;
    badges[day.date] = {
      label: compactPlannerAmount(day.balanceMinor),
      tone: 'danger',
      details: [
        {
          id: `${day.date}-balance`,
          label: 'Saldo',
          value: formatMinor(day.balanceMinor, currency),
        },
      ],
    };
  }

  return badges;
}

export function selectPlannerDayEntries({
  entries,
  currency,
  activeDay,
  month,
  currentMonth,
  today,
}: {
  entries: PlannerEntry[];
  currency: string;
  activeDay: string;
  month: string;
  currentMonth: string;
  today: string;
}): PlannerEntry[] {
  return entries.filter((entry) => {
    if (entry.currency !== currency) return false;
    const date =
      entry.status !== 'paid' && month === currentMonth && entry.date < today
        ? today
        : entry.date;
    return date === activeDay;
  });
}

export function plannerRowPresentation(
  entry: PlannerEntry,
  today: string,
): PlannerRowPresentation {
  const detailHref =
    entry.kind === 'recurrence'
      ? `/recurrentes/${entry.entityId}`
      : entry.kind === 'installment'
        ? `/cuotas/${entry.entityId}`
        : null;
  const movementHref = entry.movementId ? `/movimientos/${entry.movementId}` : null;
  const planned = entry.kind === 'planned';
  const paid = entry.status === 'paid';
  const overdue = entry.status === 'overdue';
  const actionLabel = entry.type === 'income' ? 'Marcar cobrado' : 'Marcar pagado';
  const dateLabel = entry.date === today ? 'Hoy' : formatShortDate(entry.date);
  const statusText = plannerStatusLabel(entry);
  const hasLink = Boolean(movementHref) || (!planned && Boolean(detailHref));
  const canToggle = entry.actionable || (planned && paid);
  const checkboxLabel =
    planned && paid
      ? `Desmarcar partida: ${entry.concept}`
      : entry.actionable
        ? `${actionLabel}: ${entry.concept}`
        : paid
          ? `${statusText}: ${entry.concept}`
          : `Pendiente: ${entry.concept}`;
  const checkboxTitle =
    planned && paid
      ? 'Desmarcar y volver a pendiente'
      : paid
        ? 'Registrado en movimientos'
        : entry.actionable
          ? undefined
          : 'Marca antes la ocurrencia anterior';

  return {
    detailHref,
    movementHref,
    planned,
    paid,
    overdue,
    actionLabel,
    dateLabel,
    statusText,
    hasLink,
    canToggle,
    checkboxLabel,
    checkboxTitle,
  };
}
