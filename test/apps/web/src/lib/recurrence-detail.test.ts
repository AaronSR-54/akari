import { describe, expect, it } from 'vitest';
import { formatMinor, type InstallmentPlan, type Movement, type Recurrence } from '@akari/domain';
import {
  buildCategoryMonthSpend,
  buildIncomeMonthTotals,
  buildOtherPaymentsOnDate,
  buildRecurrenceDetailView,
  buildRecurrenceFigures,
  buildRecurrenceTabs,
  recurrenceIncomePercent,
  resolveRecurrenceTab,
  visibleRecurrenceHistory,
} from '@web/lib/recurrence-detail';

const recurrence: Recurrence = {
  id: 'rec-1',
  accountId: 'acc-1',
  type: 'expense',
  amountMinor: 1299,
  currency: 'EUR',
  concept: 'Vídeo',
  category: 'Suscripciones',
  frequency: 'monthly',
  nextDate: '2026-12-01',
  createdAt: '2026-01-01',
};

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 'mov',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1299,
    currency: 'EUR',
    date: '2026-11-01',
    concept: 'Vídeo',
    category: 'Suscripciones',
    recurrenceId: 'rec-1',
    createdAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('buildRecurrenceDetailView', () => {
  it('separa los movimientos registrados y suma su importe', () => {
    const view = buildRecurrenceDetailView({
      recurrence,
      movements: [
        movement({ id: 'a', date: '2026-10-01' }),
        movement({ id: 'b', date: '2026-11-01' }),
        movement({ id: 'income', type: 'income' }),
        movement({ id: 'other', recurrenceId: 'rec-2' }),
      ],
      today: '2026-11-29',
    });

    expect(view.registered.map((item) => item.id)).toEqual(['a', 'b']);
    expect(view.registeredTotal).toBe(2598);
    expect(view.paidWord).toBe('Pagado');
    expect(view.entries.length).toBeGreaterThanOrEqual(2);
  });

  it('usa «Cobrado» para los ingresos', () => {
    const view = buildRecurrenceDetailView({
      recurrence: { ...recurrence, type: 'income' },
      movements: [],
      today: '2026-11-29',
    });

    expect(view.paidWord).toBe('Cobrado');
  });
});

function otherRecurrence(overrides: Partial<Recurrence>): Recurrence {
  return {
    ...recurrence,
    id: 'rec-2',
    concept: 'Gimnasio',
    amountMinor: 3990,
    ...overrides,
  };
}

describe('buildOtherPaymentsOnDate', () => {
  const plan: InstallmentPlan = {
    id: 'plan-1',
    accountId: 'acc-1',
    concept: 'Seguro',
    totalMinor: 20000,
    currency: 'EUR',
    installments: 2,
    paidInstallments: 0,
    firstDueDate: '2026-12-01',
    frequency: 'monthly',
    createdAt: '2026-11-01T00:00:00.000Z',
  };

  it('reúne pagos de la misma cuenta y divisa y suma solo gastos', () => {
    const result = buildOtherPaymentsOnDate({
      current: recurrence,
      date: '2026-12-01',
      recurrences: [
        recurrence,
        otherRecurrence({}),
        otherRecurrence({ id: 'rec-weekly', concept: 'Pan', nextDate: '2026-11-24', frequency: 'weekly', amountMinor: 3000 }),
        otherRecurrence({ id: 'paused', paused: true }),
        otherRecurrence({ id: 'usd', currency: 'USD' }),
        otherRecurrence({ id: 'finished', endDate: '2026-11-30' }),
        otherRecurrence({ id: 'income', type: 'income' }),
      ],
      plans: [plan, plan],
    });

    expect(result.entries.map((entry) => entry.id).sort()).toEqual([
      'plan-plan-1-1',
      'recurrence-rec-2',
      'recurrence-rec-weekly',
    ]);
    expect(result.totalMinor).toBe(3990 + 3000 + 10000);
  });

  it('devuelve una lista vacía si no hay otros pagos', () => {
    const result = buildOtherPaymentsOnDate({
      current: recurrence,
      date: '2026-12-01',
      recurrences: [recurrence],
      plans: [],
    });

    expect(result.entries).toEqual([]);
    expect(result.totalMinor).toBe(0);
  });
});

describe('buildIncomeMonthTotals', () => {
  it('suma solo los ingresos del mes en la divisa', () => {
    const total = buildIncomeMonthTotals({
      accountId: 'acc-1',
      currency: 'EUR',
      today: '2026-11-20',
      movements: [
        movement({ id: 'a', type: 'income', amountMinor: 1000, date: '2026-11-02' }),
        movement({ id: 'b', type: 'income', amountMinor: 2000, date: '2026-11-15' }),
        movement({ id: 'expense', type: 'expense', amountMinor: 500, date: '2026-11-03' }),
        movement({ id: 'usd', type: 'income', currency: 'USD', date: '2026-11-04' }),
        movement({ id: 'other-account', accountId: 'acc-2', type: 'income', date: '2026-11-04' }),
        movement({ id: 'other-month', type: 'income', amountMinor: 7000, date: '2026-10-02' }),
      ],
    });

    expect(total).toBe(3000);
  });
});

describe('buildCategoryMonthSpend', () => {  it('separa el mes actual, el anterior y la divisa', () => {
    const result = buildCategoryMonthSpend({
      category: 'Suscripciones',
      currency: 'EUR',
      today: '2026-12-10',
      movements: [
        movement({ id: 'current', amountMinor: 1299, date: '2026-12-02' }),
        movement({ id: 'other', category: 'Ocio', amountMinor: 5000, date: '2026-12-03' }),
        movement({ id: 'previous', amountMinor: 999, date: '2026-11-02' }),
        movement({ id: 'usd', currency: 'USD', amountMinor: 7000, date: '2026-12-02' }),
        movement({ id: 'income', type: 'income', amountMinor: 10000, date: '2026-12-04' }),
      ],
    });

    expect(result.currentMinor).toBe(1299);
    expect(result.monthExpenseMinor).toBe(6299);
    expect(result.percent).toBe(21);
    expect(result.previousMinor).toBe(999);
    expect(result.hasPrevious).toBe(true);
    expect(result.previousKey).toBe('2026-11');
  });

  it('indica que no hay datos del mes anterior', () => {
    const result = buildCategoryMonthSpend({
      category: 'Suscripciones',
      currency: 'EUR',
      today: '2026-12-10',
      movements: [movement({ amountMinor: 1299, date: '2026-12-02' })],
    });

    expect(result.previousMinor).toBe(0);
    expect(result.hasPrevious).toBe(false);
  });

  it('deja el porcentaje vacío si no hay gasto en el mes', () => {
    const result = buildCategoryMonthSpend({
      category: 'Suscripciones',
      currency: 'EUR',
      today: '2026-12-10',
      movements: [],
    });

    expect(result.percent).toBeNull();
  });
});


describe('recurrence detail figures', () => {
  it('calcula las cifras anuales y de registro', () => {
    const registered = [
      movement({ id: 'a', date: '2026-10-01', amountMinor: 1000 }),
      movement({ id: 'b', date: '2026-11-01', amountMinor: 1200 }),
    ];
    const rows = buildRecurrenceFigures({
      recurrence,
      registered,
      registeredTotal: 2200,
      today: '2026-11-29',
    });

    expect(rows.map((row) => row.key)).toEqual(['annual', 'registered', 'year', 'average']);
    expect(rows[0]?.value).toBe(formatMinor(1299 * 12, 'EUR'));
    expect(rows[1]?.value).toBe('2');
    expect(rows[2]?.value).toBe(formatMinor(2200, 'EUR'));
    expect(rows[3]?.value).toBe(formatMinor(1100, 'EUR'));
  });

  it('usa «Cobrado» y ocurrencias semanales para ingresos', () => {
    const rows = buildRecurrenceFigures({
      recurrence: { ...recurrence, type: 'income', frequency: 'weekly' },
      registered: [],
      registeredTotal: 0,
      today: '2026-11-29',
    });

    expect(rows[0]?.label).toBe('Ingreso anual');
    expect(rows[0]?.value).toBe(formatMinor(1299 * 52, 'EUR'));
    expect(rows[3]?.value).toBe('—');
  });

  it('limita el historial a cinco pagos salvo que se pida todo', () => {
    const registered = Array.from({ length: 7 }, (_, index) =>
      movement({ id: `m-${index}`, date: `2026-11-0${index + 1}` }),
    );
    expect(visibleRecurrenceHistory(registered, false)).toHaveLength(5);
    expect(visibleRecurrenceHistory(registered, true)).toHaveLength(7);
  });

  it('añade la pestaña del día solo cuando hay otros pagos', () => {
    expect(buildRecurrenceTabs(false).map((tab) => tab.value)).toEqual([
      'resumen',
      'historial',
    ]);
    expect(buildRecurrenceTabs(true).map((tab) => tab.value)).toEqual([
      'resumen',
      'historial',
      'dia',
    ]);
    expect(resolveRecurrenceTab('dia', false)).toBe('resumen');
    expect(resolveRecurrenceTab('dia', true)).toBe('dia');
  });

  it('calcula el porcentaje de ingresos del mes solo para ingresos', () => {
    expect(
      recurrenceIncomePercent({ type: 'income', amountMinor: 500, monthIncomeMinor: 2000 }),
    ).toBe(25);
    expect(
      recurrenceIncomePercent({ type: 'expense', amountMinor: 500, monthIncomeMinor: 2000 }),
    ).toBeNull();
    expect(
      recurrenceIncomePercent({ type: 'income', amountMinor: 500, monthIncomeMinor: 0 }),
    ).toBeNull();
  });
});
