import { describe, expect, it } from 'vitest';
import type { Account, Movement } from '@akari/domain';
import { accountBalances, balanceOrZero } from '@web/lib/balances';

describe('balanceOrZero', () => {
  it('conserva los totales cuando existen', () => {
    const totals = [{ minor: 1250, currency: 'USD' }];

    expect(balanceOrZero(totals, 'EUR')).toBe(totals);
  });

  it('devuelve cero en la divisa principal cuando no hay totales', () => {
    expect(balanceOrZero([], 'EUR')).toEqual([{ minor: 0, currency: 'EUR' }]);
  });
});

describe('accountBalances', () => {
  it('calcula el saldo de cada cuenta e ignora los movimientos de otras', () => {
    const account: Account = {
      id: 'acc-1',
      name: 'Diaria',
      type: 'personal',
      currency: 'EUR',
      initialBalanceMinor: 100000,
      includeInTotal: true,
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    };
    const other: Account = { ...account, id: 'acc-2', name: 'Ahorro' };
    const movement: Movement = {
      id: 'mov-1',
      accountId: 'acc-1',
      type: 'expense',
      amountMinor: 2500,
      currency: 'EUR',
      date: '2026-01-10',
      concept: 'Cena',
      category: 'Ocio',
      createdAt: '2026-01-10T00:00:00.000Z',
    };

    expect(accountBalances([account, other], [movement], '2026-01-31')).toEqual({
      'acc-1': { minor: 97500 },
      'acc-2': { minor: 100000 },
    });
  });
});
