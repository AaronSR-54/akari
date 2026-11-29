import { describe, expect, it } from 'vitest';
import {
  addFrequency,
  installmentAmounts,
  installmentProgress,
  installmentStatus,
  installmentsOverdue,
  nextInstallment,
  recurrenceAppliesOn,
  resolveInstallmentPlanInput,
  upcomingRecurrences,
} from './recurrence.js';
import type { InstallmentPlan, Recurrence } from './types.js';
import { ValidationError } from './errors.js';

const recurrence = (overrides: Partial<Recurrence> = {}): Recurrence => ({
  id: 'r1',
  accountId: 'a1',
  type: 'expense',
  amountMinor: 1500,
  currency: 'EUR',
  concept: 'Suscripción',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-11-20',
  createdAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});

const plan = (overrides: Partial<InstallmentPlan> = {}): InstallmentPlan => ({
  id: 'p1',
  accountId: 'a1',
  concept: 'Portátil',
  totalMinor: 10000,
  currency: 'EUR',
  installments: 3,
  paidInstallments: 0,
  firstDueDate: '2026-11-20',
  frequency: 'monthly',
  createdAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});

describe('recurrence and installments', () => {
  it('avanza según la frecuencia', () => {
    expect(addFrequency('2026-11-20', 'monthly')).toBe('2026-12-20');
    expect(addFrequency('2026-11-20', 'weekly')).toBe('2026-11-27');
    expect(addFrequency('2026-11-20', 'yearly')).toBe('2027-11-20');
  });

  it('reparte el total en cuotas enteras', () => {
    expect(installmentAmounts(plan())).toEqual([3334, 3333, 3333]);
    expect(installmentAmounts(plan()).reduce((sum, value) => sum + value, 0)).toBe(10000);
  });

  it('calcula la siguiente cuota y el progreso', () => {
    const next = nextInstallment(plan({ paidInstallments: 1 }));
    expect(next?.amountMinor).toBe(3333);
    expect(next?.dueDate).toBe('2026-12-20');
    expect(installmentProgress(plan({ paidInstallments: 1 })).label).toBe('1 de 3');
    expect(installmentProgress(plan({ paidInstallments: 1 })).remainingAmountMinor).toBe(6666);
  });

  it('marca atrasado, al día y completado', () => {
    expect(installmentStatus(plan(), new Date('2026-11-25'))).toBe('overdue');
    expect(installmentStatus(plan(), new Date('2026-11-10'))).toBe('on-track');
    expect(installmentStatus(plan({ paidInstallments: 3 }))).toBe('completed');
    expect(nextInstallment(plan({ paidInstallments: 3 }))).toBeNull();
  });

  it('excluye los planes finalizados de los próximos pagos', () => {
    const finished = plan({ finishedAt: '2026-11-29' });
    expect(nextInstallment(finished)).toBeNull();
    expect(installmentStatus(finished, new Date('2026-11-29'))).toBe('finished');
    expect(installmentsOverdue(finished, new Date('2026-12-29'))).toBe(0);
  });

  it('excluye las recurrencias pausadas de las ocurrencias', () => {
    const today = new Date('2026-11-15T12:00:00.000Z');
    const until = new Date('2026-11-30T12:00:00.000Z');
    expect(upcomingRecurrences([recurrence()], today, until)).toHaveLength(1);
    expect(upcomingRecurrences([recurrence({ paused: true })], today, until)).toHaveLength(0);
    expect(recurrenceAppliesOn(recurrence(), new Date('2026-11-25'))).toBe(true);
    expect(recurrenceAppliesOn(recurrence({ paused: true }), new Date('2026-11-25'))).toBe(false);
  });

  it('deriva el plan desde importe total y número de cuotas', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      totalMinor: 10000,
      installments: 3,
    });
    expect(resolved.installments).toBe(3);
    expect(resolved.totalMinor).toBe(10000);
    expect(resolved.installmentAmountMinor).toBe(3333);
    expect(resolved.endDate).toBe('2027-01-20');
  });

  it('deriva el plan desde importe total y fecha de fin', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      totalMinor: 30000,
      endDate: '2027-01-20',
    });
    expect(resolved.installments).toBe(3);
    expect(resolved.totalMinor).toBe(30000);
    expect(resolved.endDate).toBe('2027-01-20');
  });

  it('deriva el plan desde cuota y fecha de fin', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      installmentAmountMinor: 10000,
      endDate: '2027-01-20',
    });
    expect(resolved.installments).toBe(3);
    expect(resolved.totalMinor).toBe(30000);
  });

  it('deriva el plan desde importe total e importe de cada cuota', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      totalMinor: 25000,
      installmentAmountMinor: 10000,
    });
    expect(resolved.installments).toBe(3);
    expect(resolved.totalMinor).toBe(25000);
    expect(resolved.endDate).toBe('2027-01-20');
  });

  it('cuenta cuotas semanales y valida los datos del plan', () => {
    expect(
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'weekly',
        totalMinor: 10000,
        endDate: '2026-12-04',
      }).installments,
    ).toBe(3);

    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        installmentAmountMinor: 10000,
      }),
    ).toThrow(ValidationError);
    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        totalMinor: 10000,
        endDate: '2026-11-01',
      }),
    ).toThrow(ValidationError);
    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        totalMinor: 10000,
        installments: 1,
      }),
    ).toThrow(ValidationError);
  });
});
