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

const MAX_SKIPPED_OCCURRENCES = 5000;

/**
 * Primera ocurrencia con fecha igual o posterior a `fromKey`. Si la fecha de
 * partida ya cumple, se devuelve tal cual. El tope evita bucles con datos
 * corruptos; en el peor caso el llamador vuelve a aplicar el corte.
 */
export function firstOccurrenceOnOrAfter(
  date: string,
  frequency: Frequency,
  fromKey: string,
): string {
  let candidate = date;
  let guard = 0;
  while (candidate < fromKey && guard < MAX_SKIPPED_OCCURRENCES) {
    candidate = addFrequency(candidate, frequency);
    guard += 1;
  }
  return candidate;
}

/** Fecha de negocio (YYYY-MM-DD) de un instante ISO, en la zona local. */
export function businessDateKey(iso: string): string {
  return format(parseISO(iso), 'yyyy-MM-dd');
}

/** Mes de negocio (YYYY-MM) de una fecha `YYYY-MM-DD`. */
export function monthKeyOfDate(dateKey: string): string {
  return dateKey.slice(0, 7);
}

/** Mes de negocio (YYYY-MM) de un instante ISO. */
export function businessMonthKey(iso: string): string {
  return monthKeyOfDate(businessDateKey(iso));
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
  const downPayment = positiveOrNull(plan.downPaymentMinor);
  const finalPayment = positiveOrNull(plan.finalPaymentMinor);
  const fixedCount = (downPayment != null ? 1 : 0) + (finalPayment != null ? 1 : 0);
  const fixedSum = (downPayment ?? 0) + (finalPayment ?? 0);
  const middleCount = count - fixedCount;
  const customFits =
    fixedCount > 0 &&
    middleCount >= 0 &&
    (middleCount === 0
      ? fixedSum === plan.totalMinor
      : plan.totalMinor > fixedSum && plan.totalMinor - fixedSum >= middleCount);

  if (customFits) {
    const remaining = plan.totalMinor - fixedSum;
    const base = middleCount > 0 ? Math.floor(remaining / middleCount) : 0;
    let remainder = middleCount > 0 ? remaining - base * middleCount : 0;
    return Array.from({ length: count }, (_, index) => {
      if (index === 0 && downPayment != null) return downPayment;
      if (index === count - 1 && finalPayment != null) return finalPayment;
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      return base + extra;
    });
  }

  const base = Math.floor(plan.totalMinor / count);
  let remainder = plan.totalMinor - base * count;
  return Array.from({ length: count }, () => {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    return base + extra;
  });
}

function positiveOrNull(value: number | undefined | null): number | null {
  return value != null && value > 0 ? value : null;
}

export function installmentDueDate(plan: InstallmentPlan, index: number): string {
  if (plan.lastDueDate && index === plan.installments - 1) return plan.lastDueDate;
  return installmentDueDateFor(plan.firstDueDate, plan.frequency, index);
}

/** Número de cuotas con vencimiento estrictamente anterior a `dateKey`. */
export function countInstallmentsBefore(plan: InstallmentPlan, dateKey: string): number {
  let count = 0;
  for (let index = 0; index < plan.installments; index += 1) {
    if (installmentDueDate(plan, index) < dateKey) count += 1;
  }
  return count;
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

export type InstallmentEndDateResolution = {
  installments: number;
  /** Última fecha real; coincide con `endDate` aunque no caiga en la cadencia. */
  lastDueDate: string;
};

/**
 * Cuenta las cuotas desde `firstDueDate` hasta `endDate`. Si la fecha de fin no
 * cae en la cadencia de la frecuencia, se añade como cuota final explícita.
 */
export function installmentCountForEndDate(
  firstDueDate: string,
  frequency: Frequency,
  endDate: string,
): InstallmentEndDateResolution {
  if (endDate < firstDueDate) return { installments: 0, lastDueDate: endDate };
  const regular = installmentCountUntil(firstDueDate, frequency, endDate);
  const lastRegular = installmentDueDateFor(firstDueDate, frequency, regular - 1);
  return {
    installments: lastRegular === endDate ? regular : regular + 1,
    lastDueDate: endDate,
  };
}

export type InstallmentPlanResolutionInput = {
  firstDueDate: string;
  frequency: Frequency;
  totalMinor?: number | null;
  installments?: number | null;
  endDate?: string | null;
  installmentAmountMinor?: number | null;
  downPaymentMinor?: number | null;
  finalPaymentMinor?: number | null;
};

export type ResolvedInstallmentPlan = {
  totalMinor: number;
  installments: number;
  /** Importe habitual de las cuotas; el reparto real ajusta céntimos. */
  installmentAmountMinor: number;
  downPaymentMinor: number | null;
  finalPaymentMinor: number | null;
  /** Fecha real de la última cuota, aunque no caiga en la cadencia. */
  lastDueDate: string;
  /** Fecha de la última cuota. */
  endDate: string;
};

function resolvePositiveAmount(
  value: number | null | undefined,
  field: string,
  label: string,
): number | null {
  if (value == null) return null;
  if (!Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`${label} debe ser mayor que cero`, field);
  }
  return value;
}

/**
 * Completa un plan de cuotas a partir de los datos que la persona recuerda.
 * Se exigen al menos dos de: importe total, número de cuotas o fecha de fin,
 * e importe de cada cuota. El dato que falte se deriva. La entrada es la
 * primera cuota y el pago final la última; ambos se incluyen en el total.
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

  const downPaymentMinor = resolvePositiveAmount(
    input.downPaymentMinor,
    'downPaymentMinor',
    'La entrada',
  );
  const finalPaymentMinor = resolvePositiveAmount(
    input.finalPaymentMinor,
    'finalPaymentMinor',
    'El pago final',
  );
  const fixedCount = (downPaymentMinor != null ? 1 : 0) + (finalPaymentMinor != null ? 1 : 0);
  const fixedSum = (downPaymentMinor ?? 0) + (finalPaymentMinor ?? 0);

  const endResolution = input.endDate
    ? installmentCountForEndDate(input.firstDueDate, input.frequency, input.endDate)
    : null;
  let installments: number | null = input.installments ?? null;
  if (installments == null && endResolution) {
    installments = endResolution.installments;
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
    const remaining = totalMinor! - fixedSum;
    if (remaining <= 0) {
      throw new ValidationError(
        'La entrada y el pago final deben dejar importe para el resto de cuotas',
        'installmentAmountMinor',
      );
    }
    installments = fixedCount + Math.ceil(remaining / amountMinor);
  }
  if (totalMinor == null) {
    const middleCount = installments - fixedCount;
    if (middleCount < 0) {
      throw new ValidationError(
        'La entrada y el pago final no caben en el número de cuotas',
        'installments',
      );
    }
    if (middleCount === 0) {
      if (fixedSum <= 0) {
        throw new ValidationError(
          'Indica el importe total, la fecha de fin o el importe de cada cuota',
          'totalMinor',
        );
      }
      totalMinor = fixedSum;
    } else {
      if (amountMinor == null) {
        throw new ValidationError(
          'Indica el importe total, la fecha de fin o el importe de cada cuota',
          'totalMinor',
        );
      }
      totalMinor = fixedSum + amountMinor * middleCount;
    }
  }
  if (installments < 2) {
    throw new ValidationError('El plan debe tener al menos dos cuotas', 'installments');
  }
  if (totalMinor <= 0) {
    throw new ValidationError('El importe total debe ser mayor que cero', 'totalMinor');
  }

  const middleCount = installments - fixedCount;
  if (middleCount < 0) {
    throw new ValidationError(
      'La entrada y el pago final no caben en el número de cuotas',
      'installments',
    );
  }
  if (middleCount === 0) {
    if (fixedSum !== totalMinor) {
      throw new ValidationError(
        'La entrada y el pago final deben sumar el importe total',
        'downPaymentMinor',
      );
    }
  } else {
    const remaining = totalMinor - fixedSum;
    if (remaining < middleCount) {
      throw new ValidationError(
        'La entrada y el pago final deben dejar importe para el resto de cuotas',
        'downPaymentMinor',
      );
    }
  }

  const middleAmount =
    middleCount === 0
      ? 0
      : fixedCount === 0
        ? Math.round(totalMinor / installments)
        : Math.floor((totalMinor - fixedSum) / middleCount);

  const cadenceLastDueDate = installmentDueDateFor(
    input.firstDueDate,
    input.frequency,
    installments - 1,
  );
  const lastDueDate =
    endResolution && endResolution.installments === installments
      ? endResolution.lastDueDate
      : cadenceLastDueDate;

  return {
    totalMinor,
    installments,
    installmentAmountMinor: middleAmount,
    downPaymentMinor,
    finalPaymentMinor,
    lastDueDate,
    endDate: lastDueDate,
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

export type InstallmentInterest = {
  principalMinor: number;
  interestMinor: number;
  /** Intereses como porcentaje del capital, con un decimal. */
  percent: number;
};

export function installmentInterest(plan: InstallmentPlan): InstallmentInterest | null {
  const principal = plan.principalMinor;
  if (principal == null || principal <= 0 || principal > plan.totalMinor) return null;
  const interestMinor = plan.totalMinor - principal;
  return {
    principalMinor: principal,
    interestMinor,
    percent: Math.round((interestMinor / principal) * 1000) / 10,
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
