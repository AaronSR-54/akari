import {
  addFrequency,
  formatMinor,
  installmentAmounts,
  installmentDueDate,
  installmentProgress,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';
import type { PaymentCalendarEntry } from './payment-calendar';

export type ProgressMode = 'fraction' | 'remaining' | 'amount';

/** Ciclo de detalle del progreso: fracción, cuotas restantes e importe. */
export function nextProgressMode(mode: ProgressMode): ProgressMode {
  if (mode === 'fraction') return 'remaining';
  if (mode === 'remaining') return 'amount';
  return 'fraction';
}

/** Texto del progreso de un plan para el modo activo. */
export function planProgressLabel(plan: InstallmentPlan, mode: ProgressMode): string {
  const progress = installmentProgress(plan);
  if (mode === 'remaining') {
    const remaining = progress.total - progress.paid;
    return remaining === 1 ? 'Queda 1 cuota' : `Quedan ${remaining} cuotas`;
  }
  if (mode === 'amount') {
    return `${formatMinor(progress.paidAmountMinor, plan.currency)} de ${formatMinor(plan.totalMinor, plan.currency)}`;
  }
  return `${progress.paid} de ${progress.total}`;
}

export type UpcomingEntry =
  | {
      kind: 'plan';
      key: string;
      concept: string;
      date: string;
      overdue: boolean;
      plan: InstallmentPlan;
    }
  | {
      kind: 'recurrence';
      key: string;
      concept: string;
      date: string;
      overdue: boolean;
      recurrence: Recurrence;
    };

export type UpcomingList = {
  entries: UpcomingEntry[];
  /** Planes y recurrencias que cuentan como activos en la cabecera. */
  totalActive: number;
  hasRecurrences: boolean;
};

/**
 * Lista de próximos pagos: planes sin terminar y recurrencias de gasto
 * activas, ordenados por atraso, fecha, concepto y clave.
 */
export function buildUpcomingEntries(
  plans: InstallmentPlan[],
  recurrences: Recurrence[],
  today: string,
): UpcomingList {
  const activePlans = plans.filter((plan) => !plan.finishedAt && nextInstallment(plan));
  const activeRecurrences = recurrences.filter(
    (recurrence) => recurrence.type === 'expense' && !recurrence.paused,
  );

  const entries: UpcomingEntry[] = [
    ...activePlans.map((plan) => {
      const next = nextInstallment(plan)!;
      return {
        kind: 'plan' as const,
        key: `plan-${plan.id}`,
        concept: plan.concept,
        date: next.dueDate,
        overdue: next.dueDate < today,
        plan,
      };
    }),
    ...activeRecurrences.map((recurrence) => ({
      kind: 'recurrence' as const,
      key: `recurrence-${recurrence.id}`,
      concept: recurrence.concept,
      date: recurrence.nextDate,
      overdue: recurrence.nextDate < today,
      recurrence,
    })),
  ].sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      a.date.localeCompare(b.date) ||
      a.concept.localeCompare(b.concept, 'es') ||
      a.key.localeCompare(b.key),
  );

  return {
    entries,
    totalActive: activePlans.length + activeRecurrences.length,
    hasRecurrences: activeRecurrences.length > 0,
  };
}

/** Etiqueta de la cabecera: «1 plan activo» o «3 de 8 pagos activos». */
export function upcomingCountLabel(
  totalActive: number,
  listed: number,
  hasRecurrences: boolean,
  limited = listed < totalActive,
): string {
  const noun = hasRecurrences ? 'pago' : 'plan';
  const plural = hasRecurrences ? 'pagos' : 'planes';
  if (limited) return `${listed} de ${totalActive} ${plural} activos`;
  return totalActive === 1 ? `1 ${noun} activo` : `${totalActive} ${plural} activos`;
}

/** Tope de ocurrencias que se recorren al proyectar un mes del calendario. */
const MONTH_OCCURRENCE_GUARD = 400;

/**
 * Pagos de un mes concreto para el calendario del resumen: las cuotas
 * pendientes de los planes y las ocurrencias de las recurrencias de gasto que
 * caen en el mes visible. Solo incluye lo próximo (nunca pagos ya hechos).
 */
export function buildUpcomingMonthEntries(
  plans: InstallmentPlan[],
  recurrences: Recurrence[],
  month: string,
  today: string,
): PaymentCalendarEntry[] {
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-31`;
  const entries: PaymentCalendarEntry[] = [];

  for (const recurrence of recurrences) {
    if (recurrence.type !== 'expense' || recurrence.paused) continue;
    let cursor = recurrence.nextDate;
    let guard = 0;
    while (cursor < monthStart && guard < MONTH_OCCURRENCE_GUARD) {
      cursor = addFrequency(cursor, recurrence.frequency);
      guard += 1;
    }
    while (cursor <= monthEnd && guard < MONTH_OCCURRENCE_GUARD) {
      if (recurrence.endDate && cursor > recurrence.endDate) break;
      entries.push({
        id: `recurrence-${recurrence.id}-${cursor}`,
        date: cursor,
        label: recurrence.concept,
        concept: recurrence.concept,
        amountMinor: recurrence.amountMinor,
        currency: recurrence.currency,
        status: cursor < today ? 'overdue' : 'pending',
      });
      cursor = addFrequency(cursor, recurrence.frequency);
      guard += 1;
    }
  }

  for (const plan of plans) {
    if (plan.finishedAt) continue;
    installmentAmounts(plan).forEach((amount, index) => {
      if (index < plan.paidInstallments) return;
      const date = installmentDueDate(plan, index);
      if (!date.startsWith(month)) return;
      entries.push({
        id: `plan-${plan.id}-${index + 1}`,
        date,
        label: `Cuota ${index + 1}`,
        concept: plan.concept,
        amountMinor: amount,
        currency: plan.currency,
        status: date < today ? 'overdue' : 'pending',
      });
    });
  }

  return entries.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.concept ?? a.label).localeCompare(b.concept ?? b.label, 'es'),
  );
}
