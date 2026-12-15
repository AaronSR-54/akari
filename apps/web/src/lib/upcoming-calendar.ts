import { frequencyLabel, nextInstallment } from '@akari/domain';
import type { UpcomingEntry } from './upcoming';

export type UpcomingCalendarAmount = { minor: number; currency: string };

export function upcomingEntryAmount(entry: UpcomingEntry): UpcomingCalendarAmount {
  if (entry.kind === 'plan') {
    const next = nextInstallment(entry.plan);
    return { minor: next?.amountMinor ?? 0, currency: entry.plan.currency };
  }
  return { minor: entry.recurrence.amountMinor, currency: entry.recurrence.currency };
}

export function upcomingEntryMeta(entry: UpcomingEntry): string {
  if (entry.kind === 'plan') {
    const next = nextInstallment(entry.plan);
    return next ? `Cuota ${next.number} de ${entry.plan.installments}` : 'Pago a plazos';
  }
  return `${frequencyLabel(entry.recurrence.frequency)}`;
}
