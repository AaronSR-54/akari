import { describe, expect, it } from 'vitest';
import type { Account } from '@akari/domain';
import { accountOptions } from '@web/lib/options';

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

describe('accountOptions', () => {
  it('etiqueta cada cuenta con su nombre y divisa', () => {
    const options = accountOptions([
      account({ id: 'acc-eur', name: 'Nómina', currency: 'EUR' }),
      account({ id: 'acc-usd', name: 'Viajes', currency: 'USD' }),
    ]);
    expect(options).toEqual([
      { value: 'acc-eur', label: 'Nómina · EUR' },
      { value: 'acc-usd', label: 'Viajes · USD' },
    ]);
  });

  it('conserva el orden y devuelve una lista vacía sin cuentas', () => {
    expect(accountOptions([])).toEqual([]);
    const options = accountOptions([
      account({ id: 'b', name: 'B' }),
      account({ id: 'a', name: 'A' }),
    ]);
    expect(options.map((option) => option.value)).toEqual(['b', 'a']);
  });
});
