import {
  formatMinor,
  installmentProgress,
  nextInstallment,
  type InstallmentPlan,
  type Recurrence,
} from '@akari/domain';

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
