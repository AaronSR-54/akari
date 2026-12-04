import { describe, expect, it } from 'vitest';
import type { Transfer } from '@akari/domain';
import {
  formatMemberIncomeInput,
  isInvalidMemberIncome,
  parseMemberIncome,
  settledTransfersSorted,
} from '@web/lib/group-detail';

function transfer(overrides: Partial<Transfer>): Transfer {
  return {
    id: 'tr',
    groupId: 'grp-1',
    fromMemberId: 'm1',
    toMemberId: 'm2',
    amountMinor: 1000,
    currency: 'EUR',
    status: 'settled',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ingreso de miembro', () => {
  it('formatea el ingreso para el input', () => {
    expect(formatMemberIncomeInput(120000)).toBe('1.200,00');
    expect(formatMemberIncomeInput(0)).toBe('');
    expect(formatMemberIncomeInput(null)).toBe('');
  });

  it('parsea y valida el ingreso', () => {
    expect(parseMemberIncome('1.200,00', 'EUR')).toBe(120000);
    expect(parseMemberIncome('', 'EUR')).toBeNull();
    expect(isInvalidMemberIncome('0', 0)).toBe(true);
    expect(isInvalidMemberIncome('abc', null)).toBe(true);
    expect(isInvalidMemberIncome('', null)).toBe(false);
    expect(isInvalidMemberIncome('100,00', 10000)).toBe(false);
  });
});

describe('settledTransfersSorted', () => {
  it('ordena por fecha de liquidación o creación descendente', () => {
    const sorted = settledTransfersSorted([
      transfer({ id: 'old', settledAt: '2026-01-01T00:00:00.000Z' }),
      transfer({ id: 'new', settledAt: '2026-03-01T00:00:00.000Z' }),
      transfer({ id: 'created', settledAt: null, createdAt: '2026-02-01T00:00:00.000Z' }),
    ]);

    expect(sorted.map((item) => item.id)).toEqual(['new', 'created', 'old']);
  });
});
