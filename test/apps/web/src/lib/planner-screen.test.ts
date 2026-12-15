import { describe, expect, it } from 'vitest';
import type { PlannerCashSeries, PlannerEntry } from '@akari/domain';
import {
  buildPlannerCalendarBadges,
  groupPlannerEntriesByDay,
  plannerProgress,
  plannerRowPresentation,
  resolvePlannerActiveDay,
  resolvePlannerCurrency,
  selectPlannerDayEntries,
} from '@web/lib/planner-screen';

function entry(overrides: Partial<PlannerEntry> = {}): PlannerEntry {
  return {
    key: 'rec-1:2026-11-10',
    kind: 'recurrence',
    entityId: 'rec-1',
    accountId: 'acc-1',
    accountName: 'Cuenta diaria',
    concept: 'Vídeo',
    category: 'Suscripciones',
    date: '2026-11-10',
    amountMinor: 1299,
    currency: 'EUR',
    type: 'expense',
    status: 'pending',
    actionable: true,
    detail: 'Mensual',
    ...overrides,
  };
}

const series: PlannerCashSeries = {
  currency: 'EUR',
  openingBalanceMinor: 100000,
  days: [
    { date: '2026-11-10', inflowsMinor: 0, outflowsMinor: 1299, balanceMinor: 98701, negative: false },
    { date: '2026-11-20', inflowsMinor: 0, outflowsMinor: 5000, balanceMinor: -300, negative: true },
  ],
  minimum: { date: '2026-11-20', balanceMinor: -300 },
};

describe('planner screen helpers', () => {
  it('agrupa apuntes por día con sus totales', () => {
    const groups = groupPlannerEntriesByDay([
      entry({ key: 'a', date: '2026-11-10' }),
      entry({ key: 'b', date: '2026-11-10', type: 'income', amountMinor: 500 }),
      entry({ key: 'c', date: '2026-11-12' }),
    ]);

    expect(groups.map((group) => group.date)).toEqual(['2026-11-10', '2026-11-12']);
    expect(groups[0]?.entries).toHaveLength(2);
    expect(groups[0]?.totals).toEqual([
      { currency: 'EUR', expensesMinor: 1299, incomesMinor: 500, netMinor: -799 },
    ]);
  });

  it('calcula el progreso y el día activo', () => {
    expect(
      plannerProgress([
        entry({ key: 'a', status: 'paid' }),
        entry({ key: 'b', status: 'pending' }),
        entry({ key: 'c', status: 'overdue' }),
        entry({ key: 'd', status: 'paid' }),
      ]),
    ).toEqual({ paidCount: 2, pendingCount: 2, percent: 50 });

    expect(
      resolvePlannerActiveDay({
        month: '2026-11',
        currentMonth: '2026-11',
        today: '2026-11-30',
        selectedDay: null,
      }),
    ).toBe('2026-11-30');
    expect(
      resolvePlannerActiveDay({
        month: '2026-12',
        currentMonth: '2026-11',
        today: '2026-11-30',
        selectedDay: '2026-11-30',
      }),
    ).toBe('2026-12-01');
  });

  it('elije divisa válida y cae a la primera disponible', () => {
    const planner = {
      month: '2026-11',
      entries: [],
      totals: [],
      cash: [],
      cashSeries: [],
      past: false,
    };
    expect(
      resolvePlannerCurrency({ planner, calendarCurrency: null, primaryCurrency: 'USD' }),
    ).toBe('USD');
    expect(
      resolvePlannerCurrency({
        planner: { ...planner, totals: [{ currency: 'GBP', expensesMinor: 0, incomesMinor: 0, netMinor: 0 }] },
        calendarCurrency: 'USD',
        primaryCurrency: 'EUR',
      }),
    ).toBe('GBP');
  });

  it('pinta marcadores de pendientes y del punto más bajo', () => {
    const badges = buildPlannerCalendarBadges({
      entries: [
        entry({ key: 'a', date: '2026-11-10' }),
        entry({ key: 'b', date: '2026-11-10', status: 'paid' }),
        entry({ key: 'c', date: '2026-11-20', amountMinor: 5000 }),
        entry({ key: 'usd', date: '2026-11-20', currency: 'USD' }),
      ],
      series,
      month: '2026-11',
      currentMonth: '2026-11',
      today: '2026-11-01',
      currency: 'EUR',
    });

    expect(badges['2026-11-10']?.tone).toBe('accent');
    expect(badges['2026-11-10']?.label).toBe('−13');
    expect(badges['2026-11-20']?.tone).toBe('danger');
    expect(badges['2026-11-20']?.details?.some((detail) => detail.label === 'Saldo')).toBe(true);
  });

  it('filtra los apuntes del día activo y arrastra los vencidos a hoy', () => {
    const entries = [
      entry({ key: 'pending', date: '2026-11-05' }),
      entry({ key: 'paid', date: '2026-11-05', status: 'paid' }),
      entry({ key: 'other', currency: 'USD' }),
    ];

    expect(
      selectPlannerDayEntries({
        entries,
        currency: 'EUR',
        activeDay: '2026-11-30',
        month: '2026-11',
        currentMonth: '2026-11',
        today: '2026-11-30',
      }).map((item) => item.key),
    ).toEqual(['pending']);
  });

  it('deriva la presentación de una fila del plan', () => {
    expect(plannerRowPresentation(entry({ status: 'paid', movementId: 'mov-1' }), '2026-11-30')).toMatchObject({
      movementHref: '/movimientos/mov-1',
      detailHref: '/recurrentes/rec-1',
      paid: true,
      dateLabel: '10 nov',
      statusText: 'Pagado',
      checkboxLabel: 'Marcar pagado: Vídeo',
    });
  });
});
