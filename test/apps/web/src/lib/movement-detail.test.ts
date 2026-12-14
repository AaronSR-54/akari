import { describe, expect, it } from 'vitest';
import type { Account, InstallmentPlan, Movement } from '@akari/domain';
import {
  buildMonthCategorySlices,
  buildMovementDetailStats,
  buildMovementHistory,
  compactAmount,
  movementDayBadges,
} from '@web/lib/movement-detail';

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 'mov',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1200,
    currency: 'EUR',
    date: '2026-11-05',
    concept: 'Movimiento',
    category: 'Otros',
    createdAt: '2026-11-05T00:00:00.000Z',
    ...overrides,
  };
}

describe('compactAmount', () => {
  it('omite los céntimos nulos y conserva la divisa', () => {
    expect(compactAmount(1200, 'EUR')).toContain('12');
    expect(compactAmount(1200, 'EUR')).not.toContain(',00');
    expect(compactAmount(1250, 'EUR')).toContain('12,50');
  });
});

describe('movementDayBadges', () => {
  it('agrupa por día, calcula el neto y conserva el detalle', () => {
    const badges = movementDayBadges('acc-1', [
      movement({ id: 'a', amountMinor: 1200 }),
      movement({
        id: 'b',
        type: 'income',
        amountMinor: 5000,
        concept: 'Nómina',
      }),
      movement({ id: 'other-account', accountId: 'acc-2' }),
    ]);

    expect(Object.keys(badges)).toEqual(['2026-11-05']);
    expect(badges['2026-11-05']?.tone).toBe('positive');
    expect(badges['2026-11-05']?.label).toContain('38');
    expect(badges['2026-11-05']?.details?.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('marca en acento los días con neto negativo', () => {
    const badges = movementDayBadges('acc-1', [movement({ amountMinor: 1200 })]);
    expect(badges['2026-11-05']?.tone).toBe('accent');
  });

  it('ignora los movimientos de otras cuentas', () => {
    const badges = movementDayBadges('acc-1', [
      movement({ id: 'other', accountId: 'acc-2' }),
    ]);
    expect(badges).toEqual({});
  });
});

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta diaria',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 10000,
  includeInTotal: true,
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
};

describe('buildMonthCategorySlices', () => {
  it('ordena por importe, calcula el peso y agrupa el resto', () => {
    const slices = buildMonthCategorySlices({
      movements: [
        movement({ id: 'a', category: 'Vivienda', amountMinor: 5000 }),
        movement({ id: 'b', category: 'Ocio', amountMinor: 3000 }),
        movement({ id: 'c', category: 'Compras', amountMinor: 1500 }),
        movement({ id: 'd', category: 'Transporte', amountMinor: 500 }),
      ],
      totalMinor: 10000,
      limit: 2,
    });

    expect(slices.map((slice) => slice.category)).toEqual([
      'Vivienda',
      'Ocio',
      'Otras categorías',
    ]);
    expect(slices[0]?.percent).toBe(50);
    expect(slices[2]?.amountMinor).toBe(2000);
    expect(slices[2]?.count).toBe(2);
    expect(slices[2]?.percent).toBe(20);
  });
});

describe('buildMovementDetailStats', () => {
  it('calcula saldos, neto del día y peso de la categoría en el mes', () => {
    const target = movement({
      id: 'target',
      amountMinor: 1200,
      createdAt: '2026-11-05T10:00:00.000Z',
    });
    const stats = buildMovementDetailStats({
      account,
      movement: target,
      today: '2026-11-20',
      movements: [
        movement({ id: 'income', type: 'income', amountMinor: 5000, createdAt: '2026-11-05T09:00:00.000Z' }),
        target,
        movement({
          id: 'ocio',
          amountMinor: 800,
          category: 'Ocio',
          date: '2026-11-06',
          createdAt: '2026-11-06T09:00:00.000Z',
        }),
      ],
    });

    expect(stats.balanceAfter?.minor).toBe(13800);
    expect(stats.balanceBefore?.minor).toBe(15000);
    expect(stats.dayNetMinor).toBe(3800);
    expect(stats.dayMovements.map((item) => item.id)).toEqual(['income', 'target']);
    expect(stats.monthExpenseMinor).toBe(2000);
    expect(stats.monthCategoryMinor).toBe(1200);
    expect(stats.monthPercent).toBe(60);
    expect(stats.monthIncomeMinor).toBe(5000);
    expect(stats.monthIncomePercent).toBeNull();
    expect(stats.categorySlices.map((slice) => slice.category)).toEqual(['Otros', 'Ocio']);
    expect(stats.categorySlices[0]?.percent).toBe(60);
    expect(stats.isCurrentMonth).toBe(true);
  });

  it('calcula el peso de un ingreso en el mes y el saldo al cerrar el día', () => {
    const target = movement({
      id: 'income-target',
      type: 'income',
      amountMinor: 5000,
      createdAt: '2026-11-05T10:00:00.000Z',
    });
    const stats = buildMovementDetailStats({
      account,
      movement: target,
      today: '2026-11-20',
      movements: [
        target,
        movement({
          id: 'income-other',
          type: 'income',
          amountMinor: 15000,
          date: '2026-11-06',
          createdAt: '2026-11-06T09:00:00.000Z',
        }),
      ],
    });

    expect(stats.monthIncomeMinor).toBe(20000);
    expect(stats.monthIncomePercent).toBe(25);
    expect(stats.dayNetMinor).toBe(5000);
  });

  it('mantiene los saldos vacíos mientras cargan los movimientos', () => {
    const stats = buildMovementDetailStats({
      account,
      movement: movement({}),
      today: '2026-11-20',
      movements: undefined,
    });

    expect(stats.balanceAfter).toBeNull();
    expect(stats.balanceBefore).toBeNull();
    expect(stats.dayMovements).toEqual([]);
    expect(stats.monthPercent).toBeNull();
  });

  it('devuelve saldos nulos y listas vacías sin cuenta', () => {
    const stats = buildMovementDetailStats({
      account: null,
      movement: movement({}),
      today: '2026-11-20',
      movements: [movement({})],
    });

    expect(stats.balanceAfter).toBeNull();
    expect(stats.balanceBefore).toBeNull();
    expect(stats.dayMovements).toEqual([]);
    expect(stats.monthPercent).toBeNull();
  });
});

describe('buildMovementHistory', () => {
  const plan: InstallmentPlan = {
    id: 'plan-1',
    accountId: 'acc-1',
    concept: 'Portátil',
    totalMinor: 30000,
    currency: 'EUR',
    installments: 3,
    paidInstallments: 3,
    firstDueDate: '2026-09-10',
    frequency: 'monthly',
    createdAt: '2026-09-01T00:00:00.000Z',
  };

  it('ordena los pagos de la recurrencia y marca el movimiento actual', () => {
    const target = movement({
      id: 'target',
      recurrenceId: 'rec-1',
      date: '2026-11-15',
      createdAt: '2026-11-15T10:00:00.000Z',
    });
    const history = buildMovementHistory({
      movement: target,
      movements: [
        movement({
          id: 'older',
          recurrenceId: 'rec-1',
          date: '2026-10-15',
          createdAt: '2026-10-15T10:00:00.000Z',
        }),
        target,
        movement({ id: 'other', recurrenceId: 'rec-2' }),
      ],
    });

    expect(history.map((entry) => entry.id)).toEqual(['target', 'older']);
    expect(history[0]?.current).toBe(true);
    expect(history[1]?.current).toBe(false);
  });

  it('devuelve las cuotas pagadas del plan y marca la actual', () => {
    const target = movement({
      id: 'target',
      installmentPlanId: 'plan-1',
      date: '2026-11-10',
      amountMinor: 10000,
    });
    const history = buildMovementHistory({ movement: target, movements: [target], plan });

    expect(history).toHaveLength(3);
    expect(history.map((entry) => entry.date)).toEqual([
      '2026-11-10',
      '2026-10-10',
      '2026-09-10',
    ]);
    expect(history[0]?.current).toBe(true);
    expect(history[0]?.concept).toContain('Cuota 3');
  });

  it('no inventa historial sin recurrencia ni plan', () => {
    const target = movement({ id: 'suelto' });
    expect(buildMovementHistory({ movement: target, movements: [target] })).toEqual([]);
  });

  it('ignora un plan que no corresponde al movimiento', () => {
    const target = movement({ id: 'suelto', installmentPlanId: 'plan-2' });
    expect(buildMovementHistory({ movement: target, movements: [target], plan })).toEqual([]);
  });
});
