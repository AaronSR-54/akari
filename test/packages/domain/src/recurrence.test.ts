import { describe, expect, it } from 'vitest';
import {
  addFrequency,
  businessDateKey,
  countInstallmentsBefore,
  firstOccurrenceOnOrAfter,
  installmentAmounts,
  installmentCountForEndDate,
  installmentDueDate,
  installmentInterest,
  installmentProgress,
  installmentStatus,
  installmentsOverdue,
  nextInstallment,
  recurrenceAppliesOn,
  resolveInstallmentPlanInput,
  upcomingRecurrences,
} from '@domain/recurrence.js';
import type { InstallmentPlan, Recurrence } from '@domain/types.js';
import { ValidationError } from '@domain/errors.js';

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

  it('calcula la primera ocurrencia igual o posterior a una fecha', () => {
    expect(firstOccurrenceOnOrAfter('2026-09-01', 'monthly', '2026-11-29')).toBe(
      '2026-12-01',
    );
    expect(firstOccurrenceOnOrAfter('2026-11-29', 'monthly', '2026-11-29')).toBe(
      '2026-11-29',
    );
    expect(firstOccurrenceOnOrAfter('2026-11-30', 'weekly', '2026-11-29')).toBe(
      '2026-11-30',
    );
  });

  it('cuenta las cuotas anteriores a una fecha', () => {
    const value = plan({ firstDueDate: '2026-09-10', installments: 4 });
    expect(countInstallmentsBefore(value, '2026-09-10')).toBe(0);
    expect(countInstallmentsBefore(value, '2026-11-29')).toBe(3);
    expect(countInstallmentsBefore(value, '2026-12-10')).toBe(3);
    expect(countInstallmentsBefore(value, '2026-12-11')).toBe(4);
  });

  it('deriva la fecha de negocio de un instante local', () => {
    expect(businessDateKey('2026-11-30T12:00:00')).toBe('2026-11-30');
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

  it('reparte la entrada y el pago final entre las cuotas intermedias', () => {
    const withDown = plan({ totalMinor: 120000, installments: 6, downPaymentMinor: 30000 });
    expect(installmentAmounts(withDown)).toEqual([30000, 18000, 18000, 18000, 18000, 18000]);

    const withFinal = plan({ totalMinor: 120000, installments: 6, finalPaymentMinor: 40000 });
    expect(installmentAmounts(withFinal)).toEqual([16000, 16000, 16000, 16000, 16000, 40000]);

    const withBoth = plan({
      totalMinor: 120000,
      installments: 6,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
    });
    expect(installmentAmounts(withBoth)).toEqual([30000, 12500, 12500, 12500, 12500, 40000]);
    expect(installmentAmounts(withBoth).reduce((sum, value) => sum + value, 0)).toBe(120000);
  });

  it('ajusta los céntimos en las cuotas intermedias y admite dos cuotas', () => {
    const uneven = plan({
      totalMinor: 10000,
      installments: 4,
      downPaymentMinor: 1001,
      finalPaymentMinor: 1002,
    });
    expect(installmentAmounts(uneven)).toEqual([1001, 3999, 3998, 1002]);
    expect(installmentAmounts(uneven).reduce((sum, value) => sum + value, 0)).toBe(10000);

    const two = plan({
      totalMinor: 10000,
      installments: 2,
      downPaymentMinor: 4000,
      finalPaymentMinor: 6000,
    });
    expect(installmentAmounts(two)).toEqual([4000, 6000]);
  });

  it('cae al reparto equitativo si los importes personalizados no encajan', () => {
    const incoherent = plan({
      totalMinor: 10000,
      installments: 3,
      downPaymentMinor: 6000,
      finalPaymentMinor: 6000,
    });
    expect(installmentAmounts(incoherent)).toEqual([3334, 3333, 3333]);
  });

  it('deriva el plan con entrada y pago final desde total y cuotas', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      totalMinor: 120000,
      installments: 6,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
    });
    expect(resolved.totalMinor).toBe(120000);
    expect(resolved.installments).toBe(6);
    expect(resolved.installmentAmountMinor).toBe(12500);
    expect(resolved.downPaymentMinor).toBe(30000);
    expect(resolved.finalPaymentMinor).toBe(40000);
    expect(resolved.endDate).toBe('2027-04-20');
  });

  it('deriva el total con entrada y pago final desde el importe habitual', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      installments: 5,
      installmentAmountMinor: 10000,
      downPaymentMinor: 20000,
      finalPaymentMinor: 10000,
    });
    expect(resolved.totalMinor).toBe(60000);
    expect(resolved.installmentAmountMinor).toBe(10000);
  });

  it('deriva el número de cuotas con entrada y pago final desde el total', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-20',
      frequency: 'monthly',
      totalMinor: 120000,
      installmentAmountMinor: 25000,
      downPaymentMinor: 30000,
      finalPaymentMinor: 40000,
    });
    expect(resolved.installments).toBe(4);
    expect(resolved.installmentAmountMinor).toBe(25000);
  });

  it('cuenta la fecha de fin fuera de cadencia como cuota final', () => {
    expect(
      installmentCountForEndDate('2026-11-29', 'monthly', '2027-02-10'),
    ).toEqual({ installments: 4, lastDueDate: '2027-02-10' });
    expect(
      installmentCountForEndDate('2026-11-29', 'monthly', '2027-01-29'),
    ).toEqual({ installments: 3, lastDueDate: '2027-01-29' });
  });

  it('deriva el plan con una última cuota fuera de cadencia', () => {
    const resolved = resolveInstallmentPlanInput({
      firstDueDate: '2026-11-29',
      frequency: 'monthly',
      totalMinor: 120000,
      endDate: '2027-02-10',
    });
    expect(resolved.installments).toBe(4);
    expect(resolved.lastDueDate).toBe('2027-02-10');
    expect(resolved.endDate).toBe('2027-02-10');

    const custom = plan({
      totalMinor: 120000,
      installments: 4,
      firstDueDate: '2026-11-29',
      lastDueDate: '2027-02-10',
    });
    expect(installmentDueDate(custom, 2)).toBe('2027-01-29');
    expect(installmentDueDate(custom, 3)).toBe('2027-02-10');
  });

  it('calcula los intereses a partir del capital financiado', () => {
    expect(installmentInterest(plan({ totalMinor: 120000, principalMinor: 100000 }))).toEqual({
      principalMinor: 100000,
      interestMinor: 20000,
      percent: 20,
    });
    expect(installmentInterest(plan({ totalMinor: 120000 }))).toBeNull();
    expect(installmentInterest(plan({ totalMinor: 120000, principalMinor: 130000 }))).toBeNull();
  });

  it('valida los importes personalizados', () => {
    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        totalMinor: 120000,
        installments: 6,
        downPaymentMinor: 0,
      }),
    ).toThrow(ValidationError);
    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        totalMinor: 120000,
        installments: 6,
        downPaymentMinor: 90000,
        finalPaymentMinor: 40000,
      }),
    ).toThrow(ValidationError);
    expect(() =>
      resolveInstallmentPlanInput({
        firstDueDate: '2026-11-20',
        frequency: 'monthly',
        totalMinor: 120000,
        installments: 2,
        downPaymentMinor: 30000,
        finalPaymentMinor: 40000,
      }),
    ).toThrow(ValidationError);
  });
});
