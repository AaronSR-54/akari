import { format, formatDistance } from 'date-fns';
import { es } from 'date-fns/locale';
import { appNow, appTodayKey } from './clock';

/** Fechas de negocio (`yyyy-MM-dd`) a medianoche local segura para formatear. */
export function parseDateOnly(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

export function formatShortDate(value: string): string {
  return format(parseDateOnly(value), 'd MMM', { locale: es });
}

/** Fecha compacta con año para bloques de identidad: «7 dic 2026». */
export function formatCompactDate(value: string): string {
  return format(parseDateOnly(value), 'd MMM yyyy', { locale: es });
}

export function formatLongDate(value: string): string {
  return format(parseDateOnly(value), "d 'de' MMMM 'de' yyyy", { locale: es });
}

export function formatDayMonth(value: string): string {
  return format(parseDateOnly(value), "d 'de' MMMM", { locale: es });
}

/** Inicial de día de una fecha de negocio en español (L, M, X, J, V, S, D). */
export function formatWeekdayLabel(value: string): string {
  return format(parseDateOnly(value), 'EEEEE', { locale: es });
}

/** «jue 26 nov» para cabeceras de detalle diario. */
export function formatWeekdayDate(value: string): string {
  return format(parseDateOnly(value), 'EEE d MMM', { locale: es });
}

/** «jueves 26 de noviembre de 2026» para descripciones accesibles. */
export function formatWeekdayFullDate(value: string): string {
  return format(parseDateOnly(value), "EEEE d 'de' MMMM 'de' yyyy", { locale: es });
}

/** «Jueves, 26 de noviembre de 2026» para cabeceras compactas. */
export function formatFullDayLabel(value: string): string {
  const label = format(parseDateOnly(value), "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Rango corto para el tooltip del gráfico: «23–29 nov». */
export function formatWeekRangeCompact(first: string, last: string): string {
  const start = parseDateOnly(first);
  const end = parseDateOnly(last);
  const sameMonth = start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  return sameMonth
    ? `${format(start, 'd')}–${format(end, 'd MMM', { locale: es })}`
    : `${format(start, 'd MMM', { locale: es })}–${format(end, 'd MMM', { locale: es })}`;
}

/** Rango visible de la semana, con «hoy» cuando el último día es hoy en el mock. */
export function formatWeekRange(first: string, last: string): string {
  const start = format(parseDateOnly(first), 'EEE d', { locale: es });
  const end = last === appTodayKey() ? 'hoy' : format(parseDateOnly(last), 'EEE d', { locale: es });
  return `${start} – ${end}`;
}

export function formatWeekdayLabels(count = 7): string[] {
  return Array.from({ length: count }, (_, index) => {
    const date = appNow();
    date.setDate(date.getDate() - (count - 1 - index));
    return format(date, 'EEEEE', { locale: es });
  });
}

export function formatFullDate(date = appNow()): string {
  return format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
}

export function formatMonthYear(date = appNow()): string {
  return format(date, "LLLL 'de' yyyy", { locale: es });
}

/** «Noviembre de 2026» a partir de una clave de mes `YYYY-MM`. */
export function formatMonthKey(month: string): string {
  const label = format(parseDateOnly(`${month}-01`), "LLLL 'de' yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatMonthShort(date = appNow()): string {
  return format(date, 'LLLL', { locale: es });
}

export function formatUpdated(iso: string): string {
  return `Actualizada ${formatDistance(new Date(iso), appNow(), { addSuffix: true, locale: es })}`;
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** Tamaño legible para el panel de almacenamiento. */
export function formatBytes(value: number | null): string {
  if (value === null) return '—';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

/** Porcentaje de cuota usada, con un mínimo visible para la barra. */
export function storageUsagePercent(usage: number | null, quota: number | null): number {
  if (!usage || !quota) return 0;
  return Math.min(100, Math.round((usage / quota) * 100));
}
