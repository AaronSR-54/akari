import { describe, expect, it } from 'vitest';
import type { Account, Movement } from '@akari/domain';
import {
  buildMovementDetailStats,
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
    expect(stats.isCurrentMonth).toBe(true);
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
