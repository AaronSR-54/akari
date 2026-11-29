import {
  addMonths,
  addWeeks,
  addYears,
  format,
  isAfter,
  parseISO,
  startOfDay,
} from 'date-fns';
import { ValidationError } from './errors.js';
import type { Frequency, InstallmentPlan, Recurrence } from './types.js';

export function addFrequency(date: string, frequency: Frequency): string {
  const parsed = parseISO(date);
  const next =
    frequency === 'weekly'
      ? addWeeks(parsed, 1)
      : frequency === 'yearly'
        ? addYears(parsed, 1)
        : addMonths(parsed, 1);
  return format(next, 'yyyy-MM-dd');
}

export function nextOccurrenceAfter(date: string, frequency: Frequency, after: Date): string {
  let candidate = date;
  let guard = 0;
  while (!isAfter(parseISO(candidate), after) && guard < 500) {
    candidate = addFrequency(candidate, frequency);
    guard += 1;
  }
  return candidate;
}

export function recurrenceAppliesOn(recurrence: Recurrence, date: Date): boolean {
  if (recurrence.paused) return false;
  const next = parseISO(recurrence.nextDate);
  if (isAfter(next, date)) return false;
  if (recurrence.endDate && format(date, 'yyyy-MM-dd') > recurrence.endDate) return false;
  return true;
}

export function upcomingRecurrences(
  recurrences: Recurrence[],
  from: Date,
  until: Date,
): Recurrence[] {
  return recurrences.filter((recurrence) => {
    if (recurrence.paused) return false;
    const next = parseISO(recurrence.nextDate);
    return next >= startOfDay(from) && next <= until;
  });
}

export function installmentAmounts(plan: InstallmentPlan): number[] {
  const count = Math.max(1, plan.installments);
  const base = Math.floor(plan.totalMinor / count);
  let remainder = plan.totalMinor - base * count;
  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return base + extra;
  });
}

export function installmentDueDate(plan: InstallmentPlan, index: number): string {
  return installmentDueDateFor(plan.firstDueDate, plan.frequency, index);
}

export function installmentDueDateFor(
  firstDueDate: string,
  frequency: Frequency,
  index: number,
): string {
  const first = parseISO(firstDueDate);
  const date =
    frequency === 'weekly'
      ? addWeeks(first, index)
      : frequency === 'yearly'
        ? addYears(first, index)
        : addMonths(first, index);
  return format(date, 'yyyy-MM-dd');
}

const MAX_DERIVED_INSTALLMENTS = 3000;

/** Número de cuotas con vencimiento en o antes de `endDate`, contando la primera. */
export function installmentCountUntil(
  firstDueDate: string,
  frequency: Frequency,
  endDate: string,
): number {
  if (endDate < firstDueDate) return 0;
  let count = 1;
  while (
    count < MAX_DERIVED_INSTALLMENTS &&
    installmentDueDateFor(firstDueDate, frequency, count) <= endDate
  ) {
    count += 1;
  }
  return count;
}

export type InstallmentPlanResolutionInput = {
  firstDueDate: string;
  frequency: Frequency;
  totalMinor?: number | null;
  installments?: number | null;
  endDate?: string | null;
  installmentAmountMinor?: number | null;
};

export type ResolvedInstallmentPlan = {
  totalMinor: number;
  installments: number;
  /** Importe aproximado de cada cuota; el reparto real ajusta céntimos. */
  installmentAmountMinor: number;
  /** Fecha de la última cuota. */
  endDate: string;
};

/**
 * Completa un plan de cuotas a partir de los datos que la persona recuerda.
 * Se exigen al menos dos de: importe total, número de cuotas o fecha de fin,
 * e importe de cada cuota. El dato que falte se deriva.
 */
export function resolveInstallmentPlanInput(
  input: InstallmentPlanResolutionInput,
): ResolvedInstallmentPlan {
  if (!input.firstDueDate) {
    throw new ValidationError('La primera cuota es obligatoria', 'firstDueDate');
  }
  if (input.endDate && input.endDate < input.firstDueDate) {
    throw new ValidationError(
      'La fecha de fin no puede ser anterior a la primera cuota',
      'endDate',
    );
  }
  if (
    input.totalMinor != null &&
    (!Number.isInteger(input.totalMinor) || input.totalMinor <= 0)
  ) {
    throw new ValidationError('El importe total debe ser mayor que cero', 'totalMinor');
  }
  if (
    input.installmentAmountMinor != null &&
    (!Number.isInteger(input.installmentAmountMinor) || input.installmentAmountMinor <= 0)
  ) {
    throw new ValidationError('El importe de cada cuota debe ser mayor que cero', 'installmentAmountMinor');
  }
  if (input.installments != null && (!Number.isInteger(input.installments) || input.installments <= 0)) {
    throw new ValidationError('El número de cuotas debe ser un entero mayor que cero', 'installments');
  }

  let installments: number | null = input.installments ?? null;
  if (installments == null && input.endDate) {
    installments = installmentCountUntil(input.firstDueDate, input.frequency, input.endDate);
  }

  let totalMinor: number | null = input.totalMinor ?? null;
  const amountMinor = input.installmentAmountMinor ?? null;

  if (installments == null && totalMinor == null) {
    throw new ValidationError(
      'Indica al menos dos datos: importe total, número de cuotas o fecha de fin, e importe de cada cuota',
      'installments',
    );
  }
  if (installments == null) {
    if (amountMinor == null) {
      throw new ValidationError(
        'Indica el número de cuotas, la fecha de fin o el importe de cada cuota',
        'installments',
      );
    }
    installments = Math.ceil(totalMinor! / amountMinor);
  }
  if (totalMinor == null) {
    totalMinor = amountMinor! * installments;
  }
  if (installments < 2) {
    throw new ValidationError('El plan debe tener al menos dos cuotas', 'installments');
  }
  if (totalMinor <= 0) {
    throw new ValidationError('El importe total debe ser mayor que cero', 'totalMinor');
  }

  return {
    totalMinor,
    installments,
    installmentAmountMinor: Math.round(totalMinor / installments),
    endDate: installmentDueDateFor(input.firstDueDate, input.frequency, installments - 1),
  };
}

export function nextInstallment(
  plan: InstallmentPlan,
): { dueDate: string; amountMinor: number; number: number } | null {
  if (plan.finishedAt || plan.paidInstallments >= plan.installments) return null;
  const amounts = installmentAmounts(plan);
  const amountMinor = amounts[plan.paidInstallments] ?? 0;
  return {
    dueDate: installmentDueDate(plan, plan.paidInstallments),
    amountMinor,
    number: plan.paidInstallments + 1,
  };
}

export function installmentStatus(
  plan: InstallmentPlan,
  today = new Date(),
): 'on-track' | 'overdue' | 'completed' | 'finished' {
  if (plan.paidInstallments >= plan.installments) return 'completed';
  if (plan.finishedAt) return 'finished';
  const next = nextInstallment(plan);
  if (!next) return 'completed';
  return parseISO(next.dueDate) < startOfDay(today) ? 'overdue' : 'on-track';
}

export function installmentProgress(plan: InstallmentPlan) {
  const amounts = installmentAmounts(plan);
  const paidAmount = amounts.slice(0, plan.paidInstallments).reduce((sum, value) => sum + value, 0);
  const remainingAmount = plan.totalMinor - paidAmount;
  return {
    paid: plan.paidInstallments,
    total: plan.installments,
    paidAmountMinor: paidAmount,
    remainingAmountMinor: remainingAmount,
    percent:
      plan.installments === 0 ? 0 : Math.round((plan.paidInstallments / plan.installments) * 100),
    label: `${plan.paidInstallments} de ${plan.installments}`,
  };
}

export function installmentsOverdue(plan: InstallmentPlan, today = new Date()): number {
  if (plan.finishedAt || plan.paidInstallments >= plan.installments) return 0;
  let count = 0;
  for (let index = 0; index < plan.installments; index += 1) {
    if (parseISO(installmentDueDate(plan, index)) < startOfDay(today)) count += 1;
  }
  return Math.max(0, count - plan.paidInstallments);
}
