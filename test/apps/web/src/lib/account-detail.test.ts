import { describe, expect, it } from 'vitest';
import type { Account, Movement } from '@akari/domain';
import { buildAccountMonthView, plural } from '@web/lib/account-detail';

const account: Account = {
  id: 'acc-1',
  name: 'Cuenta',
  type: 'personal',
  currency: 'EUR',
  initialBalanceMinor: 100000,
  includeInTotal: true,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

function movement(overrides: Partial<Movement>): Movement {
  return {
    id: 'mov',
    accountId: 'acc-1',
    type: 'expense',
    amountMinor: 1000,
    currency: 'EUR',
    date: '2026-11-05',
    concept: 'Movimiento',
    category: 'Otros',
    createdAt: '2026-11-05T00:00:00.000Z',
    ...overrides,
  };
}

describe('buildAccountMonthView', () => {
  it('calcula saldo, apertura, días y comparación del mes', () => {
    const movements = [
      movement({ id: 'nov-expense', date: '2026-11-05', amountMinor: 2000, concept: 'Cena' }),
      movement({
        id: 'nov-income',
        date: '2026-11-10',
        type: 'income',
        amountMinor: 5000,
        concept: 'Nómina',
      }),
      movement({ id: 'oct-expense', date: '2026-10-20', amountMinor: 1000 }),
    ];

    const view = buildAccountMonthView({
      account,
      movements,
      now: new Date('2026-11-29T12:00:00'),
      today: '2026-11-29',
    });

    expect(view.balance.minor).toBe(102000);
    expect(view.openingBalanceMinor).toBe(99000);
    expect(view.monthData.netMinor).toBe(3000);
    const expenseDay = view.monthDays.find((day) => day.id === '2026-11-05');
    expect(expenseDay?.items[0]?.value).toContain('20,00');
    expect(view.balanceTone).toBe('text-status-positive-text');
    expect(view.monthKey).toBe('2026-11');
    expect(view.monthMovements.map((item) => item.id)).toEqual([
      'nov-expense',
      'nov-income',
    ]);
    expect(view.comparisonLabel).toMatch(/frente al anterior|sin comparación/);
  });

  it('refleja el anclaje de saldo en la línea del mes sin alterar el neto', () => {
    const anchored: Account = {
      ...account,
      balanceAnchors: [
        { date: '2026-11-10', at: '2026-11-10T12:00:00.000Z', amountMinor: 50000 },
      ],
    };
    const movements = [movement({ id: 'nov-expense', date: '2026-11-05', amountMinor: 2000 })];
    const view = buildAccountMonthView({
      account: anchored,
      movements,
      now: new Date('2026-11-29T12:00:00'),
      today: '2026-11-29',
    });

    expect(view.balance.minor).toBe(50000);
    expect(view.monthData.netMinor).toBe(-2000);
    expect(view.monthDays.find((day) => day.id === '2026-11-10')?.balanceMinor).toBe(50000);
  });

  it('mantiene el tono neutro sin movimientos en el mes', () => {
    const view = buildAccountMonthView({
      account,
      movements: [],
      now: new Date('2026-11-29T12:00:00'),
      today: '2026-11-29',
    });

    expect(view.monthData.netMinor).toBe(0);
    expect(view.balanceTone).toBe('text-text-primary');
    expect(view.monthDays.every((day) => day.items.length === 0)).toBe(true);
  });
});

describe('plural', () => {
  it('concuerda singular y plural', () => {
    expect(plural(1, 'movimiento', 'movimientos')).toBe('1 movimiento');
    expect(plural(3, 'movimiento', 'movimientos')).toBe('3 movimientos');
  });
});
