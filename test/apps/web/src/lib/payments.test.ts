import { describe, expect, it } from 'vitest';
import type { Account, InstallmentPlan, Recurrence } from '@akari/domain';
import {
  activeAccountIds,
  buildAccountBanks,
  buildAccountNames,
  buildPaymentEntries,
  buildPaymentSchedule,
  calculateMonthlyCommitment,
  filterPaymentEntries,
  groupPaymentsByMonth,
  monthlyEquivalent,
  paymentGroupLabel,
  selectActiveAccounts,
  selectVisiblePlans,
  selectVisibleRecurrences,
  splitPaymentStatuses,
  type PaymentEntry,
} from '@web/lib/payments';

const TODAY = '2026-11-29';

function account(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    name: 'Cuenta',
    type: 'personal',
    currency: 'EUR',
    initialBalanceMinor: 0,
    includeInTotal: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  };
}

function recurrence(overrides: Partial<Recurrence> = {}): Recurrence {
  return {
    id: 'rec-1',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1000,
    currency: 'EUR',
    concept: 'Suscripción',
    category: 'Ocio',
    frequency: 'monthly',
    nextDate: '2026-12-01',
    createdAt: '2026-01-01',
    ...overrides,
  };
}

function plan(overrides: Partial<InstallmentPlan> = {}): InstallmentPlan {
  return {
    id: 'plan-1',
    accountId: 'acc-1',
    concept: 'Compra',
    totalMinor: 3000,
    currency: 'EUR',
    installments: 3,
    paidInstallments: 0,
    firstDueDate: '2026-12-10',
    frequency: 'monthly',
    createdAt: '2026-01-01',
    ...overrides,
  };
}

function entry(overrides: Partial<PaymentEntry> & { id: string }): PaymentEntry {
  return {
    occurrence: overrides.id,
    kind: 'installment',
    concept: 'Pago',
    category: 'A plazos',
    accountName: 'Cuenta',
    amountMinor: 1000,
    currency: 'EUR',
    date: '2026-12-01',
    status: 'pending',
    meta: 'Cuota 1 de 1 · Cuenta',
    income: false,
    ...overrides,
  };
}

describe('selección de pagos visibles', () => {
  it('excluye las cuentas archivadas', () => {
    const accounts = [account(), account({ id: 'archived', archivedAt: '2026-06-01' })];

    expect(selectActiveAccounts(accounts).map((item) => item.id)).toEqual(['acc-1']);
    expect([...activeAccountIds(accounts)]).toEqual(['acc-1']);
  });

  it('ordena las recurrencias por fecha y deja las pausadas al final', () => {
    const recurrences = [
      recurrence({ id: 'late', nextDate: '2026-12-20' }),
      recurrence({ id: 'paused', paused: true, nextDate: '2026-12-01' }),
      recurrence({ id: 'soon', nextDate: '2026-12-01' }),
    ];

    expect(
      selectVisibleRecurrences(recurrences, new Set(['acc-1'])).map((item) => item.id),
    ).toEqual(['soon', 'late', 'paused']);
  });

  it('ordena los planes por la próxima cuota y deja los finalizados al final', () => {
    const plans = [
      plan({ id: 'late', firstDueDate: '2027-01-10' }),
      plan({ id: 'finished', firstDueDate: '2026-12-10', finishedAt: '2026-11-01' }),
      plan({ id: 'soon', firstDueDate: '2026-12-10' }),
    ];

    expect(selectVisiblePlans(plans, new Set(['acc-1'])).map((item) => item.id)).toEqual([
      'soon',
      'late',
      'finished',
    ]);
  });
});

describe('buildPaymentEntries', () => {
  it('traduce recurrencias y planes a filas con su estado', () => {
    const entries = buildPaymentEntries({
      recurrences: [
        recurrence({ id: 'overdue', nextDate: '2026-11-01' }),
        recurrence({ id: 'pending', nextDate: '2026-12-05' }),
        recurrence({ id: 'paused', paused: true, nextDate: '2026-12-05' }),
      ],
      plans: [
        plan({ id: 'next' }),
        plan({ id: 'completed', paidInstallments: 3 }),
        plan({ id: 'finished', paidInstallments: 1, finishedAt: '2026-11-20' }),
      ],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
    });

    expect(entries.map((item) => [item.id, item.status, item.amountMinor])).toEqual([
      ['overdue', 'overdue', 1000],
      ['pending', 'pending', 1000],
      ['paused', 'paused', 1000],
      ['next', 'pending', 1000],
      ['completed', 'completed', 0],
      ['finished', 'finished', 0],
    ]);
  });

  it('describe la cuota y la cuenta en la línea secundaria', () => {
    const entries = buildPaymentEntries({
      recurrences: [recurrence({ id: 'suscripcion' })],
      plans: [plan({ id: 'compra', paidInstallments: 1 })],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
    });

    expect(entries.map((item) => item.meta)).toEqual([
      'Mensual · Cuenta',
      'Cuota 2 de 3 · Cuenta',
    ]);
  });

  it('usa un guion cuando la cuenta no está en el mapa', () => {
    const rows = buildPaymentEntries({
      recurrences: [recurrence({ accountId: 'missing' })],
      plans: [],
      accountNames: new Map(),
      accountBanks: new Map(),
      today: TODAY,
    });

    expect(rows[0]?.accountName).toBe('—');
    expect(rows[0]?.meta).toBe('Mensual · —');
    expect(rows[0]?.accountBankId).toBeNull();
  });

  it('lleva el banco de la cuenta a la fila', () => {
    const withBank = account({ bankId: 'bbva' });
    const entries = buildPaymentEntries({
      recurrences: [recurrence({ id: 'suscripcion' })],
      plans: [plan({ id: 'compra', paidInstallments: 1 })],
      accountNames: buildAccountNames([withBank]),
      accountBanks: buildAccountBanks([withBank]),
      today: TODAY,
    });

    expect(entries.map((item) => item.accountBankId)).toEqual(['bbva', 'bbva']);
  });
});

describe('filterPaymentEntries', () => {
  const entries = [
    entry({ id: 'rec', kind: 'recurrence', concept: 'Suscripción vídeo' }),
    entry({ id: 'plan', kind: 'installment', concept: 'Compra del piso' }),
  ];

  it('filtra por tipo y devuelve todo con el filtro general', () => {
    expect(filterPaymentEntries(entries, 'recurrences').map((item) => item.id)).toEqual(['rec']);
    expect(filterPaymentEntries(entries, 'installments').map((item) => item.id)).toEqual(['plan']);
    expect(filterPaymentEntries(entries, 'all')).toHaveLength(2);
  });

  it('combina el tipo con una búsqueda por concepto sin distinguir mayúsculas', () => {
    expect(filterPaymentEntries(entries, 'all', 'VÍDEO').map((item) => item.id)).toEqual(['rec']);
    expect(filterPaymentEntries(entries, 'all', '  piso  ').map((item) => item.id)).toEqual([
      'plan',
    ]);
    expect(filterPaymentEntries(entries, 'installments', 'vídeo')).toEqual([]);
  });

  it('devuelve todo con una búsqueda vacía', () => {
    expect(filterPaymentEntries(entries, 'all', '   ')).toHaveLength(2);
  });
});

describe('buildPaymentSchedule', () => {
  it('proyecta doce meses de una recurrencia mensual', () => {
    const schedule = buildPaymentSchedule({
      recurrences: [recurrence({ nextDate: '2026-12-01' })],
      plans: [],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
      filter: 'all',
    });

    expect(schedule).toHaveLength(12);
    expect(schedule[0]?.date).toBe('2026-12-01');
    expect(schedule.at(-1)?.date).toBe('2027-11-01');
    expect(schedule.every((item) => item.status === 'pending')).toBe(true);
  });

  it('respeta la fecha de fin y marca lo vencido', () => {
    const schedule = buildPaymentSchedule({
      recurrences: [
        recurrence({ id: 'limited', nextDate: '2026-11-01', endDate: '2027-01-31' }),
      ],
      plans: [],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
      filter: 'all',
    });

    expect(schedule.map((item) => item.date)).toEqual([
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
    ]);
    expect(schedule[0]?.status).toBe('overdue');
    expect(schedule[1]?.status).toBe('pending');
  });

  it('reutiliza la etiqueta resuelta en todas las ocurrencias', () => {
    const schedule = buildPaymentSchedule({
      recurrences: [recurrence({ id: 'rec-1', concept: 'Vídeo' })],
      plans: [plan({ id: 'plan-1', concept: 'Portátil' })],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
      filter: 'all',
    });

    expect(new Set(schedule.map((item) => item.meta))).toEqual(
      new Set(['Mensual · Cuenta', 'Cuota 1 de 3 · Cuenta', 'Cuota 2 de 3 · Cuenta', 'Cuota 3 de 3 · Cuenta']),
    );
    expect(new Set(schedule.map((item) => item.accountName))).toEqual(new Set(['Cuenta']));
  });

  it('excluye las recurrencias pausadas', () => {
    const schedule = buildPaymentSchedule({
      recurrences: [recurrence({ paused: true })],
      plans: [],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
      filter: 'all',
    });

    expect(schedule).toEqual([]);
  });

  it('proyecta las cuotas pendientes de un plan y excluye las pagadas y los finalizados', () => {
    const schedule = buildPaymentSchedule({
      recurrences: [],
      plans: [
        plan({ id: 'active', paidInstallments: 1 }),
        plan({ id: 'finished', finishedAt: '2026-11-20' }),
        plan({ id: 'far', firstDueDate: '2028-01-10' }),
      ],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
      filter: 'all',
    });

    expect(schedule.map((item) => [item.id, item.date, item.meta])).toEqual([
      ['active', '2027-01-10', 'Cuota 2 de 3 · Cuenta'],
      ['active', '2027-02-10', 'Cuota 3 de 3 · Cuenta'],
    ]);
  });

  it('aplica el filtro de tipo a la proyección', () => {
    const base = {
      recurrences: [recurrence({ nextDate: '2026-12-01' })],
      plans: [plan()],
      accountNames: buildAccountNames([account()]),
      accountBanks: buildAccountBanks([account()]),
      today: TODAY,
    };

    expect(buildPaymentSchedule({ ...base, filter: 'installments' })).toHaveLength(3);
    expect(buildPaymentSchedule({ ...base, filter: 'recurrences' })).toHaveLength(12);
  });
});

describe('groupPaymentsByMonth', () => {
  it('agrupa por mes, ordena las filas y suma sin ingresos', () => {
    const groups = groupPaymentsByMonth([
      entry({ id: 'jan', date: '2027-01-05', concept: 'B', amountMinor: 200 }),
      entry({ id: 'dec-late', date: '2026-12-10', concept: 'A', amountMinor: 100 }),
      entry({ id: 'dec-usd', date: '2026-12-01', concept: 'C', amountMinor: 50, currency: 'USD' }),
      entry({ id: 'income', date: '2026-12-02', concept: 'D', amountMinor: 999, income: true }),
      entry({ id: 'dec-early', date: '2026-12-03', concept: 'A', amountMinor: 25 }),
    ]);

    expect(groups.map((group) => group.key)).toEqual(['2026-12', '2027-01']);
    expect(groups[0]?.label).toBe('Diciembre de 2026');
    expect(groups[0]?.entries.map((item) => item.id)).toEqual([
      'dec-usd',
      'income',
      'dec-early',
      'dec-late',
    ]);
    expect(
      [...(groups[0]?.totals ?? [])].sort((a, b) => a.currency.localeCompare(b.currency)),
    ).toEqual([
      { currency: 'EUR', minor: 125 },
      { currency: 'USD', minor: 50 },
    ]);
  });

  it('capitaliza el nombre del mes', () => {
    expect(paymentGroupLabel('2026-12-01')).toBe('Diciembre de 2026');
  });

  it('mantiene orden y totales con muchas entradas del mismo mes', () => {
    const many = Array.from({ length: 60 }, (_, index) =>
      entry({
        id: `entry-${index}`,
        date: '2026-12-15',
        concept: `Pago ${String(index).padStart(2, '0')}`,
        amountMinor: 100,
      }),
    );

    const groups = groupPaymentsByMonth(many);

    expect(groups).toHaveLength(1);
    expect(groups[0]?.entries.map((item) => item.id)).toEqual(
      many.map((item) => item.id),
    );
    expect(groups[0]?.totals).toEqual([{ currency: 'EUR', minor: 6000 }]);
  });
});

describe('monthlyEquivalent y compromiso mensual', () => {
  it('convierte semanal y anual a mensual', () => {
    expect(monthlyEquivalent(1000, 'monthly')).toBe(1000);
    expect(monthlyEquivalent(1000, 'weekly')).toBe(4333);
    expect(monthlyEquivalent(1200, 'yearly')).toBe(100);
  });

  it('suma por divisa y excluye pausadas, completadas, finalizadas e ingresos', () => {
    const recurrences = [
      recurrence({ id: 'weekly', frequency: 'weekly', amountMinor: 1000 }),
      recurrence({ id: 'yearly', frequency: 'yearly', amountMinor: 1200 }),
      recurrence({ id: 'income', type: 'income', amountMinor: 1000 }),
      recurrence({ id: 'paused', paused: true }),
      recurrence({ id: 'usd', currency: 'USD', amountMinor: 500 }),
    ];
    const entries = [
      entry({ id: 'weekly', kind: 'recurrence', amountMinor: 1000 }),
      entry({ id: 'yearly', kind: 'recurrence', amountMinor: 1200 }),
      entry({ id: 'income', kind: 'recurrence', income: true, amountMinor: 1000 }),
      entry({ id: 'paused', kind: 'recurrence', status: 'paused' }),
      entry({ id: 'usd', kind: 'recurrence', currency: 'USD', amountMinor: 500 }),
      entry({ id: 'plan', status: 'pending', amountMinor: 700 }),
      entry({ id: 'completed', status: 'completed', amountMinor: 1000 }),
    ];

    expect(
      [...calculateMonthlyCommitment(entries, recurrences)].sort((a, b) =>
        a.currency.localeCompare(b.currency),
      ),
    ).toEqual([
      { currency: 'EUR', minor: 5133 },
      { currency: 'USD', minor: 500 },
    ]);
  });
});

describe('splitPaymentStatuses', () => {
  it('separa pausadas, completadas y finalizadas', () => {
    const groups = splitPaymentStatuses([
      entry({ id: 'pending' }),
      entry({ id: 'paused', status: 'paused' }),
      entry({ id: 'completed', status: 'completed' }),
      entry({ id: 'finished', status: 'finished' }),
    ]);

    expect(groups.paused.map((item) => item.id)).toEqual(['paused']);
    expect(groups.completed.map((item) => item.id)).toEqual(['completed']);
    expect(groups.finished.map((item) => item.id)).toEqual(['finished']);
  });
});
