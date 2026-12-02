import { describe, expect, it } from 'vitest';
import { balanceOrZero } from '@web/lib/balances';

describe('balanceOrZero', () => {
  it('conserva los totales cuando existen', () => {
    const totals = [{ minor: 1250, currency: 'USD' }];

    expect(balanceOrZero(totals, 'EUR')).toBe(totals);
  });

  it('devuelve cero en la divisa principal cuando no hay totales', () => {
    expect(balanceOrZero([], 'EUR')).toEqual([{ minor: 0, currency: 'EUR' }]);
  });
});
