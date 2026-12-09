import { describe, expect, it } from 'vitest';
import {
  buildPlannerMonth,
  clampPlannerMonth,
  findPlannerMovement,
  isPlannerMonthInRange,
  plannerMonthRange,
  plannerTotals,
  shiftPlannerMonth,
  type PlannerEntry,
} from '@domain/planner.js';
import { paymentMovementId, plannedMovementMoveId } from '@domain/services.js';
import type {
  Account,
  InstallmentPlan,
  Movement,
  PlannedMovement,
  Recurrence,
} from '@domain/types.js';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 0,
  includeInTotal: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const recurrence = (overrides: Partial<Recurrence> = {}): Recurrence => ({
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1200,
  currency: 'EUR',
  concept: 'Suscripción',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-11-30',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const plan = (overrides: Partial<InstallmentPlan> = {}): InstallmentPlan => ({
  id: 'plan-1',
  accountId: 'acc-1',
  concept: 'Portátil',
  totalMinor: 3000,
  currency: 'EUR',
  installments: 3,
  paidInstallments: 0,
  firstDueDate: '2026-11-10',
  frequency: 'monthly',
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const planned = (overrides: Partial<PlannedMovement> = {}): PlannedMovement => ({
  id: 'pln-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 4500,
  currency: 'EUR',
  date: '2026-11-25',
  concept: 'Cena de equipo',
  category: 'Ocio',
  createdAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});

const movement = (overrides: Partial<Movement> = {}): Movement => ({
  id: 'mov-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1200,
  currency: 'EUR',
  date: '2026-11-20',
  concept: 'Suscripción',
  category: 'Suscripciones',
  createdAt: '2026-11-20T10:00:00.000Z',
  ...overrides,
});

const build = (overrides: Partial<Parameters<typeof buildPlannerMonth>[0]> = {}) =>
  buildPlannerMonth({
    today: '2026-11-30',
    month: '2026-11',
    accounts: [account],
    recurrences: [],
    plans: [],
    plannedMovements: [],
    movements: [],
    ...overrides,
  });

const byKey = (entries: PlannerEntry[]) => new Map(entries.map((entry) => [entry.key, entry]));

describe('plannerMonthRange', () => {
  it('abarca desde el primer dato vinculado hasta doce meses después del mes actual', () => {
    const range = plannerMonthRange({
      today: '2026-11-30',
      accounts: [account],
      recurrences: [],
      plans: [plan({ firstDueDate: '2024-01-01' })],
      plannedMovements: [],
      movements: [
        movement({
          date: '2025-03-15',
          recurrenceId: 'rec-1',
        }),
      ],
    });
    expect(range).toEqual({ firstMonth: '2024-01', lastMonth: '2027-11' });
  });

  it('usa el mes actual cuando no hay datos', () => {
    expect(
      plannerMonthRange({
        today: '2026-11-30',
        accounts: [account],
        recurrences: [],
        plans: [],
        plannedMovements: [],
        movements: [],
      }),
    ).toEqual({ firstMonth: '2026-11', lastMonth: '2027-11' });
  });
});

describe('clampPlannerMonth', () => {
  const range = { firstMonth: '2026-01', lastMonth: '2027-11' };

  it('conserva un mes válido dentro del rango', () => {
    expect(clampPlannerMonth('2026-12', range, '2026-11-30')).toBe('2026-12');
    expect(isPlannerMonthInRange('2026-12', range)).toBe(true);
  });

  it('cae al mes actual con formato inválido o fuera de rango', () => {
    expect(clampPlannerMonth('2026-13', range, '2026-11-30')).toBe('2026-11');
    expect(clampPlannerMonth('diciembre', range, '2026-11-30')).toBe('2026-11');
    expect(clampPlannerMonth('2025-12', range, '2026-11-30')).toBe('2026-11');
    expect(clampPlannerMonth('2028-01', range, '2026-11-30')).toBe('2026-11');
    expect(clampPlannerMonth(null, range, '2026-11-30')).toBe('2026-11');
  });

  it('desplaza meses y cruza el cambio de año', () => {
    expect(shiftPlannerMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftPlannerMonth('2026-01', -1)).toBe('2025-12');
  });
});

describe('findPlannerMovement', () => {
  it('encuentra el movimiento por identificador determinista', () => {
    const expected = movement({
      id: paymentMovementId('recurrence', 'rec-1', '2026-11-20'),
      date: '2026-11-25',
      recurrenceId: 'rec-1',
    });
    expect(
      findPlannerMovement([expected], 'recurrence', 'rec-1', '2026-11-20', '2026-11-20'),
    ).toBe(expected);
  });

  it('acepta el respaldo por entidad y fecha', () => {
    const fallback = movement({ id: 'manual-1', recurrenceId: 'rec-1' });
    expect(
      findPlannerMovement([fallback], 'recurrence', 'rec-1', '2026-11-30', '2026-11-20'),
    ).toBe(fallback);
  });

  it('devuelve undefined si no hay movimiento', () => {
    expect(
      findPlannerMovement([], 'installment', 'plan-1', 1, '2026-11-10'),
    ).toBeUndefined();
  });
});

describe('buildPlannerMonth', () => {
  it('proyecta la próxima ocurrencia del mes actual como accionable', () => {
    const month = build({ recurrences: [recurrence()] });
    expect(month.past).toBe(false);
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({
      key: 'recurrence:rec-1:2026-11-30',
      date: '2026-11-30',
      status: 'pending',
      actionable: true,
      type: 'expense',
      accountName: 'Cuenta diaria',
    });
  });

  it('marca vencida una ocurrencia anterior a hoy y solo la más antigua es accionable', () => {
    const month = build({
      recurrences: [recurrence({ frequency: 'weekly', nextDate: '2026-11-02' })],
    });
    const entries = byKey(month.entries);
    expect(month.entries).toHaveLength(5);
    expect(entries.get('recurrence:rec-1:2026-11-02')).toMatchObject({
      status: 'overdue',
      actionable: true,
    });
    expect(entries.get('recurrence:rec-1:2026-11-09')).toMatchObject({
      status: 'overdue',
      actionable: false,
    });
    expect(entries.get('recurrence:rec-1:2026-11-30')).toMatchObject({
      status: 'pending',
      actionable: false,
    });
    expect(month.totals).toEqual([
      { currency: 'EUR', expensesMinor: 6000, incomesMinor: 0, netMinor: -6000 },
    ]);
  });

  it('marca pagada una ocurrencia con movimiento vinculado y deja de ser accionable', () => {
    const month = build({
      recurrences: [recurrence({ nextDate: '2026-11-20' })],
      movements: [
        movement({
          id: paymentMovementId('recurrence', 'rec-1', '2026-11-20'),
          recurrenceId: 'rec-1',
          date: '2026-11-20',
        }),
      ],
    });
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({
      status: 'paid',
      actionable: false,
      movementId: paymentMovementId('recurrence', 'rec-1', '2026-11-20'),
    });
  });

  it('conserva la ocurrencia en su mes cuando se paga por adelantado', () => {
    const early = movement({
      id: paymentMovementId('recurrence', 'rec-1', '2026-12-01'),
      recurrenceId: 'rec-1',
      date: '2026-11-30',
    });
    const december = build({
      month: '2026-12',
      recurrences: [recurrence({ nextDate: '2027-01-01' })],
      movements: [early],
    });
    expect(december.entries).toHaveLength(1);
    expect(december.entries[0]).toMatchObject({
      date: '2026-12-01',
      status: 'paid',
      movementId: early.id,
    });

    const november = build({
      month: '2026-11',
      recurrences: [recurrence({ nextDate: '2027-01-01' })],
      movements: [early],
    });
    expect(november.entries).toHaveLength(0);
  });

  it('separa ingresos de gastos y calcula el neto por divisa', () => {
    const month = build({
      recurrences: [
        recurrence(),
        recurrence({
          id: 'rec-income',
          type: 'income',
          amountMinor: 200000,
          concept: 'Nómina',
          category: 'Ingresos',
        }),
      ],
      plans: [plan({ id: 'plan-usd', currency: 'USD', totalMinor: 6000 })],
      accounts: [account, { ...account, id: 'acc-usd', name: 'Cuenta USD', currency: 'USD' }],
    });
    expect(month.totals).toEqual([
      { currency: 'USD', expensesMinor: 2000, incomesMinor: 0, netMinor: -2000 },
      { currency: 'EUR', expensesMinor: 1200, incomesMinor: 200000, netMinor: 198800 },
    ]);
  });

  it('no convierte divisas en plannerTotals', () => {
    const entries: PlannerEntry[] = [
      build({ recurrences: [recurrence()] }).entries[0]!,
      build({ plans: [plan({ currency: 'USD' })] }).entries[0]!,
    ];
    expect(plannerTotals(entries)).toEqual([
      { currency: 'EUR', expensesMinor: 1200, incomesMinor: 0, netMinor: -1200 },
      { currency: 'USD', expensesMinor: 1000, incomesMinor: 0, netMinor: -1000 },
    ]);
  });

  it('proyecta cuotas con entrada y pago final y solo la siguiente es accionable', () => {
    const month = build({
      plans: [
        plan({
          totalMinor: 10000,
          installments: 4,
          downPaymentMinor: 4000,
          finalPaymentMinor: 2000,
          firstDueDate: '2026-11-10',
        }),
      ],
    });
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({
      amountMinor: 4000,
      status: 'overdue',
      actionable: true,
      detail: 'Cuota 1 de 4',
    });

    const nextMonth = build({ month: '2026-12', plans: [plan()] });
    expect(nextMonth.entries.map((entry) => entry.amountMinor)).toEqual([1000]);
    expect(nextMonth.entries.every((entry) => !entry.actionable)).toBe(true);
  });

  it('en meses pasados muestra los movimientos vinculados y la ocurrencia pendiente sin inventar', () => {
    const past = build({
      month: '2026-10',
      recurrences: [recurrence({ nextDate: '2026-10-15' })],
      movements: [
        movement({
          id: 'mov-sep',
          recurrenceId: 'rec-1',
          date: '2026-09-15',
        }),
      ],
    });
    expect(past.past).toBe(true);
    expect(past.entries).toHaveLength(1);
    expect(past.entries[0]).toMatchObject({
      date: '2026-10-15',
      status: 'overdue',
      actionable: true,
    });
  });

  it('en meses pasados incluye el movimiento pagado del mes y no proyecta otras ocurrencias', () => {
    const past = build({
      month: '2026-10',
      recurrences: [recurrence({ nextDate: '2026-11-15' })],
      movements: [
        movement({
          id: paymentMovementId('recurrence', 'rec-1', '2026-10-15'),
          recurrenceId: 'rec-1',
          date: '2026-10-15',
        }),
      ],
    });
    expect(past.entries).toHaveLength(1);
    expect(past.entries[0]).toMatchObject({
      date: '2026-10-15',
      status: 'paid',
      movementId: paymentMovementId('recurrence', 'rec-1', '2026-10-15'),
      actionable: false,
    });
  });

  it('no proyecta recurrencias pausadas pero conserva su historial', () => {
    const paused = build({
      month: '2026-10',
      recurrences: [recurrence({ paused: true, nextDate: '2026-10-15' })],
    });
    expect(paused.entries).toHaveLength(0);

    const withHistory = build({
      month: '2026-10',
      recurrences: [recurrence({ paused: true, nextDate: '2026-10-15' })],
      movements: [movement({ recurrenceId: 'rec-1', date: '2026-10-15' })],
    });
    expect(withHistory.entries).toHaveLength(1);
    expect(withHistory.entries[0]?.status).toBe('paid');
  });

  it('respeta la fecha de fin de una recurrencia', () => {
    const month = build({
      recurrences: [recurrence({ frequency: 'weekly', nextDate: '2026-11-02', endDate: '2026-11-12' })],
    });
    expect(month.entries.map((entry) => entry.date)).toEqual([
      '2026-11-02',
      '2026-11-09',
    ]);
  });

  it('no proyecta cuotas de un plan finalizado ni ofrece acciones', () => {
    const month = build({
      month: '2026-12',
      plans: [
        plan({
          paidInstallments: 1,
          finishedAt: '2026-11-20',
        }),
      ],
    });
    expect(month.entries).toHaveLength(0);
  });

  it('muestra pagadas las cuotas completadas sin acción', () => {
    const month = build({
      plans: [plan({ paidInstallments: 3 })],
    });
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({ status: 'paid', actionable: false });
  });

  it('conserva en meses pasados las cuotas pagadas y la siguiente pendiente', () => {
    const withHistory = build({
      month: '2026-10',
      plans: [plan({ firstDueDate: '2026-10-10', paidInstallments: 1 })],
    });
    expect(withHistory.entries).toHaveLength(1);
    expect(withHistory.entries[0]).toMatchObject({
      date: '2026-10-10',
      status: 'paid',
      actionable: false,
    });

    const pending = build({
      month: '2026-10',
      plans: [plan({ firstDueDate: '2026-10-10', paidInstallments: 0 })],
    });
    expect(pending.entries).toHaveLength(1);
    expect(pending.entries[0]).toMatchObject({
      date: '2026-10-10',
      status: 'overdue',
      actionable: true,
    });
  });

  it('excluye cuentas archivadas de la proyección pero conserva su historial', () => {
    const archived = { ...account, archivedAt: '2026-10-01' };
    const projection = build({
      accounts: [archived],
      recurrences: [recurrence()],
    });
    expect(projection.entries).toHaveLength(0);

    const history = build({
      accounts: [archived],
      movements: [movement({ recurrenceId: 'rec-1', date: '2026-10-12' })],
      month: '2026-10',
    });
    expect(history.entries).toHaveLength(1);
  });

  it('no mezcla una ocurrencia pagada con la proyección de la misma fecha', () => {
    const month = build({
      recurrences: [recurrence({ nextDate: '2026-11-20' })],
      movements: [
        movement({
          id: 'legacy-movement',
          recurrenceId: 'rec-1',
          date: '2026-11-20',
        }),
      ],
    });
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({
      status: 'paid',
      movementId: 'legacy-movement',
      actionable: false,
    });
  });

  it('incluye partidas manuales y las deja accionables hasta marcarlas', () => {
    const month = build({ plannedMovements: [planned()] });
    expect(month.entries).toHaveLength(1);
    expect(month.entries[0]).toMatchObject({
      kind: 'planned',
      key: 'planned:pln-1',
      status: 'overdue',
      actionable: true,
      amountMinor: 4500,
    });

    const paid = build({
      plannedMovements: [planned()],
      movements: [
        movement({
          id: plannedMovementMoveId('pln-1'),
          date: '2026-11-30',
          concept: 'Cena de equipo',
          amountMinor: 4500,
        }),
      ],
    });
    expect(paid.entries[0]).toMatchObject({
      status: 'paid',
      actionable: false,
      movementId: plannedMovementMoveId('pln-1'),
      date: '2026-11-25',
    });
  });

  it('conserva varias partidas con el mismo concepto como independientes', () => {
    const month = build({
      plannedMovements: [
        planned({ id: 'pln-1' }),
        planned({ id: 'pln-2', date: '2026-11-26' }),
      ],
    });
    expect(month.entries).toHaveLength(2);
    expect(month.entries.map((entry) => entry.key)).toEqual(['planned:pln-1', 'planned:pln-2']);
  });

  it('calcula la caja del mes con saldo, cobros y pagos pendientes', () => {
    const month = build({
      accounts: [{ ...account, initialBalanceMinor: 100000 }],
      plannedMovements: [
        planned({ amountMinor: 4500 }),
        planned({
          id: 'pln-income',
          type: 'income',
          amountMinor: 18000,
          concept: 'Devolución',
          date: '2026-11-28',
        }),
      ],
    });
    expect(month.cash).toEqual([
      {
        currency: 'EUR',
        previousBalanceMinor: 100000,
        pendingExpensesMinor: 4500,
        pendingIncomesMinor: 18000,
        incomeReceivedMinor: 0,
        balanceAfterMinor: 113500,
        shortfallMinor: 0,
      },
    ]);
  });

  it('marca el dinero que falta cuando los pagos superan el saldo y los cobros', () => {
    const month = build({
      accounts: [{ ...account, initialBalanceMinor: 1000 }],
      plannedMovements: [planned({ amountMinor: 5000 })],
    });
    expect(month.cash[0]).toMatchObject({
      previousBalanceMinor: 1000,
      pendingExpensesMinor: 5000,
      pendingIncomesMinor: 0,
      incomeReceivedMinor: 0,
      balanceAfterMinor: -4000,
      shortfallMinor: 4000,
    });
  });

  it('arrastra los pendientes de meses anteriores al calcular un mes futuro', () => {
    const month = build({
      month: '2026-12',
      accounts: [{ ...account, initialBalanceMinor: 5000 }],
      plannedMovements: [
        planned({ id: 'pln-nov', amountMinor: 1000, date: '2026-11-20' }),
        planned({
          id: 'pln-dec',
          type: 'income',
          amountMinor: 2000,
          date: '2026-12-10',
        }),
      ],
    });
    expect(month.cash).toEqual([
      {
        currency: 'EUR',
        previousBalanceMinor: 4000,
        pendingExpensesMinor: 0,
        pendingIncomesMinor: 2000,
        incomeReceivedMinor: 0,
        balanceAfterMinor: 6000,
        shortfallMinor: 0,
      },
    ]);
  });

  it('informa de los ingresos ya cobrados en el mes sin sumarlos dos veces', () => {
    const month = build({
      accounts: [{ ...account, initialBalanceMinor: 100000 }],
      movements: [
        movement({
          id: 'mov-salary',
          type: 'income',
          amountMinor: 240000,
          date: '2026-11-01',
          concept: 'Nómina',
          category: 'Ingresos',
        }),
      ],
    });
    expect(month.cash[0]).toMatchObject({
      previousBalanceMinor: 340000,
      incomeReceivedMinor: 240000,
      pendingIncomesMinor: 0,
      balanceAfterMinor: 340000,
    });
  });

  it('separa la caja por divisa', () => {
    const usd = {
      ...account,
      id: 'acc-usd',
      name: 'Cuenta USD',
      currency: 'USD',
      initialBalanceMinor: 5000,
    };
    const month = build({
      accounts: [account, usd],
      plannedMovements: [
        planned({ id: 'pln-usd', accountId: 'acc-usd', currency: 'USD', amountMinor: 1000 }),
      ],
    });
    expect(month.cash.map((cash) => cash.currency)).toEqual(['EUR', 'USD']);
    expect(month.cashSeries.map((series) => series.currency)).toEqual(['EUR', 'USD']);
    expect(month.cash[1]).toMatchObject({
      previousBalanceMinor: 5000,
      pendingExpensesMinor: 1000,
      balanceAfterMinor: 4000,
    });
    expect(month.cashSeries[1]?.minimum).toEqual({
      date: '2026-11-30',
      balanceMinor: 4000,
    });
  });

  it('no muestra caja en meses pasados', () => {
    const month = build({
      month: '2026-10',
      plannedMovements: [planned({ date: '2026-10-10' })],
    });
    expect(month.cash).toEqual([]);
    expect(month.cashSeries).toEqual([]);
  });

  it('construye la serie diaria y señala el punto más bajo del mes', () => {
    const month = build({
      today: '2026-12-09',
      month: '2026-12',
      accounts: [{ ...account, initialBalanceMinor: 32000 }],
      plannedMovements: [
        planned({ id: 'pln-insurance', amountMinor: 120000, date: '2026-12-12' }),
        planned({
          id: 'pln-salary',
          type: 'income',
          amountMinor: 190000,
          concept: 'Nómina',
          category: 'Ingresos',
          date: '2026-12-15',
        }),
        planned({ id: 'pln-gifts', amountMinor: 58000, concept: 'Regalos', date: '2026-12-22' }),
        planned({ id: 'pln-light', amountMinor: 9000, concept: 'Luz', date: '2026-12-28' }),
      ],
    });
    const series = month.cashSeries[0];
    expect(series?.openingBalanceMinor).toBe(32000);
    expect(series?.days[0]?.date).toBe('2026-12-09');
    expect(series?.days.find((day) => day.date === '2026-12-12')?.balanceMinor).toBe(-88000);
    expect(series?.days.find((day) => day.date === '2026-12-15')?.balanceMinor).toBe(102000);
    expect(series?.days.at(-1)?.balanceMinor).toBe(35000);
    expect(series?.minimum).toEqual({ date: '2026-12-12', balanceMinor: -88000 });
    expect(month.cash[0]?.balanceAfterMinor).toBe(35000);
  });

  it('mueve un vencido del mes a hoy en la serie sin reescribir el pasado', () => {
    const month = build({
      today: '2026-12-09',
      month: '2026-12',
      accounts: [{ ...account, initialBalanceMinor: 10000 }],
      plannedMovements: [planned({ id: 'pln-late', amountMinor: 5000, date: '2026-12-05' })],
    });
    const first = month.cashSeries[0]?.days[0];
    expect(first?.date).toBe('2026-12-09');
    expect(first?.outflowsMinor).toBe(5000);
    expect(first?.balanceMinor).toBe(5000);
    expect(month.cashSeries[0]?.minimum).toEqual({
      date: '2026-12-09',
      balanceMinor: 5000,
    });
  });

  it('incluye en la caja las ocurrencias vencidas de meses anteriores', () => {
    const month = build({
      accounts: [{ ...account, initialBalanceMinor: 1000 }],
      recurrences: [recurrence({ nextDate: '2026-10-15' })],
    });
    expect(month.cash[0]).toMatchObject({
      previousBalanceMinor: 1000,
      pendingExpensesMinor: 2400,
      balanceAfterMinor: -1400,
      shortfallMinor: 1400,
    });
  });
});
